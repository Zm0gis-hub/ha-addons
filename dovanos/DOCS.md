# Dovanos – įdiegimo ir naudojimo instrukcija

Dovanų idėjos, progos ir išlaidos vienoje vietoje: Kalėdos, gimtadieniai, Velykos, Mamos ir Tėčio dienos, Joninės ir kitos progos. Programa veikia jūsų Home Assistant viduje. Visi duomenys **automatiškai patenka į Home Assistant atsargines kopijas** ir niekur kitur nesiunčiami.

---

## 1. Įdiegimas

Jei saugykla HA jau pridėta (pvz. diegiant kitą šios saugyklos programą), 1 žingsnį praleiskite.

1. HA: **Nustatymai → Programėlės (Priedai) → Parduotuvė → ⋮ (viršuje dešinėje) → Saugyklos** (Repositories). Įklijuokite saugyklos adresą (žr. README) ir spauskite **Pridėti**.
2. Perkraukite puslapį. Sąraše atsiras **Dovanos**. Atidarykite ir spauskite **Įdiegti**.
3. Įjunkite **Paleisti įjungus** ir **Rodyti šoniniame meniu**, spauskite **Paleisti**.
4. *(Nebūtina)* Skirtuke **Konfigūracija** įrašykite PIN, išsaugokite ir **Paleiskite iš naujo**. PIN reikalingas tik atskirai ikonėlei namų tinkle.

---

## 2. Kaip atidaryti

- **Kompiuteryje ar HA programėlėje:** šoniniame meniu **Dovanos**.
- **Atskira ikonėlė telefone (veikia visur):** Chrome atidarykite `https://<jūsų HA Cloud adresas>/hassio/ingress/xxxxxxxx_dovanos` (kelią matysite adreso juostoje, atidarę Dovanas per šoninį meniu), prisijunkite ir **⋮ → Pridėti prie pradžios ekrano**.
- **Atskira ikonėlė tik namų tinkle:** Chrome atidarykite `http://<HA IP>:8768`, įveskite PIN, tada **⋮ → Pridėti prie pradžios ekrano**.

Prievadai: Receptai 8765, Rodukas 8766, Ūkis 8767, Dovanos 8768.

Sąsaja viena: kompiuteryje meniu kairėje ir kortelės keliais stulpeliais, telefone meniu apačioje ir kortelės viena po kitos.

---

## 3. Kaip naudotis

Apačioje keturios skiltys (kompiuteryje – meniu kairėje):

| Skiltis | Kas ten |
|---|---|
| **Šventės** | Viršuje – artimiausia šventė ir kiek gavėjų jau turi dovaną. Žemiau – visos artėjančios progos (gimtadieniai ir įjungtos šventės). Paspaudus – atidaroma proga. Apačioje – **Reikia nupirkti** ir **Visos progos** (ir praėjusių metų). |
| **Idėjos** | Visos laukiančios idėjos. Viršuje – paieška ir filtrai (pvz. tik Kalėdoms ar tik vienam žmogui). Be filtro idėjos sugrupuotos pagal tai, kada tiktų. Žalia eilutė ↺ rodo, kur ir kam tokia dovana jau panaudota. Mygtukas su lapu viršuje – įklijuoti daug idėjų iš karto. |
| **Žmonės** | Grupės ir žmonės su gimtadieniais. Žmogaus lange – jo idėjos, dydžiai ir pomėgiai, dovanos per progas ir gautos dovanos. |
| **Metai** | Kaip Excel lapas: pasirinktų metų Kalėdos (kortelė kiekvienam gavėjui + Extra), Gimtadieniai ir Šventinės dienos – visos dovanos su varnelėmis. |

Viršuje dešinėje: **paieška** („Ar jau dovanojom?“) ir **⋮ meniu** – Visos progos, Reikia nupirkti, Statistika, Nustatymai. Nustatymuose → **Išvaizda** galima pasirinkti šviesią ar tamsią temą (kiekviename įrenginyje atskirai).

