# SafeOut — versiunile produsului

Acest document descrie ce face SafeOut în fiecare versiune, pe baza deciziilor discutate până acum.
Este un plan de lucru, nu o promisiune de termene. Detaliile tehnice ale fiecărei funcții se scriu
în documente separate, în `docs/features/`.

**Pe scurt:**

| Versiune | Ce este | Stare |
|---|---|---|
| **V1 — Web (actual)** | Pagină web fără instalare: alertă, persoane de încredere, urmărire cât pagina e deschisă, ultima locație cunoscută | În lucru (cea mai mare parte e gata) |
| **V2 — Web, alertă cu o atingere** | Aceeași pagină, transformată într-o alertă discretă: o atingere, apoi telefonul poate fi blocat | Planificată |
| **V3 — Aplicația mobilă** | Aplicație Android / iOS cu urmărire în fundal, inclusiv cu ecranul blocat, zile la rând | Planificată |

Toate versiunile folosesc **același server**. Ce construim pe server pentru web (linkuri per
persoană, oprire/pornire, ultima locație) va fi folosit neschimbat de aplicația mobilă.

---

## 1. Rolurile

| Rol | Cine este | Ce face |
|---|---|---|
| **Persoana în pericol** | Oricine scanează un cod QR SafeOut sau deschide site-ul (V1, V2) / are aplicația (V3) | Trimite alerta, își partajează locația |
| **Persoana de încredere** | Prieten, familie, partener | Primește un link prin SMS / WhatsApp și vede locația pe hartă |
| **Dispecerul** | De stabilit (vezi „Decizii deschise”) | Vede alertele din orașul lui și acționează pentru cine nu poate suna |
| **Super admin** | Echipa SafeOut | Gestionează localuri, coduri QR, conturi de dispecer, dovezi |
| **Personalul localului** *(propus)* | Barmani, pază, personal de la intrare | Primesc alertele venite din localul lor (ajutorul cel mai apropiat) |

### Rolul dispecerului

SafeOut **nu este 112** și nu poate trimite poliție, ambulanță sau pompieri. Valoarea dispecerului este
să **acționeze în locul cuiva care nu poate vorbi sau suna**: sună la 112 cu locația exactă, fotografia
și sunetul, contactează persoana sau anunță personalul localului.

Asta funcționează doar dacă **cineva chiar urmărește ecranul de dispecerat**, inclusiv noaptea.
Dacă nu există încă un partener (poliție locală / primărie, firmă de pază, personalul localurilor),
produsul se bazează pe persoanele de încredere și pe 112, iar dispeceratul rămâne opțional.

### Cine vede locația

| | Persoana de încredere | Dispecerul |
|---|---|---|
| **V1 (acum)** | Doar prin linkul primit | Toate incidentele din orașul lui, inclusiv „Anunță pe cineva” |
| **V2 și V3 (propus)** | Doar prin linkul ei; accesul se poate retrage oricând | Doar alertele trimise explicit către dispecerat: alerta silențioasă, escaladarea de către persoana de încredere sau un check-in ratat |

Motivul schimbării: o alertă trimisă unui prieten este privată. Dispecerul nu are nevoie de ea decât dacă
cineva cere ajutor (minimizarea datelor, GDPR, și mai puțin zgomot pe ecranul dispecerului).

---

## 2. Ce poate și ce nu poate un browser

Aceste limite vin de la Android, iOS și browsere, nu de la SafeOut. Ele decid ce intră pe web și ce
rămâne pentru aplicația mobilă.

| Funcție | Pagină web | Aplicație mobilă |
|---|---|---|
| Trimiterea automată de SMS / WhatsApp (de pe server) | **Da** | **Da** |
| Trimiterea unui mesaj WhatsApp din contul victimei, fără a deschide WhatsApp | Nu (nici aplicația nu poate) | Nu |
| Locație GPS cât pagina e deschisă și vizibilă | **Da** | **Da** |
| Locație cu ecranul blocat, în fundal sau cu browserul închis | **Nu** | **Da** (serviciu în prim-plan pe Android, permisiunea „Mereu” pe iOS) |
| O ultimă locație trimisă când pagina e ascunsă sau închisă | **Da** (o singură dată) | Nu e nevoie, urmărirea continuă |
| Salvarea pozițiilor fără internet și trimiterea lor mai târziu | Doar cât pagina e deschisă | **Da** |
| Alegerea unui contact din agendă | Doar Chrome pe Android | **Da** (Android și iOS) |
| Lista de contacte salvată | În browser (se pierde la ștergerea datelor) | În aplicație / în cont |
| Pornire ascunsă (buton lateral, widget, scurtătură pe ecranul de blocare) | Nu | **Da** |
| Pornirea urmăririi de la distanță, de către altcineva | Nu | **Nu, intenționat**: așa funcționează aplicațiile de urmărire abuzivă (stalkerware), interzise în Google Play și App Store |

