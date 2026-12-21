import { api } from '../shared/api-client.js';

// ============================================================
// SafeOut PWA — logica aplicației (utilizator final)
// RO / EN / DE
// ============================================================

// ---- 1. Dicționar i18n ----
const I18N = {
  en: {
    main_title: "Need help<br>right now?",
    main_sub: "Tap a button. We're here.",
    escort_label: "Get me out",
    contact_label: "Call somebody",
    emergency: "emergency",
    footer: "dispatch active &middot; confidential",
    escort_h: "Get to safety",
    escort_sub: "Nearest safe places",
    escort_loading: "Finding safe places near you&hellip;",
    escort_none: "Couldn't load nearby places. Use the search below.",
    escort_denied: "Turn on location to see places near you, or use the search below.",
    escort_search_label: "Or search in Maps",
    cat_police: "Police", cat_gendarmerie: "Gendarmerie", cat_hospital: "Hospital / ER", cat_pharmacy: "24h pharmacy",
    type_police: "Police", type_hospital: "Hospital",
    q_police: "police station", q_gendarmerie: "gendarmerie", q_hospital: "hospital emergency", q_pharmacy: "24 hour pharmacy",
    // action screen
    act_sub_escort: "Staff will come to you.",
    act_sub_112: "Connects you to emergency services.",
    act_sub_119: "National child helpline.",
    alert_escort: "Alert staff",
    alert_112: "Call 112",
    alert_119: "Call 119",
    act_whatshared: "What's shared?",
    act_cancel: "Cancel",
    act_note: "Nothing is sent until you tap the button. Encrypted &middot; GDPR.",
    // success
    success_title: "Help is on the way",
    success_sub: "Stay where you are if it's safe.",
    success_back: "Back",
    contact_sent_title: "Sharing your location",
    contact_sent_sub: "Keep this SafeOut page open so your live location keeps updating for them. If you close it, they still see your last location.",
    // help
    help_h: "Help &amp; info",
    help_sub: "What SafeOut does",
    help_who_label: "Who we are",
    help_who_body: "A free safety tool. Scan a SafeOut QR code anywhere you feel unsafe and reach a real, trained person instantly &mdash; no app, no account. Our focus is stopping human trafficking and keeping people safe.",
    help_buttons_label: "How each button works",
    help_b_escort: "Shows the nearest safe places on a map &mdash; police, gendarmerie, hospital/ER &mdash; and opens turn-by-turn directions to the one you pick. You decide where to go; no one at the venue is involved.",
    help_b_contact: "Sends a trusted contact a message with your location, asking them to call you right now.",
    help_b_112: "National emergency line (police &middot; ambulance &middot; fire). Shares your location, one photo, a few seconds of audio and venue details with responders.",
    help_b_119: "National child helpline &mdash; free, 24/7, for anyone under 18 in danger or abuse. Confidential.",
    help_data_label: "What is shared",
    help_data_body: "Nothing is sent until you tap the alert button. Depending on the button, SafeOut may share: your location, the venue and time, one photo, and a few seconds of audio. Data is encrypted and seen only by trained dispatch staff. You are asked each time.",
    help_hotlines_label: "Emergency numbers",
    hl_112_name: "Emergency", hl_112_note: "Police &middot; ambulance &middot; fire",
    hl_119_name: "Child helpline", hl_119_note: "Free &middot; 24/7 &middot; confidential",
    hl_anitp_name: "Anti-trafficking", hl_anitp_note: "Free &middot; 24/7 &middot; confidential",
    hl_dv_name: "Domestic violence", hl_dv_note: "Free &middot; 24/7",
    help_privacy: "Encrypted &middot; GDPR-compliant &middot; never sold or shared with third parties.",
    // disguise
    disguise_title: "Site under maintenance",
    disguise_sub: "We're working on some improvements.<br>Please check back soon.",
    disguise_back: "&larr; go back",
    // contacts sheet
    sheet_title: "Alert someone with your live location",
    contact_msg: "I don't feel safe. Follow my live location:",
    contact_note: "SafeOut texts them a live map link by SMS and WhatsApp. Keep this page open so your location keeps updating.",
    contact_send: "Send alert",
    contact_name_ph: "Your name (optional)",
    contact_sending: "Sending…",
    contact_alerted_title: "Alert sent",
    contact_alerted_sub: "We sent {n} a link to your live location. Keep this SafeOut page open so it keeps updating. If you close it, they still see your last location.",
    contact_err_number: "Check the number. Use the international format, e.g. +40 7xx xxx xxx.",
    contact_err_limit: "You've reached the alert limit for now. Send the link yourself:",
    contact_fallback: "Automatic sending didn't work. Send it by SMS instead:",
    contact_send_sms: "Send by SMS",
    contact_sms_hint: "Your SMS app opens with the message and live link ready: just press send. Keep SafeOut open so your location keeps updating.",
    contact_sms_title: "Send the SMS",
    contact_sms_sub: "Your SMS app should open with the message ready. If it didn't, tap the button. Keep SafeOut open so your location keeps updating.",
    contact_sms_open: "Open SMS",
    contact_pc_unavailable: "Automatic sending isn't set up, and a computer can't send SMS. Use WhatsApp, or open SafeOut on your phone.",
    contact_failed_pc: "Automatic sending didn't work. Use WhatsApp, or try again in a moment.",
    contact_send_wa: "Send on WhatsApp",
    contact_wa_title: "Send the WhatsApp message",
    contact_wa_sub: "WhatsApp should open with the message ready. If it didn't, tap the button. Keep SafeOut open so your location keeps updating.",
    contact_wa_open: "Open WhatsApp",
    contact_use_phone: "Location sharing works best from a phone. On a computer your location is only approximate, because computers have no GPS.",
    loc_label: "Location",
    loc_searching: "Looking for your location…",
    loc_denied: "Location is blocked: allow it for this site in your browser settings.",
    loc_unavailable: "Location unavailable: turn on your phone's location.",
    loc_approx: "approximate",
    share_active: "Sharing your live location",
    share_stop: "Stop",
    share_stop_confirm: "Stop sharing your location? Your contacts will see that you stopped.",
    share_resumed_title: "You're still sharing your location",
    share_resumed_sub: "SafeOut picked up where it left off and your contacts see your location again. Tap Stop at the top to end it.",
    contacts_open: "Pick from contacts",
    contacts_unsupported: "Your device can't pick contacts from the browser. On Android Chrome this works; on iOS it isn't available yet.",
    sms_body: "I need you to call me NOW. I'm somewhere I don't feel safe."
  },
  ro: {
    main_title: "Ai nevoie<br>de ajutor?",
    main_sub: "Apasă un buton. Suntem aici.",
    escort_label: "Vreau să ies",
    contact_label: "Anunță pe cineva",
    emergency: "urgență",
    footer: "dispecerat activ &middot; confidențial",
    escort_h: "Ajungi în siguranță",
    escort_sub: "Cele mai apropiate locuri sigure",
    escort_loading: "Caut locuri sigure lângă tine&hellip;",
    escort_none: "Nu am putut încărca locurile din apropiere. Folosește căutarea de mai jos.",
    escort_denied: "Activează locația ca să vezi locuri lângă tine, sau folosește căutarea de mai jos.",
    escort_search_label: "Sau caută în Maps",
    cat_police: "Poliție", cat_gendarmerie: "Jandarmerie", cat_hospital: "Spital / UPU", cat_pharmacy: "Farmacie non-stop",
    type_police: "Poliție", type_hospital: "Spital",
    q_police: "secție de poliție", q_gendarmerie: "jandarmerie", q_hospital: "spital UPU", q_pharmacy: "farmacie non stop",
    act_sub_escort: "Personalul vine la tine.",
    act_sub_112: "Te conectează la serviciile de urgență.",
    act_sub_119: "Linia națională pentru copii.",
    alert_escort: "Anunță personalul",
    alert_112: "Sună 112",
    alert_119: "Sună 119",
    act_whatshared: "Ce se trimite?",
    act_cancel: "Anulează",
    act_note: "Nimic nu se trimite până nu apeși butonul. Criptat &middot; GDPR.",
    success_title: "Ajutorul vine",
    success_sub: "Rămâi pe loc dacă e sigur.",
    success_back: "Înapoi",
    contact_sent_title: "Îți partajezi locația",
    contact_sent_sub: "Ține această pagină SafeOut deschisă ca locația ta live să se actualizeze pentru ei. Dacă o închizi, văd ultima ta locație.",
    help_h: "Ajutor &amp; info",
    help_sub: "Ce face SafeOut",
    help_who_label: "Cine suntem",
    help_who_body: "Un instrument de siguranță gratuit. Scanezi un cod QR SafeOut oriunde nu te simți în siguranță și ajungi instant la o persoană reală, instruită &mdash; fără aplicație, fără cont. Scopul nostru e să oprim traficul de persoane și să ținem oamenii în siguranță.",
    help_buttons_label: "Ce face fiecare buton",
    help_b_escort: "Îți arată pe hartă cele mai apropiate locuri sigure &mdash; poliție, jandarmerie, spital/UPU &mdash; și deschide traseul cu indicații către cel ales. Tu decizi unde mergi; nimeni din local nu e implicat.",
    help_b_contact: "Trimite unei persoane de încredere un mesaj cu locația ta, cerându-i să te sune imediat.",
    help_b_112: "Numărul național de urgență (poliție &middot; ambulanță &middot; pompieri). Trimite locația, o poză, câteva secunde de audio și detaliile locului către echipele de intervenție.",
    help_b_119: "Linia națională pentru copii &mdash; gratuită, 24/7, pentru orice persoană sub 18 ani aflată în pericol sau abuz. Confidențial.",
    help_data_label: "Ce se trimite",
    help_data_body: "Nimic nu se trimite până nu apeși butonul de alertă. În funcție de buton, SafeOut poate trimite: locația ta, locul și ora, o poză și câteva secunde de audio. Datele sunt criptate și văzute doar de personalul de dispecerat instruit. Ești întrebat de fiecare dată.",
    help_hotlines_label: "Numere de urgență",
    hl_112_name: "Urgențe", hl_112_note: "Poliție &middot; ambulanță &middot; pompieri",
    hl_119_name: "Linia Copilului", hl_119_note: "Gratuit &middot; 24/7 &middot; confidențial",
    hl_anitp_name: "Anti-trafic (ANITP)", hl_anitp_note: "Gratuit &middot; 24/7 &middot; confidențial",
    hl_dv_name: "Violență domestică", hl_dv_note: "Gratuit &middot; 24/7",
    help_privacy: "Criptat &middot; conform GDPR &middot; niciodată vândut sau partajat cu terți.",
    disguise_title: "Site în mentenanță",
    disguise_sub: "Lucrăm la câteva îmbunătățiri.<br>Revino în curând.",
    disguise_back: "&larr; înapoi",
    sheet_title: "Anunță pe cineva cu locația ta live",
    contact_msg: "Nu mă simt în siguranță. Urmărește-mi locația live:",
    contact_note: "SafeOut îi trimite un link cu harta live prin SMS și WhatsApp. Ține pagina deschisă ca locația să se actualizeze.",
    contact_send: "Trimite alerta",
    contact_name_ph: "Numele tău (opțional)",
    contact_sending: "Se trimite…",
    contact_alerted_title: "Alertă trimisă",
    contact_alerted_sub: "Am trimis către {n} un link cu locația ta live. Ține această pagină SafeOut deschisă ca să se actualizeze. Dacă o închizi, văd ultima ta locație.",
    contact_err_number: "Verifică numărul. Folosește formatul internațional, ex. +40 7xx xxx xxx.",
    contact_err_limit: "Ai atins limita de alerte deocamdată. Trimite tu linkul:",
    contact_fallback: "Trimiterea automată n-a mers. Trimite prin SMS:",
    contact_send_sms: "Trimite prin SMS",
    contact_sms_hint: "Se deschide aplicația de SMS cu mesajul și linkul live gata scrise: apasă doar trimite. Ține SafeOut deschis ca locația să se actualizeze.",
    contact_sms_title: "Trimite SMS-ul",
    contact_sms_sub: "Aplicația de SMS ar trebui să se deschidă cu mesajul gata scris. Dacă nu s-a deschis, apasă butonul. Ține SafeOut deschis ca locația să se actualizeze.",
    contact_sms_open: "Deschide SMS",
    contact_pc_unavailable: "Trimiterea automată nu e configurată, iar de pe calculator nu se pot trimite SMS-uri. Folosește WhatsApp sau deschide SafeOut pe telefon.",
    contact_failed_pc: "Trimiterea automată n-a mers. Folosește WhatsApp sau încearcă din nou peste puțin timp.",
    contact_send_wa: "Trimite pe WhatsApp",
    contact_wa_title: "Trimite mesajul pe WhatsApp",
    contact_wa_sub: "WhatsApp ar trebui să se deschidă cu mesajul gata scris. Dacă nu s-a deschis, apasă butonul. Ține SafeOut deschis ca locația să se actualizeze.",
    contact_wa_open: "Deschide WhatsApp",
    contact_use_phone: "Pentru partajarea locației e recomandat să folosești SafeOut de pe telefon. Pe calculator locația e doar aproximativă, pentru că un calculator nu are GPS.",
    loc_label: "Locație",
    loc_searching: "Se caută locația…",
    loc_denied: "Locația e blocată: permite-o pentru acest site din setările browserului.",
    loc_unavailable: "Locația nu e disponibilă: pornește locația telefonului.",
    loc_approx: "aproximativă",
    share_active: "Îți partajezi locația live",
    share_stop: "Oprește",
    share_stop_confirm: "Oprești partajarea locației? Persoanele tale vor vedea că ai oprit-o.",
    share_resumed_title: "Încă îți partajezi locația",
    share_resumed_sub: "SafeOut a reluat partajarea și persoanele tale îți văd din nou locația. Apasă „Oprește” sus ca s-o închei.",
    contacts_open: "Alege din agendă",
    contacts_unsupported: "Dispozitivul tău nu poate selecta contacte din browser. Pe Android Chrome funcționează; pe iOS nu este încă disponibil.",
    sms_body: "Am nevoie să mă suni ACUM. Sunt într-un loc unde nu mă simt în siguranță."
  },
  de: {
    main_title: "Brauchst du<br>jetzt Hilfe?",
    main_sub: "Tippe auf einen Button. Wir sind da.",
    escort_label: "Hol mich raus",
    contact_label: "Kontakt alarmieren",
    emergency: "notruf",
    footer: "leitstelle aktiv &middot; vertraulich",
    escort_h: "Sicher ankommen",
    escort_sub: "Nächste sichere Orte",
    escort_loading: "Suche sichere Orte in deiner Nähe&hellip;",
    escort_none: "Orte in der Nähe konnten nicht geladen werden. Nutze die Suche unten.",
    escort_denied: "Aktiviere den Standort, um Orte in deiner Nähe zu sehen, oder nutze die Suche unten.",
    escort_search_label: "Oder in Maps suchen",
    cat_police: "Polizei", cat_gendarmerie: "Gendarmerie", cat_hospital: "Krankenhaus / Notaufnahme", cat_pharmacy: "Notdienst-Apotheke",
    type_police: "Polizei", type_hospital: "Krankenhaus",
    q_police: "Polizei", q_gendarmerie: "Gendarmerie", q_hospital: "Krankenhaus Notaufnahme", q_pharmacy: "Apotheke Notdienst",
    act_sub_escort: "Das Personal kommt zu dir.",
    act_sub_112: "Verbindet dich mit dem Notruf.",
    act_sub_119: "Nationale Kinder-Hotline.",
    alert_escort: "Personal alarmieren",
    alert_112: "112 anrufen",
    alert_119: "119 anrufen",
    act_whatshared: "Was wird geteilt?",
    act_cancel: "Abbrechen",
    act_note: "Nichts wird gesendet, bis du den Button drückst. Verschlüsselt &middot; DSGVO.",
    success_title: "Hilfe ist unterwegs",
    success_sub: "Bleib, wo du bist, wenn es sicher ist.",
    success_back: "Zurück",
    contact_sent_title: "Standort wird geteilt",
    contact_sent_sub: "Lass diese SafeOut-Seite offen, damit dein Live-Standort für sie aktuell bleibt. Wenn du sie schließt, sehen sie deinen letzten Standort.",
    help_h: "Hilfe &amp; Info",
    help_sub: "Was SafeOut macht",
    help_who_label: "Wer wir sind",
    help_who_body: "Ein kostenloses Sicherheits-Tool. Scanne einen SafeOut-QR-Code, wo immer du dich unsicher fühlst, und erreiche sofort eine echte, geschulte Person &mdash; ohne App, ohne Konto. Unser Ziel: Menschenhandel stoppen und Menschen schützen.",
    help_buttons_label: "Was jeder Button macht",
    help_b_escort: "Zeigt die nächsten sicheren Orte auf einer Karte &mdash; Polizei, Gendarmerie, Krankenhaus/Notaufnahme &mdash; und öffnet die Navigation zum gewählten Ort. Du entscheidest, wohin; niemand vor Ort ist beteiligt.",
    help_b_contact: "Sendet einer Vertrauensperson eine Nachricht mit deinem Standort und der Bitte, dich sofort anzurufen.",
    help_b_112: "Nationaler Notruf (Polizei &middot; Rettung &middot; Feuerwehr). Teilt deinen Standort, ein Foto, einige Sekunden Audio und Ortsdaten mit den Einsatzkräften.",
    help_b_119: "Nationale Kinder-Hotline &mdash; kostenlos, rund um die Uhr, für alle unter 18 in Gefahr oder bei Missbrauch. Vertraulich.",
    help_data_label: "Was geteilt wird",
    help_data_body: "Nichts wird gesendet, bevor du den Alarm-Button drückst. Je nach Button teilt SafeOut: deinen Standort, Ort und Zeit, ein Foto und einige Sekunden Audio. Daten sind verschlüsselt und nur für geschultes Personal sichtbar. Du wirst jedes Mal gefragt.",
    help_hotlines_label: "Notrufnummern",
    hl_112_name: "Notruf", hl_112_note: "Polizei &middot; Rettung &middot; Feuerwehr",
    hl_119_name: "Kinder-Hotline", hl_119_note: "Kostenlos &middot; 24/7 &middot; vertraulich",
    hl_anitp_name: "Gegen Menschenhandel", hl_anitp_note: "Kostenlos &middot; 24/7 &middot; vertraulich",
    hl_dv_name: "Häusliche Gewalt", hl_dv_note: "Kostenlos &middot; 24/7",
    help_privacy: "Verschlüsselt &middot; DSGVO-konform &middot; niemals verkauft oder an Dritte weitergegeben.",
    disguise_title: "Seite in Wartung",
    disguise_sub: "Wir arbeiten an Verbesserungen.<br>Bitte schau bald wieder vorbei.",
    disguise_back: "&larr; zurück",
    sheet_title: "Jemanden mit deinem Live-Standort alarmieren",
    contact_msg: "Ich fühle mich nicht sicher. Verfolge meinen Live-Standort:",
    contact_note: "SafeOut schickt ihnen einen Live-Karten-Link per SMS und WhatsApp. Lass die Seite offen, damit dein Standort aktuell bleibt.",
    contact_send: "Alarm senden",
    contact_name_ph: "Dein Name (optional)",
    contact_sending: "Wird gesendet…",
    contact_alerted_title: "Alarm gesendet",
    contact_alerted_sub: "Wir haben {n} einen Link zu deinem Live-Standort geschickt. Lass diese SafeOut-Seite offen, damit er aktuell bleibt. Wenn du sie schließt, sehen sie deinen letzten Standort.",
    contact_err_number: "Prüfe die Nummer. Nutze das internationale Format, z. B. +40 7xx xxx xxx.",
    contact_err_limit: "Das Alarm-Limit ist vorerst erreicht. Schick den Link selbst:",
    contact_fallback: "Automatisches Senden hat nicht geklappt. Schick es per SMS:",
    contact_send_sms: "Per SMS senden",
    contact_sms_hint: "Deine SMS-App öffnet sich mit fertiger Nachricht und Live-Link: tippe nur auf Senden. Lass SafeOut offen, damit dein Standort aktuell bleibt.",
    contact_sms_title: "SMS senden",
    contact_sms_sub: "Deine SMS-App sollte sich mit fertiger Nachricht öffnen. Falls nicht, tippe auf den Button. Lass SafeOut offen, damit dein Standort aktuell bleibt.",
    contact_sms_open: "SMS öffnen",
    contact_pc_unavailable: "Automatisches Senden ist nicht eingerichtet, und ein Computer kann keine SMS senden. Nutze WhatsApp oder öffne SafeOut auf deinem Handy.",
    contact_failed_pc: "Automatisches Senden hat nicht geklappt. Nutze WhatsApp oder versuche es gleich noch einmal.",
    contact_send_wa: "Per WhatsApp senden",
    contact_wa_title: "WhatsApp-Nachricht senden",
    contact_wa_sub: "WhatsApp sollte sich mit fertiger Nachricht öffnen. Falls nicht, tippe auf den Button. Lass SafeOut offen, damit dein Standort aktuell bleibt.",
    contact_wa_open: "WhatsApp öffnen",
    contact_use_phone: "Für die Standortfreigabe wird empfohlen, SafeOut auf dem Handy zu nutzen. Auf einem Computer ist der Standort nur ungefähr, weil Computer kein GPS haben.",
    loc_label: "Standort",
    loc_searching: "Standort wird gesucht…",
    loc_denied: "Standort blockiert: erlaube ihn für diese Seite in den Browser-Einstellungen.",
    loc_unavailable: "Standort nicht verfügbar: schalte den Standort deines Handys ein.",
    loc_approx: "ungefähr",
    share_active: "Du teilst deinen Live-Standort",
    share_stop: "Stoppen",
    share_stop_confirm: "Standortfreigabe beenden? Deine Kontakte sehen, dass du sie beendet hast.",
    share_resumed_title: "Du teilst deinen Standort weiterhin",
    share_resumed_sub: "SafeOut hat die Freigabe fortgesetzt, deine Kontakte sehen deinen Standort wieder. Tippe oben auf „Stoppen“, um sie zu beenden.",
    contacts_open: "Aus Kontakten wählen",
    contacts_unsupported: "Dein Gerät kann keine Kontakte aus dem Browser wählen. Auf Android Chrome funktioniert es; auf iOS noch nicht.",
    sms_body: "Bitte ruf mich JETZT an. Ich bin an einem Ort, an dem ich mich nicht sicher fühle."
  }
};

