/* „So läuft's“ – Cartoon-Ablauf in 3D (three.js 0.187.0, lokal über die Importmap). Alles prozedural, keine Modelle,
   keine Texturen von außen. Maße in Metern, realistisch: Haus 8 × 6,4 m, Traufe 3 m, Dachneigung 38°, Menschen 1,85 m,
   Transporter 5,5 × 2,0 × 2,6 m, Drohne 0,7 m Spannweite.
   Der ganze Zustand ist eine reine Funktion der Zeit t (0 … DAUER): springe(t) zeigt jeden Moment ohne Abspielen.
   Die Schleife läuft nur beim Abspielen, stoppt bei Pause, verborgenem Tab und außerhalb des Bildes (steuert ablauf.js). */
import * as THREE from "three";

export const KAPITEL = [0, 4.5, 9, 14.5, 19.5, 22];
export const DAUER = 29.5;

const F = {
  gras: 0x9caf86, grasDunkel: 0x7f9670, weg: 0xc9c7bf, strasse: 0x55585d, markierung: 0xf2f1ec,
  putz: 0xece6da, sockel: 0x8d8f91, fenster: 0x3d5468, rahmen: 0xf6f4ef, tuer: 0x8a5a3c,
  altZiegel: 0x6f6a63, neuZiegel: 0xb0493a, latte: 0xd9b56a, sparren: 0xc99f55, zink: 0xa9aeb1, kamin: 0x3a3d42,
  rot: 0xb8312f, rotDunkel: 0x8c2422, reifen: 0x26282b, felge: 0xc9cbcc, scheibe: 0x2f4352, licht: 0xfff3c4,
  halle: 0x9aa0a5, halleDach: 0x4a4e54, tor: 0x6f757b, baum: 0x6f8a5c, baumDunkel: 0x5b7449, stamm: 0x7a5a3f,
  haut: 0xe9b995, jacke: 0x33373d, hose: 0x2a2d31, streifen: 0xd9c26e, kundeJacke: 0x5f86a8, kundeHose: 0x4a4f57, haar: 0x4b3a2e,
  schuh: 0x1f2124, fichte: 0xd9c26e, geruest: 0xc7cbcd, bohle: 0xb48a52, drohne: 0x2b2e33, papier: 0xffffff,
};
const H = 3, L = 8, D = 6.4, NEIG = 38 * Math.PI / 180, UE = 0.45;
const HAUS = new THREE.Vector3(14, 0, 0), HALLE = new THREE.Vector3(-22, 0, -2);
const STRASSE_Z = 10, VAN_A = -19, VAN_B = 10.5;
const KUNDE = new THREE.Vector3(15.7, 0, 4.6), ELDIN_GARTEN = new THREE.Vector3(12.6, 0, 6.3);