**Concluzie:** pagina web acoperă primele minute ale unei crize, pentru oricine, fără instalare.
Urmărirea continuă, cu telefonul blocat, zile la rând, se poate face doar în aplicația mobilă.

---

## 3. V1 — Web (versiunea actuală)

Ce face pagina web după modificările din ramura curentă.

### 3.1 Cod QR

- Codurile QR sunt lipite în localuri, campusuri și mijloace de transport. Scanarea deschide SafeOut fără
  instalare.
- Codul transmite localul și coordonatele lui. Locația e exactă chiar și în interior, unde GPS-ul e slab.
- Incidentul ajunge la dispecerii orașului localului.

### 3.2 Apel 112 / 119

- Butonul de urgență creează imediat incidentul pentru dispecerat, cu locația, fotografii și sunet ca
  dovezi, și pornește urmărirea live.
- Apelul propriu-zis aduce puțin peste aplicația de telefon a sistemului, care sună deja la 112
  (iar majoritatea telefoanelor trimit singure locația către 112). Valoarea reală este incidentul cu
  locație și dovezi. În V2 apelul devine o opțiune secundară.

### 3.3 „Scoate-mă de aici” (Get me out)

- Hartă cu cele mai apropiate locuri sigure.
- Rămâne în toate versiunile (extinderea e descrisă la V2).

### 3.4 „Anunță pe cineva”

- Sub titlu, fereastra spune clar cum pleacă linkul: „Trimite-i un link cu locația ta live prin SMS
  sau WhatsApp.”
- Persoana scrie numărul (sau îl alege din agendă, doar pe Android), opțional numele ei, și apasă
  **„Trimite alerta automat”**.
- **Serverul** trimite persoanei de încredere, prin **SMS și WhatsApp**, un link cu harta live.
  Victima rămâne pe pagina SafeOut.
- Textul mesajului e fix, pe server, în română, engleză și germană. Clientul nu poate trimite text
  arbitrar.
- Protecție împotriva abuzului:
  - doar numere din țările permise (implicit +40);
  - maximum 3 persoane per incident, fiecare alertată de cel mult 2 ori;
  - 10 alerte pe oră de pe aceeași conexiune;
  - o limită zilnică totală.
- În baza de date se păstrează doar numărul mascat (`+40******123`).
- **Dacă trimiterea automată nu e disponibilă** (furnizor neconfigurat, căzut sau limită atinsă):
  - **Pe telefon:** butonul devine **„Trimite alerta prin SMS”**. Se deschide aplicația de SMS cu mesajul și
    linkul gata scrise, iar pagina SafeOut rămâne încărcată dedesubt. Ecranul următor are și un buton
    **„Deschide SMS”**, pentru cazul în care telefonul nu a deschis singur aplicația.
  - **Pe calculator:** pagina spune că trimiterea automată nu e configurată și că de pe calculator nu se
    pot trimite SMS-uri. Rămâne butonul WhatsApp (mai jos).
  - Pagina află dinainte dacă trimiterea automată e disponibilă (`GET /messaging/status`), așa că
    arată direct butonul potrivit.
- **Butonul „Trimite alerta pe WhatsApp” e mereu disponibil**, pe telefon și pe calculator, indiferent dacă
  trimiterea automată funcționează:
  - **pe telefon** se deschide aplicația WhatsApp (`whatsapp://send`) cu mesajul și linkul gata scrise,
    iar pagina SafeOut rămâne încărcată dedesubt;
  - **pe calculator** se deschide WhatsApp Web (`wa.me`) într-un tab nou, iar tabul SafeOut rămâne
    deschis și trimite locația în continuare;
  - ecranul următor are un buton **„Deschide WhatsApp”**, pentru cazul în care nu s-a deschis singur.
- **Recomandarea de a folosi telefonul:** pe calculator, fereastra „Anunță pe cineva” afișează un mesaj
  scurt: „Pentru o urmărire mai precisă, îți recomandăm să folosești un telefon mobil.” (un calculator
  nu are GPS). Pe telefon mesajul nu apare.
- **Starea locației e mereu vizibilă**, în fereastra de alertă și în bara de partajare:
  - „Se caută locația…”;
  - „Locație ±12 m”, cu mențiunea „aproximativă” peste 100 m;
  - „Locația e blocată” sau „Locația nu e disponibilă”, cu indicația ce trebuie activat.