let CUR_LANG = 'en';
let pendingType = null;

function setLang(lang) {
  CUR_LANG = ['ro', 'en', 'de'].includes(lang) ? lang : 'en';
  const dict = I18N[CUR_LANG];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key] !== undefined) el.innerHTML = dict[key];
  });
  ['ro', 'en', 'de'].forEach(l => {
    const b = document.getElementById('lang' + l.toUpperCase());
    if (b) b.classList.toggle('active', CUR_LANG === l);
  });
  try { localStorage.setItem('safeout_lang', CUR_LANG); } catch (e) { }
  document.documentElement.lang = CUR_LANG;
}

function initLang() {
  let lang = null;
  try { lang = localStorage.getItem('safeout_lang'); } catch (e) { }
  if (!lang) {
    const nav = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    lang = nav.startsWith('ro') ? 'ro' : nav.startsWith('de') ? 'de' : 'en';
  }
  setLang(lang);
}

// ---- 2. QR code lookup ----
const QR_ID = new URLSearchParams(window.location.search).get('q') || 'demo';
let currentQRInfo = null;

async function fetchQRInfo() {
  if (QR_ID === 'demo' || QR_ID === 'demo-venue') {
    currentQRInfo = { venue_name: "Demo location", placement: "Main area", city: "Oradea" };
    return;
  }
  try {
    // GET /qrcodes/:code (public) — also increments the scan counter server-side
    currentQRInfo = await api.getQr(QR_ID);
  } catch (error) {
    console.warn('QR not found on server, using fallback:', error.message || error);
    currentQRInfo = { venue_name: "Unknown location", placement: null, city: "Necunoscut" };
  }
}

