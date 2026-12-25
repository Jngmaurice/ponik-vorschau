/* Gemeinsames Verhalten aller Seiten: Daten befüllen, Menü, Kopf-CTA, Aktionsleiste, Erreichbarkeit
   (Europe/Berlin, Saarland-Feiertage, über Mitternacht), Wochenliste, Galerie mit Dialog, Vorher/Nachher-Regler,
   ruhiges Scrollen (Lenis), Einblenden, Platzhalter-Schalter.
   Test-Parameter: ?zeit=2026-12-24T18:30 simuliert eine Uhrzeit, ?demo=1 aktiviert die gekennzeichneten Beispielzeiten,
   ?quick schaltet Bewegung und weiches Scrollen ab, ?to=<id> springt zu einem Abschnitt. */
import { DATEN, tel, mail } from "./daten.js";
import { INHALTE } from "./inhalte.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const params = new URLSearchParams(location.search);
export const ruhig = params.has("quick") || matchMedia("(prefers-reduced-motion: reduce)").matches;
if (params.has("quick")) document.documentElement.classList.add("quick");
const demo = params.get("demo") === "1";
const ZEITEN = DATEN.zeiten || (demo ? DATEN.demoZeiten : null);
const ZEITEN_TEXT = DATEN.zeiten ? DATEN.zeitenText : demo ? DATEN.demoZeitenText : DATEN.zeitenText;

/* ---------- Daten aus daten.js ---------- */
function befuellen() {
  $$('[data-feld="telefonAnzeige"]').forEach((el) => (el.textContent = DATEN.telefonAnzeige));
  $$('[data-feld="tel-href"]').forEach((el) => el.setAttribute("href", tel()));
  $$('[data-feld="route-href"]').forEach((el) => el.setAttribute("href", DATEN.routeUrl));
  ["strasse", "plz", "ort", "email", "ansprechpartner"].forEach((k) => $$(`[data-feld="${k}"]`).forEach((el) => (el.textContent = DATEN[k])));
  $$("[data-mail]").forEach((el) => el.setAttribute("href", mail(el.dataset.mail, el.dataset.mailText || "")));
}