**Progos langas** – kiekvienas gavėjas su savo dovanomis.
- **Apskritimas** prie dovanos – pažymėtas reiškia „nupirkta“. Paspaudus dar kartą žymė nuimama. „Įteikta“ – atidarius dovaną.
- **+ Pridėti dovaną** – atsidaro dovanos langas, gavėjas ir proga jau pažymėti. **💡 Iš idėjų** toje pačioje eilutėje – pasirinkti iš laukiančių idėjų.
- Viršuje filtras **Visi / Nupirkti / Be dovanos** – greitai matyti, ko dar trūksta.
- **+ Pridėti žmogų ar grupę** – apačioje; **✕** prie vardo – pašalinti iš šios progos (gimtadienio žmogaus pašalinti negalima).
- **Pieštukas** viršuje – biudžetas, pastabos, trynimas.
- Kuriant naujų metų Kalėdas (ar kitą šventę), gavėjai nukopijuojami iš praėjusių metų.

**+ Idėja** (apačioje dešinėje) – nauja idėja: **Pavadinimas**, **Kam?** (nebūtina; rodomi dažniausi, kiti – **Kiti…**; galima pažymėti kelis) ir **Kada tiktų?** (pvz. tik Kalėdoms, be metų) ir **Kategorija** (Maistas, Kosmetika, Kuponas… – galima kelias arba nė vienos, tada rodomas „-“). Galima įklijuoti ir parduotuvės nuorodą – pavadinimas, kaina ir nuotrauka užsipildo patys (jei parduotuvė leidžia). **Sąrašas** – daug idėjų iš karto. Žmonių skiltyje tas pats mygtukas yra **+ Žmogus**.

Paspaudus idėją – ją galima pataisyti, pakeisti gavėjus, o **→ Proga** – pridėti prie konkrečios progos (tada pasirenkami ir metai).

**Kompiuteryje** (plačiame ekrane) progos langas rodomas kaip lentelė: kiekvienas žmogus – atskiras stulpelis. Dovaną įrašykite stulpelio apačioje (pvz. „Knyga 15“) ir spauskite **Enter**. Dešinėje – idėjų sąrašas su paieška: idėją nutempkite pele į žmogaus stulpelį. Kairėje, skiltyje **Artėja**, – artimiausios progos, paspaudus atsidaro iš karto.

**Žmogaus profilis** – žmogaus lange **pieštukas**: dydžiai (drabužiai, avalynė, žiedas), ką mėgsta, ko nedovanoti, ką jau turi, spalva.

**Priminimai telefone** – **⋮ → Nustatymai → Priminimai telefone**: pažymėkite telefoną, kiek dienų prieš (pvz. 14 d. ir 3 d.) ir kuriuo metu. Spauskite **Išbandyti pranešimą**. Priedas turi būti rodomas šoniniame meniu, kad paspaudus pranešimą atsidarytų Dovanos.

**Spalvos** – žmogaus lange **pieštukas → Spalva** (pvz. vienos pusės giminei mėlyna, kitos – rožinė). Spalva matoma vardo raidžių apskritime ir taške prie vardo. Būsimos datos rodomos žaliai.

**Žmonės ir grupės.** Kiekvienas žmogus įrašomas atskirai su gimimo data (`1990-01-15`, arba `01-15`, jei metų nežinote). **Grupė** (**+ Nauja grupė**, pvz. „A tėvai“) jungia kelis žmones – jai dovanojama kartu, pvz. per Kalėdas, o gimtadieniai lieka kiekvieno atskirai. Amžius rodomas „(37 m.)“, jubiliejai paryškinti. Žmogaus ar grupės, kuriems nebedovanojate, netrinkite – žmogaus lange spauskite **dėžutę** (archyvuoti): sąrašuose nebus rodomi, istorija liks. Grąžinti – Žmonių skilties apačioje **Archyvas → Grąžinti**.

