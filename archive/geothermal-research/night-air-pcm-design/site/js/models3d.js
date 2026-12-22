// 3D equipment viewer: CALMAC Ice Bank 1082C (rebuilt from its Revit family + spec sheet),
// our desk PCM module (from the engineering report), and a loader for your own exports.
// Units inside the scene are meters, Y up.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const COL = {
  warm: 0xd93a3a, cool: 0x2563d9, air: 0x14a3a3, wax: 0xf2a516, waxSolid: 0xf6f3ec,
  newEq: 0x8b3fd9, existing: 0x9aa3ad, ink: 0x17212b,
};

const state = {
  model: 'icebank', cutaway: true, dims: true, labels: true, clearance: false, exploded: false,
  charge: 0.6, fileObj: null, fileName: '',
};

// ---------- renderer / scene ----------
const viewport = document.getElementById('viewport');
const statusEl = document.getElementById('status');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
viewport.appendChild(renderer.domElement);
const labelRenderer = new CSS2DRenderer();
labelRenderer.domElement.className = 'labels';
viewport.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf3f4f6);
const camera = new THREE.PerspectiveCamera(38, 1, 0.005, 500);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

scene.add(new THREE.HemisphereLight(0xffffff, 0xaab3bd, 1.15));
const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(4, 7, 5); scene.add(sun);
const fill = new THREE.DirectionalLight(0xffffff, 0.55); fill.position.set(-5, 3, -4); scene.add(fill);

const root = new THREE.Group(); scene.add(root);

function resize() {
  const w = viewport.clientWidth, h = viewport.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h); labelRenderer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(viewport);

// ---------- helpers ----------
const geoCache = new Map();
function cached(key, make) {
  if (!geoCache.has(key)) { const g = make(); g.userData.cached = true; geoCache.set(key, g); }
  return geoCache.get(key);
}
function mat(color, o = {}) {
  const transparent = o.op !== undefined;
  return new THREE.MeshStandardMaterial({
    color, roughness: o.r ?? 0.6, metalness: o.m ?? 0,
    transparent, opacity: o.op ?? 1, depthWrite: transparent ? false : true,
    side: o.side ?? THREE.FrontSide,
  });
}
function place(m, x, y, z) { m.position.set(x, y, z); return m; }
function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z); return m;
}
function cylY(r, h, material, x = 0, y = 0, z = 0, seg = 32) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), material);
  m.position.set(x, y, z); return m;
}
function label(text, pos, cls = 'lbl') {
  const el = document.createElement('div'); el.className = cls; el.textContent = text;
  const o = new CSS2DObject(el); o.position.copy(pos); return o;
}
const dimMat = new THREE.LineBasicMaterial({ color: COL.ink });
function dimLine(a, b, text, tick) {
  const g = new THREE.Group();
  const pts = [a, b,
    a.clone().add(tick), a.clone().sub(tick),
    b.clone().add(tick), b.clone().sub(tick)];
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), dimMat));
  g.add(label(text, a.clone().add(b).multiplyScalar(0.5), 'dim'));
  return g;
}
function arrow(from, dir, len, color) {
  return new THREE.ArrowHelper(dir.clone().normalize(), from, len, color, len * 0.3, len * 0.18);
}
// A flat radial face that closes a cylinder cut at angle theta (three.js: x = r sin t, z = r cos t)
function cutFace(rIn, rOut, h, theta, material, y) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rOut - rIn, h), material);
  const rm = (rIn + rOut) / 2;
  m.position.set(rm * Math.sin(theta), y, rm * Math.cos(theta));
  m.rotation.y = theta - Math.PI / 2;
  return m;
}
function clearRoot() {
  root.traverse(o => {
    if (o.element instanceof Element) o.element.remove();
    if (o.geometry && !o.geometry.userData.cached) o.geometry.dispose();
  });
  root.clear();
}

// ---------- CALMAC Ice Bank 1082C-2F ----------
// Overall 1875 W x 1900 L x 2140 H mm (spec sheet). Cylindrical polyethylene tank, spiral-wound tube heat exchanger.
// Interior layout, base, lid and connection positions are approximations (geometry in the .rfa is not readable outside Revit).
const IB = { R: 0.9375, base: 0.06, bodyTop: 1.94, lidTop: 2.14, rIns: 0.885, rIn: 0.87 };
const HX = { r0: 0.12, r1: 0.84, pitch: 0.07, y0: 0.18, y1: 1.56, layers: 24, rt: 0.008 };

