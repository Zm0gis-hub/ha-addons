# Pakeitimai

## 1.9.2
- 🖥️ Kompiuteryje sąrašas nebeištemptas iki pat dešinio krašto (iki ~1100 px, prasideda kairėje). Atidarius užduotį – kaip ir buvo, užduotis dešinėje.
- Užduočių sąrašas kompaktiškesnis (mažesni tarpai tarp eilučių).
- Kompiuteryje terminas („Vėluoja 32 d.“, data, 🔔, 🔁, žymos, 📎 ir kt.) rodomas atskirame stulpelyje dešinėje; pavadinimas ir aprašymas į tą vietą nebeužeina. Telefone – kaip anksčiau.

## 1.9.1
- 🖍️ Redagavimo juosta pataisyta: **žymeklis** ir **kodas** dabar įjungiami ir išjungiami teisingai (ir pažymėjus dalį teksto), nebelieka dvigubų žymų. Jei niekas nepažymėta – žymeklį nuima ten, kur stovi žymeklis.
- Sąrašai, antraštės ir „Išvalyti formatavimą“ nebesugadina teksto struktūros; nebeatsiranda balto fono intarpų (tamsioje temoje).
- 🏦 Pridavimo data: pagrindinė – konkreti data, o dienos skliausteliuose, pvz. „2027 m. kovo 15 d. (liko 82 d.)“ (Namas, juosta sąrašo viršuje ir HA kortelės šablonas).

## 1.9.0
- 📝 **Aprašymo redagavimo juosta** (kaip įprasta kitose programose): ＋ Įterpti, atšaukti / grąžinti, teksto stilius (Įprastas tekstas, Antraštė, Paantraštė, Citata, Kodo blokas), **paryškinti**, *pasvirasis*, perbraukti, pabraukti, nuoroda, žymeklis, kodas, sąrašas, ⋯ (numeruotas sąrašas, atitraukimas, linija, išvalyti formatavimą). Veikia Ctrl+B / I / U / K. Seni aprašymai lieka kaip buvo.
- 🖥️ **Platus ekranas (kompiuteris)**: vaizdas per visą plotį. Atidaryta užduotis rodoma dešinėje pusėje, o sąrašas lieka kairėje (pažymėta užduotis paryškinta). Uždaroma ✕ arba Esc. Telefone – kaip anksčiau.
- 📋 **Nuotraukų įklijavimas**: nukopijuota nuotrauka ar ekrano iškarpa (Ctrl+V / „Įklijuoti“) užduotyje iškart pridedama prie **Failai ir nuotraukos**. Kompiuteryje failus galima ir nutempti pele ant užduoties.
- 🎨 **Spalvų tema**: ⚙️ Nustatymai → Išvaizda (Automatiškai / Šviesi / Tamsi), įsimenama kiekviename įrenginyje atskirai.

## 1.8.3
- 🏠 Skirtukas **Namas** kompaktiškesnis: pridavimo data, „liko X d.“, bendra juosta ir 4 skaitikliai (Būtini darbai / Būtini pirkiniai / Kiti darbai / Kiti pirkiniai) dabar vienoje mažoje kortelėje – 4 skaitikliai vienoje eilutėje.
- Mažesni filtro mygtukai (Visi / Darbai / Pirkiniai, patalpos) ir tarpai, todėl sąrašas matomas iškart.

## 1.8.2
- Iššokantys langai telefone: kol langas atidarytas, fono sąrašas nebejuda tempiant pirštu.
- Telefono mygtukas „Atgal“ dabar uždaro atidarytą langą, o ne išeina iš priedo.

## 1.8.1
- Nuotraukų pridėjimas telefone (HA programėlėje): renkama po vieną (kelių iš karto programėlė neperduoda), mygtuką galima spausti kelis kartus.
- Gręžinio skaitiklių nuotraukos vėl prisideda; pasirinktos rodomos su mažu paveikslėliu ir ✕.

## 1.8.0
- 🏠 Naujas skirtukas **Namas** – namo pabaigimo skiltis (kaip Gręžinys). Darbai ir pirkiniai skirstomi į **❗ Būtina pridavimui** ir **🛋️ Kita (nebūtina)**.
- Viena bendra pridavimo (bankui) data: „liko X d.“ ir įspėjimas, jei būtinų darbų tempas nespėja iki datos.
- Didelė progreso juosta būtiniems darbams (sub-užduotys skaičiuojamos dalimis), atskiros juostos kitiems darbams ir pirkiniams. Pridavimo juosta rodoma ir Užduočių bei Artimiausių viršuje.
- Patalpos su filtru ir progresu pagal patalpą; patalpų sąrašą galima keisti (⚙️ skirtuke Namas).
- Biudžetas: planuota ir faktinė kaina kiekvienai užduočiai, sumos atskirai Būtina / Kita.
- Užduotis su data matoma Artimiausiuose ir HA kalendoriuje, pridavimo data – taip pat HA kalendoriuje.
- Esamą užduotį perkelsite atidarę ją → **Sekcija** → **🏠 Namo pabaigimas** (paklausia, ar būtina).
- HA jutiklis `sensor.ukis_pridavimas` ir paruošta kortelė pagrindiniam langui.
- 📅 Termino langas kompaktiškesnis: kalendorius mažesnis, greiti mygtukai vienoje eilutėje, „Atlikta“ visada matomas apačioje.

