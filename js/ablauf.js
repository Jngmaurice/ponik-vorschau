/* Steuerung „So läuft's“ (Startseite). three.js und die Szene laden erst beim ersten Klick auf „Ablauf abspielen“
   oder ein Kapitel. Vorher und ohne WebGL steht das Poster; alle Kapiteltexte stehen immer im HTML.
   Bewegung: startet nur auf Knopfdruck, Pause jederzeit, stoppt außerhalb des Bildes und bei verborgenem Tab.
   Bei reduzierter Bewegung zeigen Knopf und Kapitel Standbilder statt der Animation.
   Ein WebGL-Kontext: Verlässt der Abschnitt das Bild weit, wird die Szene entsorgt und das letzte Bild bleibt als Poster. */
import { params } from "./seite.js";

const wurzel = document.querySelector("[data-ablauf]");
if (wurzel) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = wurzel.querySelector("canvas");
  const knopf = wurzel.querySelector("[data-ablauf-start]");
  const knopfText = knopf.querySelector("span");
  const kapitel = [...wurzel.querySelectorAll("[data-kapitel]")];
  const texte = [...wurzel.querySelectorAll("[data-kapitel-text]")];
  const latte = wurzel.querySelector("[data-ablauf-latte]");
  const ansage = wurzel.querySelector("[data-ablauf-ansage]");
  const schnappschuss = wurzel.querySelector("[data-ablauf-schnappschuss]");
  const STAND = [1.9, 7.2, 12.1, 18.3, 21.2, 29.4]; // Standbilder je Kapitel (reduzierte Bewegung)
  let a = null, mod = null, laden = null, aktiv = -1, sichtbar = true;

  const webgl = (() => { try { const c = document.createElement("canvas"); const gl = c.getContext("webgl2") || c.getContext("webgl"); gl?.getExtension("WEBGL_lose_context")?.loseContext(); return !!gl; } catch { return false; } })();
  if (!webgl || params.has("poster-only")) { wurzel.classList.add("ohne-3d"); }

  const beschrifte = () => {
    const ende = a && a.zeit >= mod.DAUER - 0.01;
    const txt = !a || (!a.laeuft && a.zeit === 0) ? (still ? "Ablauf in Bildern zeigen" : "Ablauf abspielen")
      : a.laeuft ? "Pause" : ende ? "Noch einmal abspielen" : still ? "Nächstes Bild" : "Weiter abspielen";
    knopfText.textContent = txt;
    knopf.setAttribute("aria-pressed", a?.laeuft ? "true" : "false");
    wurzel.classList.toggle("spielt", !!a?.laeuft);
  };
  const zeigeKapitel = (t) => {
    let i = 0; mod.KAPITEL.forEach((s, k) => { if (t >= s) i = k; });
    if (latte) latte.style.transform = `scaleX(${(t / mod.DAUER).toFixed(4)})`;
    if (i === aktiv) return;
    aktiv = i;
    kapitel.forEach((k, j) => (j === i ? k.setAttribute("aria-current", "step") : k.removeAttribute("aria-current")));
    texte.forEach((k, j) => k.classList.toggle("ist-aktiv", j === i));
    if (ansage) ansage.textContent = `Schritt ${i + 1} von ${kapitel.length}: ${texte[i]?.querySelector("h3 button")?.lastChild?.textContent || ""}`;
  };

  const sicherstellen = () => {
    if (a) return Promise.resolve(a);
    if (!webgl || params.has("poster-only")) return Promise.resolve(null);
    laden ??= (async () => {
      try {
        await document.fonts?.ready;
        mod = await import("./ablauf3d.js");
        a = mod.erstelleAblauf(canvas, { klein: innerWidth < 768 });
        if (!a) { wurzel.classList.add("ohne-3d"); return null; }
        window.__ablauf = a;
        a.beiZeit = zeigeKapitel;
        a.beiEnde = beschrifte;
        a.springe(Number(wurzel.dataset.zeit || 0)); delete wurzel.dataset.zeit;
        if (schnappschuss) schnappschuss.hidden = true;
        wurzel.classList.add("ist-3d");
        canvas.addEventListener("ablauf-verloren", () => { wurzel.classList.remove("ist-3d"); a = null; laden = null; beschrifte(); }, { once: true });
        return a;
      } catch (e) { console.warn("Ablauf nicht geladen, Poster bleibt.", e); wurzel.classList.add("ohne-3d"); return null; }
      finally { laden = null; }
    })();
    return laden;
  };

  knopf.addEventListener("click", async () => {
    const x = await sicherstellen();
    if (!x) return;
    if (still) { // Bild für Bild weiterschalten
      const k = STAND.indexOf(x.zeit);
      const n = k < 0 ? Math.max(0, aktiv) : (k + 1) % STAND.length;
      x.springe(STAND[n]); beschrifte(); return;
    }
    if (x.laeuft) x.pause(); else x.spiele();
    beschrifte();
  });
  kapitel.forEach((k, i) => k.addEventListener("click", async () => {
    const x = await sicherstellen();
    if (!x) { texte[i]?.scrollIntoView({ block: "nearest" }); return; }
    x.springe(still ? STAND[i] : mod.KAPITEL[i] + 0.01);
    if (!still && !x.laeuft) x.spiele();
    beschrifte();
  }));

  // Pause außerhalb des Bildes und bei verborgenem Tab; weit weg: Szene entsorgen (ein WebGL-Kontext pro Seite)
  new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; if (!sichtbar && a?.laeuft) { a.pause(); beschrifte(); } }, { threshold: 0.15 }).observe(canvas);
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting || !a) return;
    try { if (schnappschuss) { schnappschuss.src = canvas.toDataURL("image/webp", 0.8); schnappschuss.hidden = false; } } catch {}
    const t = a.zeit; a.entsorge(); a = null; wurzel.classList.remove("ist-3d");
    wurzel.dataset.zeit = String(t);
    beschrifte();
  }, { rootMargin: "120% 0px" }).observe(wurzel);
  document.addEventListener("visibilitychange", () => { if (document.hidden && a?.laeuft) { a.pause(); beschrifte(); } });

  if (params.has("ablauf")) sicherstellen().then((x) => x && x.springe(Number(params.get("ablauf")) || 0));
  beschrifte();
}
