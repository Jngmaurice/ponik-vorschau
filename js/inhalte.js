/* Wechselnde Inhalte: Leistungen, Galerie, häufige Fragen, Bauschritte der 3D-Bühne, Dachformen des Assistenten,
   Kapitel des Trickfilms „So läuft’s“ (ablauf: Titel und Text frei änderbar, "start" passt zur Animation – nicht ändern).
   Reines JSON innerhalb von INHALTE (doppelte Anführungszeichen), weil tools/seiten.py es ebenfalls liest.
   GALERIE ÄNDERN: In "galerie" einen Eintrag hinzufügen, entfernen oder umsortieren. "bild" ist der Dateistamm in
   assets/img/ (Bild vorher mit tools/bilder.py aufbereiten), "format" ist quer, hoch oder quadrat, "text" die
   Bildunterschrift (Ort und Jahr nur, wenn bekannt). Die Galerie auf betrieb.html liest diese Liste beim Laden.
   Leistungstexte beschreiben nur, was der Betrieb laut bisheriger Website anbietet – keine Preise, keine Zusagen. */
export const INHALTE = {
  "leistungen": [
    {
      "id": "steildach",
      "titel": "Steildach",
      "satz": "Steildach",
      "bild": "steildach",
      "alt": "Grau verputztes Mehrfamilienhaus mit anthrazitfarbenem Ziegeldach, Gaube und Erker",
      "kurz": "Neueindeckung und Sanierung für Neu- und Altbau.",
      "text": "Vom ersten Ziegel auf dem Neubau bis zur Sanierung eines alten Dachs: Wir decken Steildächer neu, tauschen verschlissene Eindeckungen aus und bringen Unterspannbahn, Lattung und Anschlüsse auf den heutigen Stand."
    },
    {
      "id": "flachdach",
      "titel": "Flachdach",
      "satz": "Flachdach",
      "bild": "flachdach",
      "alt": "Offener Unterstand aus hellem Holz mit flach geneigtem Dach, darunter ein grüner Traktor",
      "kurz": "Abdichtung für Garage, Anbau, Carport und Halle.",
      "text": "Flache und flach geneigte Dächer brauchen eine Abdichtung, die stehendes Wasser und Frost aushält. Wir bauen sie neu auf oder sanieren, wenn das alte Dach nicht mehr dicht ist."
    },
    {
      "id": "dachstuhl",
      "titel": "Dachstuhl",
      "satz": "Dachstuhl",
      "bild": "dachstuhl",
      "alt": "Ausgebautes Dachgeschoss mit sichtbaren hellen Holzsparren, Fenster und Holzboden",
      "kurz": "Neu gezimmert oder im Altbau ertüchtigt.",
      "text": "Der Dachstuhl trägt alles, was darüber kommt. Wir zimmern ihn für Neubauten, Pavillons und Anbauten und verstärken oder ersetzen Hölzer im Altbau, bevor neu gedeckt wird."
    },
    {
      "id": "daemmung",
      "titel": "Wärmedämmung",
      "satz": "Wärmedämmung",
      "bild": "daemmung",
      "alt": "Einfamilienhaus im Umbau mit neuem dunklem Ziegeldach und Gerüst an der Fassade",
      "kurz": "Weniger Heizkosten, wärmere Räume unterm Dach.",
      "text": "Wer das Dach neu deckt, sollte die Dämmung gleich mitdenken. Wir dämmen zwischen oder auf den Sparren und schließen sauber an Wand, Fenster und Kamin an."
    },
    {
      "id": "bauklempnerei",
      "titel": "Bauklempnerei",
      "satz": "Bauklempnerei",
      "bild": "bauklempnerei",
      "alt": "Handwerker auf einem neuen Dachstuhl aus hellem Holz, weitere Mitarbeiter darunter",
      "kurz": "Rinnen, Fallrohre, Kehlen und Blechanschlüsse.",
      "text": "Wo Wasser vom Dach muss, entscheidet das Blech. Dachrinnen, Fallrohre, Kehlen, Kamin- und Wandanschlüsse fertigen und montieren wir selbst."
    },
    {
      "id": "fassade",
      "titel": "Fassadentechnik",
      "satz": "Fassade",
      "bild": "fassade",
      "alt": "Dreigeschossiges Haus mit hellgrau verputzter Fassade, dunkelgrauen Faschen und Schieferdach",
      "kurz": "Verkleidung und Anschluss von Wand und Dach.",
      "text": "Dach und Fassade gehen an Ortgang, Traufe und Gaube ineinander über. Wir verkleiden Fassaden und Gauben und sorgen dafür, dass die Übergänge dicht bleiben."
    },
    {
      "id": "photovoltaik",
      "titel": "Solaranlagen und Photovoltaik",
      "satz": "Photovoltaik",
      "bild": "buehne-poster",
      "alt": "3D-Darstellung eines gedeckten Satteldachs mit Solarmodulen, Kamin und Dachrinne",
      "kurz": "Unterkonstruktion und Dach, die zur Anlage passen.",
      "text": "Eine Solaranlage ist nur so gut wie das Dach darunter. Wir planen Tragwerk, Eindeckung und Befestigung zusammen, damit Dach und Anlage lange halten."
    },
    {
      "id": "reparatur",
      "titel": "Reparatur und Wartung",
      "satz": "Reparatur",
      "bild": "reparatur",
      "alt": "Rohbau aus Ziegelsteinen mit fertigem dunklem Walmdach und Kamin",
      "kurz": "Kleine Schäden beheben, bevor große entstehen.",
      "text": "Ein verrutschter Ziegel, eine undichte Kehle, ein lockeres Blech: Wir finden die Ursache, reparieren und sagen Ihnen ehrlich, wie es um das Dach steht."
    },
    {
      "id": "sturmschaden",
      "titel": "Beseitigung von Sturmschäden",
      "satz": "Sturmschaden",
      "bild": "sturmschaden",
      "alt": "Mit Schieferschindeln verkleideter Kamin auf einem anthrazitfarbenen Ziegeldach",
      "kurz": "Sichern, decken, dicht machen.",
      "text": "Nach einem Sturm zählt, dass das Dach schnell wieder dicht ist. Rufen Sie an und beschreiben Sie den Schaden, Fotos per E-Mail helfen bei der Einschätzung."
    }
  ],
  "galerie": [
    {
      "bild": "pavillon-fertig",
      "format": "quer",
      "alt": "Achteckiger Holzpavillon mit rotem Ziegeldach und Dachrinne in einem Garten",
      "text": "Pavillon, fertig gedeckt"
    },
    {
      "bild": "pavillon-bau",
      "format": "quer",
      "alt": "Zwei Dachdecker auf dem offenen Dachstuhl eines achteckigen Holzpavillons",
      "text": "Derselbe Pavillon im Bau"
    },
    {
      "bild": "steildach",
      "format": "quadrat",
      "alt": "Grau verputztes Mehrfamilienhaus mit anthrazitfarbenem Ziegeldach, Gaube und Erker",
      "text": "Steildach mit Gaube"
    },
    {
      "bild": "sturmschaden",
      "format": "quadrat",
      "alt": "Mit Schieferschindeln verkleideter Kamin auf einem anthrazitfarbenen Ziegeldach",
      "text": "Kamin in Schiefer"
    },
    {
      "bild": "flachdach",
      "format": "quadrat",
      "alt": "Offener Unterstand aus hellem Holz mit flach geneigtem Dach, darunter ein grüner Traktor",
      "text": "Holzunterstand mit flachem Dach"
    },
    {
      "bild": "dachstuhl",
      "format": "quadrat",
      "alt": "Ausgebautes Dachgeschoss mit sichtbaren hellen Holzsparren, Fenster und Holzboden",
      "text": "Sichtbarer Dachstuhl im Ausbau"
    },
    {
      "bild": "fassade",
      "format": "quadrat",
      "alt": "Dreigeschossiges Haus mit hellgrau verputzter Fassade, dunkelgrauen Faschen und Schieferdach",
      "text": "Fassade und Mansarde"
    },
    {
      "bild": "daemmung",
      "format": "quadrat",
      "alt": "Einfamilienhaus im Umbau mit neuem dunklem Ziegeldach und Gerüst an der Fassade",
      "text": "Neues Dach, Fassade im Umbau"
    },
    {
      "bild": "reparatur",
      "format": "quadrat",
      "alt": "Rohbau aus Ziegelsteinen mit fertigem dunklem Walmdach und Kamin",
      "text": "Walmdach auf dem Rohbau"
    },
    {
      "bild": "bauklempnerei",
      "format": "quadrat",
      "alt": "Handwerker auf einem neuen Dachstuhl aus hellem Holz, weitere Mitarbeiter darunter",
      "text": "Richten eines Dachstuhls"
    },
    {
      "bild": "solar-zeichnung",
      "format": "quadrat",
      "alt": "Zeichnung eines Holztragwerks für ein Pultdach, darunter ein zweites Tragwerk in Seitenansicht",
      "text": "Erst gezeichnet: Tragwerk am Rechner"
    },
    {
      "bild": "messe",
      "format": "quer",
      "alt": "Zwei Männer an einem Messestand mit Ponik-Banner, Ziegelmusterwand und Blechmustern",
      "text": "Ponik auf einer Messe"
    }
  ],
  "schritte": [
    {
      "id": "zeichnung",
      "titel": "Erst gezeichnet",
      "leistung": "dachstuhl",
      "cta": "Dach planen lassen",
      "text": "Bevor gesägt wird, steht das Dach auf dem Bildschirm: Maße, Neigung, Sparrenabstand. So wissen Sie vorher, was gebaut wird."
    },
    {
      "id": "dachstuhl",
      "titel": "Dann gezimmert",
      "leistung": "dachstuhl",
      "cta": "Angebot für den Dachstuhl anfordern",
      "text": "Pfetten und Sparren tragen alles, was später kommt. Neu für den Neubau oder ertüchtigt im Altbau."
    },
    {
      "id": "daemmung",
      "titel": "Gedämmt und gelattet",
      "leistung": "daemmung",
      "cta": "Angebot für die Dämmung anfordern",
      "text": "Dämmung, Unterspannbahn und Lattung entscheiden, ob es unterm Dach im Winter warm und im Sommer erträglich bleibt."
    },
    {
      "id": "eindeckung",
      "titel": "Reihe für Reihe gedeckt",
      "leistung": "steildach",
      "cta": "Angebot fürs Steildach anfordern",
      "text": "Von der Traufe bis zum First, Ziegel für Ziegel. Ob Neubau oder Sanierung: Am Ende zählt, dass jede Reihe sitzt."
    },
    {
      "id": "blech",
      "titel": "Mit Blech abgeschlossen",
      "leistung": "bauklempnerei",
      "cta": "Angebot für Rinne und Blech anfordern",
      "text": "Firstkappe, Kaminverkleidung, Rinne und Fallrohr: Die Klempnerei machen wir selbst, damit das Wasser dorthin läuft, wo es hin soll."
    },
    {
      "id": "solar",
      "titel": "Und bereit für die Sonne",
      "leistung": "photovoltaik",
      "cta": "Angebot für Photovoltaik anfordern",
      "text": "Wer jetzt neu deckt, kann die Solaranlage gleich mitplanen. Dach und Module kommen dann aus einem Guss."
    }
  ],
  "dachformen": [
    {
      "id": "sattel",
      "titel": "Satteldach"
    },
    {
      "id": "walm",
      "titel": "Walmdach"
    },
    {
      "id": "pult",
      "titel": "Pultdach"
    },
    {
      "id": "flach",
      "titel": "Flachdach"
    },
    {
      "id": "zelt",
      "titel": "Zeltdach oder Pavillon"
    },
    {
      "id": "unbekannt",
      "titel": "Weiß ich nicht"
    }
  ],
  "zeitraeume": [
    "So bald wie möglich",
    "In den nächsten drei Monaten",
    "Später in diesem Jahr",
    "Erst einmal nur informieren"
  ],
  "fragen": [
    {
      "f": "Was kostet ein neues Dach ungefähr?",
      "a": "Das hängt von Fläche, Dachform, Material und vom Zustand darunter ab. Seriös lässt sich das erst nach einem Blick aufs Dach sagen. Schicken Sie uns die Eckdaten über den Dach-Assistenten, dann melden wir uns zur Abstimmung."
    },
    {
      "f": "Kommen Sie auch zu mir?",
      "a": "Unser Betrieb sitzt in St. Wendel im Saarland. Nennen Sie uns in der Anfrage Ihre Postleitzahl, dann sagen wir Ihnen direkt, ob wir zu Ihnen kommen.",
      "platzhalter": "Einsatzgebiet nicht bestätigt"
    },
    {
      "f": "Sind Sie ein Meisterbetrieb?",
      "a": "Ja. Ponik ist ein Dachdeckerei-Meisterbetrieb und in der Handwerksrolle des Saarlandes eingetragen."
    },
    {
      "f": "Machen Sie auch den Dachstuhl?",
      "a": "Ja. Wir zimmern Dachstühle für Neubauten, Anbauten und Pavillons und ertüchtigen alte Dachstühle, bevor neu gedeckt wird."
    },
    {
      "f": "Was tun nach einem Sturmschaden?",
      "a": "Rufen Sie uns an und beschreiben Sie, was passiert ist. Fotos vom Schaden per E-Mail an info@ponik.de helfen bei der Einschätzung."
    },
    {
      "f": "Können Dach und Photovoltaik zusammen geplant werden?",
      "a": "Ja. Wenn ohnehin neu gedeckt wird, lohnt es sich, Unterkonstruktion und Befestigung der Solaranlage gleich mit zu planen."
    },
    {
      "f": "Was brauchen Sie von mir für ein Angebot?",
      "a": "Die Dachform, ungefähr die Größe, Ihren Ort und was gemacht werden soll. Fotos vom Dach und ältere Pläne helfen, sind aber kein Muss."
    },
    {
      "f": "Machen Sie auch Fassade und Dämmung?",
      "a": "Ja, beides gehört zu unseren Leistungen. Oft lohnt es sich, Dach, Dämmung und Fassade zusammen zu planen, weil die Übergänge dann aus einer Hand kommen."
    }
  ],
  "ablauf": [
    {
      "id": "anruf",
      "start": 0,
      "titel": "Sie rufen an.",
      "text": "Ein Anruf genügt, oder Sie schreiben uns über die Anfrage. Wir hören zu und fragen nach, was am Dach los ist."
    },
    {
      "id": "hinfahrt",
      "start": 4.5,
      "titel": "Wir kommen vorbei.",
      "text": "Wir fahren zu Ihnen und sehen uns das Dach vor Ort an, statt aus der Ferne zu raten."
    },
    {
      "id": "drohne",
      "start": 9,
      "titel": "Die Drohne fliegt.",
      "text": "Eldin Ponik nimmt das Dach mit der Drohne auf. So sieht er es von oben, auch dort, wo man von der Leiter aus nicht hinkommt.",
      "platzhalter": "Drohnenaufnahmen laut Dustin, vom Kunden noch zu bestätigen"
    },
    {
      "id": "angebot",
      "start": 14.5,
      "titel": "Das Angebot kommt.",
      "text": "Zurück im Büro rechnen wir alles durch und schicken Ihnen ein schriftliches Angebot."
    },
    {
      "id": "planung",
      "start": 19.5,
      "titel": "Alles wird geplant.",
      "text": "Gerüst, Material und Termin stehen fest, bevor es losgeht."
    },
    {
      "id": "bau",
      "start": 22,
      "titel": "Und dann geht's zack, zack.",
      "text": "Altes Dach runter, Latten drauf, neue Ziegel, First drauf. Fertig ist das Dach."
    }
  ]
};