function spiralRuns(phase, y, cut) {
  const runs = []; let cur = [];
  const turns = (HX.r1 - HX.r0) / HX.pitch, n = Math.ceil(turns * 56);
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = t * turns * 2 * Math.PI + phase, r = HX.r0 + (HX.r1 - HX.r0) * t;
    const am = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    if (cut && am > 0 && am < Math.PI / 2) { if (cur.length > 1) runs.push(cur); cur = []; continue; }
    cur.push(new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a)));
  }
  if (cur.length > 1) runs.push(cur);
  return runs;
}
function hxGeometry(phase, radius, cut, radial) {
  const parts = [];
  for (let k = 0; k < HX.layers; k++) {
    const y = HX.y0 + (HX.y1 - HX.y0) * k / (HX.layers - 1);
    for (const pts of spiralRuns(phase, y, cut)) {
      const curve = new THREE.CatmullRomCurve3(pts);
      parts.push(new THREE.TubeGeometry(curve, Math.max(2, pts.length), radius, radial, false));
    }
  }
  return mergeGeometries(parts);
}

function buildIceBank(o, withAnnotations = true) {
  const g = new THREE.Group();
  const { R, base, bodyTop, lidTop, rIns, rIn } = IB;
  const H = bodyTop - base, cy = base + H / 2;
  const t0 = Math.PI / 2, tl = o.cutaway ? Math.PI * 1.5 : Math.PI * 2;
  const cutEnds = o.cutaway ? [t0, t0 + tl] : [];

  // base plate
  g.add(box(1.875, base, 1.875, mat(0x5b6470, { r: 0.85 }), 0, base / 2, 0));
  // aluminum jacket, insulation, polyethylene wall
  g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 96, 1, true, t0, tl),
    mat(0xe7eaee, { r: 0.4, m: 0.35, side: THREE.DoubleSide })), 0, cy, 0));
  g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(rIn, rIn, H - 0.02, 96, 1, true, t0, tl),
    mat(0x3b4148, { r: 0.8, side: THREE.DoubleSide })), 0, cy, 0));
  const insMat = mat(0xf0cf5a, { r: 0.9, side: THREE.DoubleSide });
  for (const th of cutEnds) {
    g.add(cutFace(rIn, rIns, H, th, insMat, cy));
    g.add(cutFace(rIns, R, H, th, mat(0xc9ced4, { m: 0.4, side: THREE.DoubleSide }), cy));
  }
  // tank floor (inside)
  g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(rIn, rIn, 0.04, 96, 1, false, t0, tl), mat(0x3b4148)), 0, base + 0.02, 0));

  // water (level rises as ice forms: ice is ~9% less dense; the ice inventory meter reads this level)
  const wTop = 1.62 + 0.11 * o.charge, wBot = base + 0.04, wH = wTop - wBot;
  const waterMat = mat(0x5f9be6, { op: 0.22, r: 0.1, side: THREE.DoubleSide });
  const water = new THREE.Mesh(new THREE.CylinderGeometry(rIn - 0.004, rIn - 0.004, wH, 96, 1, false, t0, tl), waterMat);
  water.position.y = wBot + wH / 2; water.renderOrder = 2; g.add(water);
  for (const th of cutEnds) { const f = cutFace(0, rIn - 0.004, wH, th, waterMat, wBot + wH / 2); f.renderOrder = 2; g.add(f); }

  // spiral heat exchanger: two interleaved spirals = adjoining tubes flow in opposite directions
  const gA = cached(`hxA-${o.cutaway}`, () => hxGeometry(0, HX.rt, o.cutaway, 6));
  const gB = cached(`hxB-${o.cutaway}`, () => hxGeometry(Math.PI, HX.rt, o.cutaway, 6));
  g.add(new THREE.Mesh(gA, mat(COL.cool, { r: 0.5 })));
  g.add(new THREE.Mesh(gB, mat(0x6fb2f2, { r: 0.5 })));
  if (o.charge > 0) {
    const ir = HX.rt + 0.02 * o.charge;
    const key = Math.round(o.charge * 100);
    const iA = cached(`iceA-${o.cutaway}-${key}`, () => hxGeometry(0, ir, o.cutaway, 6));
    const iB = cached(`iceB-${o.cutaway}-${key}`, () => hxGeometry(Math.PI, ir, o.cutaway, 6));
    const iceMat = mat(0xf4f8fc, { op: 0.62, r: 0.25 });
    for (const geo of [iA, iB]) { const m = new THREE.Mesh(geo, iceMat); m.renderOrder = 3; g.add(m); }
  }

  // lid with internal headers
  const lidH = lidTop - bodyTop;
  g.add(place(new THREE.Mesh(new THREE.CylinderGeometry(R, R, lidH, 96, 1, false, t0, tl), mat(0x24282d, { r: 0.7 })), 0, bodyTop + lidH / 2, 0));
  for (const th of cutEnds) g.add(cutFace(0, R, lidH, th, mat(0x3a3f45, { side: THREE.DoubleSide }), bodyTop + lidH / 2));
  // rigging loops
  const loopMat = mat(0x8d949c, { m: 0.6, r: 0.4 });
  for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) {
    if (o.cutaway && x > 0 && z > 0) continue;
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.009, 8, 24), loopMat);
    t.position.set(x, lidTop + 0.035, z); t.rotation.y = Math.atan2(x, z); g.add(t);
  }
  // two 4-inch flanged connections (the "2F" variant), front and back
  const pipeMat = mat(0x9aa3ad, { m: 0.5, r: 0.35 });
  const yc = bodyTop + lidH / 2;
  for (const s of [1, -1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.057, 0.24, 24), pipeMat);
    p.rotation.x = Math.PI / 2; p.position.set(0, yc, s * 0.81); g.add(p);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.1145, 0.1145, 0.024, 32), mat(s > 0 ? COL.cool : COL.warm, { m: 0.3, r: 0.4 }));
    f.rotation.x = Math.PI / 2; f.position.set(0, yc, s * 0.938); g.add(f);
  }

  if (o.clearance) {
    const cz = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.61, 64, 1, true), mat(0xe0473f, { op: 0.16, side: THREE.DoubleSide }));
    cz.position.y = lidTop + 0.305; g.add(cz);
    if (withAnnotations && o.labels) g.add(label('Service clearance (height not set in file; 610 mm shown)', new THREE.Vector3(0, lidTop + 0.68, 0)));
  }

  if (withAnnotations && o.labels) {
    g.add(label('Glycol connection, 4 in flanged', new THREE.Vector3(0, yc + 0.17, 0.98)));
    g.add(label('Glycol connection, 4 in flanged', new THREE.Vector3(0, yc + 0.17, -0.98)));
    g.add(label('Lid with supply/return headers', new THREE.Vector3(-0.5, lidTop + 0.12, -0.2)));
    g.add(label('Spiral polyethylene tube heat exchanger', new THREE.Vector3(0.38, 1.25, 0.18)));
    g.add(label(`Water / ice: 3,105 L (level rises ${Math.round(110 * o.charge)} mm as ice forms)`, new THREE.Vector3(0.25, wTop + 0.04, 0.25)));
    g.add(label('Insulation (R-9 sides) + aluminum jacket', new THREE.Vector3(-R - 0.05, 1.0, 0.15)));
    g.add(label('Polyethylene tank wall, 9.5 mm', new THREE.Vector3(-0.62, 0.3, -0.62)));
    g.add(label('Base', new THREE.Vector3(0.75, 0.05, -0.95)));
  }
  if (withAnnotations && o.dims) {
    const tk = (v) => v.multiplyScalar(0.04);
    g.add(dimLine(new THREE.Vector3(-R - 0.22, 0, -0.2), new THREE.Vector3(-R - 0.22, lidTop, -0.2), 'H 2,140 mm (84½ in)', tk(new THREE.Vector3(1, 0, 0))));
    g.add(dimLine(new THREE.Vector3(-R, 0.005, R + 0.3), new THREE.Vector3(R, 0.005, R + 0.3), 'Ø 1,875 mm (73¾ in)', tk(new THREE.Vector3(0, 0, 1))));
    g.add(dimLine(new THREE.Vector3(R + 0.3, 0.005, -0.95), new THREE.Vector3(R + 0.3, 0.005, 0.95), 'L 1,900 mm incl. flanges', tk(new THREE.Vector3(1, 0, 0))));
  }
  return g;
}

