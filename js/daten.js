/* Betriebsdaten – die einzige Stelle für Name, Kontakt, Zeiten und Adresse.
   Quellen: bisherige Website ponik.de, Handelsregister (North Data), Angaben von DK Sites – siehe _unterlagen/FAKTEN.md.
   Das Objekt ist reines JSON (doppelte Anführungszeichen, keine Kommentare darin), weil tools/seiten.py es ebenfalls liest.
   Nach einer Änderung lädt die Seite die Werte beim Öffnen neu (js/seite.js); für Suchmaschinen und Besucher
   ohne JavaScript danach einmal `python3 tools/seiten.py` ausführen.
   zeiten: null = nicht bestätigt (Status zeigt „Bürozeiten folgen“). Sonst 0 = Sonntag … 6 = Samstag, je Tag eine Liste von [von, bis].
   demoZeiten: nur mit ?demo=1 aktiv und sichtbar als „Beispielzeiten“ gekennzeichnet – vor dem Livegang entfernen.
   antwortzeit: null = nicht bestätigt, es wird keine Antwortzeit versprochen. */
export const DATEN = {
  "name": "Ponik GmbH",
  "marke": "Ponik",
  "unterzeile": "Dachdeckerei-Meisterbetrieb",
  "ansprechpartner": "Eldin Ponik",
  "telefonAnzeige": "06854 90 88 35",
  "telefon": "+496854908835",
  "email": "info@ponik.de",
  "strasse": "Am Bahnhof 13",
  "plz": "66606",
  "ort": "St. Wendel",
  "ortsteil": "Bliesen",
  "region": "Saarland",
  "landkreis": "Landkreis St. Wendel",
  "routeUrl": "https://www.google.com/maps/search/?api=1&query=Ponik%20GmbH%2C%20Am%20Bahnhof%2013%2C%2066606%20St.%20Wendel",
  "googleProfilUrl": "https://www.google.com/maps/search/?api=1&query=Ponik%20Dachdeckerei%20St.%20Wendel",
  "zeiten": null,
  "zeitenText": "Bürozeiten folgen",
  "demoZeiten": {
    "0": [], "1": [["07:00", "16:00"]], "2": [["07:00", "16:00"]], "3": [["07:00", "16:00"]],
    "4": [["07:00", "16:00"]], "5": [["07:00", "13:00"]], "6": []
  },
  "demoZeitenText": "Beispielzeiten: Mo–Do 7–16 Uhr, Fr 7–13 Uhr",
  "sonderzeiten": [],
  "feiertageLand": "SL",
  "antwortzeit": null,
  "bewertungSchnitt": "5,0",
  "bewertungAnzahl": 3,
  "bewertungQuelle": "Google",
  "bewertungStand": "10.11.2025",
  "bewertungHinweis": "laut Bewertungsübersicht auf ProvenExpert, Stand 10.11.2025"
};

export const tel = () => "tel:" + DATEN.telefon;
export const mail = (betreff, text) =>
  "mailto:" + DATEN.email + "?subject=" + encodeURIComponent(betreff) + (text ? "&body=" + encodeURIComponent(text) : "");
