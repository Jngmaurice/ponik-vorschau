/* Dach-Assistent (anfrage.html): vier Schritte, Live-Auftragszettel, 3D-Vorschau der Dachform, Prüfung beim Verlassen
   der Felder, Versand an /api/anfrage. Lokal (localhost, 127.0.0.1, *-vorschau.*) und mit ?testmodus ist der Versand aus:
   Die Danke-Ansicht sagt dann „Entwurf – Versand ist noch nicht aktiv“. Ohne JavaScript ist das Formular ein normaler
   POST (Server leitet mit 303 auf danke.html). Vorauswahl: ?leistung=<id>, ?form=<dachform>. */
import { DATEN, mail } from "./daten.js";
import { INHALTE } from "./inhalte.js";
import { ruhig, params } from "./seite.js";

const form = document.querySelector("[data-formular]");
if (form) {
  const $ = (s, r = form) => r.querySelector(s);
  const $$ = (s, r = form) => [...r.querySelectorAll(s)];
  const schritte = $$("fieldset[data-schritt]");
  const leiste = document.querySelector("[data-schrittleiste]");
  const zettel = document.querySelector("[data-zettel]");
  const danke = document.querySelector("[data-danke]");
  const fehlerBox = document.querySelector("[data-versandfehler]");
  const zurueck = $("[data-zurueck]"), weiter = $("[data-weiter]"), senden = $("[data-senden]");
  const testmodus = params.has("testmodus") || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /-vorschau\./.test(location.hostname) || /\.github\.io$/.test(location.hostname);
  let akt = 0;
  form.classList.add("ist-schrittweise");
  $("[name=ts]").value = String(Date.now());

  /* Vorauswahl aus der Adresse */
  const lp = params.get("leistung"); if (lp) { const c = $(`[name=leistung][value="${CSS.escape(lp)}"]`); if (c) c.checked = true; }
  const fp = params.get("form"); if (fp) { const r = $(`[name=dachform][value="${CSS.escape(fp)}"]`); if (r) r.checked = true; }

  /* ---------- Prüfung ---------- */
  const regeln = {
    plz: (v) => (/^\d{5}$/.test(v.trim()) ? "" : "Bitte eine fünfstellige Postleitzahl eingeben, zum Beispiel 66606."),
    name: (v) => (v.trim().length >= 2 ? "" : "Bitte Ihren Namen eingeben."),
    email: (v) => (!v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Diese E-Mail-Adresse ist unvollständig, zum Beispiel name@beispiel.de."),
    telefon: (v) => (!v.trim() || v.replace(/\D/g, "").length >= 6 ? "" : "Diese Telefonnummer ist zu kurz."),
  };
  const zeigeFehler = (feld, text) => {
    const p = document.getElementById(feld.id + "-fehler");
    feld.setAttribute("aria-invalid", text ? "true" : "false");
    if (p) { p.textContent = text; p.hidden = !text; }
    return !text;
  };
  const pruefeFeld = (feld) => (regeln[feld.name] ? zeigeFehler(feld, regeln[feld.name](feld.value)) : true);
  const pruefeSchritt = (i) => {
    const fs = schritte[i]; const kaputt = [];
    $$("input, select, textarea", fs).forEach((f) => { if (!pruefeFeld(f)) kaputt.push(f); });
    if (fs.dataset.schritt === "arbeiten") {
      const ok = $$("[name=leistung]:checked").length > 0, p = $("#leistung-fehler");
      p.hidden = ok; p.textContent = ok ? "" : "Bitte mindestens eine Arbeit auswählen.";
      $("#leistungen-gruppe").setAttribute("aria-invalid", ok ? "false" : "true");
      if (!ok) kaputt.push($("[name=leistung]"));
    }
    if (fs.dataset.schritt === "kontakt") {
      const t = $("[name=telefon]"), m = $("[name=email]");
      if (!t.value.trim() && !m.value.trim()) { zeigeFehler(t, "Bitte Telefon oder E-Mail angeben, damit wir antworten können."); kaputt.push(t); }
    }
    if (kaputt.length) kaputt[0].focus();
    return kaputt.length === 0;
  };
  $$("input, select, textarea").forEach((f) => f.addEventListener("blur", () => { if (f.value) pruefeFeld(f); }));
  $$("input").forEach((f) => f.addEventListener("input", () => { if (f.getAttribute("aria-invalid") === "true") pruefeFeld(f); }));

  /* ---------- Schritte ---------- */
  const zeige = (i, fokus = true) => {
    akt = Math.max(0, Math.min(schritte.length - 1, i));
    schritte.forEach((fs, k) => { fs.hidden = k !== akt; });
    zurueck.hidden = akt === 0; weiter.hidden = akt === schritte.length - 1; senden.hidden = akt !== schritte.length - 1;
    leiste?.querySelectorAll("li").forEach((li, k) => { li.classList.toggle("ist-aktiv", k === akt); li.classList.toggle("ist-fertig", k < akt); if (k === akt) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current"); });
    if (fokus) { const l = $("legend", schritte[akt]); l.setAttribute("tabindex", "-1"); l.focus({ preventScroll: true }); form.scrollIntoView({ block: "start", behavior: ruhig ? "instant" : "smooth" }); }
    if (schritte[akt].dataset.schritt === "dachform" && new FormData(form).get("dachform")) vorschau();
  };
  weiter.addEventListener("click", () => { if (pruefeSchritt(akt)) zeige(akt + 1); });
  zurueck.addEventListener("click", () => zeige(akt - 1));
  form.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("input:not([type=checkbox]):not([type=radio])") && akt < schritte.length - 1) { e.preventDefault(); weiter.click(); } });

  /* ---------- Auftragszettel ---------- */
  const titel = (liste, id) => (liste.find((x) => x.id === id) || {}).titel;
  const daten = () => {
    const fd = new FormData(form);
    return {
      dachform: titel(INHALTE.dachformen, fd.get("dachform")) || "",
      arbeiten: fd.getAll("leistung").map((id) => titel(INHALTE.leistungen, id)).filter(Boolean),
      plz: (fd.get("plz") || "").trim(), ort: (fd.get("ort") || "").trim(), zeitraum: fd.get("zeitraum") || "",
      name: (fd.get("name") || "").trim(), telefon: (fd.get("telefon") || "").trim(), email: (fd.get("email") || "").trim(), nachricht: (fd.get("nachricht") || "").trim(),
    };
  };
  const zeile = (k, v) => `<div><dt>${k}</dt><dd${v ? "" : ' class="leer"'}>${v ? v.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c])) : "noch offen"}</dd></div>`;
  const zettelNeu = () => {
    const d = daten();
    zettel.innerHTML = zeile("Dachform", d.dachform) + zeile("Arbeiten", d.arbeiten.join(", ")) + zeile("Ort", [d.plz, d.ort].filter(Boolean).join(" ")) +
      zeile("Zeitraum", d.zeitraum) + zeile("Kontakt", [d.name, d.telefon, d.email].filter(Boolean).join(", "));
    const t = mailText(d);
    document.querySelectorAll("[data-mail-zettel]").forEach((a) => a.setAttribute("href", mail("Dach-Anfrage über ponik.de", t)));
  };
  const mailText = (d) => `Guten Tag,\n\nich möchte ein Angebot anfragen.\n\nDachform: ${d.dachform || "noch offen"}\nArbeiten: ${d.arbeiten.join(", ") || "noch offen"}\nOrt: ${[d.plz, d.ort].filter(Boolean).join(" ") || "noch offen"}\nZeitraum: ${d.zeitraum || "noch offen"}\n${d.nachricht ? "\nNachricht: " + d.nachricht + "\n" : ""}\nName: ${d.name}\nTelefon: ${d.telefon}\nE-Mail: ${d.email}\n`;
  form.addEventListener("input", zettelNeu); form.addEventListener("change", zettelNeu); zettelNeu();

  /* ---------- 3D-Vorschau der Dachform ---------- */
  let dach = null, laedt = false;
  const wahl = () => (new FormData(form).get("dachform") || "sattel");
  async function vorschau() {
    if (dach || laedt) return;
    const canvas = document.querySelector("[data-form3d] canvas");
    const webgl = (() => { try { const c = document.createElement("canvas"); const gl = c.getContext("webgl2") || c.getContext("webgl"); gl?.getExtension("WEBGL_lose_context")?.loseContext(); return !!gl; } catch { return false; } })();
    if (!canvas || !webgl) return;
    laedt = true;
    try {
      const { erstelleDach } = await import("./dach3d.js");
      dach = erstelleDach(canvas, { modus: "form", form: wahl(), onBereit: () => canvas.closest("[data-form3d]").classList.add("ist-3d") });
      window.__dach = dach;
    } catch (e) { console.warn("3D-Vorschau nicht geladen.", e); }
  }
  const gewaehlt = () => document.querySelector("[data-form3d]")?.classList.toggle("ist-gewaehlt", !!new FormData(form).get("dachform"));
  gewaehlt();
  $$("[name=dachform]").forEach((r) => r.addEventListener("change", () => {
    gewaehlt();
    vorschau();
    dach?.setForm(wahl());
    const hinweis = document.querySelector("[data-form-hinweis]");
    if (hinweis) hinweis.textContent = wahl() === "unbekannt" ? "Kein Problem: Wir sehen es uns vor Ort an. Gezeigt wird ein Satteldach." : `Gezeigt: ${titel(INHALTE.dachformen, wahl())}. Ziehen oder Pfeiltasten zum Drehen.`;
  }));

  /* ---------- Versand ---------- */
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    for (let i = 0; i < schritte.length; i++) if (!pruefeSchritt(i)) { zeige(i, false); pruefeSchritt(i); return; }
    senden.disabled = true; const alt = senden.textContent; senden.textContent = "Wird gesendet …";
    fehlerBox.hidden = true;
    const fertig = (ok) => {
      senden.disabled = false; senden.textContent = alt;
      if (ok) {
        form.hidden = true; document.querySelector("[data-schrittleiste]")?.setAttribute("hidden", "");
        danke.hidden = false; danke.querySelector("[data-testhinweis]").hidden = !testmodus; document.querySelector(".zettel-box")?.setAttribute("hidden", "");
        danke.focus();
      } else { fehlerBox.hidden = false; fehlerBox.focus(); }
    };
    if (testmodus) { setTimeout(() => fertig(true), 700); return; }
    try {
      const r = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      fertig(r.ok);
    } catch { fertig(false); }
  });
  if (params.has("fehler")) { fehlerBox.hidden = false; }

  zeige(0, false);
}
