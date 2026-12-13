#!/usr/bin/env python3
"""Krituliai – trumpalaikė kritulių prognozė namams pagal meteo.lt radarą.

Kas kelias minutes paima naujausią meteo.lt radaro kompozitą, iš kelių paskutinių
kadrų apskaičiuoja, kur ir kaip greitai slenka krituliai, ir tikrina, ar per
artimiausią valandą jie pasieks namus. Rezultatas – jutiklis sensor.krituliai
ir pranešimas į telefonus, kai krituliai artėja.
"""
import datetime as dt
import json
import os
import threading
import time
import traceback
import urllib.error
import urllib.request
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, unquote

import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import radar  # noqa: E402

VERSION = "1.2.0"
DATA_DIR = os.environ.get("DATA_DIR", "/data")
STATIC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
PORT = int(os.environ.get("PORT", "8099"))
SUPERVISOR_TOKEN = os.environ.get("SUPERVISOR_TOKEN", "")
HA_HOST = os.environ.get("KRITULIAI_HA_HOST", "supervisor")
HA_PORT = int(os.environ.get("KRITULIAI_HA_PORT", "80"))
RADAR_URL = os.environ.get(
    "KRITULIAI_RADAR_URL",
    "https://new.meteo.lt/meteo_jobs/radaru_informacija/Header_Radar-composite-{ts}.png")
METEO_API = os.environ.get("KRITULIAI_METEO_API", "https://api.meteo.lt/v1")
FRAME_DIR = os.environ.get("KRITULIAI_FRAME_DIR", "")  # bandymams: kadrai iš aplanko
ENTITY = "sensor.krituliai"
STATE_PATH = os.path.join(DATA_DIR, "krituliai.json")
LOCK = threading.RLock()
WAKE = threading.Event()
os.makedirs(DATA_DIR, exist_ok=True)