// ---------- our desk PCM module (engineering report, drawings 04-06) ----------
// Housing 460 W (x, stack direction) x 380 H (y) x 400 D (z, airflow). 8 cassettes x 14 mm + 9 air gaps x 8 mm = 184 mm.
function buildModule(o, withAnnotations = true) {
  const g = new THREE.Group();
  const W = 0.46, H = 0.38, D = 0.40, t = 0.025, ex = o.exploded ? 1 : 0;
  const housing = mat(0xc4cad1, { op: 0.28, side: THREE.DoubleSide });
  const inner = new THREE.Group(); inner.position.y = H / 2; g.add(inner);

  // housing panels (25 mm mineral-wool lined aluminum)
  inner.add(box(W, t, D, housing, 0, -H / 2 + t / 2, 0));
  inner.add(box(t, H, D, housing, -W / 2 + t / 2 - ex * 0.12, 0, 0));
  if (!o.cutaway || ex) {
    inner.add(box(t, H, D, housing, W / 2 - t / 2 + ex * 0.12, 0, 0));
    inner.add(box(W, t, D, housing, 0, H / 2 - t / 2 + ex * 0.22, 0));
  }
  if (!ex) {
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W, H, D)), new THREE.LineBasicMaterial({ color: 0x7b8592 }));
    inner.add(edges);
  }

  // cassettes
  const N = 8, pitch = 0.022 * (1 + 1.4 * ex);
  const xs = Array.from({ length: N }, (_, i) => (i - (N - 1) / 2) * pitch);
  const yc = -0.01, ah = 0.20, ad = 0.25;
  const coreMat = mat(0x5b86e0, { m: 0.45, r: 0.35 });
  const liqMat = mat(COL.wax, { r: 0.5 }), solMat = mat(COL.waxSolid, { r: 0.7 });
  const faceMat = mat(0xb7bec7, { m: 0.6, r: 0.35 });
  const solid = o.charge, liq = 1 - solid, wt = 0.0052;
  for (const x of xs) {
    inner.add(box(0.0026, 0.22, 0.27, coreMat, x, yc, 0));
    for (const s of [-1, 1]) {
      if (liq > 0.001) inner.add(box(wt * liq, ah, ad, liqMat, x + s * (0.0013 + wt * liq / 2), yc, 0));
      if (solid > 0.001) inner.add(box(wt * solid, ah, ad, solMat, x + s * (0.0013 + wt * liq + wt * solid / 2), yc, 0));
      inner.add(box(0.0005, ah, ad, faceMat, x + s * (0.0013 + wt + 0.00025), yc, 0));
    }
    // expansion lobe along the top edge
    const lobe = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, ad, 10), mat(COL.wax, { op: 0.55 }));
    lobe.rotation.x = Math.PI / 2; lobe.position.set(x, yc + ah / 2 + 0.005, 0); inner.add(lobe);
  }
  // fins: 0.3 mm thick, 2 mm high, 10 mm pitch, running along the airflow
  const finsPerFace = 20;
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.002, 0.0006, ad), mat(0xd0d5db, { m: 0.6, r: 0.3 }), N * 2 * finsPerFace);
  const m4 = new THREE.Matrix4(); let k = 0;
  for (const x of xs) for (const s of [-1, 1]) for (let j = 0; j < finsPerFace; j++) {
    m4.makeTranslation(x + s * (0.0070 + 0.001), yc - ah / 2 + 0.005 + j * 0.01, 0); fins.setMatrixAt(k++, m4);
  }
  inner.add(fins);

  // reverse-return headers (12 mm ID) with a branch to each plate; VR swaps them every 10 min
  const hx0 = xs[0] - 0.02, hx1 = xs[N - 1] + 0.02, hl = hx1 - hx0;
  const hdr = (y, z, color) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, hl, 16), mat(color, { r: 0.45 }));
    m.rotation.z = Math.PI / 2; m.position.set((hx0 + hx1) / 2, y, z); inner.add(m);
    for (const x of xs) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.012, 8), mat(color));
      b.rotation.x = Math.PI / 2; b.position.set(x, y, z + (z < 0 ? 0.008 : -0.008)); inner.add(b);
    }
  };
  hdr(0.09, -0.148, COL.warm);
  hdr(-0.09, 0.148, COL.cool);
  // rails and drip pan
  for (const z of [-0.1, 0.1]) inner.add(box(0.21 + ex * 0.2, 0.008, 0.012, mat(0x8d949c, { m: 0.5 }), 0, yc - 0.115, z));
  inner.add(box(0.40, 0.005, 0.34, mat(0xd7dce1, { m: 0.5, r: 0.3 }), 0, -H / 2 + t + 0.004 - ex * 0.05, 0));
  // filter (inlet side) and dampers
  const filt = box(0.30, 0.26, 0.016, mat(0xe9e2c4, { op: 0.8 }), 0, 0, -0.163 - ex * 0.12); inner.add(filt);
  const louvers = (z) => {
    for (let j = 0; j < 7; j++) {
      const l = box(0.32, 0.003, 0.034, mat(0x6b7480, { m: 0.4 }), 0, -0.12 + j * 0.04, z);
      l.rotation.x = -Math.PI / 5; inner.add(l);
    }
  };
  louvers(-0.188 - ex * 0.22); louvers(0.188 + ex * 0.22);
  // draw-through blower on the outlet side (new equipment)
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.034, 32), mat(0x3f454c, { r: 0.6 }));
  fan.rotation.x = Math.PI / 2; fan.position.set(0, 0, 0.155 + ex * 0.12); inner.add(fan);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.004, 8, 40), mat(COL.newEq));
  ring.position.copy(fan.position); inner.add(ring);

  if (withAnnotations && o.labels) {
    inner.add(label('Night air in (filter + damper)', new THREE.Vector3(0, 0.15, -0.26 - ex * 0.2)));
    inner.add(label('Fan + outlet damper', new THREE.Vector3(0, 0.15, 0.25 + ex * 0.2)));
    inner.add(label('8 cassettes: water core + wax pouch each side', new THREE.Vector3(0.05, yc + 0.17, 0.02)));
    inner.add(label('Hot water in (header)', new THREE.Vector3(hx1 + 0.06, 0.11, -0.17)));
    inner.add(label('Cooled water out', new THREE.Vector3(hx1 + 0.06, -0.11, 0.17)));
    inner.add(label('Drip pan + leak strip', new THREE.Vector3(-0.16, -H / 2 + 0.03, 0.12)));
    for (const x of [xs[1] + 0.011, xs[5] + 0.011]) inner.add(arrow(new THREE.Vector3(x, 0.03, -0.30 - ex * 0.2), new THREE.Vector3(0, 0, 1), 0.09, COL.air));
    inner.add(arrow(new THREE.Vector3(0, 0, 0.21 + ex * 0.25), new THREE.Vector3(0, 0, 1), 0.09, COL.air));
  }
  if (withAnnotations && o.dims && !ex) {
    const tk = (v) => v.multiplyScalar(0.008);
    inner.add(dimLine(new THREE.Vector3(-W / 2, -H / 2, D / 2 + 0.05), new THREE.Vector3(W / 2, -H / 2, D / 2 + 0.05), 'W 460 mm', tk(new THREE.Vector3(0, 0, 1))));
    inner.add(dimLine(new THREE.Vector3(W / 2 + 0.05, -H / 2, -D / 2), new THREE.Vector3(W / 2 + 0.05, -H / 2, D / 2), 'D 400 mm (airflow)', tk(new THREE.Vector3(1, 0, 0))));
    inner.add(dimLine(new THREE.Vector3(-W / 2 - 0.05, -H / 2, D / 2), new THREE.Vector3(-W / 2 - 0.05, H / 2, D / 2), 'H 380 mm', tk(new THREE.Vector3(1, 0, 0))));
    inner.add(dimLine(new THREE.Vector3(-0.092, H / 2 + 0.03, 0), new THREE.Vector3(0.092, H / 2 + 0.03, 0), 'stack 184 mm', tk(new THREE.Vector3(0, 1, 0))));
  }
  return g;
}