// Browsers decide whether a position comes from GPS, Wi-Fi or the cell network; a web page can
// only ask for the most accurate source (enableHighAccuracy) and refuse cached positions
// (maximumAge: 0). The first fix is often coarse and GPS refines it within seconds, so we keep
// watching and return the most accurate fix seen: as soon as one is good enough, or after maxWaitMs.
const GPS_ACCURACY_M = 50;           // fixes at least this accurate are treated as GPS
const toLoc = (p) => ({
  lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy,
  method: p.coords.accuracy <= GPS_ACCURACY_M ? 'gps' : 'wifi',
});

function getLocation({ maxWaitMs = 8000, goodEnoughM = 25 } = {}) {
  return new Promise(resolve => {
    if (!navigator.geolocation) return resolve({ ...NO_LOCATION });
    let best = null, done = false, watchId = null, timer = null;
    const finish = () => {
      if (done) return;
      done = true;
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      clearTimeout(timer);
      resolve(best ? toLoc(best) : { ...NO_LOCATION });
    };
    watchId = navigator.geolocation.watchPosition(
      p => {
        if (!best || p.coords.accuracy < best.coords.accuracy) best = p;
        if (p.coords.accuracy <= goodEnoughM) finish();
      },
      err => { if (err.code === err.PERMISSION_DENIED) finish(); },   // other errors: keep waiting
      { enableHighAccuracy: true, maximumAge: 0, timeout: maxWaitMs }
    );
    timer = setTimeout(finish, maxWaitMs);
  });
}