def log(*a):
    print(dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S"), *a, flush=True)


def load_json(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


OPT = {
    "spindulys_km": 2.0,
    "jautrumas_dbz": 7,
    "pranesimai": True,
    "pranesti_likus_min": 30,
    "pranesimu_tarpas_min": 60,
    "telefonai": [],
    "temperaturos_jutiklis": "sensor.meteo_lt_salos_temperature",
    "paspaudus_atidaryti": "/namai-skydelis/orai-bandymas",
    "platuma": 0.0,
    "ilguma": 0.0,
}
OPT.update({k: v for k, v in load_json(os.path.join(DATA_DIR, "options.json"), {}).items() if v is not None})

STATE = load_json(STATE_PATH, {})
STATE.setdefault("last_notify", 0)
STATE.setdefault("notify_log", [])
KINDS = ["lietus", "slapdriba", "sniegas"]
RUNTIME = {"fc": None, "fc_t": 0, "fc_err": "", "frames": {}, "missing": {}, "result": None, "preview": None, "error": "", "last_run": 0,
           "home": None, "phones": [], "phones_err": ""}


def save():
    tmp = STATE_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(STATE, f, ensure_ascii=False)
    os.replace(tmp, STATE_PATH)


# ------------------------------------------------------------------ Home Assistant

def ha(method, path, body=None):
    conn = http.client.HTTPConnection(HA_HOST, HA_PORT, timeout=15)
    try:
        data = json.dumps(body).encode() if body is not None else None
        conn.request(method, "/core/api" + path, body=data, headers={
            "Authorization": "Bearer " + SUPERVISOR_TOKEN, "Content-Type": "application/json"})
        r = conn.getresponse()
        raw = r.read()
        if r.status >= 300:
            raise ValueError(f"HA atsakė {r.status}: {raw[:200].decode('utf-8', 'replace')}")
        return json.loads(raw) if raw else None
    finally:
        conn.close()


def home():
    if OPT.get("platuma") and OPT.get("ilguma"):
        return float(OPT["platuma"]), float(OPT["ilguma"])
    if RUNTIME["home"]:
        return RUNTIME["home"]
    if SUPERVISOR_TOKEN:
        try:
            z = ha("GET", "/states/zone.home")
            a = z.get("attributes", {})
            RUNTIME["home"] = (float(a["latitude"]), float(a["longitude"]))
            return RUNTIME["home"]
        except Exception as e:  # noqa
            log("Nepavyko gauti zone.home:", e)
    return None


def temperature():
    ent = OPT.get("temperaturos_jutiklis")
    if not (ent and SUPERVISOR_TOKEN):
        return None
    try:
        return float(ha("GET", "/states/" + ent)["state"])
    except Exception:
        return None


def phones():
    if not SUPERVISOR_TOKEN:
        RUNTIME["phones_err"] = "Nėra ryšio su Home Assistant"
        return []
    try:
        out = []
        for d in ha("GET", "/services") or []:
            if d.get("domain") == "notify":
                out += [n for n in d.get("services", {}) if n.startswith("mobile_app_")]
        RUNTIME["phones"] = sorted(out)
        RUNTIME["phones_err"] = ""
    except Exception as e:  # noqa
        RUNTIME["phones_err"] = str(e)
    return RUNTIME["phones"]


def default_targets(allp):
    # laikrodžiai pranešimą gauna per telefoną, todėl jų nekartojame
    return [p for p in allp if not any(w in p for w in ("wear", "watch", "laikrod"))]


def targets():
    allp = RUNTIME["phones"] or phones()
    sel = STATE.get("phones_sel")
    if sel is not None:  # pasirinkta pačiame priede
        return [p for p in allp if p in sel]
    chosen = [p.replace("notify.", "") for p in (OPT.get("telefonai") or []) if p]
    if chosen:
        return [p for p in chosen if p in allp] or chosen
    return default_targets(allp)


def phone_names():
    """Gražūs telefonų pavadinimai iš device_tracker (jei yra)."""
    out = {}
    if not SUPERVISOR_TOKEN:
        return out
    try:
        for st in ha("GET", "/states") or []:
            eid = st.get("entity_id", "")
            if eid.startswith("device_tracker."):
                out["mobile_app_" + eid.split(".", 1)[1]] = st.get("attributes", {}).get("friendly_name") or ""
    except Exception:
        pass
    return out


def notify_on():
    v = STATE.get("notify_on")
    return OPT.get("pranesimai") if v is None else v


def kinds_sel():
    v = STATE.get("kinds")
    return KINDS if v is None else v


def notify(title, message):
    data = {"tag": "krituliai", "channel": "Krituliai", "importance": "high", "ttl": 0, "priority": "high",
            "notification_icon": "mdi:weather-pouring"}
    if OPT.get("paspaudus_atidaryti"):
        data["clickAction"] = OPT["paspaudus_atidaryti"]
        data["url"] = OPT["paspaudus_atidaryti"]
    ok, errs = 0, []
    for svc in targets():
        try:
            ha("POST", f"/services/notify/{svc}", {"title": title, "message": message, "data": data})
            ok += 1
        except Exception as e:  # noqa
            errs.append(f"{svc}: {e}")
    if not targets():
        errs.append(RUNTIME["phones_err"] or "Nerastas nė vienas telefonas su HA programėle")
    STATE["notify_log"] = ([{"t": time.time(), "title": title, "msg": message, "ok": ok, "err": "; ".join(errs)}]
                           + STATE["notify_log"])[:10]
    save()
    if errs:
        log("Pranešimo klaidos:", errs)
    return ok, errs


# ------------------------------------------------------------------ radaras

def ts_of(t):
    return dt.datetime.fromtimestamp(t, dt.timezone.utc).strftime("%Y%m%d%H%M")


def get_frame(t):
    ts = ts_of(t)
    if FRAME_DIR:
        p = os.path.join(FRAME_DIR, f"Header_Radar-composite-{ts}.png")
        if not os.path.exists(p):
            return None
        with open(p, "rb") as f:
            return f.read()
    req = urllib.request.Request(RADAR_URL.format(ts=ts), headers={"User-Agent": f"HA-Krituliai/{VERSION}"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            data = r.read()
            if r.status == 200 and data[:8] == b"\x89PNG\r\n\x1a\n":
                return data
    except urllib.error.HTTPError as e:
        if e.code != 404:
            raise
    return None


def refresh_frames(now):
    """Parsiunčia trūkstamus kadrus (paskutinės 75 min.). Grąžina [(t, dbz)] nuo seniausio."""
    loc = home()
    if not loc:
        raise ValueError("Nežinoma namų vieta (zone.home)")
    lat, lon = loc
    newest = int(now // 300 * 300)
    frames = RUNTIME["frames"]
    tries = 0
    for t in range(newest, newest - 75 * 60, -300):
        if t in frames:
            continue
        miss = RUNTIME["missing"].get(t)
        if miss and now - miss < (600 if now - t < 2400 else 10 ** 9):
            continue
        if tries >= 8:
            break
        tries += 1
        png = get_frame(t)
        if png is None:
            RUNTIME["missing"][t] = now
            continue
        dbz, _ = radar.decode_crop(png, lat, lon, half_km=90)
        frames[t] = dbz
        log("Kadras", ts_of(t), "UTC parsiųstas")
    for t in list(frames):
        if now - t > 80 * 60:
            del frames[t]
    for t in list(RUNTIME["missing"]):
        if now - t > 80 * 60:
            del RUNTIME["missing"][t]
    return [(t / 60.0, frames[t]) for t in sorted(frames)]


def hhmm(t):
    return dt.datetime.fromtimestamp(t).strftime("%H:%M")


# ------------------------------------------------------------------ kritulių tipas (meteo.lt prognozė)

def _get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": f"HA-Krituliai/{VERSION}"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def meteo_place():
    """Artimiausia namams meteo.lt prognozės vietovė (išsaugoma)."""
    loc = home()
    if not loc:
        return None
    key = f"{loc[0]:.3f},{loc[1]:.3f}"
    pl = STATE.get("place")
    if pl and pl.get("key") == key:
        return pl
    best = None
    for p in _get_json(METEO_API + "/places"):
        c = p.get("coordinates") or {}
        try:
            dy = float(c["latitude"]) - loc[0]
            dx = (float(c["longitude"]) - loc[1]) * radar.math.cos(radar.math.radians(loc[0]))
        except Exception:
            continue
        d = (dx * dx + dy * dy) ** 0.5 * 111.2
        if best is None or d < best[0]:
            best = (d, p.get("code"), p.get("name"))
    if not best:
        return None
    STATE["place"] = {"key": key, "code": best[1], "name": best[2], "km": round(best[0], 1)}
    save()
    log("meteo.lt prognozės vietovė:", best[2], f"({round(best[0], 1)} km)")
    return STATE["place"]


def meteo_forecast(now):
    """Valandinė meteo.lt prognozė: {valandos pradžia (unix): (conditionCode, temperatūra)}; kas 30 min."""
    if RUNTIME["fc"] is not None and now - RUNTIME["fc_t"] < 1800:
        return RUNTIME["fc"]
    if RUNTIME["fc_t"] and now - RUNTIME["fc_t"] < 600 and RUNTIME["fc_err"]:
        return RUNTIME["fc"] or {}
    RUNTIME["fc_t"] = now
    try:
        pl = meteo_place()
        if not pl:
            return RUNTIME["fc"] or {}
        d = _get_json(f"{METEO_API}/places/{pl['code']}/forecasts/long-term")
        out = {}
        for x in d.get("forecastTimestamps", []):
            t = dt.datetime.strptime(x["forecastTimeUtc"], "%Y-%m-%d %H:%M:%S").replace(tzinfo=dt.timezone.utc)
            out[int(t.timestamp())] = (x.get("conditionCode") or "", x.get("airTemperature"))
        RUNTIME["fc"] = out
        RUNTIME["fc_err"] = ""
    except Exception as e:  # noqa
        RUNTIME["fc_err"] = str(e)
        log("Nepavyko gauti meteo.lt prognozės:", e)
    return RUNTIME["fc"] or {}


CODE_KIND = {
    "light-rain": "lietus", "rain": "lietus", "heavy-rain": "lietus", "thunder": "lietus",
    "isolated-thunderstorms": "lietus", "thunderstorms": "lietus", "heavy-rain-with-thunderstorms": "lietus",
    "hail": "lietus",
    "light-sleet": "slapdriba", "sleet": "slapdriba", "freezing-rain": "slapdriba",
    "light-snow": "sniegas", "snow": "sniegas", "heavy-snow": "sniegas",
}


def precip_kind(when, temp):
    """Kas kris namuose apie laiką `when`: lietus / slapdriba / sniegas / None (nežinoma).

    Radaras rodo tik stiprumą, todėl tipas imamas iš meteo.lt prognozės tai valandai
    (ar gretimoms), o aiškiais atvejais – iš tikrosios temperatūros.
    """
    if temp is not None and temp >= 3.5:
        return "lietus", "temperatūra"
    if temp is not None and temp <= -1.5:
        return "sniegas", "temperatūra"
    fc = meteo_forecast(time.time())
    h = int(when // 3600 * 3600)
    for dh in (0, 3600, -3600, 7200):
        code = (fc.get(h + dh) or ("", None))[0]
        if code in CODE_KIND:
            return CODE_KIND[code], "meteo.lt prognozė"
    if temp is None:
        temp = (fc.get(h) or ("", None))[1]
    if temp is None:
        return None, ""
    return ("sniegas" if temp <= 0.5 else "slapdriba" if temp <= 2.5 else "lietus"), "temperatūra"


def kind_words(kind, dbz):
    noun, gender = {"sniegas": ("sniegas", "m"), "slapdriba": ("šlapdriba", "f"),
                    "lietus": ("lietus", "m")}.get(kind, ("krituliai", "pl"))
    lvl = 0 if dbz < 23 else 1 if dbz < 37 else 2
    adj = {"m": ["silpnas", "vidutinis", "stiprus"], "f": ["silpna", "vidutinė", "stipri"],
           "pl": ["silpni", "vidutiniai", "stiprūs"]}[gender][lvl]
    emoji = "🌨️" if noun in ("sniegas", "šlapdriba") else ("⛈️" if lvl == 2 and noun == "lietus" else "🌧️")
    return f"{adj} {noun}", emoji


def compute(now=None):
    now = now or time.time()
    frames = refresh_frames(now)
    loc = home()
    lat = loc[0]
    if not frames:
        return {"state": "unavailable", "attrs": {"priezastis": "Nėra radaro kadrų (meteo.lt)", "friendly_name": "Krituliai", "icon": "mdi:weather-pouring"}}
    t0m, z0 = frames[-1]
    t0 = t0m * 60
    age = (now - t0) / 60
    if age > 50:
        return {"state": "unavailable", "attrs": {"priezastis": f"Radaro duomenys seni ({round(age)} min.)",
                                                    "radaras_laikas": dt.datetime.fromtimestamp(t0).isoformat()}}
    recent = [f for f in frames if t0m - f[0] <= 20]
    mv = radar.motion(recent, lat)
    v = (mv[0], mv[1]) if mv else None
    thr = float(OPT["jautrumas_dbz"])
    rad = float(OPT["spindulys_km"])
    leads = [age + 5 * k for k in range(13)]  # nuo dabar kas 5 min. (+ 60 min.)
    fc = radar.forecast(z0, lat, v, leads, radius_km=rad, thr=thr)
    RUNTIME["preview"] = radar.preview_png(z0, lat, v, radius_km=rad)
    juosta = [x[0] if x[0] is not None else 0.0 for x in fc[:12]]
    nodata = sum(1 for x in fc[:12] if x[0] is None)
    temp = temperature()
    speed = round(radar.math.hypot(*v) * 60) if v else 0
    if v and speed >= 3:
        judesys = f"slenka į {radar.compass(v[0], -v[1])}, {speed} km/h"
    elif v:
        judesys = "beveik nejuda"
    else:
        judesys = "judėjimas nenustatytas"
    if fc[0][0] is None and nodata >= 6:
        return {"state": "unavailable", "attrs": {
            "priezastis": "Virš namų nėra radaro duomenų (meteo.lt radaras neveikia arba taisomas)",
            "radaras_laikas": dt.datetime.fromtimestamp(t0).isoformat(timespec="minutes"),
            "friendly_name": "Krituliai", "icon": "mdi:weather-pouring"}}
    now_wet = fc[0][0] not in (None, 0.0)
    first = next((k for k, x in enumerate(fc[:13]) if x[0]), None)
    attrs = {
        "juosta": juosta, "radaras_laikas": dt.datetime.fromtimestamp(t0).isoformat(timespec="minutes"),
        "radaras_veluoja_min": round(age), "greitis_kmh": speed,
        "kryptis": radar.compass(v[0], -v[1]) if v and speed >= 3 else None,
        "kadrai": len(recent), "patikimumas": round(mv[2], 2) if mv else 0,
        "friendly_name": "Krituliai", "icon": "mdi:weather-pouring",
    }
    if now_wet:
        kind, src = precip_kind(now, temp)
        words, emoji = kind_words(kind, fc[0][1])
        end = next((k for k in range(1, 13) if not fc[k][0]), None)
        if end is None:
            pab = "tęsis ilgiau nei valandą"
        else:
            pab = f"baigsis ~{hhmm(now + end * 300)}"
        state = "Dabar virš namų krinta"
        attrs.update(emoji=emoji, minutes_iki=0, detales=f"{words} · {pab} · {judesys}".replace(" · judėjimas nenustatytas", ""))
    elif first is not None and first <= 12:
        mins = first * 5
        kind, src = precip_kind(now + mins * 60, temp)
        words, emoji = kind_words(kind, fc[first][1])
        state = f"Krituliai po ~{mins} min"
        attrs.update(emoji=emoji, minutes_iki=mins,
                     detales=f"{words} apie {hhmm(now + mins * 60)} · {judesys}".replace(" · judėjimas nenustatytas", ""))
    else:
        state = "Artimiausią valandą be kritulių"
        nr = radar.nearest_rain(z0, lat, thr)
        if nr and nr[0] < 85:
            det = f"artimiausi krituliai ~{round(nr[0])} km į {nr[1]}"
            if v and speed >= 3:
                det += f" · {judesys}"
        else:
            det = "aplink 85 km kritulių nėra"
        attrs.update(emoji="🌂", minutes_iki=None, detales=det)
    if now_wet or (first is not None and first <= 12):
        attrs.update(tipas=kind or "nežinomas", tipas_pagal=src)
    if nodata >= 6:
        attrs["detales"] += " · dalies radaro duomenų trūksta"
    attrs["atnaujinta"] = dt.datetime.fromtimestamp(now).isoformat(timespec="seconds")
    return {"state": state, "attrs": attrs, "now_wet": now_wet}


def maybe_notify(res, now):
    if not notify_on() or res["state"] == "unavailable":
        return
    a = res["attrs"]
    m = a.get("minutes_iki")
    if m is None or m <= 0 or m > int(OPT["pranesti_likus_min"]):
        return
    if now - STATE["last_notify"] < int(OPT["pranesimu_tarpas_min"]) * 60:
        return
    kind = a.get("tipas")
    if kind in KINDS and kind not in kinds_sel():
        if STATE.get("skipped_kind") != kind:
            log(f"Artėja {kind}, bet apie jį pranešti nepasirinkta – praleidžiama")
            STATE["skipped_kind"] = kind
        return
    STATE["skipped_kind"] = None
    title = f"{a.get('emoji', '🌧️')} Krituliai po ~{m} min"
    msg = a["detales"][:1].upper() + a["detales"][1:] + f". Radaras {a['radaras_laikas'][11:16]}."
    STATE["last_notify"] = now
    ok, errs = notify(title, msg)
    log(f"Pranešimas „{title}“ išsiųstas į {ok} tel.", "; ".join(errs))


def publish(res):
    if not SUPERVISOR_TOKEN:
        return
    ha("POST", f"/states/{ENTITY}", {"state": res["state"][:250], "attributes": res["attrs"]})


def run_once():
    now = time.time()
    try:
        res = compute(now)
        with LOCK:
            RUNTIME["result"] = res
            RUNTIME["error"] = ""
            RUNTIME["last_run"] = now
        publish(res)
        maybe_notify(res, now)
    except Exception as e:  # noqa
        RUNTIME["error"] = str(e)
        RUNTIME["last_run"] = now
        log("Klaida:", e)
        traceback.print_exc()


def loop():
    while True:
        run_once()
        WAKE.wait(150)  # kas 2,5 min. (naujas kadras atsiranda kas 5 min.)
        WAKE.clear()


# ------------------------------------------------------------------ HTTP (Ingress)

class Handler(BaseHTTPRequestHandler):
    server_version = "Krituliai/1.0"

    def log_message(self, fmt, *args):
        pass

    def send(self, code, body, ctype="application/json"):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode()
        elif isinstance(body, str):
            body = body.encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(body)

    def state(self):
        r = RUNTIME["result"] or {}
        return {"version": VERSION, "state": r.get("state"), "attrs": r.get("attrs", {}),
                "error": RUNTIME["error"], "last_run": RUNTIME["last_run"], "options": OPT,
                "frames": [ts_of(t) for t in sorted(RUNTIME["frames"])], "home": home(),
                "phones": RUNTIME["phones"], "targets": targets(), "names": RUNTIME.get("names", {}),
                "notify_on": bool(notify_on()), "kinds": kinds_sel(),
                "place": STATE.get("place"), "fc_err": RUNTIME["fc_err"], "phones_err": RUNTIME["phones_err"],
                "notify_log": STATE["notify_log"], "last_notify": STATE["last_notify"], "ha": bool(SUPERVISOR_TOKEN)}

    def do_GET(self):
        path = unquote(urlparse(self.path).path).lstrip("/")
        try:
            if path == "api/state":
                return self.send(200, self.state())
            if path == "api/preview.png":
                if not RUNTIME["preview"]:
                    return self.send(404, {"error": "Dar nėra"})
                return self.send(200, RUNTIME["preview"], "image/png")
            with open(os.path.join(STATIC_DIR, "index.html"), "rb") as f:
                return self.send(200, f.read(), "text/html; charset=utf-8")
        except (BrokenPipeError, ConnectionResetError):
            return

    def do_POST(self):
        path = unquote(urlparse(self.path).path).lstrip("/")
        try:
            if path == "api/refresh":
                run_once()
                return self.send(200, self.state())
            if path == "api/phones":
                n = min(int(self.headers.get("Content-Length") or 0), 20000)
                d = json.loads(self.rfile.read(n).decode("utf-8") or "{}") if n else {}
                if "selected" in d:
                    STATE["phones_sel"] = [str(x) for x in d["selected"] if str(x).startswith("mobile_app_")]
                if "kinds" in d:
                    STATE["kinds"] = [k for k in KINDS if k in d["kinds"]]
                if "notify_on" in d:
                    STATE["notify_on"] = bool(d["notify_on"])
                save()
                return self.send(200, self.state())
            if path == "api/test":
                phones()
                ok, errs = notify("🌧️ Krituliai po ~25 min",
                                  "Bandomasis pranešimas: taip atrodys įspėjimas apie artėjančius kritulius.")
                return self.send(200, {"ok": ok, "errors": errs, "state": self.state()})
            return self.send(404, {"error": "Nerasta"})
        except Exception as e:  # noqa
            return self.send(500, {"error": str(e)})


def main():
    log(f"Krituliai {VERSION} paleidžiami")
    phones()
    RUNTIME["names"] = phone_names()
    log("Telefonai pranešimams:", ", ".join(targets()) or "nėra", RUNTIME["phones_err"])
    threading.Thread(target=loop, daemon=True).start()
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()


if __name__ == "__main__":
    main()
