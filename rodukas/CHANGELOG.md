# Pakeitimai

## 1.6.0
- 🌓 **Spalvų tema**: ⚙️ Nustatymai → Išvaizda – Automatiškai (kaip telefone / kompiuteryje), ☀️ Šviesi arba 🌙 Tamsi. Įsimenama atskirai kiekviename įrenginyje.

## 1.5.2
- Iššokantys langai telefone: kol langas atidarytas, fono sąrašas nebejuda tempiant pirštu.
- Telefono mygtukas „Atgal“ dabar uždaro atidarytą langą, o ne išeina iš priedo.

## 1.5.1
- Nuotraukų pridėjimas telefone (HA programėlėje) vėl veikia: skanukai, vaistinėlė, sveikatos įrašai, dokumentai, profilio nuotrauka.
- Nuotraukos renkamos po vieną, bet mygtuką galima spausti kelis kartus – pasirinktos rodomos su mažu paveikslėliu ir ✕ pašalinimui.
- Renkant nuotrauką ekranas nebeperpiešiamas, todėl pasirinkimas nedingsta.

## 1.5.0
- Maistas: „Nustatyti maitinimą“ ir „Keisti kiekį ar maistą“ dabar paprasta forma – gramai įvedami ranka. Skaičiuoklė lieka atskira pagalbinė funkcija (🧮 viršuje arba mygtukas formoje); jos rezultatą galima perkelti mygtuku „Naudoti kaip maitinimą“.
- Nauja skiltis „Skanukai“: pavadinimas, nuotrauka, aprašymas – be jokio dozavimo, tiesiog žinoti, ką duodam. Anksčiau įvesti „Skanėstas“ tipo maistai rodomi čia.

## 1.4.2
- Visi iššokantys langai dabar vienodi visuose prieduose: šiek tiek kitokio atspalvio nei puslapis, su plonu kontūru ir šešėliu, o fonas už jų labiau pritemdytas – iškart matosi, kad atsidarė naujas langas.
- Languose su „Ištrinti“ ir „Išsaugoti“ abu mygtukai dabar apačioje vienoje eilėje: kairėje „Ištrinti“, dešinėje „Išsaugoti“.

## 1.4.1
- Paspaudus pranešimą telefone atsidaro priedas HA programėlėje (anksčiau rodė „Nepavyksta prisijungti prie Home Assistant“). Pranešimas veda į priedo meniu punktą šoninėje juostoje, todėl jame turi būti įjungta „Rodyti šoninėje juostoje“.

## 1.4.0
- Priminimai matomi HA pagrindiniame skydelyje: programa sukuria jutiklį `sensor.rodukas_priminimai` (procedūros, skiepai ir antiparazitinės, artimiausi vizitai, šiuo metu duodami vaistai).

## 1.3.0
- Paruošta diegti iš GitHub saugyklos.
- Pranešimų nuoroda atidaro programą nepriklausomai nuo to, iš kur ji įdiegta.

## 1.0.0
- Pirmoji versija: profilis, svoris su grafiku, maistas su pakuotės lentele ir skaičiuokle (g per dieną / maitinimą / įdėjimą), maitinimo istorija, skiepai ir antiparazitinės su galiojimu, vaistų kursai, sveikatos žurnalas su nuotraukomis, vizitai su kaina ir dokumentais, kontaktai, dokumentų peržiūra (taip pat PDF), procedūros namuose su tendencija, kalendorius ir laiko juosta, įspėjimai, importas, atsarginė kopija.

## 1.1.0
- Nauja išvaizda: šviesiai pilkas fonas, baltos kortelės be rėmelių, apvalūs terakotos spalvos mygtukai, Nunito šriftas. Veikia ir tamsiame režime. Funkcijos nepakeistos.

## 1.2.0
- Pradžios ekranas: vardas, amžius arba skaičiavimas iki gimtadienio, svoris viena eilute; mygtukas „Įvesti naują“; maistas viena eilute su porcija į kartą; skiepai suskleidžiami, kai viskas galioja > 60 d.; vaistai suskleidžiami, kai nieko neduodama; nebėra „Dėmesio“ bloko, veislės, lyties ir alergijų.
- Priežiūra namuose: raukšlės ir dantys – kasdien, nežymima; ausys ir nagai – skaičiuojama nuo paskutinio karto, „✓ Atlikta“ galima spausti bet kada.
- Priminimai į telefoną per Home Assistant su mygtukais „✓ Atlikta“ / „Rytoj“; skiepų ir antiparazitinių priminimai su „✓ Duota“. Nustatymai: ⚙️ → Priminimai.
- Nauja Vaistinėlė: vaistai ir priežiūros priemonės (paskirtis, naudojimas, nuo–iki, nuotraukos, „netinka“).
- Profilis su visa informacija, spausdinama priežiūros kortelė ir lapas veterinarui.
