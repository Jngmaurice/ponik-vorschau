/* Prozedurales 3D-Dach (three.js 0.187.0, lokal über die Importmap). Kein Modell, keine Texturen, keine fremden Server.
   Zwei Modi:
   - "bau":  Satteldach baut sich über setFortschritt(0…1) in sechs Schichten auf (Startseite, Sticky-Bühne).
   - "form": fertige Dachformen (sattel, walm, pult, flach, zelt) für den Dach-Assistenten, drehbar per Zug und Pfeiltasten.
   Es wird nur gerendert, wenn sich etwas ändert (keine Dauerschleife). devicePixelRatio höchstens 2,
   powerPreference "default", ohne WebGL oder bei webglcontextlost bleibt das Poster. */
import * as THREE from "three";

const FARBE = {
  fichte: 0xd9c26e, holz: 0xd8b56a, putz: 0xd6d6d2, sockel: 0x8d8f91, ziegel: 0x5a5d63, ziegelHell: 0x686b71,
  bahn: 0x6c7880, zink: 0xa7acaf, schiefer: 0x2e3034, pv: 0x1d2633, pvRahmen: 0x9aa1a6, boden: 0x2c2f33, kies: 0x8c8a84,
};
const MASS = { L: 8, D: 6.4, H: 3, neigung: 38 * Math.PI / 180, ue: 0.45 };

const glatt = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0, ...o });

export function erstelleDach(canvas, { modus = "bau", form = "sattel", onBereit } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "default" });
  } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const szene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  szene.add(new THREE.HemisphereLight(0xe4e8ea, 0x3a3c40, 1.9));
  const sonne = new THREE.DirectionalLight(0xfff1dc, 2.6); sonne.position.set(-8, 14, 10); szene.add(sonne);
  const gegen = new THREE.DirectionalLight(0xc8d4dc, 0.6); gegen.position.set(10, 6, -8); szene.add(gegen);

  const welt = new THREE.Group(); szene.add(welt);
  const bodenTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
    const v = g.createRadialGradient(128, 128, 0, 128, 128, 128); v.addColorStop(0, "rgba(0,0,0,0.55)"); v.addColorStop(0.55, "rgba(0,0,0,0.35)"); v.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = v; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const boden = new THREE.Mesh(new THREE.CircleGeometry(7.5, 64), new THREE.MeshBasicMaterial({ color: 0x15171a, map: bodenTex, transparent: true, depthWrite: false }));
  boden.rotation.x = -Math.PI / 2; boden.position.y = -0.01; welt.add(boden);

  let rafId = 0;
  let aktualisiere = () => {};
  let ziel = 0, ist = 0, yaw = modus === "bau" ? 0.62 : 0.7, yawZiel = yaw;
  const kugel = new THREE.Sphere(new THREE.Vector3(0, 2.7, 0), modus === "bau" ? 6.2 : 6.6);

  if (modus === "bau") aktualisiere = baueSatteldach(welt);
  else { aktualisiere = () => {}; setzeForm(form); }

  function setzeForm(f) {
    for (let i = welt.children.length - 1; i >= 0; i--) { const k = welt.children[i]; if (k !== boden) { welt.remove(k); entsorge(k); } }
    welt.add(fertigeForm(f));
    render();
  }

  function groesse() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    // Kamera über Bounding-Sphere einpassen, kleineres FOV entscheidet
    const vfov = THREE.MathUtils.degToRad(kamera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * kamera.aspect);
    kamera.userData.abstand = kugel.radius / Math.sin(Math.min(vfov, hfov) / 2);
    kamera.updateProjectionMatrix();
    render();
  }

  function kameraSetzen(p) {
    const a = kamera.userData.abstand || 20;
    const w = yaw + (modus === "bau" ? -0.9 * p : 0);
    const hoehe = modus === "bau" ? 0.42 - 0.12 * p : 0.36;
    kamera.position.set(Math.sin(w) * a * Math.cos(hoehe), kugel.center.y + Math.sin(hoehe) * a, Math.cos(w) * a * Math.cos(hoehe));
    kamera.lookAt(kugel.center);
  }

  function render() {
    if (rafId) return;
    rafId = requestAnimationFrame(schritt);
  }
  function schritt() {
    rafId = 0;
    ist += (ziel - ist) * 0.16;
    yaw += (yawZiel - yaw) * 0.2;
    if (Math.abs(ziel - ist) < 0.0005) ist = ziel;
    if (Math.abs(yawZiel - yaw) < 0.0005) yaw = yawZiel;
    aktualisiere(ist);
    kameraSetzen(ist);
    renderer.render(szene, kamera);
    if (ist !== ziel || yaw !== yawZiel) render();
  }

  const ro = new ResizeObserver(groesse); ro.observe(canvas);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); canvas.dispatchEvent(new CustomEvent("dach-verloren", { bubbles: true })); });

  // Drehen per Zeiger und Pfeiltasten (nur Formmodus)
  if (modus === "form") {
    let zug = null;
    canvas.addEventListener("pointerdown", (e) => { zug = { x: e.clientX, y: yawZiel }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", (e) => { if (!zug) return; yawZiel = zug.y - (e.clientX - zug.x) * 0.01; render(); });
    const ende = () => (zug = null);
    canvas.addEventListener("pointerup", ende); canvas.addEventListener("pointercancel", ende);
    canvas.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { yawZiel += 0.3; render(); e.preventDefault(); }
      if (e.key === "ArrowRight") { yawZiel -= 0.3; render(); e.preventDefault(); }
    });
  }

  groesse();
  requestAnimationFrame(() => { onBereit?.(); });
  return {
    setFortschritt(p, sofort = false) { ziel = Math.min(1, Math.max(0, p)); if (sofort) ist = ziel; render(); },
    setForm: setzeForm,
    info: () => ({ drawCalls: renderer.info.render.calls, dreiecke: renderer.info.render.triangles, geometrien: renderer.info.memory.geometries }),
    mitte: () => { const v = kugel.center.clone().project(kamera); return [Number(v.x.toFixed(3)), Number(v.y.toFixed(3))]; },
    renderer,
  };
}