// ---- 3. Evidence capture (photo / audio) ----
async function capturePhoto(facing) {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing } });
    const video = document.createElement('video');
    video.srcObject = stream;
    video.setAttribute('playsinline', '');
    await video.play();
    await new Promise(r => setTimeout(r, 600));
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    stream.getTracks().forEach(t => t.stop());
    return await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.7));
  } catch (e) { return null; }
}

async function captureBothPhotos() {
  const back = await capturePhoto('environment');
  const front = await capturePhoto('user');
  return { back, front };
}

async function captureAudio(seconds) {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks = [];
    rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
    const done = new Promise(resolve => { rec.onstop = () => resolve(); });
    rec.start();
    await new Promise(r => setTimeout(r, (seconds || 5) * 1000));
    rec.stop();
    await done;
    stream.getTracks().forEach(t => t.stop());
    if (!chunks.length) return null;
    return new Blob(chunks, { type: rec.mimeType || chunks[0].type || 'audio/webm' });
  } catch (e) { return null; }
}

// Uploads the captured Blobs as raw files. The update_token proves this device created the incident.
async function uploadEvidence(incidentId, updateToken, photos, audio) {
  if (!incidentId || !updateToken) return;
  const uploads = [];
  if (photos && photos.back) uploads.push(api.uploadEvidence(incidentId, 'photo', photos.back, updateToken));
  if (photos && photos.front) uploads.push(api.uploadEvidence(incidentId, 'photo', photos.front, updateToken));
  if (audio) uploads.push(api.uploadEvidence(incidentId, 'audio', audio, updateToken));
  const results = await Promise.allSettled(uploads);
  results.filter(r => r.status === 'rejected').forEach(r => console.warn('Evidence upload failed:', r.reason));
}

// ---- 4. Record incident (POST /incidents) ----
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
// Phones and tablets (iPadOS reports itself as a Mac with a touch screen).
const IS_MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
  || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const NO_LOCATION = { lat: null, lng: null, accuracy: null, method: 'unavailable' };

function qrFixedLocation() {
  if (currentQRInfo && currentQRInfo.latitude != null && currentQRInfo.longitude != null) {
    return { lat: Number(currentQRInfo.latitude), lng: Number(currentQRInfo.longitude), accuracy: 5, method: 'qr_fixed' };
  }
  return null;
}

async function recordIncident(situationType, extra = {}) {
  // Use a pre-fetched fix if given, else the QR's fixed coordinates, else live GPS.
  let loc;
  if (extra.__loc) {
    loc = extra.__loc;
    delete extra.__loc;
  } else if (qrFixedLocation()) {
    loc = qrFixedLocation();
  } else {
    loc = await getLocation();
  }

  const data = {
    situation_type: situationType,                                   // 'escort' | 'contact' | 'emergency'
    city: (currentQRInfo && currentQRInfo.city) || 'Necunoscut',     // required by backend
    qr_code_id: (currentQRInfo && typeof currentQRInfo.id === 'number') ? currentQRInfo.id : null,
    venue_name: (currentQRInfo && currentQRInfo.venue_name) || null,
    placement: (currentQRInfo && currentQRInfo.placement) || null,
    latitude: loc.lat,
    longitude: loc.lng,
    location_accuracy_m: loc.accuracy,
    location_method: loc.method === 'unavailable' ? null : loc.method,
    live_tracking: false,
    ...extra
  };

  try {
    // keepalive: the request completes even if the dialer/WhatsApp backgrounds the page.
    return await api.createIncident(data, { keepalive: true });
  } catch (error) {
    console.error('Incident POST failed:', error);
    return null;
  }
}

// ---- 5. Screen navigation ----
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}
function goHome() { closeSheet(); showScreen('screen-main'); }
function showHelp() { showScreen('screen-help'); }