// ---------- side-by-side scale scene ----------
function buildScale(o) {
  const g = new THREE.Group();
  const ib = buildIceBank({ ...o, clearance: false }, false); ib.position.x = -1.5; g.add(ib);
  // desk module on a lab table
  const table = new THREE.Group(); table.position.x = 0.55;
  const tm = mat(0xa58a6a, { r: 0.8 });
  table.add(box(0.9, 0.04, 0.6, tm, 0, 0.73, 0));
  for (const [x, z] of [[-0.42, -0.27], [0.42, -0.27], [-0.42, 0.27], [0.42, 0.27]]) table.add(box(0.04, 0.71, 0.04, tm, x, 0.355, z));
  const mod = buildModule({ ...o, exploded: false }, false); mod.position.y = 0.75; table.add(mod);
  g.add(table);
  // person for scale
  const person = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.41, 6, 16), mat(0xb8bec6, { r: 0.9 }));
  person.position.set(1.45, 0.875, 0.1); g.add(person);
  // field rack envelope from the report: 2550 x 1150 x 1600 mm, 30 kWh usable
  const rack = new THREE.Group(); rack.position.set(3.35, 0.8, 0);
  rack.add(new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.6, 1.15), mat(COL.newEq, { op: 0.12 })));
  rack.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.55, 1.6, 1.15)), new THREE.LineBasicMaterial({ color: COL.newEq })));
  g.add(rack);
  if (o.labels) {
    g.add(label('Ice Bank 1082C: 288 kWh at ~0 °C', new THREE.Vector3(-1.5, 2.45, 0), 'lbl big'));
    g.add(label('Desk unit: 0.12 kWh at 28 °C', new THREE.Vector3(0.55, 1.35, 0), 'lbl big'));
    g.add(label('1.75 m person', new THREE.Vector3(1.45, 1.95, 0.1)));
    g.add(label('PCM field rack (report): 30 kWh at 28 °C', new THREE.Vector3(3.35, 1.85, 0), 'lbl big'));
  }
  return g;
}

