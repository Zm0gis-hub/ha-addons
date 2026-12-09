# Krituliai – instrukcija

Krituliai kas kelias minutes paima **meteo.lt radaro** vaizdą, apskaičiuoja, kur ir kaip greitai slenka krituliai, ir pasako, ar per artimiausią valandą jie pasieks jūsų namus. Rezultatas rodomas HA jutiklyje `sensor.krituliai` (jį jau moka rodyti orų kortelė), o kai krituliai artėja – ateina pranešimas į telefonus.

## 1. Įdiegimas

1. HA: **Nustatymai → Programėlės (Priedai) → Parduotuvė**. Saugykla jau pridėta. Jei Kritulių nematote – **⋮ → Ieškoti atnaujinimų** ir perkraukite puslapį.
2. Atidarykite **Krituliai** → **Įdiegti** (pirmas diegimas ant Raspberry Pi trunka kelias minutes).
3. Įjunkite **Paleisti įjungus**, **Sargas (Watchdog)** ir **Rodyti šoniniame meniu**, spauskite **Paleisti**.
4. Atidarykite **Krituliai** šoniniame meniu ir spauskite **🔔 Siųsti bandomąjį pranešimą**.

## 2. Ką rodo jutiklis `sensor.krituliai`

- Būsena: „Dabar virš namų krinta“, „Krituliai po ~25 min“ arba „Artimiausią valandą be kritulių“.
- Atributai: `emoji`, `detales` (pvz. „silpnas sniegas · baigsis ~20:35 · slenka į PV, 19 km/h“), `juosta` (12 reikšmių 0–1 kas 5 min. nuo dabar), `minutes_iki`, `radaras_laikas`, `greitis_kmh`, `kryptis`.
- Kai meteo.lt radarų duomenų nėra (remontas, gedimas), būsena – `unavailable`, o orų kortelė rodo įprastą prognozę.

## 3. Nustatymai (skirtukas „Konfigūracija“)

| Nustatymas | Iš anksto | Kas tai |
|---|---|---|
| Spindulys aplink namus | 2 km | Kiek toli nuo namų krituliai laikomi „virš namų“ |
| Jautrumas | 7 dBZ | 7 – skaičiuoja ir labai silpnus (žiemą sniegas), 12–18 – tik aiškius |
| Pranešimai | įjungti | Pranešimas į telefonus |
| Pranešti likus | 30 min | Kada pranešti |
| Ne dažniau kaip | 60 min | Kad nepranešinėtų kas kelias minutes |
| Telefonai | visi | Tuščia – visi telefonai su HA programėle (laikrodžiai gauna per telefoną) |
| Temperatūros jutiklis | Meteo.lt Salos | Pagal jį rašoma lietus, šlapdriba ar sniegas |
| Paspaudus atidaryti | /namai-skydelis/orai-bandymas | Kuris skydelis atsidaro paspaudus pranešimą |

## 4. Tikslumo ribos

- Patikima maždaug **1 valandai** į priekį.
- Numatomi tik **jau esantys** krituliai, kurie slenka link namų. Vietoje atsirandančių (pvz. vasaros liūčių) radaras iš anksto neparodo.
- Žiemą **silpnas sniegas** radare gali nesimatyti arba atrodyti silpnesnis.
- meteo.lt kadrai vėluoja apie 15 min. Tai įskaičiuota: laikas skaičiuojamas nuo dabar.