/* ---------- Zeit-Hilfen ---------- */
const klemm = (x) => Math.min(1, Math.max(0, x));
const lin = (a, b, t) => klemm((t - a) / (b - a));
const sanft = (a, b, t) => { const x = lin(a, b, t); return x * x * (3 - 2 * x); };
const ein = (a, b, t) => { const x = lin(a, b, t); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const zurueck = (x) => { const c = 1.9; return x <= 0 ? 0 : x >= 1 ? 1 : 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const huepf = (a, b, t) => { const x = lin(a, b, t); return x > 0 && x < 1 ? Math.sin(x * Math.PI) : 0; };
const fenster = (a, b, t, rand = 0.25) => sanft(a, a + rand, t) * (1 - sanft(b - rand, b, t));

export function erstelleAblauf(canvas, { klein = false } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "default", preserveDrawingBuffer: true }); }
  catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const szene = new THREE.Scene();
  szene.background = new THREE.Color(0xdfe3de);
  szene.fog = new THREE.Fog(0xdfe3de, 70, 140);
  const kamera = new THREE.PerspectiveCamera(32, 1, 0.3, 300);

  szene.add(new THREE.HemisphereLight(0xffffff, 0x7d8670, 1.5));
  const sonne = new THREE.DirectionalLight(0xfff0d8, 2.5);
  sonne.position.set(-2 + 16, 34, 2 + 26); sonne.target.position.set(-2, 0, 2);
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(klein ? 1024 : 2048, klein ? 1024 : 2048);
  Object.assign(sonne.shadow.camera, { left: -36, right: 36, top: 26, bottom: -26, near: 5, far: 90 });
  sonne.shadow.bias = -0.0004; sonne.shadow.normalBias = 0.03;
  szene.add(sonne, sonne.target);

  /* Toon-Material: drei harte Stufen, Cartoon-Look ohne Umrisse */
  const stufen = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
  stufen.minFilter = stufen.magFilter = THREE.NearestFilter; stufen.needsUpdate = true;
  const cache = new Map();
  const toon = (c, extra) => {
    const k = c + (extra ? JSON.stringify(extra) : "");
    if (!cache.has(k)) cache.set(k, new THREE.MeshToonMaterial({ color: c, gradientMap: stufen, ...extra }));
    return cache.get(k);
  };
  const netz = (geo, farbe, pos = [0, 0, 0], rot = [0, 0, 0], schatten = true) => {
    const m = new THREE.Mesh(geo, typeof farbe === "number" ? toon(farbe) : farbe);
    m.position.set(...pos); m.rotation.set(...rot);
    m.castShadow = schatten; m.receiveShadow = true;
    return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  /* ---------- Gelände ---------- */
  const boden = netz(new THREE.PlaneGeometry(220, 120), F.gras, [0, 0, 0], [-Math.PI / 2, 0, 0], false); szene.add(boden);
  szene.add(netz(new THREE.PlaneGeometry(220, 6.4), F.strasse, [0, 0.01, STRASSE_Z], [-Math.PI / 2, 0, 0], false));
  szene.add(netz(new THREE.PlaneGeometry(220, 1.6), F.weg, [0, 0.012, STRASSE_Z - 4], [-Math.PI / 2, 0, 0], false));
  { // Mittellinie
    const g = new THREE.PlaneGeometry(2.2, 0.14); g.rotateX(-Math.PI / 2);
    const im = new THREE.InstancedMesh(g, toon(F.markierung), 34);
    for (let i = 0; i < 34; i++) im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-80 + i * 5, 0.02, STRASSE_Z));
    im.receiveShadow = true; szene.add(im);
  }
  szene.add(netz(new THREE.PlaneGeometry(2.6, 3.6), F.weg, [HAUS.x + 1.6, 0.013, 5.0], [-Math.PI / 2, 0, 0], false)); // Weg zur Tür
  szene.add(netz(new THREE.PlaneGeometry(20, 9), F.weg, [HALLE.x, 0.013, 7.2], [-Math.PI / 2, 0, 0], false));      // Hof der Halle

  const baum = (x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
    g.add(netz(new THREE.CylinderGeometry(0.16, 0.22, 2.2, 8), F.stamm, [0, 1.1, 0]));
    g.add(netz(new THREE.IcosahedronGeometry(1.7, 0), F.baum, [0, 3.2, 0]));
    g.add(netz(new THREE.IcosahedronGeometry(1.2, 0), F.baumDunkel, [0.5, 4.3, 0.2], [0.4, 0.3, 0]));
    szene.add(g);
  };
  [[4, -5, 1.1], [22, -4, 1.3], [24.5, 3, 0.9], [-8, -6, 1.2], [-33, -3, 1.4], [-11, 2, 0.8], [34, -8, 1.5], [-40, -9, 1.2]].forEach((b) => baum(...b));
  { // Hecke vor dem Haus
    const g = box(1, 0.9, 0.7);
    [8.6, 9.6, 18.4, 19.4].forEach((x) => szene.add(netz(g, F.baumDunkel, [x, 0.45, 6.6])));
  }

  /* ---------- Schrift-Schild als Canvas-Textur (Schrift der Seite) ---------- */
  const schild = (b, h, text) => {
    const c = document.createElement("canvas"); c.width = 512; c.height = Math.round(512 * h / b);
    const x = c.getContext("2d");
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "#b8312f"; // rotes Dach aus dem Logo
    const m = c.width / 2, dy = c.height * 0.12;
    x.beginPath(); x.moveTo(m - c.height * 0.55, dy + c.height * 0.3); x.lineTo(m, dy); x.lineTo(m + c.height * 0.55, dy + c.height * 0.3); x.lineTo(m + c.height * 0.45, dy + c.height * 0.34); x.lineTo(m, dy + c.height * 0.1); x.lineTo(m - c.height * 0.45, dy + c.height * 0.34); x.fill();
    x.fillStyle = "#24418f"; x.textAlign = "center"; x.textBaseline = "alphabetic";
    x.font = `800 ${Math.round(c.height * 0.42)}px "Hanken Grotesk", Arial, sans-serif`;
    x.fillText(text, m, c.height * 0.86);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.MeshToonMaterial({ map: t, gradientMap: stufen });
  };

  /* ---------- Halle (Betrieb) ---------- */
  const halle = new THREE.Group(); halle.position.copy(HALLE); szene.add(halle);
  halle.add(netz(box(14, 5.2, 10), F.halle, [0, 2.6, 0]));
  {
    const s = new THREE.Shape(); s.moveTo(-5.4, 0); s.lineTo(0, 1.4); s.lineTo(5.4, 0); s.lineTo(-5.4, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 14.6, bevelEnabled: false }); g.translate(0, 0, -7.3); g.rotateY(Math.PI / 2);
    halle.add(netz(g, F.halleDach, [0, 5.2, 0]));
  }
  halle.add(netz(box(4.6, 4, 0.12), F.tor, [-3, 2, 5.02]));
  for (let i = 0; i < 9; i++) halle.add(netz(box(4.6, 0.04, 0.05), F.halleDach, [-3, 0.3 + i * 0.45, 5.1], [0, 0, 0], false));
  halle.add(netz(box(1.1, 2.2, 0.1), F.tuer, [1.6, 1.1, 5.02]));
  [3.6, 5.6].forEach((x) => halle.add(netz(box(1.4, 1.2, 0.1), F.fenster, [x, 2.6, 5.02])));
  const schildMat = schild(5.4, 1.5, "PONIK");
  const hallenSchild = netz(new THREE.PlaneGeometry(5.4, 1.5), schildMat, [2.4, 4.3, 5.07], [0, 0, 0], false);
  halle.add(hallenSchild);
  const SCHILD_WELT = new THREE.Vector3(HALLE.x + 2.4, 4.3, HALLE.z + 5.1);

  /* ---------- Wohnhaus ---------- */
  const haus = new THREE.Group(); haus.position.copy(HAUS); szene.add(haus);
  haus.add(netz(box(L, 0.4, D), F.sockel, [0, 0.2, 0]));
  haus.add(netz(box(L - 0.02, H - 0.4, D - 0.02), F.putz, [0, 0.4 + (H - 0.4) / 2, 0]));
  { // Giebel
    const halb = D / 2, hF = halb * Math.tan(NEIG);
    const s = new THREE.Shape(); s.moveTo(-halb, 0); s.lineTo(0, hF); s.lineTo(halb, 0); s.lineTo(-halb, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }); g.rotateY(Math.PI / 2);
    haus.add(netz(g, F.putz, [-L / 2, H, 0])); haus.add(netz(g, F.putz, [L / 2 - 0.2, H, 0]));
    haus.add(netz(new THREE.CircleGeometry(0.38, 20), F.fenster, [L / 2 + 0.01, H + 1.0, 0], [0, Math.PI / 2, 0], false));
  }
  const fensterBau = (x, y, z, ry = 0) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    g.add(netz(box(1.3, 1.3, 0.08), F.rahmen, [0, 0, 0], [0, 0, 0], false));
    g.add(netz(box(1.1, 1.1, 0.1), F.fenster, [0, 0, 0.01], [0, 0, 0], false));
    g.add(netz(box(0.06, 1.1, 0.12), F.rahmen, [0, 0, 0.02], [0, 0, 0], false));
    g.add(netz(box(1.4, 0.08, 0.22), F.rahmen, [0, -0.68, 0.08], [0, 0, 0], false));
    haus.add(g);
  };
  fensterBau(-2.4, 1.75, D / 2 + 0.01); fensterBau(-0.4, 1.75, D / 2 + 0.01); fensterBau(-2.4, 1.75, -D / 2 - 0.01, Math.PI); fensterBau(1.6, 1.75, -D / 2 - 0.01, Math.PI);
  haus.add(netz(box(1.05, 2.15, 0.1), F.tuer, [1.6, 1.08 + 0.02, D / 2 + 0.02]));
  haus.add(netz(new THREE.SphereGeometry(0.05, 8, 6), F.zink, [1.95, 1.1, D / 2 + 0.1], [0, 0, 0], false));
  haus.add(netz(box(1.6, 0.12, 1.0), F.sockel, [1.6, 0.06, D / 2 + 0.5]));
  fensterBau(3.0, 1.75, D / 2 + 0.01);

  /* Dachfläche: u 0 = Traufe … 1 = First, seite ±1 (z), versatz entlang der Normalen */
  const halb = D / 2, hFirst = halb * Math.tan(NEIG);
  const flaeche = (x, u, s, versatz = 0) => {
    const z0 = s * (halb + UE), y0 = H - UE * Math.tan(NEIG);
    const y1 = H + hFirst;
    const p = new THREE.Vector3(x, y0 + (y1 - y0) * u, z0 * (1 - u));
    return p.add(new THREE.Vector3(0, Math.cos(NEIG), s * Math.sin(NEIG)).multiplyScalar(versatz));
  };
  const SCHRAEGE = (halb + UE) / Math.cos(NEIG);
  const xMin = -L / 2 - UE, xMax = L / 2 + UE;

  // Sparren (immer da, unter den Ziegeln)
  {
    const xs = []; for (let x = xMin + 0.15; x <= xMax - 0.1; x += 0.8) xs.push(x);
    const g = box(0.1, 0.18, SCHRAEGE);
    const im = new THREE.InstancedMesh(g, toon(F.sparren), xs.length * 2);
    let i = 0;
    for (const s of [-1, 1]) for (const x of xs) {
      const p = flaeche(x, 0.5, s, -0.1);
      im.setMatrixAt(i++, new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(s * NEIG, 0, 0)), new THREE.Vector3(1, 1, 1)));
    }
    im.castShadow = im.receiveShadow = true; haus.add(im);
  }
  // Kamin
  haus.add(netz(box(0.7, 2.6, 0.7), F.kamin, [2.3, H + 1.9, -1.0]));
  haus.add(netz(box(0.85, 0.14, 0.85), F.kamin, [2.3, H + 3.25, -1.0]));
  // Rinnen
  for (const s of [-1, 1]) {
    const g = new THREE.CylinderGeometry(0.11, 0.11, xMax - xMin, 10, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2);
    const r = netz(g, toon(F.zink, { side: THREE.DoubleSide }), [0, H - UE * Math.tan(NEIG) - 0.05, s * (halb + UE + 0.05)], [s > 0 ? Math.PI : 0, 0, 0]);
    haus.add(r);
    haus.add(netz(new THREE.CylinderGeometry(0.05, 0.05, H - 0.3, 8), F.zink, [xMax - 0.3, (H - 0.3) / 2, s * (halb + 0.1)]));
  }

  // Ziegel: Reihen × Spalten je Seite. Alt (verwittert, Sturmschaden) und Neu (rot).
  const REIHEN = 12, SPALTEN = 27;
  const tw = (xMax - xMin) / SPALTEN, tl = SCHRAEGE / REIHEN;
  const ziegelGeo = new THREE.BoxGeometry(tw * 0.94, 0.06, tl * 1.18);
  const basis = [];
  for (const s of [-1, 1]) for (let r = 0; r < REIHEN; r++) for (let c = 0; c < SPALTEN; c++) {
    const x = xMin + (c + 0.5) * tw + (r % 2 ? tw * 0.25 : -tw * 0.25) * 0;
    basis.push({ s, r, c, p: flaeche(x, (r + 0.55) / REIHEN, s, 0.06 + r * 0.0008), rx: s * (NEIG + 0.07) });
  }
  const zufall = (i) => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const loch = (b) => b.s === 1 && Math.hypot((b.c - 19) * 1.1, b.r - 6.5) < 2.4; // Sturmschaden vorn rechts
  const alt = new THREE.InstancedMesh(ziegelGeo, toon(0xfffffe), basis.length);
  const neu = new THREE.InstancedMesh(ziegelGeo, toon(0xfffffe), basis.length);
  const farbe = new THREE.Color();
  basis.forEach((b, i) => {
    farbe.set(F.altZiegel).offsetHSL((zufall(i) - 0.5) * 0.04, (zufall(i + 7) - 0.5) * 0.08, (zufall(i + 3) - 0.5) * 0.08);
    if (zufall(i + 11) > 0.93) farbe.set(0x7d8a5a); // Moos
    alt.setColorAt(i, farbe);
    farbe.set(F.neuZiegel).offsetHSL((zufall(i + 5) - 0.5) * 0.02, 0, (zufall(i + 9) - 0.5) * 0.06);
    neu.setColorAt(i, farbe);
  });
  [alt, neu].forEach((m) => { m.castShadow = m.receiveShadow = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); haus.add(m); });
  const firstAlt = netz(box(xMax - xMin, 0.2, 0.36), F.altZiegel, [0, H + hFirst + 0.12, 0], [Math.PI / 4, 0, 0]);
  const firstNeu = netz(box(xMax - xMin, 0.2, 0.36), F.neuZiegel, [0, H + hFirst + 0.12, 0], [Math.PI / 4, 0, 0]);
  haus.add(firstAlt, firstNeu);
  // Latten
  const latten = [];
  for (const s of [-1, 1]) for (let r = 0; r < REIHEN; r++) latten.push({ s, r, p: flaeche(0, (r + 0.35) / REIHEN, s, 0.02) });
  const latteMesh = new THREE.InstancedMesh(box(xMax - xMin, 0.04, 0.06), toon(F.latte), latten.length);
  latteMesh.castShadow = true; latteMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); haus.add(latteMesh);

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  function ziegelSetzen(t) {
    basis.forEach((b, i) => {
      // Alt: fehlt im Loch; ab 22,2 s fliegen die Reihen von oben nach unten weg
      let sa = loch(b) ? 0 : 1, dy = 0, dz = 0, dreh = 0;
      if (!loch(b) && b.s === 1 && Math.hypot((b.c - 19) * 1.1, b.r - 6.5) < 3.1) dreh = 0.25 * (zufall(i) - 0.5); // verrutscht
      const ta = 22.25 + (REIHEN - 1 - b.r) * 0.075 + b.c * 0.004 + (b.s < 0 ? 0.04 : 0);
      const fa = lin(ta, ta + 0.4, t);
      if (fa > 0) { sa *= 1 - fa; dy = fa * 2.5; dz = b.s * fa * 1.5; dreh += fa * 3 * (zufall(i + 2) - 0.5); }
      _e.set(b.rx + dreh, dreh * 0.5, 0); _q.setFromEuler(_e);
      _p.copy(b.p); _p.y += dy; _p.z += dz;
      _s.setScalar(Math.max(0.0001, sa)); alt.setMatrixAt(i, _m.compose(_p, _q, _s));
      // Neu: Reihen von unten nach oben, Ploppen mit Überschwinger
      const tn = 24.1 + b.r * 0.23 + b.c * 0.006 + (b.s < 0 ? 0.05 : 0);
      const fn = zurueck(lin(tn, tn + 0.25, t));
      _e.set(b.rx, 0, 0); _q.setFromEuler(_e);
      _p.copy(b.p); _p.y += (1 - klemm(fn)) * 0.6;
      _s.set(Math.max(0.0001, fn), Math.max(0.0001, fn), Math.max(0.0001, fn)); neu.setMatrixAt(i, _m.compose(_p, _q, _s));
    });
    alt.instanceMatrix.needsUpdate = neu.instanceMatrix.needsUpdate = true;
    latten.forEach((l, i) => {
      const f = zurueck(lin(23.35 + l.r * 0.05, 23.6 + l.r * 0.05, t)) * (1 - 0) ;
      _e.set(l.s * NEIG, 0, 0); _q.setFromEuler(_e);
      _s.set(Math.max(0.0001, f), 1, 1); latteMesh.setMatrixAt(i, _m.compose(l.p, _q, _s));
    });
    latteMesh.instanceMatrix.needsUpdate = true;
    firstAlt.visible = t < 22.3; firstAlt.scale.setScalar(1);
    const ff = zurueck(lin(27.0, 27.35, t)); firstNeu.visible = ff > 0.001; firstNeu.scale.set(Math.max(0.001, ff), 1, 1);
  }

  /* ---------- Gerüst ---------- */
  const geruest = new THREE.Group(); geruest.position.copy(HAUS); szene.add(geruest);
  const STAND = halb + UE + 0.75, DECK = 1.95;
  {
    const rohr = new THREE.CylinderGeometry(0.035, 0.035, 1, 6);
    const stangen = [];
    for (const s of [-1, 1]) for (let x = xMin - 0.2; x <= xMax + 0.25; x += 2.2) for (const z of [STAND - 0.35, STAND + 0.35]) stangen.push([x, s * z]);
    const im = new THREE.InstancedMesh(rohr, toon(F.geruest), stangen.length);
    stangen.forEach(([x, z], i) => im.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, 1.65, z), new THREE.Quaternion(), new THREE.Vector3(1, 3.3, 1))));
    im.castShadow = true; geruest.add(im);
    for (const s of [-1, 1]) {
      geruest.add(netz(box(xMax - xMin + 0.6, 0.06, 0.7), F.bohle, [0, DECK, s * STAND]));
      for (const y of [DECK + 0.5, DECK + 1.0]) geruest.add(netz(new THREE.CylinderGeometry(0.03, 0.03, xMax - xMin + 0.6, 6), F.geruest, [0, y, s * (STAND + 0.35)], [0, 0, Math.PI / 2]));
      geruest.add(netz(box(xMax - xMin + 0.6, 0.15, 0.03), F.fichte, [0, DECK + 0.12, s * (STAND + 0.36)], [0, 0, 0], false));
    }
  }

  /* ---------- Bauzeichnung (Planung) ---------- */
  const plan = (() => {
    const p = [];
    const kante = (a, b) => p.push(a.x, a.y, a.z, b.x, b.y, b.z);
    const v = (x, y, z) => new THREE.Vector3(x, y, z);
    const o = 0.15;
    for (const y of [0.02, H]) { kante(v(-L / 2 - o, y, -halb - o), v(L / 2 + o, y, -halb - o)); kante(v(L / 2 + o, y, -halb - o), v(L / 2 + o, y, halb + o)); kante(v(L / 2 + o, y, halb + o), v(-L / 2 - o, y, halb + o)); kante(v(-L / 2 - o, y, halb + o), v(-L / 2 - o, y, -halb - o)); }
    for (const x of [-L / 2 - o, L / 2 + o]) for (const z of [-halb - o, halb + o]) kante(v(x, 0, z), v(x, H, z));
    for (const x of [xMin, xMax]) { kante(flaeche(x, 0, -1, 0.4), flaeche(x, 1, -1, 0.4)); kante(flaeche(x, 0, 1, 0.4), flaeche(x, 1, 1, 0.4)); }
    kante(flaeche(xMin, 1, 1, 0.4), flaeche(xMax, 1, 1, 0.4)); kante(flaeche(xMin, 0, 1, 0.4), flaeche(xMax, 0, 1, 0.4)); kante(flaeche(xMin, 0, -1, 0.4), flaeche(xMax, 0, -1, 0.4));
    for (let r = 1; r < REIHEN; r += 2) kante(flaeche(xMin, r / REIHEN, 1, 0.42), flaeche(xMax, r / REIHEN, 1, 0.42));
    for (let x = xMin; x <= xMax + 0.01; x += (xMax - xMin) / 6) kante(flaeche(x, 0, 1, 0.42), flaeche(x, 1, 1, 0.42));
    // Bemaßung vorn am Boden
    kante(v(-L / 2, 0.03, halb + 1.6), v(L / 2, 0.03, halb + 1.6));
    for (const x of [-L / 2, L / 2]) kante(v(x, 0.03, halb + 1.3), v(x, 0.03, halb + 1.9));
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1f4f8f, transparent: true, opacity: 0 }));
    l.userData.n = p.length / 3; haus.add(l); return l;
  })();

  /* ---------- Figuren ---------- */
  function figur({ jacke, hose, kappe = null, haar = null }) {
    const g = new THREE.Group();
    const koerper = new THREE.Group(); g.add(koerper);
    const bein = (x) => {
      const p = new THREE.Group(); p.position.set(x, 0.86, 0);
      p.add(netz(new THREE.CapsuleGeometry(0.085, 0.62, 4, 10), hose, [0, -0.4, 0]));
      p.add(netz(box(0.16, 0.1, 0.27), F.schuh, [0, -0.82, 0.05]));
      koerper.add(p); return p;
    };
    const arm = (x) => {
      const p = new THREE.Group(); p.position.set(x, 1.4, 0);
      p.add(netz(new THREE.CapsuleGeometry(0.065, 0.48, 4, 10), jacke, [0, -0.29, 0]));
      p.add(netz(new THREE.SphereGeometry(0.075, 12, 8), F.haut, [0, -0.6, 0]));
      koerper.add(p); return p;
    };
    const rumpf = netz(new THREE.CapsuleGeometry(0.2, 0.36, 6, 14), jacke, [0, 1.15, 0]); rumpf.scale.set(1.05, 1, 0.78); koerper.add(rumpf);
    if (jacke === F.jacke) { const st = netz(new THREE.CylinderGeometry(0.212, 0.212, 0.05, 16, 1, true), toon(F.streifen, { side: THREE.DoubleSide }), [0, 1.05, 0], [0, 0, 0], false); st.scale.set(1.05, 1, 0.78); koerper.add(st); }
    const kopf = new THREE.Group(); kopf.position.set(0, 1.65, 0); koerper.add(kopf);
    kopf.add(netz(new THREE.SphereGeometry(0.19, 18, 14), F.haut));
    kopf.add(netz(new THREE.SphereGeometry(0.035, 8, 6), F.haut, [0, -0.01, 0.19], [0, 0, 0], false));
    for (const x of [-0.065, 0.065]) kopf.add(netz(new THREE.SphereGeometry(0.022, 8, 6), 0x1d1f22, [x, 0.04, 0.172], [0, 0, 0], false));
    if (kappe) {
      kopf.add(netz(new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), kappe, [0, 0.03, 0]));
      kopf.add(netz(box(0.26, 0.025, 0.16), kappe, [0, 0.04, 0.2], [0.15, 0, 0]));
    }
    if (haar) kopf.add(netz(new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.3), haar, [0, 0.02, -0.02], [-0.2, 0, 0]));
    const bl = bein(-0.11), br = bein(0.11), al = arm(-0.27), ar = arm(0.27);
    // Hüfte zwischen Beinen und Rumpf schließen
    const huefte = netz(new THREE.CapsuleGeometry(0.17, 0.1, 4, 12), hose, [0, 0.86, 0], [0, 0, Math.PI / 2]); huefte.scale.set(1, 1, 0.8); koerper.add(huefte);
    szene.add(g);
    return { g, koerper, bl, br, al, ar, kopf };
  }
  const gehen = (f, phase, staerke = 1) => {
    const w = Math.sin(phase) * 0.55 * staerke;
    f.bl.rotation.x = w; f.br.rotation.x = -w; f.al.rotation.x = -w * 0.8; f.ar.rotation.x = w * 0.8;
    f.koerper.position.y = Math.abs(Math.cos(phase)) * 0.04 * staerke;
  };
  const ruhe = (f, t) => { f.bl.rotation.set(0, 0, 0); f.br.rotation.set(0, 0, 0); f.al.rotation.set(0, 0, 0.06); f.ar.rotation.set(0, 0, -0.06); f.koerper.position.y = Math.sin(t * 2) * 0.006; f.kopf.rotation.set(0, 0, 0); };

  const kunde = figur({ jacke: F.kundeJacke, hose: F.kundeHose, haar: F.haar });
  const eldin = figur({ jacke: F.jacke, hose: F.hose, kappe: F.rot });
  const helfer = figur({ jacke: F.jacke, hose: F.hose, kappe: F.rot });
  const handy = netz(box(0.07, 0.14, 0.02), 0x1d1f22, [0, -0.66, 0.06], [0, 0, 0], false); kunde.ar.add(handy);
  const fernbed = netz(box(0.22, 0.04, 0.14), 0x1d1f22, [0, -0.64, 0.06], [0, 0, 0], false); eldin.al.add(fernbed);
  const hammer = new THREE.Group(); hammer.add(netz(box(0.03, 0.03, 0.3), F.stamm, [0, 0, 0.12], [0, 0, 0], false)); hammer.add(netz(box(0.05, 0.12, 0.05), 0x55585d, [0, 0, 0.28], [0, 0, 0], false));
  hammer.position.set(0, -0.62, 0.02); eldin.ar.add(hammer);
  const hammer2 = hammer.clone(); helfer.ar.add(hammer2);

  /* ---------- Transporter ---------- */
  const van = new THREE.Group(); szene.add(van);
  const vanKoerper = new THREE.Group(); van.add(vanKoerper);
  {
    const s = new THREE.Shape();
    s.moveTo(-2.7, 0.42); s.lineTo(2.62, 0.42); s.lineTo(2.72, 1.05); s.lineTo(2.25, 1.3); s.lineTo(1.5, 2.38); s.lineTo(1.2, 2.6); s.lineTo(-2.7, 2.6); s.lineTo(-2.7, 0.42);
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.84, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }); g.translate(0, 0, -0.92);
    vanKoerper.add(netz(g, F.rot));
    const ws = new THREE.Vector3(1.87, 1.84, 0), n = new THREE.Vector3(1.15, 0.75, 0).normalize();
    const scheibe = netz(new THREE.PlaneGeometry(1.8, 1.35), F.scheibe, ws.clone().addScaledVector(n, 0.1).toArray(), [0, 0, 0], false);
    scheibe.lookAt(ws.clone().addScaledVector(n, 5)); vanKoerper.add(scheibe);
    for (const sz of [-1, 1]) {
      const fs = new THREE.Shape(); fs.moveTo(1.2, 1.45); fs.lineTo(2.12, 1.45); fs.lineTo(1.55, 2.28); fs.lineTo(1.2, 2.28); fs.lineTo(1.2, 1.45);
      const fg = new THREE.ShapeGeometry(fs); const f = netz(fg, toon(F.scheibe, { side: THREE.DoubleSide }), [0, 0, sz * 1.012], [0, 0, 0], false); vanKoerper.add(f);
      const p = netz(new THREE.PlaneGeometry(3.4, 0.95), schildMat, [-0.85, 1.6, sz * 1.013], [0, 0, 0], false);
      p.lookAt(new THREE.Vector3(-0.85, 1.6, sz * 5)); vanKoerper.add(p);
      vanKoerper.add(netz(box(0.06, 1.7, 0.02), F.rotDunkel, [1.05, 1.45, sz * 1.012], [0, 0, 0], false));
    }
    vanKoerper.add(netz(box(0.12, 0.3, 1.9), 0x3a3d42, [2.74, 0.62, 0]));
    for (const z of [-0.7, 0.7]) vanKoerper.add(netz(box(0.06, 0.16, 0.34), toon(F.licht, { emissive: 0x665a20 }), [2.72, 0.98, z], [0, 0, 0], false));
    // Dachträger mit Leiter – Dachdecker eben
    for (const z of [-0.55, 0.55]) vanKoerper.add(netz(box(3.6, 0.05, 0.06), F.zink, [-0.8, 2.86, z]));
    for (let x = -2.4; x <= 0.8; x += 0.4) vanKoerper.add(netz(box(0.04, 0.04, 1.1), F.zink, [x, 2.86, 0], [0, 0, 0], false));
    for (const x of [-2.2, 0.6]) vanKoerper.add(netz(box(0.06, 0.2, 1.5), 0x3a3d42, [x, 2.73, 0], [0, 0, 0], false));
  }
  const raeder = [];
  for (const x of [-1.75, 1.85]) for (const z of [-0.93, 0.93]) {
    const r = new THREE.Group(); r.position.set(x, 0.36, z);
    const reifen = netz(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 18), F.reifen, [0, 0, 0], [Math.PI / 2, 0, 0]);
    const felge = netz(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 6), F.felge, [0, 0, 0], [Math.PI / 2, 0, 0], false);
    r.add(reifen, felge); van.add(r); raeder.push(r);
  }

  /* ---------- Drohne ---------- */
  const drohne = new THREE.Group(); drohne.scale.setScalar(1.6); szene.add(drohne); // gut sichtbare Profi-Drohne, etwa 1,1 m
  drohne.add(netz(box(0.26, 0.09, 0.26), F.drohne));
  drohne.add(netz(new THREE.SphereGeometry(0.05, 10, 8), 0x111316, [0, -0.07, 0.1], [0, 0, 0], false));
  const rotoren = [];
  for (const [x, z] of [[0.25, 0.25], [-0.25, 0.25], [0.25, -0.25], [-0.25, -0.25]]) {
    const arm = netz(box(0.36, 0.03, 0.04), F.drohne, [x / 2, 0, z / 2], [0, Math.atan2(z, x) * -1, 0], false); drohne.add(arm);
    const r = new THREE.Group(); r.position.set(x, 0.06, z);
    r.add(netz(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 8), F.drohne, [0, -0.02, 0], [0, 0, 0], false));
    r.add(netz(box(0.34, 0.006, 0.035), 0x9aa1a6, [0, 0.01, 0], [0, 0, 0], false));
    drohne.add(r); rotoren.push(r);
  }
  const blitz = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }));
  blitz.position.set(0, -0.1, 0.12); drohne.add(blitz);
  const strahl = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: F.fichte, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  szene.add(strahl);
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.4), new THREE.MeshBasicMaterial({ color: F.fichte, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  scan.rotation.y = Math.PI / 2; haus.add(scan);
  const marke = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 8, 40), new THREE.MeshBasicMaterial({ color: 0xd04a2f, transparent: true, opacity: 0 }));
  { const p = flaeche(xMin + 19.5 * tw, 6.6 / REIHEN, 1, 0.25); marke.position.copy(p); marke.rotation.x = -Math.PI / 2 + NEIG; haus.add(marke); }

  /* ---------- Anruf-Linie, Klingeln, Umschlag ---------- */
  const KOPF_KUNDE = new THREE.Vector3(KUNDE.x, 2.05, KUNDE.z);
  const bogen = new THREE.QuadraticBezierCurve3(KOPF_KUNDE, new THREE.Vector3(-3, 19, 6), SCHILD_WELT.clone().add(new THREE.Vector3(0, 0.9, 0)));
  const bogenPunkte = bogen.getPoints(120);
  const linie = new THREE.Line(new THREE.BufferGeometry().setFromPoints(bogenPunkte), new THREE.LineDashedMaterial({ color: 0x24418f, dashSize: 0.7, gapSize: 0.45, transparent: true, opacity: 0 }));
  linie.computeLineDistances(); szene.add(linie);
  const punkt = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), new THREE.MeshBasicMaterial({ color: 0x24418f })); szene.add(punkt);
  const ringe = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.22 + i * 0.13, 0.018, 6, 24, Math.PI * 0.55), new THREE.MeshBasicMaterial({ color: 0x24418f, transparent: true, opacity: 0 }));
    m.rotation.z = Math.PI * 0.2; szene.add(m); return m;
  });
  const hallenRinge = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.9 + i * 0.5, 0.06, 6, 30, Math.PI * 0.6), new THREE.MeshBasicMaterial({ color: 0x24418f, transparent: true, opacity: 0 }));
    m.position.copy(SCHILD_WELT).add(new THREE.Vector3(3.2, 0.2, 0.1)); m.rotation.z = -Math.PI * 0.3; szene.add(m); return m;
  });
  const umschlag = new THREE.Group(); szene.add(umschlag);
  {
    umschlag.add(netz(box(0.46, 0.32, 0.02), F.papier, [0, 0, 0], [0, 0, 0], false));
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.23, 0.16, 0.012), new THREE.Vector3(0, -0.02, 0.012), new THREE.Vector3(0.23, 0.16, 0.012)]);
    umschlag.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x8d8f91 })));
    umschlag.add(netz(box(0.12, 0.08, 0.025), F.rot, [0, -0.06, 0.005], [0, 0, 0], false));
  }
  const URSPRUNG_POST = new THREE.Vector3(HALLE.x + 1.6, 2.0, HALLE.z + 5.3);
  const post = new THREE.QuadraticBezierCurve3(URSPRUNG_POST, new THREE.Vector3(-3, 14, 8), new THREE.Vector3(KUNDE.x + 0.3, 1.15, KUNDE.z + 0.4));
  const spur = new THREE.Line(new THREE.BufferGeometry().setFromPoints(post.getPoints(100)), new THREE.LineDashedMaterial({ color: 0xb8312f, dashSize: 0.5, gapSize: 0.4, transparent: true, opacity: 0 }));
  spur.computeLineDistances(); szene.add(spur);

  /* ---------- Fahrplan des Transporters ---------- */
  function vanZustand(t) {
    const strecke = VAN_B - VAN_A;
    const e1 = ein(4.9, 8.4, t), e2 = ein(15.0, 17.8, t), e3 = ein(20.0, 21.4, t);
    const x = VAN_A + strecke * (e1 - e2 + e3);
    const odo = strecke * (e1 + e2 + e3);
    let yaw = 0;
    yaw += Math.PI * sanft(14.9, 15.6, t);  // wenden
    yaw -= Math.PI * sanft(19.4, 20.0, t);  // wieder wenden
    const z = STRASSE_Z + 1.3 - 2.6 * (sanft(14.9, 15.6, t) - sanft(19.4, 20.0, t)); // Spurwechsel beim Wenden
    return { x, z, yaw, odo, fahrt: (lin(4.9, 8.4, t) > 0 && t < 8.4) || (t > 15 && t < 17.8) || (t > 20 && t < 21.4) };
  }

  /* ---------- Kamera-Fahrplan ---------- */
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const fest = (pos, ziel) => () => ({ pos, ziel });
  const folgeVan = (o) => (t) => { const v = vanZustand(t); const ziel = v3(v.x, 1.5, v.z); return { pos: ziel.clone().add(o), ziel }; };
  const kreis = (mitte, r, h, b0, w) => (t) => { const b = b0 + (t - 11) * w; const ziel = mitte.clone().lerp(drohne.visible ? drohne.position : mitte, 0.4); return { pos: v3(mitte.x + r * Math.sin(b), h, mitte.z + r * Math.cos(b)), ziel }; };
  const ziegelKreis = (t) => { const b = 0.85 - (t - 22) * 0.09; return { pos: v3(HAUS.x + 19.5 * Math.sin(b), 10.5, 19.5 * Math.cos(b)), ziel: v3(HAUS.x, 3.4, 0) }; };
  const folgePost = (t) => { const z = post.getPoint(klemm(lin(17.9, 18.6, t))); return { pos: z.clone().add(v3(1.5, 1.8, 7)), ziel: z }; };
  const KEYS = [
    [0, fest(v3(24.5, 6.2, 17.5), v3(14.6, 2.1, 3.4))],
    [1.4, fest(v3(24.5, 6.2, 17.5), v3(14.6, 2.1, 3.4))],
    [2.6, fest(v3(-3, 19, 50), v3(-3, 4, 0))],
    [4.0, fest(v3(-3, 19, 50), v3(-3, 4, 0))],
    [5.2, folgeVan(v3(-3.5, 5.5, 14))],
    [8.3, folgeVan(v3(-3.5, 5.5, 14))],
    [9.8, fest(v3(19.5, 3.6, 15.5), v3(12.8, 1.8, 6.2))],
    [11.0, kreis(v3(HAUS.x, 4, 0), 22, 13, 0.35, 0.25)],
    [13.4, kreis(v3(HAUS.x, 4, 0), 22, 13, 0.35, 0.25)],
    [14.6, fest(v3(20, 5, 21), v3(11.5, 1.5, 8))],
    [15.4, folgeVan(v3(3.5, 6, 15))],
    [17.5, folgeVan(v3(3.5, 6, 15))],
    [17.9, fest(v3(-29, 4.5, 15), v3(-20.5, 2.6, 3.5))],
    [18.25, folgePost],
    [18.75, fest(v3(19.8, 3.6, 12.6), v3(15.6, 1.45, 4.8))],
    [19.5, fest(v3(19.8, 3.6, 12.6), v3(15.6, 1.45, 4.8))],
    [20.3, fest(v3(28, 14, 27), v3(HAUS.x, 2.6, 0))],
    [21.8, fest(v3(28, 14, 27), v3(HAUS.x, 2.6, 0))],
    [22.4, ziegelKreis],
    [27.6, ziegelKreis],
    [28.6, fest(v3(29, 8.5, 27), v3(11.8, 2.1, 4.5))],
    [DAUER, fest(v3(29, 8.5, 27), v3(11.8, 2.1, 4.5))],
  ];
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  function kameraSetzen(t) {
    let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
    const [ta, fa] = KEYS[i], [tb, fb] = KEYS[i + 1];
    const k = sanft(ta, tb, t), A = fa(t), B = fb(t);
    _a.lerpVectors(A.pos, B.pos, k); _b.lerpVectors(A.ziel, B.ziel, k);
    // Hochformat: zurückziehen, damit die Szene passt
    const f = kamera.aspect < 1.7 ? Math.min(2.4, Math.pow(1.7 / kamera.aspect, 1.0)) : 1;
    _a.sub(_b).multiplyScalar(f).add(_b);
    kamera.position.copy(_a); kamera.lookAt(_b);
  }

  /* ---------- Gesamtzustand aus t ---------- */
  function zustand(t) {
    // Transporter
    const v = vanZustand(t);
    van.position.set(v.x, 0, v.z); van.rotation.y = v.yaw;
    raeder.forEach((r) => (r.rotation.z = -v.odo / 0.36));
    vanKoerper.position.y = v.fahrt ? Math.sin(t * 22) * 0.015 : 0;
    vanKoerper.rotation.z = v.fahrt ? Math.sin(t * 9) * 0.006 : 0;

    // Kunde
    kunde.g.position.copy(KUNDE); kunde.g.rotation.y = 0.35;
    ruhe(kunde, t);
    const telefon = sanft(0.2, 0.6, t) * (1 - sanft(4.0, 4.4, t));
    kunde.ar.rotation.set(-2.35 * telefon, 0, -0.06 - 0.55 * telefon);
    kunde.kopf.rotation.z = 0.12 * telefon;
    handy.visible = telefon > 0.05;
    const winken = fenster(8.2, 9.4, t, 0.2);
    kunde.al.rotation.set(0, 0, 0.06 + winken * (2.6 + Math.sin(t * 14) * 0.35));
    const fangen = sanft(18.2, 18.5, t) * (1 - sanft(19.4, 19.8, t));
    kunde.ar.rotation.x += -1.1 * fangen;
    let sprung = huepf(18.85, 19.3, t) * 0.35 + huepf(28.1, 28.5, t) * 0.4 + huepf(28.55, 28.95, t) * 0.4;
    kunde.g.position.y = sprung;
    const jubel = fenster(28.0, 29.3, t, 0.2);
    if (jubel > 0) { kunde.al.rotation.z = 0.06 + 2.7 * jubel; kunde.ar.rotation.set(0, 0, -0.06 - 2.7 * jubel); }

    ringe.forEach((r, i) => {
      const ph = ((t * 1.6 + i * 0.33) % 1);
      r.position.copy(KOPF_KUNDE).add(new THREE.Vector3(0.15, -0.18, 0));
      r.scale.setScalar(0.7 + ph * 0.6);
      r.material.opacity = fenster(0.6, 3.0, t) * (1 - ph) * 0.9;
    });

    // Anruf-Linie
    const fl = sanft(0.9, 2.6, t);
    linie.geometry.setDrawRange(0, Math.max(2, Math.round(fl * bogenPunkte.length)));
    linie.material.opacity = (fl > 0 ? 0.9 : 0) * (1 - sanft(3.4, 4.2, t));
    punkt.position.copy(bogen.getPoint(fl));
    punkt.visible = fl > 0.001 && t < 3.0;
    punkt.scale.setScalar(1 + huepf(2.5, 2.9, t) * 0.8);
    const antwort = fenster(2.6, 3.9, t, 0.2);
    hallenSchild.material.emissive.setHex(0x24418f).multiplyScalar(0.25 * antwort * (0.5 + 0.5 * Math.sin(t * 20)));
    hallenRinge.forEach((r, i) => { const ph = ((t * 1.4 + i * 0.33) % 1); r.scale.setScalar(0.6 + ph * 0.7); r.material.opacity = antwort * (1 - ph); });

    // Eldin: aussteigen, Drohne steuern, einsteigen; später auf dem Gerüst
    const aussen = t > 9.2 && t < 14.5;
    const gerueste = t > 21.4 && t < 27.9;
    eldin.g.visible = aussen || gerueste;
    if (aussen) {
      const tuer = v3(VAN_B + 1.4, 0, STRASSE_Z + 1.3 - 1.25);
      const hin = sanft(9.2, 10.2, t), her = sanft(13.8, 14.45, t);
      const p = tuer.clone().lerp(ELDIN_GARTEN, hin).lerp(tuer, her);
      eldin.g.position.copy(p);
      const laeuft = (t < 10.2) || (t > 13.8);
      eldin.g.rotation.y = t > 13.8 ? 0.3 : Math.PI + 0.35;
      eldin.g.scale.setScalar(t < 9.45 ? 0.2 + 0.8 * sanft(9.2, 9.45, t) : t > 14.25 ? 1 - 0.8 * sanft(14.25, 14.5, t) : 1);
      if (laeuft) gehen(eldin, t * 9); else ruhe(eldin, t);
      const steuern = fenster(10.2, 13.8, t, 0.2);
      eldin.al.rotation.set(-1.1 * steuern, 0, 0.3 * steuern); eldin.ar.rotation.set(-1.1 * steuern, 0, -0.3 * steuern);
      eldin.kopf.rotation.x = -0.45 * steuern;
      fernbed.visible = steuern > 0.1; hammer.visible = false;
    }
    if (gerueste) {
      const s = sanft(21.4, 21.8, t) * (1 - sanft(27.5, 27.9, t));
      eldin.g.scale.setScalar(Math.max(0.01, s));
      eldin.g.position.set(HAUS.x - 2 + Math.sin(t * 0.9) * 2.5, DECK + 0.03, STAND - 0.05);
      eldin.g.rotation.y = Math.PI; ruhe(eldin, t);
      fernbed.visible = false; hammer.visible = true;
      eldin.ar.rotation.set(-1.9 + Math.sin(t * 16) * 0.5, 0, 0); eldin.kopf.rotation.x = -0.35;
    }
    helfer.g.visible = gerueste;
    if (gerueste) {
      const s = sanft(21.5, 21.9, t) * (1 - sanft(27.5, 27.9, t));
      helfer.g.scale.setScalar(Math.max(0.01, s));
      helfer.g.position.set(HAUS.x + 1.8 + Math.sin(t * 0.8 + 2) * 2.2, DECK + 0.03, STAND - 0.05);
      helfer.g.rotation.y = Math.PI; ruhe(helfer, t);
      helfer.ar.rotation.set(-1.9 + Math.sin(t * 16 + 1.3) * 0.5, 0, 0); helfer.kopf.rotation.x = -0.35;
    }

    // Drohne
    const flug = t > 10.15 && t < 14.3;
    drohne.visible = flug;
    if (flug) {
      const start = v3(ELDIN_GARTEN.x + 0.3, 0.1, ELDIN_GARTEN.z - 0.9);
      const hoch = sanft(10.15, 11.0, t), runter = sanft(13.4, 14.25, t);
      const a0 = Math.atan2(start.x - HAUS.x, start.z - HAUS.z);
      const a = a0 + Math.PI * 2 * ein(11.0, 13.4, t);
      const r = 7 + 2.5 * huepf(11, 13.4, t);
      const kreisP = v3(HAUS.x + Math.sin(a) * r, 11.5, Math.cos(a) * r);
      const oben = v3(start.x, 11.5, start.z);
      const p = t < 11 ? start.clone().lerp(oben, hoch) : t < 13.4 ? kreisP : oben.clone().lerp(start, runter);
      drohne.position.copy(p);
      drohne.rotation.set(0.12 * Math.sin(t * 3), -a, 0.12 * fenster(11, 13.4, t));
      rotoren.forEach((ro, i) => (ro.rotation.y = t * 60 * (i % 2 ? 1 : -1)));
      const takt = (t - 11) % 0.55;
      blitz.material.opacity = t > 11.1 && t < 13.3 && takt < 0.12 ? 1 - takt / 0.12 : 0;
      blitz.scale.setScalar(1 + takt * 4);
      // Strahl von der Drohne zum Dach
      const ziel = v3(HAUS.x, H + 1.2, 0), richtung = ziel.clone().sub(p), laenge = richtung.length();
      strahl.position.copy(p).addScaledVector(richtung, 0.5);
      strahl.scale.set(2.2, laenge, 2.2);
      strahl.quaternion.setFromUnitVectors(v3(0, -1, 0), richtung.normalize());
    }
    strahl.visible = flug;
    strahl.material.opacity = fenster(11.0, 13.4, t) * 0.14;
    scan.position.set(xMin + (xMax - xMin) * lin(11.2, 13.2, t), H + 1.2, 0);
    scan.material.opacity = fenster(11.2, 13.2, t) * 0.55;
    marke.material.opacity = fenster(12.5, 14.6, t) * (0.65 + 0.35 * Math.sin(t * 8));
    marke.scale.setScalar(1 + 0.08 * Math.sin(t * 8));

    // Angebot: Umschlag fliegt von der Halle zum Kunden
    const fp = lin(17.9, 18.6, t);
    umschlag.visible = t > 17.85 && t < 19.6;
    if (t <= 18.6) { umschlag.position.copy(post.getPoint(fp)); umschlag.rotation.set(0, fp * Math.PI * 4, Math.sin(fp * 9) * 0.3); }
    else { const h = new THREE.Vector3(); kunde.ar.children[1].getWorldPosition(h); umschlag.position.copy(h).add(v3(0, 0.12, 0.08)); umschlag.rotation.set(0, 0.35, 0); }
    umschlag.scale.setScalar(t > 19.3 ? 1 - sanft(19.3, 19.6, t) : 1);
    spur.geometry.setDrawRange(0, Math.round(fp * 100));
    spur.material.opacity = (fp > 0 ? 0.8 : 0) * (1 - sanft(18.9, 19.5, t));

    // Planung und Gerüst
    const pl = sanft(19.9, 21.0, t);
    plan.geometry.setDrawRange(0, Math.round(pl * plan.userData.n / 2) * 2);
    plan.material.opacity = (pl > 0 ? 1 : 0) * (1 - sanft(22.0, 22.6, t));
    const ge = zurueck(lin(20.5, 21.3, t)) * (1 - sanft(27.9, 28.4, t));
    geruest.visible = ge > 0.002; geruest.scale.set(1, Math.max(0.002, ge), 1);

    ziegelSetzen(t);
  }

  /* ---------- Größe, Rendern, Steuerung ---------- */
  let zeit = 0;
  function render() { zustand(zeit); kameraSetzen(zeit); renderer.render(szene, kamera); }
  function groesse() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); render();
  }
  const ro = new ResizeObserver(groesse); ro.observe(canvas);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); canvas.dispatchEvent(new CustomEvent("ablauf-verloren", { bubbles: true })); });

  const timer = new THREE.Timer(); timer.connect?.(document);
  let laeuft = false, raf = 0, beiEnde = null, beiZeit = null;
  function schleife(ts) {
    if (!laeuft) return;
    timer.update(ts);
    zeit = Math.min(DAUER, zeit + Math.min(0.1, timer.getDelta()));
    render(); beiZeit?.(zeit);
    if (zeit >= DAUER) { laeuft = false; beiEnde?.(); return; }
    raf = requestAnimationFrame(schleife);
  }
  groesse();
  return {
    spiele() { if (laeuft) return; if (zeit >= DAUER) zeit = 0; laeuft = true; timer.reset?.(); timer.update(performance.now()); raf = requestAnimationFrame(schleife); },
    pause() { laeuft = false; cancelAnimationFrame(raf); },
    springe(t) { zeit = Math.min(DAUER, Math.max(0, t)); render(); beiZeit?.(zeit); },
    get zeit() { return zeit; }, get laeuft() { return laeuft; },
    set beiEnde(f) { beiEnde = f; }, set beiZeit(f) { beiZeit = f; },
    info: () => ({ drawCalls: renderer.info.render.calls, dreiecke: renderer.info.render.triangles }),
    mitte: () => { const v = HAUS.clone().setY(2).project(kamera); return [Number(v.x.toFixed(2)), Number(v.y.toFixed(2))]; },
    entsorge() { this.pause(); ro.disconnect(); szene.traverse((k) => { k.geometry?.dispose(); if (k.material) [].concat(k.material).forEach((m) => { m.map?.dispose(); m.dispose(); }); }); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