// ---------- user files ----------
async function loadUserFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  const url = URL.createObjectURL(file);
  statusEl.textContent = `Loading ${file.name}…`;
  try {
    let obj;
    if (ext === 'glb' || ext === 'gltf') {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      obj = (await new GLTFLoader().loadAsync(url)).scene;
    } else if (ext === 'fbx') {
      const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
      obj = await new FBXLoader().loadAsync(url);
    } else if (ext === 'obj') {
      const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js');
      obj = await new OBJLoader().loadAsync(url);
      obj.traverse(c => { if (c.isMesh) c.material = mat(0xc9ced4, { r: 0.6 }); });
    } else if (ext === 'stl') {
      const { STLLoader } = await import('three/addons/loaders/STLLoader.js');
      obj = new THREE.Mesh(await new STLLoader().loadAsync(url), mat(0xc9ced4, { r: 0.6 }));
    } else {
      throw new Error(`.${ext} isn't supported here. For Revit, export FBX from a 3D view.`);
    }
    obj.traverse(c => { if (c.isMesh && c.geometry) c.geometry.userData.cached = true; });
    state.fileObj = obj; state.fileName = file.name;
    rebuild(true);
  } catch (e) {
    statusEl.textContent = `Couldn't open ${file.name}: ${e.message}`;
  } finally { URL.revokeObjectURL(url); }
}
function buildFile() {
  const g = new THREE.Group();
  if (!state.fileObj) { g.add(label('Drop a 3D export in the panel on the left', new THREE.Vector3(0, 0.5, 0), 'lbl big')); return g; }
  const holder = new THREE.Group();
  const s = parseFloat(document.getElementById('units').value);
  const obj = state.fileObj;
  obj.position.set(0, 0, 0); obj.scale.setScalar(1); obj.rotation.set(0, 0, 0);
  holder.add(obj);
  holder.scale.setScalar(s);
  if (document.getElementById('zup').checked) holder.rotation.x = -Math.PI / 2;
  holder.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(holder), c = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
  holder.position.set(-c.x, -bb.min.y, -c.z);
  g.add(holder);
  if (state.dims) {
    const mm = (v) => `${Math.round(v * 1000).toLocaleString()} mm`;
    g.add(label(`${state.fileName}: ${mm(size.x)} × ${mm(size.z)} × ${mm(size.y)} (W × L × H)`, new THREE.Vector3(0, size.y * 1.08, 0), 'lbl big'));
  }
  statusEl.textContent = `${state.fileName} loaded`;
  return g;
}