- Pe un calculator locația vine din Wi-Fi sau IP și poate fi greșită cu kilometri. Pagina o arată ca
  aproximativă.
- **Necesar pentru trimiterea reală:**
  - un cont Twilio și un număr care poate trimite SMS în România;
  - pentru WhatsApp: un expeditor WhatsApp Business verificat și șabloane aprobate de Meta (durează
    câteva zile, iar fiecare mesaj costă).

### 3.5 Urmărirea locației și ultima locație cunoscută

- Locația se cere cu precizie maximă (GPS), mereu proaspătă, nu din cache. Căutarea începe când se
  deschide fereastra „Anunță pe cineva”, iar la trimitere se folosește cea mai bună poziție primită până
  atunci, chiar dacă nu e foarte precisă (în interior, de exemplu 45 m). Incidentul pornește direct cu o
  locație, iar urmărirea live o îmbunătățește apoi.
- **Cât pagina e deschisă și vizibilă:**
  - poziția se trimite când persoana se mișcă;
  - cel puțin o dată la 30 de secunde, chiar dacă stă pe loc;
  - o poziție mult mai imprecisă nu o înlocuiește pe una precisă;
  - eticheta „gps” apare doar pentru o precizie de 50 m sau mai bună.
- **Când pagina e ascunsă sau închisă** (ecran blocat, altă aplicație, tab închis):
  - se trimite **o ultimă dată** cea mai recentă poziție;
  - apoi urmărirea se oprește (limita browserului);
  - la redeschiderea paginii, urmărirea reia automat.
- Nu mai există oprirea automată după 30 de minute: urmărirea durează cât pagina e deschisă.
- **Partajarea supraviețuiește reîncărcării paginii.** Telefoanele închid adesea în fundal tabul SafeOut
  (de exemplu, cât timp e deschis WhatsApp) și îl reîncarcă la revenire. Partajarea activă e ținută
  minte pe telefon. La redeschiderea SafeOut, chiar și după închiderea browserului, apare „Încă îți
  partajezi locația” și urmărirea reia imediat.
- **Bara „Îți partajezi locația live” cu butonul „Oprește”** e vizibilă pe orice ecran cât timp
  partajarea e activă. Oprirea cere confirmare, iar persoana de încredere vede „Partajare oprită”
  împreună cu ultima locație. Serverul refuză apoi orice actualizare pentru acel incident.
- **Persoana de încredere vede:**
  - precizia locației lângă oră (de exemplu „±45 m”, sau „±2.5 km (aproximativă)”);
  - **„Locație live, actualizat chiar acum”** cât timp vin actualizări;
  - după 90 de secunde fără actualizări: **„Ultima locație cunoscută, la 14:32 (acum 12 min)”**, cu
    marcajul gri și explicația că SafeOut a fost închis sau telefonul e blocat;
  - butonul **„Deschide în Maps”**, cu coordonatele, pentru indicații de drum (funcționează și dacă
    harta nu se încarcă);
  - dacă nu a sosit încă nicio locație: „Nicio locație primită încă. Apare imediat ce persoana
    deschide SafeOut cu locația activată.”
- **Limită cunoscută:** cu ecranul blocat, persoana de încredere vede doar ultima locație, nu traseul.

### 3.6 Dispecerat și administrare

- Dispecerii văd doar incidentele orașului lor (separare garantată de baza de date, prin row-level
  security). Ei schimbă starea incidentelor, adaugă notițe și văd dovezile.
- Super adminii gestionează localurile, codurile QR, conturile de dispecer și dovezile (inclusiv
  blocarea dovezilor pentru uz legal).

---

## 4. V2 — Web, „alertă cu o atingere” (următoarea versiune)

Scop: pagina web devine o **alertă discretă**. O atingere trimite tot ce trebuie, apoi persoana poate
bloca telefonul și îl poate pune deoparte. Nu mai e nevoie să țină pagina deschisă.

### 4.1 Alerta silențioasă (butonul principal)

- O singură atingere, fără apel:
  - trimite incidentul (locație, fotografie, sunet) către dispecerat, dacă există dispecerat activ;
  - trimite automat SMS / WhatsApp tuturor persoanelor de încredere salvate;
  - trimite cea mai bună locație disponibilă imediat și încă o dată când ecranul se blochează.
- Mesajul de după trimitere: „Alertă trimisă. Poți bloca telefonul.”
- Apelul la 112 rămâne un buton secundar.

### 4.2 „Anunță pe cineva” fără a scrie numărul

În ordinea preferinței:

