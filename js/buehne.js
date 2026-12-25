/* Sticky-Bühne „Schicht für Schicht“ (Startseite). Lädt three.js erst, wenn die Bühne in die Nähe kommt.
   Fortschritt = Scrollposition innerhalb der Bühne. Ohne WebGL, bei verlorenem Kontext und bei reduzierter
   Bewegung bleibt das Poster (fertiges Dach) stehen; alle Schritt-Texte stehen immer im normalen Fluss. */
import { ruhig, params } from "./seite.js";

const buehne = document.querySelector("[data-buehne]");
if (buehne) {
  const canvas = buehne.querySelector("canvas");
  const schritte = [...buehne.querySelectorAll("[data-schritt]")];
  const latte = buehne.querySelector("[data-latte]");
  const zaehler = buehne.querySelector("[data-zaehler]");
  let dach = null, ziel = 0;

  // Lesezeile: Handy unterhalb der Szene, Desktop Bildschirmmitte. Fortschritt = Schritt + Anteil innerhalb des Schritts.
  const fortschritt = () => {
    const breit = matchMedia("(min-width: 64rem)").matches;
    const unten = breit ? 0 : (buehne.querySelector(".buehne__szene")?.getBoundingClientRect().bottom || 0);
    const y0 = breit ? innerHeight * 0.5 : unten + (innerHeight - unten) * 0.4;
    const n = schritte.length;
    for (let k = 0; k < n; k++) {
      const r = schritte[k].getBoundingClientRect();
      if (y0 < r.top) return k === 0 ? 0 : k / n;
      if (y0 <= r.bottom) return (k + (y0 - r.top) / r.height) / n;
    }
    return 1;
  };
  const anzeigen = () => {
    ziel = ruhig ? 1 : fortschritt();
    const i = Math.min(schritte.length - 1, Math.floor(ziel * schritte.length * 0.9999));
    schritte.forEach((s, k) => s.classList.toggle("ist-aktiv", k === i));
    if (latte) latte.style.transform = `scaleX(${ziel.toFixed(4)})`;
    if (zaehler) zaehler.textContent = `Schicht ${i + 1} von ${schritte.length}`;
    dach?.setFortschritt(ziel);
  };

  const webgl = (() => { try { const c = document.createElement("canvas"); const gl = c.getContext("webgl2") || c.getContext("webgl"); gl?.getExtension("WEBGL_lose_context")?.loseContext(); return !!gl; } catch { return false; } })();
  const laden = async () => {
    if (!webgl || params.has("poster-only")) return;
    try {
      const { erstelleDach } = await import("./dach3d.js");
      dach = erstelleDach(canvas, { modus: "bau", onBereit: () => buehne.classList.add("ist-3d") });
      if (!dach) return;
      window.__dach = dach;
      dach.setFortschritt(ruhig ? 1 : fortschritt(), true);
      canvas.addEventListener("dach-verloren", () => buehne.classList.remove("ist-3d"));
    } catch (e) { console.warn("3D-Bühne nicht geladen, Poster bleibt.", e); }
  };
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); laden(); } }, { rootMargin: "100% 0px" });
  io.observe(buehne);
  addEventListener("scroll", anzeigen, { passive: true });
  addEventListener("resize", anzeigen);
  anzeigen();
}