// ---------- spec panels ----------
const T = { rfa: '<span class="tag rfa">RFA</span>', sheet: '<span class="tag sheet">SHEET</span>', report: '<span class="tag report">REPORT</span>', calc: '<span class="tag calc">CALC</span>', approx: '<span class="tag approx">APPROX</span>' };
const legend = `<div class="legend"><div>${T.rfa} read from the Revit family file</div><div>${T.sheet} CALMAC spec sheet IB-PRG001A-EN (2019)</div><div>${T.report} our engineering design report</div><div>${T.calc} calculated on this page</div><div>${T.approx} reconstructed shape, not exact</div></div>`;
const rows = (r) => `<table>${r.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>`;
const SPECS = {
  icebank: `
    <div class="group-title">CALMAC Ice Bank 1082C-2F</div>
    <div class="preview"><img src="models/icebank-1082c-revit-preview.png" alt="Revit thumbnail of the Ice Bank tank"><div>Thumbnail embedded in the <code>.rfa</code>. Revit MEP 2011 family, category Cooling Plant Accessories. ${T.rfa}</div></div>
    ${rows([
      ['Net usable capacity', `82 ton-h = 288 kWh ${T.rfa}${T.sheet}`],
      ['Water / ice', `820 gal = 3,105 L ${T.rfa}${T.sheet}`],
      ['Glycol in heat exchanger', `86 gal = 326 L, ≥25% ethylene glycol ${T.rfa}${T.sheet}`],
      ['Size W × L × H', `1,875 × 1,900 × 2,140 mm (73¾ × 75 × 84½ in) ${T.sheet}`],
      ['Weight', `485 kg shipping, 3,890 kg filled ${T.sheet}`],
      ['Floor loading', `1,396 kg/m² (286 lb/ft²) ${T.rfa}${T.sheet}`],
      ['Max operating', `38 °C, 620 kPa (90 psi) ${T.rfa}${T.sheet}`],
      ['Factory test pressure', `1,724 kPa (250 psi) ${T.rfa}${T.sheet}`],
      ['Connections', `2 × 4 in flanged ("2F") ${T.sheet}; position ${T.approx}`],
      ['Tank', `Cylindrical polyethylene, 9.5 mm wall; insulation R-9 sides and bottom, R-16 top; 0.8 mm textured aluminum jacket ${T.sheet}`],
      ['Heat exchanger', `Spiral-wound polyethylene tube mat, many parallel circuits, <b>adjoining tubes flow in opposite directions</b> ${T.sheet}; tube layout ${T.approx}`],
      ['Standby loss', `≤ 1% of capacity per day at 29.4 °C ambient ${T.sheet}`],
      ['Energy density', `~49 kWh/m³ of gross envelope, ~104 kWh/m² of footprint ${T.calc}`],
    ])}
    <p class="note"><b>What's exact and what isn't.</b> All the numbers above come from the file or the spec sheet, and they agree. The 3D shape is rebuilt from the overall dimensions and the written construction description. The real Revit geometry is stored in a proprietary format that only Revit (or Autodesk's own viewer) can read.</p>
    <p class="note"><b>Why it matters for us.</b> CALMAC already uses counterflow in adjoining tubes so the ice builds and melts evenly from end to end. That's the same problem our 10-minute flow reversal solves, and it is prior art to cite.</p>`,
  module: `
    <div class="group-title">Our desk PCM module</div>
    ${rows([
      ['Housing', `460 × 400 × 380 mm, 25 mm mineral-wool liner ${T.report}`],
      ['Storage', `8 cassettes, 3 kg RT28HC paraffin (16 pouches × 187.5 g) ${T.report}`],
      ['Cassette section', `8 air gap / 0.5 Al / 5.2 wax / 0.8 skin / 1.0 water / 0.8 / 5.2 / 0.5 ≈ 14 mm ${T.report}`],
      ['Stack', `8 × 14 + 9 × 8 = 184 mm ${T.report}`],
      ['Fins', `0.3 mm thick, 2 mm high, 10 mm pitch, along the airflow ${T.report}`],
      ['Usable capacity', `120 Wh (0.12 kWh) at a 28 °C melt point ${T.report}`],
      ['Design duty', `100 W for 1 h, 38 °C in → <32 °C out, 0.232 L/min ${T.report}`],
      ['Night air', `45 m³/h at 35 Pa, fan ≈ 1.75 W ${T.report}`],
      ['Headers', `12 mm ID reverse-return; VR swaps them every 10 min ${T.report}`],
      ['Energy density', `~1.7 kWh/m³ of envelope ${T.calc}`],
    ])}
    <p class="note">The slider melts the wax from the water side, the way it happens during a daytime discharge. White is solid wax, amber is liquid.</p>`,
  scale: `
    <div class="group-title">Same scale, side by side</div>
    ${rows([
      ['Ice Bank 1082C', `288 kWh in 5.9 m³ → 49 kWh/m³ ${T.calc}`],
      ['PCM field rack (report)', `30 kWh in 4.7 m³ → 6.4 kWh/m³ ${T.calc}`],
      ['Desk unit', `0.12 kWh in 0.07 m³ → 1.7 kWh/m³ ${T.calc}`],
    ])}
    <p class="note"><b>Not a like-for-like comparison.</b> The ice tank needs a chiller making about −3 °C glycol to charge it, then delivers cold near 0–7 °C. The wax rack charges from free night air and delivers just below 32 °C. The ice tank shows how far a mature, factory-built product has pushed density. One 1082C stores as much as about 10 of the report's PCM racks.</p>`,
  file: `
    <div class="group-title">Your file</div>
    <p class="note">Exports from Revit, SketchUp, Fusion, Rhino or Blender work if they are GLB/GLTF, FBX, OBJ or STL. The label shows the overall size so you can check the units are right.</p>`,
};