function entsorge(o) { o.traverse((k) => { k.geometry?.dispose(); if (k.material) [].concat(k.material).forEach((m) => m.dispose()); }); }

/* ---------- Hilfen ---------- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();
function matrix(pos, rot, skal) { _e.set(rot[0], rot[1], rot[2]); _q.setFromEuler(_e); return new THREE.Matrix4().compose(new THREE.Vector3(...pos), _q.clone(), new THREE.Vector3(...skal)); }
function kantenVonBox(m, liste) {
  const c = [];
  for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) c.push(new THREE.Vector3(x, y, z).applyMatrix4(m));
  const k = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (const [a, b] of k) liste.push(c[a].x, c[a].y, c[a].z, c[b].x, c[b].y, c[b].z);
}
function instanzen(geo, material, matrizen) {
  const im = new THREE.InstancedMesh(geo, material, matrizen.length);
  matrizen.forEach((m, i) => im.setMatrixAt(i, m));
  im.userData.basis = matrizen;
  return im;
}

/* ---------- Bau-Modus: Satteldach in sechs Schichten ---------- */
function baueSatteldach(welt) {
  const { L, D, H, neigung, ue } = MASS;
  const halb = D / 2, hFirst = halb * Math.tan(neigung);
  const lang = (halb + ue) / Math.cos(neigung);           // Sparrenlänge inkl. Überstand
  const xs = []; for (let x = -L / 2 - ue + 0.1; x <= L / 2 + ue - 0.05; x += 0.72) xs.push(x);

  // Punkt auf der Dachfläche: u = 0 (Traufe) … 1 (First), seite ±1, versatz nach außen (Normalenrichtung)
  const auf = (u, seite, versatz = 0) => {
    const zT = seite * (halb + ue), yT = H - ue * Math.tan(neigung);
    const z = zT + (0 - zT) * u, y = yT + (H + hFirst - yT) * u;
    return [z + seite * Math.sin(neigung) * versatz, y + Math.cos(neigung) * versatz];
  };
  const kipp = (seite) => seite * neigung; // Rotation um X

  // Wände und Giebel
  const haus = new THREE.Group(); welt.add(haus);
  const wandMat = mat(FARBE.putz, { transparent: true });
  const wand = new THREE.Mesh(new THREE.BoxGeometry(L, H, D), wandMat); wand.position.y = H / 2; haus.add(wand);
  const giebel = new THREE.Shape(); giebel.moveTo(-halb, 0); giebel.lineTo(halb, 0); giebel.lineTo(0, hFirst); giebel.closePath();
  const gGeo = new THREE.ExtrudeGeometry(giebel, { depth: 0.12, bevelEnabled: false }); gGeo.translate(0, 0, -0.06); gGeo.rotateY(Math.PI / 2);
  const giebelMesh = new THREE.Group(); giebelMesh.material = wandMat;
  for (const xg of [-L / 2, L / 2]) { const g = new THREE.Mesh(gGeo, wandMat); g.material.side = THREE.DoubleSide; g.position.set(xg, H, 0); giebelMesh.add(g); }
  haus.add(giebelMesh);
  const sockel = new THREE.Mesh(new THREE.BoxGeometry(L + 0.06, 0.35, D + 0.06), mat(FARBE.sockel, { transparent: true })); sockel.position.y = 0.175; haus.add(sockel);

  // Sparren (Instanzen), Pfetten
  const holz = mat(FARBE.holz, { transparent: true, roughness: 0.7 });
  const sparren = [];
  for (const s of [-1, 1]) for (const x of xs) {
    const [z, y] = auf(0.5, s, -0.11);
    sparren.push({ m: matrix([x, y, z], [kipp(s), 0, 0], [0.1, 0.2, lang]), s, x });
  }
  const sparrenMesh = instanzen(new THREE.BoxGeometry(1, 1, 1), holz, sparren.map((s) => s.m)); welt.add(sparrenMesh);
  const pfetten = [
    matrix([0, H + hFirst - 0.24, 0], [0, 0, 0], [L + 2 * ue, 0.22, 0.18]),
    matrix([0, H + 0.08, halb - 0.1], [0, 0, 0], [L + 2 * ue, 0.16, 0.16]),
    matrix([0, H + 0.08, -halb + 0.1], [0, 0, 0], [L + 2 * ue, 0.16, 0.16]),
  ];
  const pfettenMesh = instanzen(new THREE.BoxGeometry(1, 1, 1), holz, pfetten); welt.add(pfettenMesh);

  // Linienzeichnung (Plan): Wände, Giebel, Sparren, Pfetten als Kanten
  const linien = [];
  kantenVonBox(matrix([0, H / 2, 0], [0, 0, 0], [L, H, D]), linien);
  for (const xg of [-L / 2, L / 2]) linien.push(xg, H, -halb, xg, H + hFirst, 0, xg, H + hFirst, 0, xg, H, halb);
  sparren.forEach((s) => kantenVonBox(s.m, linien)); pfetten.forEach((m) => kantenVonBox(m, linien));
  const linienGeo = new THREE.BufferGeometry(); linienGeo.setAttribute("position", new THREE.Float32BufferAttribute(linien, 3));
  const linienMat = new THREE.LineBasicMaterial({ color: FARBE.fichte, transparent: true, opacity: 1 });
  const plan = new THREE.LineSegments(linienGeo, linienMat); welt.add(plan);
  const raster = new THREE.GridHelper(11, 22, FARBE.fichte, FARBE.fichte);
  raster.material.transparent = true; raster.material.opacity = 0.18; welt.add(raster);

  // Unterspannbahn (Dämmung) und Lattung
  const bahnMat = mat(FARBE.bahn, { transparent: true, side: THREE.DoubleSide, roughness: 0.95 });
  const bahnen = [-1, 1].map((s) => {
    const [z, y] = auf(0.5, s, 0.005);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(L + 2 * ue, lang), bahnMat);
    b.position.set(0, y, z); b.rotateX(kipp(s)); b.rotateX(-Math.PI / 2); welt.add(b);
    return b;
  });
  const latten = [];
  const lattU = []; for (let u = 0.02; u <= 0.985; u += 0.075) lattU.push(u);
  for (const s of [-1, 1]) lattU.forEach((u, i) => { const [z, y] = auf(u, s, 0.04); latten.push({ m: matrix([0, y, z], [kipp(s), 0, 0], [L + 2 * ue, 0.04, 0.06]), u }); });
  const lattenMesh = instanzen(new THREE.BoxGeometry(1, 1, 1), holz, latten.map((l) => l.m)); welt.add(lattenMesh);

  // Ziegel: Reihen von der Traufe zum First, beide Seiten gleichzeitig
  const ziegel = [], reihen = 14, spalten = Math.round((L + 2 * ue) / 0.3);
  for (let r = 0; r < reihen; r++) for (const s of [-1, 1]) for (let c = 0; c < spalten; c++) {
    const u = (r + 0.5) / reihen;
    const [z, y] = auf(u, s, 0.1);
    const x = -L / 2 - ue + (c + 0.5) * ((L + 2 * ue) / spalten);
    ziegel.push({ m: matrix([x, y, z], [kipp(s) + s * 0.07, 0, 0], [0.285, 0.035, lang / reihen * 1.18]), r });
  }
  const ziegelMesh = instanzen(new THREE.BoxGeometry(1, 1, 1), mat(0xffffff, { roughness: 0.6 }), ziegel.map((z) => z.m)); // Farbe kommt je Ziegel aus setColorAt
  const zf = new THREE.Color(FARBE.ziegel); ziegel.forEach((z, i) => ziegelMesh.setColorAt(i, zf.clone().offsetHSL(0, 0, (((i * 7919) % 13) / 13 - 0.5) * 0.035)));
  welt.add(ziegelMesh);

  // Blech: Firstkappe, Rinnen, Fallrohre; Kamin in Schiefer
  const blech = new THREE.Group(); welt.add(blech);
  const zink = mat(FARBE.zink, { metalness: 0.35, roughness: 0.45 });
  const first = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, L + 2 * ue, 16, 1, false, 0, Math.PI), mat(FARBE.ziegel, { roughness: 0.55 }));
  first.rotation.set(0, 0, Math.PI / 2); first.rotateY(-Math.PI / 2); first.position.set(0, H + hFirst + 0.12, 0); blech.add(first);
  for (const s of [-1, 1]) {
    const [z, y] = auf(0, s, -0.02);
    const rinne = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, L + 2 * ue, 16, 1, true, Math.PI / 2, Math.PI), zink);
    rinne.material.side = THREE.DoubleSide;
    rinne.rotation.z = Math.PI / 2; rinne.position.set(0, y - 0.08, z + s * 0.09); blech.add(rinne);
    for (const xr of [-L / 2 - ue + 0.25, L / 2 + ue - 0.25]) {
      const rohr = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, y - 0.1, 12), zink);
      rohr.position.set(xr, (y - 0.1) / 2, s * (halb + 0.1)); blech.add(rohr);
    }
  }
  const kamin = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 0.7), mat(FARBE.schiefer, { roughness: 0.5 }));
  kamin.position.set(2.4, H + hFirst - 0.2, -0.9); blech.add(kamin);
  const kaminKopf = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.84), zink); kaminKopf.position.set(2.4, H + hFirst + 0.92, -0.9); blech.add(kaminKopf);

  // Photovoltaik auf der Seite +1 (zur Kamera am Ende der Bühne)
  const pv = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    const u = 0.18 + r * 0.25, [z, y] = auf(u, 1, 0.16);
    pv.push({ m: matrix([-2.7 + c * 1.14, y, z], [kipp(1), 0, 0], [1.08, 0.05, lang * 0.23]), i: r * 5 + c });
  }
  const pvMesh = instanzen(new THREE.BoxGeometry(1, 1, 1), mat(FARBE.pv, { roughness: 0.3, metalness: 0.2 }), pv.map((p) => p.m)); welt.add(pvMesh);

  const nullM = new THREE.Matrix4().makeScale(0, 0, 0);
  const tmp = new THREE.Matrix4(), pos = new THREE.Vector3(), rot = new THREE.Quaternion(), sk = new THREE.Vector3();
  function zeige(mesh, anteil, auswahl, absenken = 0) {
    const basis = mesh.userData.basis;
    for (let i = 0; i < basis.length; i++) {
      const t = auswahl(i, anteil);
      if (t <= 0) { mesh.setMatrixAt(i, nullM); continue; }
      basis[i].decompose(pos, rot, sk);
      pos.y += (1 - t) * absenken;
      mesh.setMatrixAt(i, tmp.compose(pos, rot, sk.multiplyScalar(t < 1 ? 0.6 + 0.4 * t : 1)));
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  // p: 0…1 über sechs Schichten (je 1/6)
  return (p) => {
    const s = p * 6;
    const planWeg = glatt(0.55, 1.4, s);
    linienMat.opacity = 1 - planWeg * 0.9;
    raster.material.opacity = 0.18 * (1 - planWeg);
    wandMat.opacity = glatt(0.35, 1.2, s); haus.visible = wandMat.opacity > 0.01;
    haus.children[2].material.opacity = wandMat.opacity;
    const tStuhl = glatt(0.8, 1.9, s);
    zeige(sparrenMesh, tStuhl, (i, a) => glatt(i / sparren.length * 0.7, i / sparren.length * 0.7 + 0.3, a), 0.6);
    zeige(pfettenMesh, glatt(0.7, 1.3, s), (i, a) => a, 0.4);
    bahnMat.opacity = glatt(2.0, 2.5, s); bahnen.forEach((b) => (b.visible = bahnMat.opacity > 0.01));
    zeige(lattenMesh, glatt(2.3, 2.95, s), (i, a) => glatt((latten[i].u) * 0.75, latten[i].u * 0.75 + 0.25, a), 0.3);
    const tZiegel = glatt(3.0, 3.95, s);
    zeige(ziegelMesh, tZiegel, (i, a) => glatt(ziegel[i].r / reihen * 0.85, ziegel[i].r / reihen * 0.85 + 0.15, a), 0.5);
    const tBlech = glatt(4.0, 4.7, s);
    blech.visible = tBlech > 0.01;
    blech.position.y = (1 - tBlech) * 0.8; blech.scale.setScalar(tBlech < 1 ? 0.96 + 0.04 * tBlech : 1);
    zeige(pvMesh, glatt(5.0, 5.8, s), (i, a) => glatt(pv[i].i / 15 * 0.7, pv[i].i / 15 * 0.7 + 0.3, a), 0.8);
  };
}

/* ---------- Form-Modus: fertige Dachformen ---------- */
function fertigeForm(form) {
  const g = new THREE.Group();
  const { L, D, H } = MASS;
  const putz = mat(FARBE.putz), dach = mat(FARBE.ziegel, { flatShading: true, roughness: 0.6, side: THREE.DoubleSide });
  const kanteMat = new THREE.LineBasicMaterial({ color: FARBE.fichte });
  const zink = mat(FARBE.zink, { metalness: 0.35, roughness: 0.45 });
  const halb = D / 2, ue = 0.4;
  let w = L, d = D;
  if (form === "zelt") { w = 5.6; d = 5.6; }

  const haus = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), putz); haus.position.y = H / 2; g.add(haus);
  const tri = (pts, idx) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo; };
  const flaeche = (geo) => { const m = new THREE.Mesh(geo, dach); g.add(m); g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), kanteMat)); };
  const giebelWand = (pts) => { const m = new THREE.Mesh(tri(pts, [0, 1, 2]), putz); m.material.side = THREE.DoubleSide; g.add(m); };

  const x0 = -w / 2 - ue, x1 = w / 2 + ue, z0 = -d / 2 - ue, z1 = d / 2 + ue, yT = H - 0.25;
  if (form === "sattel" || form === "unbekannt") {
    const yF = H + halb * Math.tan(MASS.neigung);
    flaeche(tri([[x0, yT, z1], [x1, yT, z1], [x1, yF, 0], [x0, yF, 0]], [0, 1, 2, 0, 2, 3]));
    flaeche(tri([[x0, yT, z0], [x1, yT, z0], [x1, yF, 0], [x0, yF, 0]], [0, 2, 1, 0, 3, 2]));
    for (const xg of [-w / 2, w / 2]) giebelWand([[xg, H, -halb], [xg, H, halb], [xg, yF - 0.05, 0]]);
  } else if (form === "walm") {
    const yF = H + halb * Math.tan(MASS.neigung), r = w / 2 - halb;
    flaeche(tri([[x0, yT, z1], [x1, yT, z1], [r, yF, 0], [-r, yF, 0]], [0, 1, 2, 0, 2, 3]));
    flaeche(tri([[x0, yT, z0], [x1, yT, z0], [r, yF, 0], [-r, yF, 0]], [0, 2, 1, 0, 3, 2]));
    flaeche(tri([[x1, yT, z0], [x1, yT, z1], [r, yF, 0]], [0, 2, 1]));
    flaeche(tri([[x0, yT, z0], [x0, yT, z1], [-r, yF, 0]], [0, 1, 2]));
  } else if (form === "pult") {
    const yHoch = H + D * Math.tan(12 * Math.PI / 180) + 0.6;
    flaeche(tri([[x0, yT, z1], [x1, yT, z1], [x1, yHoch, z0], [x0, yHoch, z0]], [0, 1, 2, 0, 2, 3]));
    for (const xg of [-w / 2, w / 2]) giebelWand([[xg, H, -halb], [xg, H, halb], [xg, yHoch - 0.1, -halb]]);
    const wandHoch = new THREE.Mesh(new THREE.BoxGeometry(w, yHoch - H, 0.02), putz); wandHoch.position.set(0, H + (yHoch - H) / 2 - 0.05, -halb); g.add(wandHoch);
  } else if (form === "flach") {
    const platte = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.25, d + 0.3), mat(FARBE.kies, { roughness: 1 })); platte.position.y = H + 0.12; g.add(platte);
    for (const [px, pz, sx, sz] of [[0, d / 2 + 0.15, w + 0.5, 0.2], [0, -d / 2 - 0.15, w + 0.5, 0.2], [w / 2 + 0.15, 0, 0.2, d + 0.5], [-w / 2 - 0.15, 0, 0.2, d + 0.5]]) {
      const attika = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.5, sz), putz); attika.position.set(px, H + 0.25, pz); g.add(attika);
      const abd = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.04, 0.05, sz + 0.04), zink); abd.position.set(px, H + 0.52, pz); g.add(abd);
    }
  } else if (form === "zelt") {
    const yS = H + (d / 2) * Math.tan(32 * Math.PI / 180) + 0.6, s = [0, yS, 0];
    flaeche(tri([[x0, yT, z1], [x1, yT, z1], s], [0, 1, 2]));
    flaeche(tri([[x1, yT, z1], [x1, yT, z0], s], [0, 1, 2]));
    flaeche(tri([[x1, yT, z0], [x0, yT, z0], s], [0, 1, 2]));
    flaeche(tri([[x0, yT, z0], [x0, yT, z1], s], [0, 1, 2]));
  }
  if (form !== "flach") {
    for (const zr of form === "pult" ? [z1] : [z0, z1]) {
      const rinne = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, x1 - x0, 14, 1, true, Math.PI / 2, Math.PI), zink);
      rinne.material.side = THREE.DoubleSide; rinne.rotation.z = Math.PI / 2; rinne.position.set(0, yT - 0.06, zr); g.add(rinne);
    }
  }
  return g;
}