---|---|
| ⏳ **Artėja** | Artimiausios progos (gimtadieniai ir įjungtos šventės). Matyti, kam jau nupirkta (✓), kam tik idėjos (💡), kam dar nieko (·). Paspaudus – atidaroma proga. |
| 🎁 **Progos** | Visos progos pagal metus su sumomis. **＋ Nauja proga** – bet kuri proga, pvz. krikštynos. |
| 💡 **Idėjos** | Laukiančios idėjos, sugrupuotos pagal tai, kuriai progai tinka (dauguma – „Bet kuriai progai“). Žalia eilutė ↺ rodo, kur ir kam tokia dovana jau panaudota. Paspaudus idėją – kam ją skirti, kuriai progai tinka, visas panaudojimo sąrašas; **→ Proga** – priskirti konkrečiai progai (tada pasirenkami ir metai). **📋 Įklijuoti sąrašą** – daug idėjų iš karto (kiekviena eilutė – idėja). |
| 👥 **Žmonės** | Artimieji, jų gimtadieniai ir pastabos. Žmogaus lange – idėjos ir visa dovanų istorija per metus. |
| 🛒 **Pirkiniai** | Kas dar nenupirkta artėjančioms progoms, pagal parduotuves (kompiuteryje – meniu, telefone – kortelė „Reikia nupirkti“ skiltyje Artėja). |
| 📊 **Statistika** | Išlaidos per metus, pagal progą, žmogų ir parduotuvę; vidutinė dovana, biudžetas ir išleista, gautos dovanos. |
| 🔍 **Paieška** | „Ar jau dovanojom?“ – ieško per visas dovanas, parduotuves ir žmones. |

**Progos langas** – kaip lentelėje: kiekvienam gavėjui kortelė su dovanomis ir suma.
- **＋ Dovana** – atsidaro įprastas dovanos langas, kuriame gavėjas ir proga jau pažymėti: įrašote, kas, (nebūtina) kaina, parduotuvė, ir **Išsaugoti**.
- **💡 Iš idėjų** – parodo šio žmogaus laukiančias idėjas (ir „nežinia kam“). Paspaudus idėja priskiriama šiai progai. Skaičius ant mygtuko – kiek idėjų laukia būtent šiam žmogui.
- **Būsena** – paspauskite ženkliuką kairėje: 💡 Idėja → ✓ Nupirkta → 🎁 Įteikta (ties „Įteikta“ sustoja). Grąžinimas atgal – dovanos lange. Sumoje skaičiuojama viskas, kas nebe „Reikia nupirkti“.
- **📥 Gauta šia proga** – kas ir nuo ko gauta.
- Paspaudus dovaną – visi laukai: kam, proga, kaina, parduotuvė, nuoroda, pastaba.
- **＋ Gavėjas** (virš kortelių) – pridėti žmogų ar grupę (naujai – pažymėkite „Tai grupė“). ✕ kortelėje – pašalinti (gimtadienio žmogaus pašalinti negalima). Dovanos be konkretaus gavėjo rodomos kortelėje **Kiti**.
- **⋯** viršuje – biudžetas, pastabos, trynimas.
- Kuriant naujų metų Kalėdas (ar kitą šventę), gavėjai nukopijuojami iš praėjusių metų.

**＋ Idėja** (apačioje dešinėje, matomas visur) – vienintelė vieta naujai idėjai. Galima įklijuoti ir parduotuvės nuorodą – pavadinimas, kaina ir nuotrauka užsipildo patys (jei parduotuvė leidžia). **📋 Sąrašas** – daug idėjų iš karto. Greitas įrašymas: parašote idėją, pasirenkate kam (nebūtina, galima pažymėti ir kelis – kiekvienam bus atskira idėja) ir, jei reikia, **Tinka progai** (pvz. tik Kalėdoms – be metų, idėja laukia tol, kol ją panaudosite), **Įrašyti**. Vienoda idėja keliems rodoma viena eilute su visais vardais; priskiriant progai pasirenkate, kuriems – kitiems ji lieka laukti. Patogiausia telefone, kai kas nors šauna į galvą.

**Žmogaus profilis** – žmogaus lange **✏️**: dydžiai (drabužiai, avalynė, žiedas), ką mėgsta, ko nedovanoti, ką jau turi.

**Priminimai telefone** – **⚙️ Nustatymai → 🔔 Priminimai telefone**: pažymėkite telefoną, kiek dienų prieš (pvz. 14 d. ir 3 d.) ir kuriuo metu. Spauskite **📨 Išbandyti pranešimą**. Priedas turi būti rodomas šoniniame meniu, kad paspaudus pranešimą atsidarytų Dovanos.

