# Namų programos Home Assistant

Paprastos lietuviškos programos (priedai), veikiančios Home Assistant viduje. Duomenys lieka jūsų HA ir patenka į jo atsargines kopijas.

| Programa | Kas tai |
|---|---|
| 🍴 **Receptai** | Receptai, savaitės meniu ir bendras pirkinių sąrašas |
| 🐶 **Rodukas** | Augintinio priežiūra: maistas, svoris, skiepai, vizitai, dokumentai, procedūros, priminimai |
| 🏡 **Ūkis** | Namų užduotys kaip paprasta Asana: sekcijos, datos, pasikartojimai, HA kortelė ir kalendorius |
| 🎁 **Dovanos** | Dovanų idėjos, progos (Kalėdos, gimtadieniai, šventės), gavėjai, išlaidos ir istorija |
| 🎮 **Sekiklis** | Seka, kada prekė atsiras parduotuvėse (Gameroom, Senukai…), ir iškart praneša į visus telefonus |
| 💧 **Sveikata** | Galvos skausmų (migrenos) dienoraštis su ataskaita gydytojui ir išgerto vandens sekimas; kiekvienam savo profilis |
| 🌧️ **Krituliai** | Ar per artimiausią valandą lis ar snigs namuose (pagal meteo.lt radarą), jutiklis orų kortelei ir pranešimas į telefonus |

## Įdiegimas

1. Home Assistant: **Nustatymai → Programėlės (Priedai) → Parduotuvė → ⋮ → Saugyklos**.
2. Įklijuokite šios saugyklos adresą ir spauskite **Pridėti**:
   `https://github.com/Zm0gis-hub/ha-addons`
3. Perkraukite puslapį, pasirinkite norimą programą ir spauskite **Įdiegti**.

Aplanke `laikrodis/` yra Wear OS laikrodžio programėlė **Pirkiniai** (pirkinių sąrašas iš Receptų). Paruoštas failas: [pirkiniai-laikrodis.apk](https://github.com/Zm0gis-hub/ha-addons/releases/download/laikrodis/pirkiniai-laikrodis.apk), diegimas aprašytas Receptų dokumentacijoje.

Aplanke `laikrodis-sveikata/` – Wear OS programėlė ir ciferblatas **Sveikata** (vandens „+“, galvos skausmo žymėjimas). Diegimas aprašytas Sveikatos dokumentacijoje.

Išsamios instrukcijos – kiekvienos programos skirtuke **Dokumentacija**.

Veikia su Raspberry Pi (aarch64, armv7) ir kompiuteriais (amd64). Programos naudoja tik standartinę Python biblioteką (Krituliai – dar numpy ir Pillow radaro vaizdui apdoroti).