## 1.7.2
- ⚙️ Nustatymuose naujas laukas **Užduoties laikas** (iš karto 09:00): toks laikas nustatomas, kai užduoties termino lange išjungiate „Visa diena“. Pabaiga – valanda vėliau.

## 1.7.1
- Užduoties lange, kai nėra datos, „Terminas“ kortelė nebeiškraipyta.
- Kortelės sukeistos: „Sekcija“ kairėje, „Terminas“ dešinėje. Nuo „Sekcijos“ nuimtas 📁 – lieka tik pačios sekcijos ženkliukas.

## 1.7.0
- Užduoties langas pertvarkytas kaip Asana: po pavadinimu viena eilė „📅 Terminas“ ir „📁 Sekcija“, po ja trumpai kartojimas ir priminimai, žymos – mažais ženkliukais. Aprašymas matomas iš karto, be slinkimo.
- Paspaudus „Terminas“ atsidaro atskiras langas: greiti mygtukai (Šiandien, Rytoj, Šeštadienį, Kitą pirmadienį, Po savaitės), mėnesio kalendorius, laikas / visa diena, kartojimas ir priminimai. Pakeitimai išsaugomi paspaudus „Atlikta“, „Atšaukti“ – nieko nekeičia.
- Žymos renkamos atskirame lange (paspaudus žymų eilutę).
- Kartojamos užduoties istorija perkelta į lango apačią.
- Visi iššokantys langai dabar vienodi visuose prieduose: šiek tiek kitokio atspalvio nei puslapis, su plonu kontūru ir šešėliu, o fonas už jų labiau pritemdytas – iškart matosi, kad atsidarė naujas langas.
- Languose su „Ištrinti“ ir „Išsaugoti“ abu mygtukai dabar apačioje vienoje eilėje: kairėje „Ištrinti“, dešinėje „Išsaugoti“.

## 1.6.1
- Paspaudus pranešimą telefone atsidaro priedas HA programėlėje (anksčiau rodė „Nepavyksta prisijungti prie Home Assistant“). Pranešimas veda į priedo meniu punktą šoninėje juostoje, todėl jame turi būti įjungta „Rodyti šoninėje juostoje“.

## 1.6.0
- Priminimai telefone: aiškus pasirinkimas „Tą pačią dieną / Dieną prieš / 2–6 d. prieš / Savaitę prieš“ + valanda (pvz. šiukšlėms – dieną prieš 19:00). Užduotims su laiku – nuo pradžios iki savaitės prieš. Po kiekvienu priminimu parašyta, kada tiksliai jis ateis.
- Pakeitus užduoties pavadinimą ar aprašymą ir grįžus atgal, sąrašas atsinaujina iš karto.
- Gręžinys → ⚙️ → Dalinimas: nauja data „Kaimynas naudoja nuo“. Iki jos visos išlaidos ir siurblio elektra tenka tik jums, dalis pagal m³ skaičiuojama tik nuo tos datos.

## 1.5.1
- Prie sub-užduočių skaičiaus (pvz. 5/5) nebėra varnelės ☑.
- Viršuje šalia ⚙️ nebėra tvarkos keitimo mygtuko ↕️ (tvarka keičiama tempiant ilgu paspaudimu).

## 1.5.0
- Užduotims su sub-užduotimis apačioje rodoma plona progreso juosta: pildosi pagal atliktų sub-užduočių dalį, šalia mažas procentas. Užduotims be sub-užduočių juostos nėra.

## 1.4.2
- Tempiant eilutę prie ekrano krašto sąrašas slenka lėtai ir tolygiai: kuo arčiau krašto, tuo greičiau, bet ne žaibiškai.
- Sąrašas slenka ir laikant pirštą vietoje, o tempiama eilutė visą laiką lieka po pirštu.

## 1.4.1
- Įvedant tekstą klaviatūra nebeuždengia laukelio: puslapis ar apatinis langas pats paslenka, apatinė juosta rašant paslepiama.

