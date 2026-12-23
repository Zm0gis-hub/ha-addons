# Pakeitimai

## 1.3.0
- 🌓 **Spalvų tema**: Krituliai → Išvaizda (žemiau Nustatymų) – Automatiškai (kaip telefone / kompiuteryje), ☀️ Šviesi arba 🌙 Tamsi. Įsimenama atskirai kiekviename įrenginyje.

## 1.2.0
- 🌧️❄️ **Apie kokius kritulius pranešti – pasirenkama**: Krituliai → „Pranešimai“ → varnelės Lietus / Šlapdriba / Sniegas. Pvz. palikite tik lietų, ir apie sniegą pranešimų nebebus.
- Kritulių tipas dabar nustatomas pagal meteo.lt prognozę artimiausiai vietovei (lietus, šlapdriba, sniegas), o aiškiais atvejais – pagal temperatūrą. Jutiklis turi naują požymį `tipas`.

## 1.1.0
- 📱 **Į kuriuos telefonus siųsti – pasirenkama pačiame priede**: atidarykite Krituliai → „Pranešimai“ ir uždėkite ar nuimkite varneles. Ten pat pranešimus galima išjungti visai.
- Svarbi pataisa: namų vieta radaro vaizde buvo skaičiuojama ~33 km per toli į šiaurę (meteo.lt vaizdas yra Mercator projekcijos). Dabar tikrinama tikroji namų vieta, todėl nebeateis pavėluoti pranešimai „po 25 min“, kai jau sninga.

## 1.0.2
- Radaro vaizdas aplink namus rodomas ir tada, kai virš namų duomenų nėra (matosi, kur radaras neveikia).

## 1.0.1
- Kai virš namų nėra radaro duomenų (meteo.lt radaras neveikia ar taisomas), jutiklis tampa „nepasiekiamas“ ir orų kortelė rodo įprastą prognozę, o ne klaidingą „be kritulių“.

## 1.0.0
- Pirmoji versija: meteo.lt radaras kas 5 min., kritulių judėjimo kryptis ir greitis, prognozė 60 min. namams, jutiklis `sensor.krituliai`, pranešimas į telefonus likus ≤ 30 min. (ne dažniau kaip kartą per valandą).