// action: optional { href, label, newTab } for a link button (e.g. "Open SMS").
function setSuccess(title, sub, action = null) {
  const t = document.querySelector('#screen-success [data-i18n="success_title"]');
  const s = document.querySelector('#screen-success [data-i18n="success_sub"]');
  const a = document.getElementById('successAction');
  if (t) t.textContent = title;
  if (s) s.textContent = sub;
  if (a) {
    a.hidden = !action;
    if (action) {
      a.href = action.href; a.textContent = action.label;
      if (action.newTab) { a.target = '_blank'; a.rel = 'noopener'; } else { a.removeAttribute('target'); a.removeAttribute('rel'); }
    } else { a.removeAttribute('href'); }
  }
}

// ---- 6. Minimal action screen ----
function showAct(type) {
  pendingType = type;
  const d = I18N[CUR_LANG];
  const numEl = document.getElementById('actNum');
  const subEl = document.getElementById('actSub');
  const btnEl = document.getElementById('actAlert');

  if (type === 'escort') {
    numEl.className = 'act-num word blue'; numEl.innerHTML = d.escort_label;
    subEl.textContent = d.act_sub_escort;
    btnEl.className = 'act-alert blue'; btnEl.textContent = d.alert_escort;
  } else if (type === '112') {
    numEl.className = 'act-num big red'; numEl.textContent = '112';
    subEl.textContent = d.act_sub_112;
    btnEl.className = 'act-alert red'; btnEl.textContent = d.alert_112;
  } else if (type === '119') {
    numEl.className = 'act-num big yellow'; numEl.textContent = '119';
    subEl.textContent = d.act_sub_119;
    btnEl.className = 'act-alert yellow'; btnEl.textContent = d.alert_119;
  }
  showScreen('screen-act');
}

async function confirmAct() {
  const type = pendingType || 'escort';

  // Dial emergency numbers (tel: works without further gesture)
  if (type === '112') setTimeout(() => { window.location.href = 'tel:112'; }, 600);
  if (type === '119') setTimeout(() => { window.location.href = 'tel:119'; }, 600);

  const dd = I18N[CUR_LANG];
  setSuccess(dd.success_title, dd.success_sub);
  showScreen('screen-success');

  let stype = 'escort', vmsg = null, withEvidence = false, live = false;
  if (type === '112') { stype = 'emergency'; vmsg = '112'; withEvidence = true; live = true; }
  else if (type === '119') { stype = 'emergency'; vmsg = '119 (Linia Copilului)'; live = true; }

  const extra = {};
  if (vmsg) extra.victim_message = vmsg;
  if (live) extra.live_tracking = true;

  // Start capturing evidence right away, in parallel with creating the incident: the dialer
  // takes over the screen within a second, and browsers may pause the camera/mic after that.
  const photosP = withEvidence ? captureBothPhotos().catch(() => null) : null;
  const audioP = withEvidence ? captureAudio(5).catch(() => null) : null;

  // Create the incident immediately. Don't wait for a GPS fix (that can take 15 s): use the
  // QR code's fixed location if it has one, and let live tracking send GPS as soon as it arrives.
  if (live) extra.__loc = qrFixedLocation() || NO_LOCATION;
  const res = await recordIncident(stype, extra);

  // Live location: keep sending the victim's position to dispatch while the page stays open.
  if (live && res && res.id && res.update_token) {
    startLiveTracking(res.id, res.update_token, res.city, accuracyOf(res), res.share_token);
  }

  // Upload each file as soon as it is captured (photos take ~1 s, audio 5 s).
  if (withEvidence && res && res.id && res.update_token) {
    await Promise.allSettled([
      photosP.then(photos => uploadEvidence(res.id, res.update_token, photos, null)),
      audioP.then(audio => uploadEvidence(res.id, res.update_token, null, audio)),
    ]);
  }
}

// ---- 6b. Live location tracking (112 / 119) ----
// Sends the victim's position to the server as it changes, so dispatch can follow
// the moving dot even if the victim can't say where they are. Browsers only allow this
// while the page is open and visible. When it is hidden or closed, the last position is
// sent one final time, and the contact's map shows it as the last known location.
const HEARTBEAT_MS = 30000;   // fresh fix even when standing still, so the map isn't "stale"
let liveWatchId = null, liveHeartbeat = null, liveLastSent = 0, liveLastAccuracy = Infinity;
let liveIncidentId = null, liveToken = null, liveCity = null, liveLatestPos = null, liveSentPos = null;

function sendFix(pos, { keepalive = false } = {}) {
  if (liveIncidentId == null || !liveToken) return;
  liveLastSent = Date.now();
  liveSentPos = pos;
  liveLastAccuracy = pos.coords.accuracy;
  api.updateLocation(liveIncidentId, {
    latitude: pos.coords.latitude,
    longitude: pos.coords.longitude,
    location_accuracy_m: pos.coords.accuracy,
    update_token: liveToken,
    city: liveCity
  }, { keepalive }).catch((e) => {
    // Stopped from another tab or device: stop here too.
    if (e && e.status === 409) endShare();
  });
}

// Page hidden (screen locked, app switched) or closing: send the latest position one last
// time. keepalive lets the request finish after the page is gone.
function sendLastKnown() {
  if (!liveLatestPos || liveWatchId === null) return;
  // Hiding and closing often come together: don't send the same position twice.
  if (liveLatestPos === liveSentPos && Date.now() - liveLastSent < 2000) return;
  sendFix(liveLatestPos, { keepalive: true });
}

// Send at most one update every 8 s, except when accuracy improves a lot (e.g. GPS locks on
// after a coarse network fix): then send right away, at most every 1 s. A fix much worse than
// one sent in the last 30 s is skipped, so a coarse network fix never overwrites a GPS fix.
function shouldSend(pos) {
  const since = Date.now() - liveLastSent;
  const acc = pos.coords.accuracy;
  if (since < 30000 && acc > Math.max(liveLastAccuracy * 2, GPS_ACCURACY_M)) return false;
  if (since >= 8000) return true;
  return since >= 1000 && acc < liveLastAccuracy / 2;
}

// Accuracy (metres) of the location the incident was created with; pg numerics arrive as strings.
const accuracyOf = (inc) => (inc && inc.latitude != null && inc.location_accuracy_m != null ? Number(inc.location_accuracy_m) : undefined);