/* ---------- Menü (Ebene auf allen Breiten) ---------- */
function menue() {
  const knopf = $(".menue-knopf"), nav = $("#nav");
  if (!knopf || !nav) return;
  const fokusierbar = () => $$("a[href], button:not([disabled])", nav).filter((e) => e.offsetParent !== null);
  const setze = (offen) => {
    knopf.setAttribute("aria-expanded", String(offen));
    knopf.textContent = offen ? "Schließen" : "Menü";
    nav.classList.toggle("ist-offen", offen);
    nav.inert = !offen;
    document.body.classList.toggle("menue-offen", offen);
    $$("main, .fuss").forEach((el) => (el.inert = offen));
    window.__lenis?.[offen ? "stop" : "start"]();
    document.dispatchEvent(new Event("leiste-neu"));
  };
  setze(false);
  knopf.addEventListener("click", () => { const offen = knopf.getAttribute("aria-expanded") !== "true"; setze(offen); if (offen) fokusierbar()[0]?.focus(); });
  document.addEventListener("keydown", (e) => {
    if (knopf.getAttribute("aria-expanded") !== "true") return;
    if (e.key === "Escape") { setze(false); knopf.focus(); return; }
    if (e.key === "Tab") {
      const f = [knopf, ...fokusierbar()], i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  $$("a", nav).forEach((a) => a.addEventListener("click", () => setze(false)));
}

/* ---------- Kopf-CTA und Aktionsleiste ---------- */
function sichtbarkeit() {
  const hero = $("[data-hero-cta]"), kopfCta = $("[data-kopf-cta]"), leiste = $("[data-aktionsleiste]");
  const z = { hero: !!hero, kontakt: 0, fokus: false };
  const setzen = () => {
    if (!leiste) return;
    const weg = z.hero || z.kontakt > 0 || z.fokus || document.body.classList.contains("menue-offen");
    leiste.classList.toggle("ist-weg", weg);
    leiste.inert = weg;
  };
  if (hero) new IntersectionObserver(([e]) => { z.hero = e.isIntersecting; kopfCta?.classList.toggle("ist-primaer", !e.isIntersecting); setzen(); }, { rootMargin: "-72px 0px 0px 0px" }).observe(hero);
  else kopfCta?.classList.add("ist-primaer");
  const ziele = $$("[data-fuss], [data-kontaktbereich], [data-formular], .zettel-box");
  const io = new IntersectionObserver((es) => { es.forEach((e) => (e.target._sicht = e.isIntersecting)); z.kontakt = ziele.filter((x) => x._sicht).length; setzen(); });
  ziele.forEach((x) => io.observe(x));
  document.addEventListener("focusin", (e) => { if (e.target.matches("input, textarea, select")) { z.fokus = true; setzen(); } });
  document.addEventListener("focusout", () => { z.fokus = false; setzen(); });
  document.addEventListener("leiste-neu", setzen);
  setzen();
}

/* ---------- Zeit: Europe/Berlin, Saarland-Feiertage ---------- */
function ostern(j) {
  const a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31),
    t = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(j, mo - 1, t);
}
const TAG = 864e5;
export function feiertage(j) {
  const o = ostern(j), fmt = (ms) => new Date(ms).toISOString().slice(0, 10);
  const fest = ["01-01", "05-01", "08-15", "10-03", "11-01", "12-25", "12-26"].map((x) => `${j}-${x}`);
  return new Set([...fest, ...[-2, 1, 39, 50, 60].map((d) => fmt(o + d * TAG))]); // Karfreitag, Ostermontag, Himmelfahrt, Pfingstmontag, Fronleichnam
}
export function jetztBerlin() {
  const z = params.get("zeit");
  if (z && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(z)) {
    const [d, t] = z.split("T"), [J, M, T] = d.split("-").map(Number), [h, mi] = t.split(":").map(Number);
    return { J, M, T, min: h * 60 + mi };
  }
  const p = Object.fromEntries(new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { J: +p.year, M: +p.month, T: +p.day, min: +p.hour * 60 + +p.minute };
}
const zuMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
const TAGE = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
function intervalle(ms) {
  const iso = new Date(ms).toISOString().slice(0, 10);
  if (feiertage(new Date(ms).getUTCFullYear()).has(iso)) return [];
  const sonder = (DATEN.sonderzeiten || []).find((s) => iso >= s.von && iso <= s.bis);
  if (sonder) return (sonder.zeiten || []).map(([a, b]) => { const s = zuMin(a); let e = zuMin(b); if (e <= s) e += 1440; return [s, e]; });
  return (ZEITEN[new Date(ms).getUTCDay()] || []).map(([a, b]) => { const s = zuMin(a); let e = zuMin(b); if (e <= s) e += 1440; return [s, e]; });
}
export function status(jetzt = jetztBerlin()) {
  if (!ZEITEN) return { unbekannt: true };
  const heute = Date.UTC(jetzt.J, jetzt.M - 1, jetzt.T);
  for (const [s, e] of intervalle(heute)) if (jetzt.min >= s && jetzt.min < e) return { offen: true, bis: e % 1440 };
  for (const [, e] of intervalle(heute - TAG)) if (e > 1440 && jetzt.min < e - 1440) return { offen: true, bis: e - 1440 };
  for (let d = 0; d < 14; d++) {
    const tag = heute + d * TAG;
    for (const [s] of intervalle(tag)) if (d > 0 || s > jetzt.min) return { offen: false, ab: s, tag: d, wochentag: TAGE[new Date(tag).getUTCDay()] };
  }
  return { offen: false };
}
const uhr = (m) => { const h = Math.floor(m / 60), mi = m % 60; return mi ? `${h}.${String(mi).padStart(2, "0")}` : `${h}`; };

function statusAnzeigen() {
  const st = status();
  let lang, kurz;
  if (st.unbekannt) { lang = "Bürozeiten folgen. Anrufen können Sie trotzdem, eine E-Mail jederzeit."; kurz = "Bürozeiten folgen"; }
  else if (st.offen) { lang = `Jetzt im Büro erreichbar, heute bis ${uhr(st.bis)} Uhr.`; kurz = `Erreichbar bis ${uhr(st.bis)} Uhr`; }
  else if (st.ab !== undefined) {
    const wann = st.tag === 0 ? "heute" : st.tag === 1 ? "morgen" : `am ${st.wochentag}`;
    lang = `Gerade nicht im Büro, wieder ${wann} ab ${uhr(st.ab)} Uhr. Eine E-Mail können Sie jederzeit schreiben.`;
    kurz = `Wieder ${wann} ab ${uhr(st.ab)} Uhr`;
  } else { lang = ZEITEN_TEXT; kurz = ZEITEN_TEXT; }
  if (demo && !DATEN.zeiten) { lang += " (Beispielzeiten)"; kurz += " (Beispiel)"; }
  $$("[data-status-text]").forEach((el) => { el.textContent = lang; if (!st.unbekannt) el.removeAttribute("data-platzhalter"); });
  $$("[data-status-kurz]").forEach((el) => { el.textContent = kurz; el.hidden = !!st.unbekannt; if (!st.unbekannt) el.removeAttribute("data-platzhalter"); });
  $$("[data-status-punkt]").forEach((el) => { el.classList.toggle("ist-offen", !!st.offen); el.hidden = !!st.unbekannt; });
  // Außerhalb der Bürozeiten: Anruf in der Leiste wird zur E-Mail (nur wenn Zeiten bekannt sind)
  const leisteAnruf = $("[data-leiste-anruf]");
  if (leisteAnruf && !st.unbekannt && !st.offen) {
    leisteAnruf.setAttribute("href", mail("Anfrage an Ponik"));
    leisteAnruf.dataset.cta = "leiste-mail";
    leisteAnruf.removeAttribute("data-feld");
    $("span", leisteAnruf).textContent = "E-Mail";
  }
  // Wochenliste
  $$("[data-wochenliste]").forEach((liste) => {
    liste.textContent = "";
    if (!ZEITEN) { const li = document.createElement("li"); li.textContent = "Bürozeiten folgen"; li.dataset.platzhalter = "Bürozeiten nicht bestätigt"; liste.append(li); return; }
    const heuteTag = new Date(Date.UTC(jetztBerlin().J, jetztBerlin().M - 1, jetztBerlin().T)).getUTCDay();
    [1, 2, 3, 4, 5, 6, 0].forEach((t) => {
      const li = document.createElement("li"), a = document.createElement("span"), b = document.createElement("span");
      a.textContent = TAGE[t]; const iv = ZEITEN[t] || [];
      b.textContent = iv.length ? iv.map(([x, y]) => `${x.replace(":00", "")}–${y.replace(":00", "")} Uhr`).join(", ") : "geschlossen";
      if (t === heuteTag) { li.className = "ist-heute"; li.setAttribute("aria-current", "date"); a.textContent += " (heute)"; }
      li.append(a, b); liste.append(li);
    });
    if (demo && !DATEN.zeiten) { const li = document.createElement("li"); li.className = "klein"; li.textContent = "Beispielzeiten zur Vorführung, nicht bestätigt."; liste.append(li); }
  });
}

/* ---------- Galerie aus inhalte.js mit Dialog ---------- */
function bildHtml(stamm, alt, sizes, breiten) {
  const b = breiten[stamm] || [480, 800];
  const ss = (ext) => b.map((x) => `assets/img/${stamm}-${x}.${ext} ${x}w`).join(", ");
  return `<picture><source type="image/webp" srcset="${ss("webp")}" sizes="${sizes}"><img src="assets/img/${stamm}-${b[Math.min(1, b.length - 1)]}.webp" alt="${alt.replace(/"/g, "&quot;")}" loading="lazy" decoding="async" width="${b[b.length - 1]}" height="${b[b.length - 1]}"></picture>`;
}
function galerie() {
  const raster = $("[data-galerie]");
  if (!raster) return;
  const breiten = JSON.parse(raster.dataset.breiten || "{}");
  const liste = INHALTE.galerie;
  raster.innerHTML = liste.map((g, i) => `<li class="galerie__eintrag galerie__eintrag--${g.format}"><button type="button" class="galerie__knopf" data-index="${i}" aria-label="Großansicht: ${g.text.replace(/"/g, "&quot;")}">${bildHtml(g.bild, g.alt, g.format === "quer" ? "(min-width: 64rem) 50vw, 100vw" : "(min-width: 64rem) 25vw, 50vw", breiten)}</button><p class="galerie__text">${g.text}</p></li>`).join("");
  $$("img", raster).forEach((img, i) => { const r = liste[i].format === "quer" ? 1.5 : 1; img.height = Math.round(img.width / r); });
  const dlg = $("#galerie-dialog"); if (!dlg) return;
  const fig = $("figure", dlg); let akt = 0, start = null;
  const zeige = (i) => {
    akt = (i + liste.length) % liste.length; const g = liste[akt];
    fig.innerHTML = bildHtml(g.bild, g.alt, "100vw", breiten).replace('loading="lazy"', "") + `<figcaption>${g.text} <span class="leise">(${akt + 1} von ${liste.length})</span></figcaption>`;
  };
  let opener = null;
  raster.addEventListener("click", (e) => { const k = e.target.closest(".galerie__knopf"); if (!k) return; opener = k; zeige(+k.dataset.index); dlg.showModal(); window.__lenis?.stop(); });
  dlg.addEventListener("close", () => { window.__lenis?.start(); (opener || $(`.galerie__knopf[data-index="${akt}"]`))?.focus(); });
  $("[data-zurueck]", dlg).addEventListener("click", () => zeige(akt - 1));
  $("[data-weiter]", dlg).addEventListener("click", () => zeige(akt + 1));
  $("[data-schliessen]", dlg).addEventListener("click", () => dlg.close());
  dlg.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") zeige(akt - 1); if (e.key === "ArrowRight") zeige(akt + 1); });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("touchstart", (e) => (start = e.touches[0].clientX), { passive: true });
  dlg.addEventListener("touchend", (e) => { if (start === null) return; const dx = e.changedTouches[0].clientX - start; if (Math.abs(dx) > 50) zeige(akt + (dx < 0 ? 1 : -1)); start = null; });
}

/* ---------- Vorher/Nachher-Regler (echte Fotos, Tastatur über input range) ---------- */
function regler() {
  $$("[data-vorher-nachher]").forEach((box) => {
    const r = $("input[type=range]", box);
    const setze = () => { box.style.setProperty("--teil", r.value + "%"); r.setAttribute("aria-valuetext", `${r.value} Prozent fertiges Dach sichtbar`); };
    r.addEventListener("input", setze); setze();
  });
}

/* ---------- Einblenden (nur Deckkraft/16 px, Bilder per clip-path) ---------- */
function einblenden() {
  const els = $$(".zeigen, .enthuellen");
  if (ruhig || !("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("ist-da")); return; }
  requestAnimationFrame(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("ist-da"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => io.observe(el));
  });
}

/* ---------- Ruhiges Scrollen ---------- */
function weich() {
  if (ruhig || !window.Lenis) return;
  const lenis = new window.Lenis({ autoRaf: true, anchors: { offset: -88 }, lerp: 0.12, smoothWheel: true });
  window.__lenis = lenis;
}

/* ---------- Platzhalter-Schalter ---------- */
function platzhalter() {
  $$("[data-platzhalter-schalter]").forEach((b) => b.addEventListener("click", () => {
    const an = document.body.classList.toggle("zeige-platzhalter");
    b.setAttribute("aria-pressed", String(an));
    b.textContent = an ? `Platzhalter ausblenden (${$$("[data-platzhalter]").length})` : "Platzhalter zeigen";
  }));
}

/* ---------- Test-Helfer ?to=<abschnitt>, Anker öffnen Details ---------- */
function springe() {
  const oeffne = () => { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d && d.tagName === "DETAILS") d.open = true; };
  oeffne(); addEventListener("hashchange", oeffne);
  const id = params.get("to"); if (!id) return;
  const ziel = document.getElementById(id); if (!ziel) return;
  requestAnimationFrame(() => { ziel.scrollIntoView({ behavior: "instant", block: "start" }); window.__lenis?.scrollTo(ziel, { immediate: true, offset: -88 }); });
}

befuellen(); menue(); sichtbarkeit(); statusAnzeigen(); galerie(); regler(); einblenden(); platzhalter();
if (document.readyState === "complete") { weich(); springe(); } else addEventListener("load", () => { weich(); springe(); });