1. **Persoane de încredere salvate o singură dată**, într-un moment liniștit (1–3 numere salvate în
   browser). La alertă: o atingere, „Anunță persoanele mele”.
2. **Meniul de partajare al telefonului** (Web Share API, pe Android și iPhone): linkul e deja
   completat, persoana alege WhatsApp și contactul. Nu se scrie nimic.
3. **Alegerea din agendă**: doar pe Android.
4. **Scrierea numărului**: ultima variantă, pentru cine folosește SafeOut prima dată.

După prima utilizare, SafeOut propune salvarea contactului.

### 4.3 Cerința 3: pornire / oprire, fără expirare, ultima locație (partea de server)

- Persoana pornește și oprește partajarea din pagină. Linkul nu expiră până la oprire.
- Ultima locație cunoscută rămâne vizibilă, cu ora (deja făcut în V1).
- Cât pagina e deschisă, pozițiile se salvează și când nu există internet și se trimit la revenirea
  conexiunii.
- Pe web, „fără expirare” înseamnă linkul. Locația se actualizează doar cât pagina e deschisă.

### 4.4 Cerința 4: lista de persoane de încredere și retragerea accesului (partea de server)

- **Fiecare persoană de încredere primește linkul ei.** Scoaterea unei persoane din listă îi invalidează
  linkul imediat: pagina ei spune „Link invalid”, chiar dacă locația se înregistrează în continuare
  pentru ceilalți.
- Un SMS deja trimis nu se poate retrage, dar linkul din el nu mai funcționează.
- Lista are nevoie de o identitate. Variante:
  - **cheie secretă salvată în browser**: simplu, fără cont, dar se pierde la ștergerea datelor sau
    în modul privat;
  - **cont cu numărul de telefon și cod prin SMS**: mai solid, pregătește aplicația mobilă.

### 4.5 Escaladarea către dispecerat

- Alertele „Anunță pe cineva” rămân **private** (doar persoanele de încredere).
- Ajung la dispecerat doar dacă:
  - persoana apasă alerta silențioasă; sau
  - **persoana de încredere apasă „Trimite la dispecerat”** pe pagina cu harta; sau
  - *(opțional)* un **check-in** nu este confirmat la timp: „Merg acasă, anunță dispeceratul dacă nu
    confirm în 30 de minute”.

### 4.6 „Scoate-mă de aici” cu transport

- Pe lângă harta locurilor sigure, un buton **„Comandă o mașină”**:
  - **Uber**: link documentat care deschide aplicația cu preluarea de la locația curentă și destinația
    completată (un loc sigur sau „acasă”, salvat pe telefon). Persoana doar confirmă.
  - **Bolt**: din câte știm, nu există un link public documentat pentru curse precompletate. De
    verificat. Fără el, SafeOut doar deschide aplicația. Un parteneriat ar putea schimba asta.
  - **Taxi local**: numărul de telefon al companiilor din oraș, ca alternativă.
- **Limite:**
  - aplicația trebuie să fie instalată, cu cont și metodă de plată;
  - SafeOut nu poate comanda cursa singur, persoana confirmă mereu.

### 4.7 Coduri QR

- **Alertă către personalul localului**: ajutorul cel mai rapid e de obicei cel de lângă tine (după
  modelul campaniei britanice „Ask for Angela”).
- **Etichetă „Local SafeOut”**: un motiv pentru localuri să participe.
- **Protecție împotriva stickerelor false** (un cod QR fals lipit peste cel real, care duce la o pagină
  de phishing):
  - stickere care arată dacă au fost dezlipite;
  - un singur domeniu scurt;
  - numele localului afișat clar pe pagină.
- **Fără cod QR**: orașul se deduce din GPS pe server, nu mai rămâne „Necunoscut”.
- Locația codului QR e exactă doar în momentul scanării. Apoi preia GPS-ul live.

---

## 5. V3 — Aplicația mobilă (Android și iOS)

Scop: **urmărirea continuă**, cu ecranul blocat, zile la rând, lucrul pe care un browser nu îl poate face.

### 5.1 Pregătire, o singură dată

- Persoanele de încredere, din agendă (Android și iOS).
- Permisiunile de locație (pe iOS: „Mereu”) și de notificări.
- Opțional, un cod sau un gest ascuns de pornire.

### 5.2 Pornire

- O singură acțiune, fără nimic altceva:
  - widget pe ecranul principal;
  - scurtătură pe ecranul de blocare;
  - butonul lateral apăsat de mai multe ori;
  - sau alerta trimisă de pe pagina web.
- Pornirea vine mereu **de la persoana însăși**. Nu există pornire de la distanță.

