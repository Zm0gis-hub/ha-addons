# Pakeitimai

## 1.7.0
- 🌓 **Spalvų tema**: ⚙️ Nustatymai → Išvaizda – Automatiškai (kaip telefone / kompiuteryje), ☀️ Šviesi arba 🌙 Tamsi. Įsimenama atskirai kiekviename įrenginyje.

## 1.6.0
- 🇪🇪 **Gameroom Estija** – juodas pultelis (praneša kaip ir kitos parduotuvės).
- 🇸🇪 **Webhallen Švedija** – juodas pultelis, įjungtas „👁 Tik stebėti“: į Lietuvą jie nesiunčia, bet jų papildymas – ženklas, kad greitai papildys ir kitur. Likučiai imami iš Webhallen sąsajos, kaina rodoma eurais (apytiksliai).

## 1.5.0
- 💶 **Kaina – dešinėje, didelė ir ryški**, kaip parduotuvėje (vietoj 🛒 mygtuko). Žalia – galima pirkti, oranžinė – per brangu.
- Kai prekės nėra, rodoma pilka perbraukta **„buvo“ kaina** – iškart matosi, kad tai ne dabartinė kaina.
- Parduotuvę atidarysite paspaudę ant prekės → „🛒 Atidaryti parduotuvėje“.
- „Nėra“ plytelės – ryškiau raudonos, nebesupainiosite su „Per brangu“.
- „Viskas veikia“ perkelta į apačią mažu užrašu. Viršuje rodoma tik tada, kai kažkas neveikia.

## 1.4.0
- 💸 **Viena kainos riba visoms prekėms** (⚙️ Nustatymai, iš anksto 100 €) – galioja ir juodiems, ir baltiems, ir paieškoje rastiems. Atskirų ribų kiekvienai prekei nebereikia.
- Pakeitus ribą, prekės persirikiuoja iškart: jei riba pakelta ir prekė dabar tinka – iškart „YRA!“ ir pranešimas, nelaukiant kito tikrinimo.

## 1.3.0
- 📊 Viršuje kortelė **„Paskutiniai atsiradimai“**: 5 paskutiniai kartai, kai prekė atsirado – kas, kurioje parduotuvėje, kada, už kiek, kiek laiko buvo ir ar pranešta / per brangu / tik stebima.
- Sąrašas kompaktiškesnis: nebėra kairės ikonos, pavadinimas rodomas visas, prie jo ženklelis ⚫ Juodas / ⚪ Baltas.
- Būsena (YRA! / Nėra / Per brangu) – ženkleliu antroje eilutėje kartu su kaina, o visa plytelė nuspalvinta pagal būseną.

## 1.2.0
- 💸 **Kainos riba** kiekvienai prekei. Baltiems pulteliams iš karto ≤ 100 €: jei atsiranda brangiau – rodoma „Per brangu“, telefonas neskambina.
- 👁 **Tik stebėti** režimas: prekė tikrinama, bet pranešimai nesiunčiami.
- 🔀 **Pakeistos prekės apsauga**: jei parduotuvė nuorodą nukreipia į kitą prekę, rodoma „Pakeista“, o ne „YRA“.
- 🔎 **Naujų nuorodų paieška** Senukai, Varle, Pigu ir Gameroom kas 15 min. Atpažįsta GTA VI pultelį bet kuria kalba (žaidimai, stovai, įkrovikliai atmetami). Nauja prekė įtraukiama automatiškai.
- 🇫🇮 Verkkokauppa (juodas, 89 €) ir 🇩🇪 Amazon.de (baltas, tik kai parduoda pats Amazon) – pridėti automatiškai.

## 1.1.0
- Istorijoje rodoma kaina, o pasikeitus kainai (ir būsenai likus tokiai pačiai) įrašoma „kaina pasikeitė: senoji → naujoji“.
- Prie kiekvienos prekės pagrindiniame sąraše – 🛒 mygtukas: parduotuvė atsidaro vienu paspaudimu.
- Iššokantys langai telefone: kol langas atidarytas, fono sąrašas nebejuda tempiant pirštu.
- Telefono mygtukas „Atgal“ dabar uždaro atidarytą langą, o ne išeina iš priedo.

## 1.0.0
- Pirmoji versija: prekių sekimas pagal nuorodas (Gameroom, Senukai ir kitos parduotuvės, kurių puslapiuose yra schema.org prekės būsena).
- Prekei atsiradus – skubus pranešimas į visus telefonus su HA programėle ir į HA pranešimų skiltį; paspaudus atsidaro parduotuvė. Kartojama, kol nenutildysite.
- Pranešimų patikra: bandomasis pranešimas, „Imituoti atsiradimą“ kiekvienai prekei, būsenos juosta viršuje ir sargas, pranešantis, jei sekiklis nebeveikia.
- Parduotuvės su apsauga nuo botų (pvz. 1A) pažymimos 🛡️ ir tikrinamos kas 30 min.