// initialAccuracy: accuracy of the fix the incident was created with, if any.
// shareToken: the contact's link token, remembered so a reloaded page can resume the share.
function startLiveTracking(incidentId, token, city, initialAccuracy, shareToken = null) {
  stopLiveTracking();
  if (!navigator.geolocation) return;
  liveIncidentId = incidentId; liveToken = token; liveCity = city;
  saveShare({ id: incidentId, update_token: token, city, share_token: shareToken });
  showShareBar(true);
  setLocState(Number.isFinite(initialAccuracy) ? 'ok' : 'searching', Number.isFinite(initialAccuracy) ? initialAccuracy : null);
  const hasFix = Number.isFinite(initialAccuracy);
  liveLastSent = hasFix ? Date.now() : 0;
  liveLastAccuracy = hasFix ? initialAccuracy : Infinity;
  liveWatchId = navigator.geolocation.watchPosition(
    pos => { liveLatestPos = pos; setLocState('ok', pos.coords.accuracy); if (shouldSend(pos)) sendFix(pos); },
    err => {
      if (err.code === err.PERMISSION_DENIED) setLocState('denied');
      else if (!liveLatestPos) setLocState('unavailable');
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 }
  );
  // The phone only reports a new position when it moves; ask for one regularly so the
  // contact can tell "standing still" from "page closed".
  liveHeartbeat = setInterval(() => {
    if (document.visibilityState !== 'visible' || Date.now() - liveLastSent < HEARTBEAT_MS - 1000) return;
    // A phone that hasn't moved may not produce a new fix; then resend the latest one. It is
    // still where the phone is, and the update tells the contact the page is still open.
    navigator.geolocation.getCurrentPosition(
      pos => { liveLatestPos = pos; sendFix(pos); },
      () => { if (liveLatestPos) sendFix(liveLatestPos); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, HEARTBEAT_MS / 2);   // check twice per period, so a slow fix can't stretch the gap much
}

// ---- 6c. Remembering the share across reloads ----
// Phones often discard a background tab (e.g. while WhatsApp is open) and reload it later,
// which used to lose the share. The active share is kept in localStorage and resumed when
// SafeOut opens again, until the person taps Stop.
const SHARE_KEY = 'safeout_share';
function saveShare(share) { try { localStorage.setItem(SHARE_KEY, JSON.stringify(share)); } catch (e) { /* private mode */ } }
function clearShare() { try { localStorage.removeItem(SHARE_KEY); } catch (e) { /* ignore */ } }
function loadShare() {
  try {
    const s = JSON.parse(localStorage.getItem(SHARE_KEY) || 'null');
    return s && Number.isInteger(s.id) && typeof s.update_token === 'string' && typeof s.city === 'string' ? s : null;
  } catch (e) { return null; }
}
function showShareBar(show) {
  const bar = document.getElementById('shareBar');
  if (bar) bar.hidden = !show;
}

function resumeShare() {
  const share = loadShare();
  if (!share) return;
  if (share.share_token) contactIncident = { id: share.id, update_token: share.update_token, share_token: share.share_token, city: share.city };
  startLiveTracking(share.id, share.update_token, share.city, undefined, share.share_token || null);
  const d = I18N[CUR_LANG];
  setSuccess(d.share_resumed_title, d.share_resumed_sub);
  showScreen('screen-success');
}

// Ends the share on this device; the contact's map keeps the last location, marked stopped.
function endShare() {
  stopLiveTracking();
  clearShare();
  contactIncident = null;
  showShareBar(false);
}

async function stopSharing() {
  const share = loadShare();
  if (!window.confirm(I18N[CUR_LANG].share_stop_confirm)) return;
  endShare();
  if (share) {
    api.stopSharing(share.id, { update_token: share.update_token, city: share.city }, { keepalive: true }).catch(() => {});
  }
  goHome();
}

function stopLiveTracking() {
  if (liveWatchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(liveWatchId);
  liveWatchId = null; liveIncidentId = null; liveToken = null; liveCity = null; liveLatestPos = null;
  if (liveHeartbeat) { clearInterval(liveHeartbeat); liveHeartbeat = null; }
}

// ---- 7. Contact sheet ("Call somebody" / "Anunță pe cineva") ----
// How the trusted contact is alerted depends on what is possible:
//  - the server can send (GET /messaging/status): SafeOut texts the live link itself and the
//    person stays on this page;
//  - it can't, on a phone: the phone's SMS app opens with the message and link filled in;
//  - it can't, on a computer: explain that, since a computer can't send SMS.
// The position keeps updating on the server while this page is open.
let contactIncident = null;   // one incident (and one tracking link) for every contact alerted
let sheetLocator = null;      // location lookup started when the sheet opens
let messagingStatusP = null;  // cached GET /messaging/status
let sheetMode = 'auto';       // 'auto' | 'sms' | 'unavailable'

// Watches the position and keeps the best recent fix. Unlike getLocation(), it never throws a
// fix away: whatever it has when the person taps "send" is used.
function startLocator() {
  const s = { best: null, state: 'searching', watchId: null, waiters: [] };
  const wake = () => s.waiters.splice(0).forEach(f => f());
  if (!navigator.geolocation) { s.state = 'unavailable'; return s; }
  s.watchId = navigator.geolocation.watchPosition(
    p => {
      const b = s.best;
      if (!b || p.coords.accuracy <= b.coords.accuracy || p.timestamp - b.timestamp > 30000) s.best = p;
      s.state = 'ok';
      setLocState('ok', s.best.coords.accuracy);
      wake();
    },
    err => {
      if (err.code === err.PERMISSION_DENIED) { s.state = 'denied'; setLocState('denied'); wake(); }
      else if (!s.best) { s.state = 'unavailable'; setLocState('unavailable'); }
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 }
  );
  return s;
}
function stopLocator(s) {
  if (s && s.watchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(s.watchId);
}
// Resolves as soon as there is a fix (or location is blocked), or after maxMs.
function waitForFix(s, maxMs) {
  if (s.best || s.state === 'denied' || s.state === 'unavailable' && !navigator.geolocation) return Promise.resolve();
  return new Promise(r => { s.waiters.push(r); setTimeout(r, maxMs); });
}

// Location status, shown in the sheet and in the sharing bar, so a blocked or approximate
// location is never silent.
let locState = { state: 'searching', accuracy: null };
function fmtAccuracy(m) {
  const d = I18N[CUR_LANG];
  const txt = m < 1000 ? '±' + Math.round(m) + ' m' : '±' + (m / 1000).toFixed(1) + ' km';
  return m > 100 ? txt + ' (' + d.loc_approx + ')' : txt;
}
function locStateText() {
  const d = I18N[CUR_LANG];
  if (locState.state === 'ok' && locState.accuracy != null) return d.loc_label + ' ' + fmtAccuracy(locState.accuracy);
  return d['loc_' + locState.state] || d.loc_searching;
}
function setLocState(state, accuracy = null) {
  locState = { state, accuracy };
  const text = locStateText();
  const bad = state === 'denied' || state === 'unavailable';
  ['contactLoc', 'shareLoc'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('err', bad);
  });
}

function setSheetMode(mode) {
  sheetMode = mode;
  const d = I18N[CUR_LANG];
  const alertBtn = document.getElementById('contactAlertBtn');
  const smsBtn = document.getElementById('contactSmsBtn');
  const note = document.getElementById('contactNote');
  if (alertBtn) { alertBtn.hidden = mode !== 'auto'; alertBtn.disabled = false; }
  if (smsBtn) { smsBtn.hidden = mode !== 'sms'; smsBtn.disabled = false; }
  const waBtn = document.getElementById('contactWaBtn');
  if (waBtn) { waBtn.hidden = false; waBtn.disabled = false; }   // WhatsApp works everywhere
  if (note) {
    note.hidden = mode === 'unavailable';
    note.textContent = mode === 'sms' ? d.contact_sms_hint : d.contact_note;
  }
  if (mode === 'unavailable') setContactStatus(d.contact_pc_unavailable);
}

function openSheet() {
  const sheet = document.getElementById('sheetOverlay');
  if (!sheet) return;
  const d = I18N[CUR_LANG];
  const pickWrap = document.getElementById('contactPickWrap');
  if (pickWrap) {
    const supported = ('contacts' in navigator && 'ContactsManager' in window);
    pickWrap.innerHTML = supported
      ? `<button class="contact-pick" onclick="pickContact()">${d.contacts_open}</button>`
      : '';
  }
  const name = document.getElementById('contactSender');
  if (name) name.placeholder = d.contact_name_ph;
  setContactStatus('');
  // On a computer, recommend the phone: no GPS, so the shared location is only approximate.
  const pcNote = document.getElementById('contactPcNote');
  if (pcNote) { pcNote.hidden = IS_MOBILE; pcNote.textContent = d.contact_use_phone; }

  // Start looking for a fix now, while the person types the number, so the incident (and
  // the contact's map) has a location from the start.
  if (liveWatchId === null && !qrFixedLocation()) {
    if (!sheetLocator) sheetLocator = startLocator();
    setLocState(sheetLocator.state, sheetLocator.best ? sheetLocator.best.coords.accuracy : null);
  } else {
    setLocState(locState.state, locState.accuracy);
  }

  // Choose the action before the person taps.
  ['contactAlertBtn', 'contactSmsBtn', 'contactWaBtn'].forEach(id => {
    const b = document.getElementById(id);
    if (b) b.disabled = true;
  });
  if (!messagingStatusP) messagingStatusP = api.messagingStatus().catch(() => ({ available: false }));
  messagingStatusP.then(st => setSheetMode(st && st.available ? 'auto' : IS_MOBILE ? 'sms' : 'unavailable'));

  sheet.classList.add('open');
}
function closeSheet() {
  const sheet = document.getElementById('sheetOverlay');
  if (sheet) sheet.classList.remove('open');
}

function setContactStatus(text, isError = false) {
  const el = document.getElementById('contactStatus');
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('err', isError);
}

// Android only: fill the number field from the address book.
async function pickContact() {
  try {
    const contacts = await navigator.contacts.select(['tel'], { multiple: false });
    if (contacts && contacts.length && contacts[0].tel && contacts[0].tel[0]) {
      const input = document.getElementById('contactNumber');
      if (input) input.value = contacts[0].tel[0];
    }
  } catch (e) { /* cancelled */ }
}

// Creates the contact incident once, with the best location found so far (waiting at most
// maxWaitMs if there is none yet), and makes sure live tracking runs for it.
async function ensureContactIncident({ maxWaitMs = 5000 } = {}) {
  if (!contactIncident) {
    let loc = qrFixedLocation();
    let seed = null;
    if (!loc) {
      if (!sheetLocator) sheetLocator = startLocator();
      await waitForFix(sheetLocator, maxWaitMs);
      seed = sheetLocator.best;
      loc = seed ? toLoc(seed) : { ...NO_LOCATION };
    }
    const res = await recordIncident('contact', { live_tracking: true, __loc: loc });
    if (!(res && res.id && res.update_token && res.share_token)) return { failed: true, loc };
    contactIncident = res;
    stopLocator(sheetLocator);
    startLiveTracking(res.id, res.update_token, res.city, accuracyOf(res), res.share_token);
    // Hand the fix over, so it is sent even if the person leaves before the next one arrives.
    if (seed && !liveLatestPos) liveLatestPos = seed;
    sheetLocator = null;
  } else if (liveIncidentId !== contactIncident.id) {
    startLiveTracking(contactIncident.id, contactIncident.update_token, contactIncident.city,
      accuracyOf(contactIncident), contactIncident.share_token);
  }
  return contactIncident;
}

function readContactNumber() {
  const d = I18N[CUR_LANG];
  const input = document.getElementById('contactNumber');
  const phone = input ? input.value.trim() : '';
  if (phone.replace(/\D/g, '').length < 6) {   // the server does the real validation
    setContactStatus(d.contact_err_number, true);
    if (input) input.focus();
    return null;
  }
  return phone;
}

// Automatic path: the server sends the alert; the page stays here.
async function alertContact() {
  const d = I18N[CUR_LANG];
  const nameInput = document.getElementById('contactSender');
  const btn = document.getElementById('contactAlertBtn');
  const phone = readContactNumber();
  if (!phone) return;

  if (btn) btn.disabled = true;
  setContactStatus(d.contact_sending);
  try {
    const inc = await ensureContactIncident();
    if (!inc || inc.failed) throw new Error('incident not created');

    const res = await api.notifyContact(inc.id, inc.update_token, {
      phone, lang: CUR_LANG, sender_name: nameInput ? nameInput.value.trim() : '',
    });
    api.recordContactPing().catch(() => {});
    setSuccess(d.contact_alerted_title, d.contact_alerted_sub.replace('{n}', res && res.recipient ? res.recipient : phone));
    const input = document.getElementById('contactNumber');
    if (input) input.value = '';
    closeSheet();
    showScreen('screen-success');
  } catch (e) {
    if (e && e.status === 400) {
      setContactStatus(d.contact_err_number, true);
    } else if (IS_MOBILE) {
      setSheetMode('sms');
      setContactStatus(e && e.status === 429 ? d.contact_err_limit : d.contact_fallback, true);
    } else {
      setContactStatus(d.contact_failed_pc, true);   // the WhatsApp button stays available
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

function smsUrl(number, body) {
  const num = number.replace(/[^\d+]/g, '');
  const sep = /(iPhone|iPad|Macintosh)/.test(navigator.userAgent) ? '&' : '?';
  return 'sms:' + num + sep + 'body=' + encodeURIComponent(body);
}

// Creates the incident (short wait only: the phone may refuse to open another app long after
// the tap) and returns the message with the live link.
async function prepareContactMessage() {
  const d = I18N[CUR_LANG];
  const inc = await ensureContactIncident({ maxWaitMs: 2000 });
  let link = '';
  if (inc && !inc.failed) {
    link = window.location.origin + '/track?t=' + encodeURIComponent(inc.share_token);
  } else if (inc && inc.loc && inc.loc.lat && inc.loc.lng) {
    link = 'https://maps.google.com/?q=' + inc.loc.lat + ',' + inc.loc.lng;   // static link
  }
  api.recordContactPing().catch(() => {});
  return d.contact_msg + (link ? ' ' + link : '') + ' (SafeOut)';
}

// WhatsApp, on any device and whether or not automatic sending works.
// Phone: the whatsapp:// app link hands over to the app and leaves this page loaded.
// Computer: WhatsApp Web opens in a new tab, never in this one (that would stop tracking).
async function sendViaWhatsApp() {
  const d = I18N[CUR_LANG];
  const phone = readContactNumber();
  if (!phone) return;
  const btn = document.getElementById('contactWaBtn');
  if (btn) btn.disabled = true;
  setContactStatus(d.contact_sending);

  const text = encodeURIComponent(await prepareContactMessage());
  let wa = phone.replace(/\D/g, '');
  if (wa.startsWith('00')) wa = wa.slice(2);
  else if (wa.startsWith('0')) wa = '40' + wa.slice(1);   // Romanian local -> international
  const url = IS_MOBILE ? 'whatsapp://send?phone=' + wa + '&text=' + text
                        : 'https://wa.me/' + wa + '?text=' + text;

  // The "Open WhatsApp" button always works, even if the automatic opening below is blocked.
  setSuccess(d.contact_wa_title, d.contact_wa_sub, { href: url, label: d.contact_wa_open, newTab: !IS_MOBILE });
  showScreen('screen-success');
  closeSheet();
  setContactStatus('');
  if (btn) btn.disabled = false;
  if (IS_MOBILE) {
    window.location.href = url;
  } else {
    const win = window.open(url, '_blank');
    if (win) win.opener = null;
  }
}

// Phone without automatic sending: open the SMS app with the message and live link filled in.
// The SMS app is a separate app, so this page stays loaded underneath.
async function sendViaSms() {
  const d = I18N[CUR_LANG];
  const phone = readContactNumber();
  if (!phone) return;
  const btn = document.getElementById('contactSmsBtn');
  if (btn) btn.disabled = true;
  setContactStatus(d.contact_sending);

  const url = smsUrl(phone, await prepareContactMessage());

  // The success screen also has an "Open SMS" button: a tap on it always works, even if the
  // phone blocked the automatic opening below.
  setSuccess(d.contact_sms_title, d.contact_sms_sub, { href: url, label: d.contact_sms_open });
  showScreen('screen-success');
  closeSheet();
  setContactStatus('');
  if (btn) btn.disabled = false;
  window.location.href = url;
}

// ---- 7b. "Get me out" -> map + nearest safe places ----
let escortMap = null, escortLayer = null;

function showEscort() {
  showScreen('screen-escort');
  setTimeout(initEscort, 80);
}

function initEscort() {
  if (typeof L === 'undefined') {           // Leaflet CDN not available
    const el = document.getElementById('escortList');
    if (el) el.innerHTML = `<div class="escort-hint">${I18N[CUR_LANG].escort_none}</div>`;
    return;
  }
  if (!escortMap) {
    escortMap = L.map('escortMap', { zoomControl: true, attributionControl: true }).setView([47.0722, 21.9211], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(escortMap);
    escortLayer = L.layerGroup().addTo(escortMap);
  }
  escortMap.invalidateSize();
  escortLocate();
}

async function escortLocate() {
  const d = I18N[CUR_LANG];
  const listEl = document.getElementById('escortList');
  listEl.innerHTML = `<div class="escort-hint">${d.escort_loading}</div>`;
  const loc = await getLocation();
  if (!loc.lat || !loc.lng) {
    listEl.innerHTML = `<div class="escort-hint">${d.escort_denied}</div>`;
    return;
  }
  escortLayer.clearLayers();
  escortMap.setView([loc.lat, loc.lng], 15);
  L.circleMarker([loc.lat, loc.lng], { radius: 8, color: '#4ecfaa', fillColor: '#4ecfaa', fillOpacity: 0.9, weight: 2 }).addTo(escortLayer);
  loadNearby(loc.lat, loc.lng);
}

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000, toRad = x => x * Math.PI / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// Parse an Overpass response into the 3 nearest places (exported for testing)
function parseNearby(data, lat, lng, d) {
  return (data.elements || []).map(el => {
    const plat = el.lat != null ? el.lat : (el.center && el.center.lat);
    const plng = el.lon != null ? el.lon : (el.center && el.center.lon);
    if (plat == null || plng == null) return null;
    const amenity = el.tags && el.tags.amenity;
    const kind = amenity === 'hospital' ? 'hospital' : 'police';
    return {
      name: (el.tags && el.tags.name) || (kind === 'hospital' ? d.type_hospital : d.type_police),
      type: kind === 'hospital' ? d.type_hospital : d.type_police,
      kind, lat: plat, lng: plng,
      dist: haversine(lat, lng, plat, plng)
    };
  }).filter(Boolean).sort((a, b) => a.dist - b.dist).slice(0, 3);
}

async function loadNearby(lat, lng) {
  const d = I18N[CUR_LANG];
  const listEl = document.getElementById('escortList');
  const q = `[out:json][timeout:8];(node["amenity"="police"](around:5000,${lat},${lng});way["amenity"="police"](around:5000,${lat},${lng});node["amenity"="hospital"](around:5000,${lat},${lng});way["amenity"="hospital"](around:5000,${lat},${lng}););out center 40;`;
  let data;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 9000);
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'data=' + encodeURIComponent(q),
      signal: ctrl.signal
    });
    clearTimeout(t);
    data = await res.json();
  } catch (e) {
    listEl.innerHTML = `<div class="escort-hint">${d.escort_none}</div>`;
    return;
  }

  const items = parseNearby(data, lat, lng, d);
  if (!items.length) {
    listEl.innerHTML = `<div class="escort-hint">${d.escort_none}</div>`;
    return;
  }

  const policeIco = '<svg viewBox="0 0 24 24" stroke="#a0aaff"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>';
  const hospIco = '<svg viewBox="0 0 24 24" stroke="#ff8080"><path d="M12 8v8M8 12h8"/><rect x="3" y="3" width="18" height="18" rx="3"/></svg>';

  listEl.innerHTML = items.map(it => {
    const dist = it.dist < 1000 ? Math.round(it.dist) + ' m' : (it.dist / 1000).toFixed(1) + ' km';
    const ico = it.kind === 'hospital' ? hospIco : policeIco;
    return `<button class="place-item" onclick="openDirections(${it.lat},${it.lng})">
      <div class="place-ico ${it.kind}">${ico}</div>
      <div class="place-body"><div class="place-name">${escapeHtml(it.name)}</div><div class="place-type">${it.type}</div></div>
      <div class="place-dist">${dist}</div><div class="place-go">&rsaquo;</div>
    </button>`;
  }).join('');

  items.forEach(it => {
    const color = it.kind === 'hospital' ? '#ff6b6b' : '#7b8fff';
    L.circleMarker([it.lat, it.lng], { radius: 7, color, fillColor: color, fillOpacity: 0.85, weight: 2 })
      .addTo(escortLayer).bindPopup(escapeHtml(it.name));
  });
}

function openDirections(lat, lng) {
  window.location.href = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`;
}

function mapsSearch(cat) {
  const d = I18N[CUR_LANG];
  const q = { police: d.q_police, gendarmerie: d.q_gendarmerie, hospital: d.q_hospital, pharmacy: d.q_pharmacy }[cat] || cat;
  window.location.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
}

// ---- 8. Expose for inline onclick handlers ----
window.setLang = setLang;
window.goHome = goHome;
window.showHelp = showHelp;
window.showAct = showAct;
window.confirmAct = confirmAct;
window.openSheet = openSheet;
window.closeSheet = closeSheet;
window.pickContact = pickContact;
window.sendViaSms = sendViaSms;
window.sendViaWhatsApp = sendViaWhatsApp;
window.alertContact = alertContact;
window.stopSharing = stopSharing;
window.showEscort = showEscort;
window.openDirections = openDirections;
window.mapsSearch = mapsSearch;

// ---- 9. Init ----
document.addEventListener('DOMContentLoaded', () => {
  initLang();
  fetchQRInfo();
  resumeShare();

  // When the victim returns to SafeOut (after opening WhatsApp/the dialer), push a
  // fresh position immediately so the contact's live link resumes updating.
  window.addEventListener('pagehide', sendLastKnown);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { sendLastKnown(); return; }
    if (document.visibilityState === 'visible' && liveWatchId !== null && navigator.geolocation) {
      liveLastSent = 0;
      navigator.geolocation.getCurrentPosition(
        p => { liveLatestPos = p; sendFix(p); }, () => {},
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    }
  });

  // disguise: double-tap the logo -> maintenance screen
  const logoEl = document.querySelector('.logo-img');
  if (logoEl) {
    let taps = 0, timer;
    logoEl.addEventListener('click', () => {
      taps++;
      clearTimeout(timer);
      if (taps >= 2) { showScreen('screen-disguise'); taps = 0; }
      else timer = setTimeout(() => taps = 0, 500);
    });
  }

  // tap outside the sheet to close
  const overlay = document.getElementById('sheetOverlay');
  if (overlay) overlay.addEventListener('click', e => { if (e.target === overlay) closeSheet(); });
});