## 1.4.0
- Naujas skirtukas „💧 Gręžinys“: skaitiklių nurašymai (vanduo m³, siurblio elektra kWh) su nuotraukomis, sunaudojimas tarp nurašymų, siurblio elektros kaina.
- Išlaidų žurnalas (druska, aptarnavimas, remontas, dalys, kita) ir metinė suvestinė su kaimynu: elektra dalinama pagal m³, kitos išlaidos – pagal pasirinkimą (pagal m³ arba per pusę). Tekstas žinutei ir žyma „Atsiskaityta“.
- Skaitiklius galima pridėti (pvz. laistymo), priskirti savininkui ir išjungti; sutarta kaina išsaugoma kiekvienam nurašymui.
- Sukuriama sekcija „Gręžinys“ su darbais; pažymėjus „Supilti druską ir nurašyti skaitiklius“ atsidaro rodmenų įvedimas, „Nupirkti druskos“ – išlaidos įvedimas.
- Kartojimas „pirmą mėnesio šeštadienį“ (ar kitą savaitės dieną) – kas N mėnesių.

## 1.3.6
- Tvarkos keitimas mygtukais: viršuje ↕️ – prie užduočių atsiranda ▲ ▼ (iš sekcijos krašto užduotis pereina į kaimyninę sekciją). Veikia ir HA programėlėje, kur tempimas pirštu neveikia.
- Sub-užduotims – mygtukas „↕️ Tvarka“.
- Pašalintas tempimo testas ir rankenėlės ⠿ (naršyklėje tempimas ilgu paspaudimu lieka).

## 1.3.5
- ⚙️ apačioje – „🧪 Tempimo testas“ (diagnostika, kodėl HA programėlėje neveikia tempimas).

## 1.3.4
- Užduočių ir sub-užduočių eilutėse – rankenėlė ⠿: palietus tempimas prasideda iš karto (veikia HA programėlėje telefone). Ilgas paspaudimas taip pat lieka.

## 1.3.3
- Sąraše vietoj 📝 ženkliuko rodoma aprašymo pradžia (viena blankesnė eilutė).

## 1.3.2
- Sekcijos ir žymos lange emoji ir pavadinimas vienoje eilutėje; emoji renkamas iš telefono klaviatūros, siūlomų ženkliukų sąrašas pašalintas.

## 1.3.1
- Sekcijų ir žymų ženkliukui galima įrašyti bet kurį emoji iš telefono klaviatūros (taip pat vėliavas ir kitus sudėtinius).

## 1.3.0
- Užduotis gali turėti laiką „nuo–iki“ arba būti visos dienos (kaip Google kalendoriuje).
- Kiekviena užduotis turi savus priminimus (kelis): pvz. 30 min. prieš, 1 d. prieš 20:00, 1 sav. prieš. Bendri vakaro / ryto laikai pašalinti.
- Laikas rodomas sąraše, „Artimiausi“, HA kortelėje ir HA kalendoriuje.

## 1.2.0
- Priminimai telefone per Home Assistant programėlę: vakare prieš ir / ar ryte tą dieną, pavėluotos – kas rytą.
- Pranešime mygtukai „✓ Atlikta“ ir „Rytoj“ (atidėti dienai).
- Galima pasirinkti kelis telefonus ir išjungti priminimus konkrečiai užduočiai.

## 1.1.1
- Paruošta diegti iš GitHub saugyklos; HA kalendoriaus adresas nustatomas automatiškai.
- Instrukcija atnaujinta (Home Assistant Cloud vietoj Tailscale).

## 1.1.0
- Pasikartojančios užduotys: „Pagal kalendorių“ (pvz. šiukšlės kas 2 sav.) arba „Nuo atlikimo“ (pvz. filtrai kas 3 mėn.). Pažymėjus atlikta, užduotis lieka ir persikelia į kitą datą.
- Vieną kartą galima perkelti, o grafikas lieka nepakeistas, arba perkelti visą grafiką. Yra mygtukas „Praleisti šį kartą“ ir atlikimų istorija.
- Home Assistant jutiklis `sensor.ukis_artimiausi` ir paruošta kortelė pagrindiniam langui (⚙️ → Home Assistant).
- Kalendoriaus adresas, kurį galima prijungti prie HA kalendoriaus (integracija „Remote calendar“).

## 1.0.0
- Pirmoji versija: sekcijos ir užduotys (kurti, redaguoti, trinti, tempti ilgu paspaudimu – taip pat į kitą sekciją), greitas pridėjimas viršuje.
- Užduoties langas: aprašymas, data su greitais mygtukais, žymos, sub-užduotys, nuotraukos ir failai, komentarai su data.
- Atliktos užduotys lieka perbrauktos (nustatoma kiek laiko), vėliau pasiekiamos sekcijos apačioje.
- Rodinys „Artimiausi“: pavėluota (raudonai), šiandien, rytoj, šią ir kitą savaitę. Užduotys be datos čia nerodomos.
- Žymos / vietos ir paieška.
- Atsarginė kopija, atkūrimas ir importas iš .json.