### 5.3 Ce face automat

- Urmărire în fundal, cu ecranul blocat, până când persoana o oprește (cerința 2 și cerința 3).
- Pozițiile se salvează fără internet și se trimit la revenirea conexiunii. Persoana de încredere vede
  ultima locație, cu ora.
- Trimiterea automată a alertelor (SMS / WhatsApp, de pe server), ca pe web.
- Retragerea accesului unei persoane din aplicație, cu invalidarea linkului (cerința 4).
- Aplicație deghizată: nume și pictogramă neutre, plus o notificare neutră. Pe Android, notificarea e
  obligatorie cât timp urmărirea rulează în fundal.

### 5.4 Recomandarea aplicației pe web

- Când aplicația există, pagina web va recomanda, lângă recomandarea de a folosi telefonul, și
  descărcarea aplicației pentru partajarea locației (de exemplu, un link către Google Play / App Store).
- Până atunci pagina **nu** pomenește aplicația, ci doar recomandă folosirea SafeOut de pe telefon.

### 5.5 Constrângeri

- Google Play și App Store verifică strict aplicațiile cu locație în fundal. E nevoie de un motiv clar
  de siguranță, de o politică de confidențialitate și de explicații în aplicație.
- Unele telefoane (Xiaomi, Huawei, Samsung) opresc agresiv aplicațiile din fundal pentru economisirea
  bateriei. Aplicația trebuie să ghideze utilizatorul să o excepteze.
- Consumul de baterie trebuie ținut sub control: frecvență mai mică a pozițiilor când persoana stă pe loc.
- Istoricul pozițiilor pe mai multe zile este o prelucrare sensibilă de date personale. Trebuie definite
  durata de păstrare și ștergerea automată (de exemplu, după închiderea incidentului, cu excepția
  dovezilor blocate legal).

---

## 6. Cele 4 cerințe, pe versiuni

| Cerință | V1 — Web (actual) | V2 — Web, o atingere | V3 — Aplicația |
|---|---|---|---|
| **1. Mesaj automat WhatsApp și SMS, fără tab nou** | Da, de pe server (după configurarea Twilio). Fără Twilio: WhatsApp / SMS deschise pe telefon, fără a închide SafeOut | Da, către toate persoanele salvate, cu o atingere | Da |
| **2. Urmărire și cu tabul / browserul închis** | Nu (limita browserului). Se trimite ultima locație la închidere | Nu (aceeași limită). Ultima locație și redeschiderea rapidă | **Da** |
| **3. Pornire / oprire, fără expirare, ultima locație** | Ultima locație cunoscută: da. Fără limita de 30 min. Oprire de către utilizator: da. Partajarea se reia după reîncărcare sau redeschidere | Pornire / oprire și link fără expirare: da (actualizări doar cu pagina deschisă). Salvare offline cât pagina e deschisă | **Da, complet**, inclusiv zile fără acces la telefon și poziții salvate offline |
| **4. Listă de persoane de încredere și retragerea accesului** | Nu (numărul se scrie la fiecare alertă) | Da: listă salvată, link separat pentru fiecare persoană, retragere care invalidează linkul | Da, cu contactele din agendă pe ambele sisteme |

---

## 7. Decizii deschise

1. **Cine sunt dispecerii?** Poliția locală / primăria, o firmă de pază, personalul localurilor sau
   nimeni deocamdată. De asta depind rolul dispeceratului și ce alerte primește.
2. **Twilio:** contul, numărul SMS pentru România, expeditorul WhatsApp și șabloanele aprobate de Meta.
   Până atunci rămân butoanele WhatsApp / SMS pe telefon.
3. **Identitatea pentru lista de contacte (V2):** cheie în browser sau cont cu număr de telefon.
4. **Bolt:** de verificat dacă există un link public pentru curse precompletate sau dacă e nevoie de
   un parteneriat.
5. **112 în România:** de confirmat cum primește 112 locația automat (AML) pe telefoanele uzuale, ca să
   știm ce adaugă SafeOut peste un apel obișnuit.
6. **Păstrarea datelor:** cât timp se păstrează locațiile, alertele și dovezile, și cine le poate vedea
   (GDPR).
7. **Alertele „Anunță pe cineva” în dispecerat:** în V1 dispecerii le văd. Decizia propusă pentru V2 este
   să nu le mai vadă decât la escaladare.

---

## 8. Documente legate

- `spec.md`: specificația inițială a produsului.
- `docs/critical-fixes-spec.md`: reparațiile critice (finalizate).
- `docs/features/01-automatic-contact-messages.md`: designul trimiterii automate SMS / WhatsApp.