// ---------- UI ----------
const chargeEl = document.getElementById('charge');
const chargeOut = document.getElementById('charge-out');
function syncUI() {
  document.querySelectorAll('#model-seg button').forEach(b => b.classList.toggle('on', b.dataset.model === state.model));
  const m = state.model;
  document.getElementById('controls').hidden = m === 'file';
  document.getElementById('file-box').hidden = m !== 'file';
  const enable = { cutaway: m !== 'file', dims: m !== 'scale', labels: true, clearance: m === 'icebank', exploded: m === 'module' };
  document.querySelectorAll('.toggles label').forEach(l => l.classList.toggle('disabled', !enable[l.dataset.for]));
  document.getElementById('charge-title').textContent = m === 'module' ? 'Wax still solid (state of charge)' : 'Ice built (state of charge)';
  document.getElementById('charge-hint').textContent = m === 'module'
    ? 'Day: hot water melts the wax from the core outward. Night: air refreezes it from the faces.'
    : m === 'icebank' ? 'Charging builds ice around each tube. The water level rises, and the ice inventory meter reads that rise.' : '';
  document.getElementById('specs').innerHTML = SPECS[m] + (m === 'file' ? '' : legend);
}
function rebuild(reframe) {
  clearRoot();
  const o = state;
  const obj = o.model === 'icebank' ? buildIceBank(o) : o.model === 'module' ? buildModule(o) : o.model === 'scale' ? buildScale(o) : buildFile();
  root.add(obj);
  const span = o.model === 'module' ? 1.2 : o.model === 'scale' ? 12 : 6;
  const step = o.model === 'module' ? 0.05 : 0.5;
  const grid = new THREE.GridHelper(span, Math.round(span / step), 0xb5bcc4, 0xdde1e6);
  grid.position.y = -0.0005; root.add(grid);
  if (o.model !== 'file') statusEl.textContent = o.model === 'module' ? 'Grid: 50 mm squares' : 'Grid: 0.5 m squares';
  if (reframe) setView('iso');
}
function setView(v) {
  const bb = new THREE.Box3();
  root.children.forEach(c => { if (!(c instanceof THREE.GridHelper)) bb.expandByObject(c); });
  if (bb.isEmpty()) bb.set(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 1, 1));
  const c = bb.getCenter(new THREE.Vector3()), r = bb.getSize(new THREE.Vector3()).length() / 2;
  const d = r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.85;
  const dir = { iso: new THREE.Vector3(1, 0.75, 1.15), front: new THREE.Vector3(0, 0.05, 1), side: new THREE.Vector3(1, 0.05, 0), top: new THREE.Vector3(0, 1, 0.0001) }[v].normalize();
  controls.target.copy(c);
  camera.position.copy(c).addScaledVector(dir, d);
  camera.near = d / 200; camera.far = d * 20; camera.updateProjectionMatrix();
  controls.update();
}