**Spalvos** – žmogus ar grupė visur rodomi užpildytu ženkliuku, proga – violetiniu rėmeliu. Žmogaus lange **✏️ → Spalva** (pvz. vienos pusės giminei mėlyna, kitos – rožinė). Spalvotas rėmelis matomas progų, žmonių ir idėjų kortelėse. Būsimos datos rodomos žaliai, praėjusios – blankiai.

**Žmonės ir grupės.** Kiekvienas žmogus įrašomas atskirai su gimimo data (`1990-01-15`, arba `01-15`, jei metų nežinote). **Grupė** (**＋ Grupė**, pvz. „A tėvai“) jungia kelis žmones – jai dovanojama kartu, pvz. per Kalėdas, o gimtadieniai lieka kiekvieno atskirai. Žmogaus lange matomos ir jo grupių dovanos. Amžius rodomas datos gale „(37 m.)“, jubiliejai paryškinti. Žmogaus ar grupės, kuriems nebedovanojate, netrinkite – žmogaus lange spauskite **🗄** (archyvuoti): sąrašuose nebus rodomi, istorija liks. Grąžinti – Žmonių skilties apačioje **🗄 Archyvas → Išarchyvuoti**.

---

## 4. Importas iš Google Sheets ar Excel

1. Google Sheets: **Failas → Atsisiųsti → Microsoft Excel (.xlsx)**. Viename faile bus visi lapai. *(Tinka ir **.csv**, bet tada atsisiunčiamas tik atidarytas lapas.)*
2. Dovanose: **⚙️ Nustatymai → Pasirinkti .xlsx ar .csv failą**.
3. Atsiras peržiūra: kokios progos, kiek dovanų, kokie gavėjai. Nuimkite varneles nuo to, ko nereikia, ir spauskite **Importuoti**.

Programa atpažįsta tokį išdėstymą: skyriaus eilutė („Kalėdos“, „Gimtadieniai“, „Šventinės dienos“ ir metai), po jos – gavėjų (ar švenčių) pavadinimai, po jais – dovanos su varnele ir kaina. Gimtadienių antraštėse data `MM-DD` tampa žmogaus gimtadieniu. Pažymėtos varnele dovanos tampa „Įteikta“ (būsimoms progoms – „Nupirkta“), nepažymėtos ir prasidedančios „Gal …“ – idėjomis.

Importas tik papildo – to paties failo nekelkite du kartus (peržiūroje jau esančios progos pažymėtos „jau yra“). Jei tas pats žmogus lentelėje užrašytas skirtingai (pvz. „Tomui“ ir „Tomo“), atsiras du žmonės. **Žmonės → 🔗 Sujungti**: programa parodys panašių vardų poras – pasirinkite, kuris vardas lieka (arba įrašykite naują, pvz. „Sesė“), ir spauskite **Sujungti**. Jei pora iš tikrųjų skirtingi žmonės – **Skirtingi**.

---

## 5. Importas iš JSON

Pvz. kai Claude paruošia idėjų sąrašą: **⚙️ → Importuoti JSON**.

```json
{
  "people": [{"name": "Jonas", "birthday": "03-15", "notes": "Mėgsta kavą"}],
  "ideas": [{"title": "Termosas", "person": "Jonas", "price": 25, "shop": "Parduotuvė"}],
  "occasions": [
    {"kind": "christmas", "year": 2026, "recipients": ["Jonas"],
     "gifts": [{"title": "Kava", "person": "Jonas", "price": 8.99, "status": "bought"}]}
  ]
}
```

`kind`: `christmas`, `birthday` (su `"person"`), `easter`, `mother`, `father`, `midsummer`, `valentine`, `other` (su `"title"` ir `"date"`). `status`: `idea`, `bought`, `given`.

---

## 6. Atsarginė kopija ir atnaujinimas

**⋮ → Nustatymai → Atsisiųsti kopiją** – visi duomenys viename faile; **Atkurti iš kopijos** – grąžina juos (dabartiniai pakeičiami).

Kai išleidžiama nauja versija, HA parodo **Yra atnaujinimas** – spauskite **Atnaujinti**. Duomenys nedingsta.