document.querySelectorAll('#model-seg button').forEach(b => b.addEventListener('click', () => {
  state.model = b.dataset.model; syncUI(); rebuild(true);
}));
for (const k of ['cutaway', 'dims', 'labels', 'clearance', 'exploded']) {
  document.getElementById(`t-${k}`).addEventListener('change', (e) => { state[k] = e.target.checked; rebuild(false); });
}
let pending = false;
chargeEl.addEventListener('input', () => {
  state.charge = chargeEl.value / 100; chargeOut.textContent = `${chargeEl.value}%`;
  if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; rebuild(false); }); }
});
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
const drop = document.getElementById('drop'), fileInput = document.getElementById('file-input');
fileInput.addEventListener('change', () => { if (fileInput.files[0]) loadUserFile(fileInput.files[0]); });
for (const ev of ['dragenter', 'dragover']) drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); });
for (const ev of ['dragleave', 'drop']) drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); });
drop.addEventListener('drop', (e) => { const f = e.dataTransfer.files[0]; if (f) loadUserFile(f); });
viewport.addEventListener('dragover', (e) => e.preventDefault());
viewport.addEventListener('drop', (e) => {
  e.preventDefault(); const f = e.dataTransfer.files[0];
  if (f) { state.model = 'file'; syncUI(); loadUserFile(f); }
});
document.getElementById('units').addEventListener('change', () => rebuild(true));
document.getElementById('zup').addEventListener('change', () => rebuild(true));

const startModel = new URLSearchParams(location.search).get('model');
if (startModel && SPECS[startModel]) state.model = startModel;
resize(); syncUI(); rebuild(true);
window.__models3dReady = true;
renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); labelRenderer.render(scene, camera); });
