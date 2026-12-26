import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { FLOOR, dims, over, profile, ridgeZ, sill, slope, wall, wallPts } from './model.js';
import { OPENINGS } from './data.js';

let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const noise = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = rnd() > 0.5 ? 255 : 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + rnd() * a + ')'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1); } };
let TEX;
function textures() {
  if (TEX) return TEX;
  const lap = (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#b9b9b9'); q.addColorStop(0.07, '#eee'); q.addColorStop(0.9, '#fff'); q.addColorStop(0.93, '#fff'); q.addColorStop(0.94, '#5a5a5a'); q.addColorStop(1, '#6e6e6e'); g.fillStyle = q; g.fillRect(0, 0, w, h); noise(g, w, h, 500, 0.035); };
  const lapB = (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#444'); q.addColorStop(0.92, '#fff'); q.addColorStop(0.95, '#000'); q.addColorStop(1, '#333'); g.fillStyle = q; g.fillRect(0, 0, w, h); };
  const groove = (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(0,0,0,' + rnd() * 0.07 + ')'; g.fillRect(rnd() * w, rnd() * h, 1, 20 + rnd() * 90); } g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, 9, h); g.fillStyle = '#c9c9c9'; g.fillRect(9, 0, 3, h); };
  const shingle = (g, w, h) => {
    g.fillStyle = '#8f8f8f'; g.fillRect(0, 0, w, h); const rows = 6, rh = h / rows;
    for (let r = 0; r < rows; r++) { let x = -rnd() * 60; while (x < w) { const tw = 34 + rnd() * 56, l = 150 + rnd() * 95; g.fillStyle = 'rgb(' + l + ',' + l + ',' + (l + 3) + ')'; g.fillRect(x, r * rh, tw - 1.5, rh); x += tw; } const q = g.createLinearGradient(0, (r + 1) * rh - 9, 0, (r + 1) * rh); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = q; g.fillRect(0, (r + 1) * rh - 9, w, 9); }
    noise(g, w, h, 9000, 0.16);
  };
  const grass = (g, w, h) => { g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = rnd() > 0.5 ? 255 : 60; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 40) + ',' + rnd() * 0.22 + ')'; g.fillRect(rnd() * w, rnd() * h, 1.5, 2 + rnd() * 5); } };
  const gravel = (g, w, h) => { g.fillStyle = '#b9b7b1'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = 120 + rnd() * 125; g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v - 7) + ')'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 1.5 + rnd() * 3.2, 1.2 + rnd() * 2, rnd() * 3, 0, 7); g.fill(); } };
  const wood = (g, w, h) => { g.fillStyle = '#eee'; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(70,40,10,' + rnd() * 0.14 + ')'; g.fillRect(rnd() * w, 0, 1 + rnd() * 2, h); } };
  return (TEX = { lap: canvasTex(128, 128, lap), lapB: canvasTex(16, 128, lapB, false), groove: canvasTex(128, 256, groove), shingle: canvasTex(512, 512, shingle), grass: canvasTex(512, 512, grass), gravel: canvasTex(512, 512, gravel), wood: canvasTex(128, 256, wood) });
}
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.72, ...o });
const rep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };

export class Stage {
  constructor(canvas, { interactive = true } = {}) {
    this.canvas = canvas; this.interactive = interactive;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 1.0;
    const s = (this.scene = new THREE.Scene()); s.background = new THREE.Color('#d9e2e4'); s.fog = new THREE.Fog('#d9e2e4', 48, 105);
    const pm = new THREE.PMREMGenerator(this.r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.6;
    s.add(new THREE.HemisphereLight('#eef5f8', '#7b8070', 0.8));
    const sun = (this.sun = new THREE.DirectionalLight('#fff8ee', 2.15)); sun.position.set(11, 21, 17); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
    Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 22, bottom: -20, near: 1, far: 70 }); s.add(sun);
    this.cam = new THREE.PerspectiveCamera(32, 1, 0.5, 220);
    this.yard = new THREE.Group(); s.add(this.yard); this.buildYard(); this.root = null; this.hit = [];
    if (interactive) {
      this.ctl = new OrbitControls(this.cam, canvas); Object.assign(this.ctl, { enableDamping: false, enablePan: false, minPolarAngle: 0.55, maxPolarAngle: 1.51, rotateSpeed: 0.7 }); this.ctl.addEventListener('change', () => this.queue());
      this.bindDrag();
      new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    }
  }
  buildYard() {
    const T = textures(), y = this.yard;
    const g = new THREE.Mesh(new THREE.CircleGeometry(110, 48), mat('#8c9c72', { map: rep(T.grass, 26, 26), roughness: 1, envMapIntensity: 0.3 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; y.add(g);
    this.fence = new THREE.Group(); const fm = mat('#ab8b6c', { map: T.wood, roughness: 0.9 });
    const boards = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 5.6, 0.07), fm, 170), m = new THREE.Matrix4(), col = new THREE.Color();
    for (let i = 0; i < 170; i++) { m.makeTranslation(-42 + i * 0.495, 2.95 + rnd() * 0.05, rnd() * 0.03); boards.setMatrixAt(i, m); boards.setColorAt(i, col.setHSL(0.075, 0.1, 0.78 + rnd() * 0.2)); }
    boards.castShadow = boards.receiveShadow = true; this.fence.add(boards);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(84.5, 0.14, 0.45), fm); cap.position.set(0, 5.85, 0.05); this.fence.add(cap);
    for (let x = -42; x <= 42; x += 8) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 6, 0.4), fm); p.position.set(x, 3, 0.1); this.fence.add(p); }
    y.add(this.fence); this.trees = new THREE.Group();
    for (const [x, z, h] of [[-27, -9, 27], [-19, -14, 33], [-9, -12, 24], [6, -16, 34], [15, -10, 26], [24, -13, 31], [35, -9, 25], [-37, -13, 30], [44, -16, 33]]) this.trees.add(this.fir(x, z, h));
    y.add(this.trees);
  }
  fir(x, z, h) {
    const g = new THREE.Group(), n = 9, m = mat(new THREE.Color().setHSL(0.36 + rnd() * 0.03, 0.2, 0.2 + rnd() * 0.05), { roughness: 1, flatShading: true, envMapIntensity: 0.25 });
    for (let i = 0; i < n; i++) { const t = i / n, geo = new THREE.ConeGeometry((1 - t * 0.9) * h * 0.17, h * 0.21, 13, 1), p = geo.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const q = 0.8 + ((Math.sin(k * 12.9 + i * 7.1 + x) + 1) / 2) * 0.4; p.setXYZ(k, p.getX(k) * q, p.getY(k) - q * 0.6, p.getZ(k) * q); } geo.computeVertexNormals(); const c = new THREE.Mesh(geo, m); c.position.y = h * (0.12 + t * 0.8); c.rotation.y = i * 1.3; g.add(c); }
    g.position.set(x, 0, z); return g;
  }
  dispose(o) { o.traverse((m) => { m.geometry?.dispose(); if (m.material) for (const a of [].concat(m.material)) { if (a.map && a.map.userData.own) a.map.dispose(); a.dispose(); } }); }
  build(c) {
    if (this.root) { this.scene.remove(this.root); this.dispose(this.root); }
    const T = textures(), G = (this.root = new THREE.Group()), { W, L } = dims(c), o = over(c), s = slope(c); this.cfg = c; this.hit = []; this.walls = {};
    const own = (t, x, y) => { const q = rep(t, x, y); q.userData.own = true; return q; };
    const M = { body: mat(c.body), trim: mat(c.trim, { roughness: 0.6 }), door: mat(c.door, { roughness: 0.5 }), glass: mat('#30424c', { roughness: 0.06, metalness: 0.55, envMapIntensity: 2.2 }), white: mat('#f7f8f6', { roughness: 0.4 }), pt: mat('#a98755', { map: T.wood, roughness: 0.95 }), metal: mat(c.openings.some((x) => x.bronze) ? '#4a3524' : '#b9bbb8', { metalness: 0.85, roughness: 0.3 }), roofEdge: mat('#2b2d2f', { roughness: 0.6 }) };
    const box = (p, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; p.add(b); return b; };
    const pad = new THREE.Mesh(new RoundedBoxGeometry(L + 5, 0.16, W + 5, 2, 0.07), mat('#c6c2b8', { roughness: 1 })); pad.material.map = own(T.gravel, 1, 1); const uv = pad.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (L + 5)) / 5, (uv.getY(i) * (W + 5)) / 5); pad.position.y = 0.05; pad.receiveShadow = true; G.add(pad);
    for (const z of [-W / 2 + 0.3, 0, W / 2 - 0.3]) { box(G, L, 0.29, 0.29, M.pt, 0, 0.36, z); for (const x of [-L / 2 + 0.6, 0, L / 2 - 0.6]) box(G, 1.3, 0.14, 0.62, mat('#a9aaa6', { roughness: 1 }), x, 0.17, z); }
    box(G, L, 0.3, W, M.pt, 0, 0.63, 0);
    if (c.ex.skirt) { const k = mat(c.ex.skirt === 'stain' ? '#7b4628' : '#c08e5a', { map: T.wood, roughness: 0.85 }); for (const z of [-1, 1]) box(G, L + 0.16, 0.6, 0.07, k, 0, 0.47, z * (W / 2 + 0.05)); for (const x of [-1, 1]) box(G, 0.07, 0.6, W + 0.16, k, x * (L / 2 + 0.05), 0.47, 0); }
    const reveal = c.siding === 'craftsman' ? 0.62 : c.reveal ? 0.36 : 0.55, sm = M.body.clone();
    if (c.siding === 'lap' || c.siding === 'craftsman') { sm.map = own(T.lap, 0.5, 1 / reveal); sm.bumpMap = own(T.lapB, 0.5, 1 / reveal); sm.bumpScale = 1.6; } else if (c.siding === 't111') sm.map = own(T.groove, 1.5, 0.3);
    const place = { front: [-L / 2, W / 2, 0], right: [L / 2, W / 2, Math.PI / 2], back: [L / 2, -W / 2, Math.PI], left: [-L / 2, -W / 2, -Math.PI / 2] };
    for (const w of ['front', 'right', 'back', 'left']) {
      const g = new THREE.Group(), [x, z, a] = place[w], q = wall(c, w), pts = wallPts(c, w), end = w === 'left' || w === 'right'; g.position.set(x, FLOOR, z); g.rotation.y = a; G.add(g); this.walls[w] = g;
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(q.len, 0); for (const p of [...pts].reverse()) sh.lineTo(p[0], p[1]); sh.closePath();
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false }), sm); m.position.z = -0.3; m.castShadow = m.receiveShadow = true; g.add(m);
      if (c.siding === 'bb') for (let bx = 1.333; bx < q.len - 0.4; bx += 1.333) {
        const cuts = c.openings.filter((p) => p.wall === w && Math.abs(p.pos - bx) < OPENINGS[p.type].w / 2 + 0.36).map((p) => [sill(p) - 0.3, sill(p) + OPENINGS[p.type].h + 0.3]).sort((m1, m2) => m1[0] - m2[0]); let y = 0; const top = Math.min(q.top(bx - 0.09), q.top(bx + 0.09));
        for (const k of [...cuts, [top, top]]) { if (k[0] > y + 0.05) box(g, 0.17, k[0] - y, 0.07, M.body, bx, (k[0] + y) / 2, 0.03); y = Math.max(y, k[1]); }
      }
      if (c.siding === 'craftsman' && end) {
        const xs = []; for (let i = 0; i <= 200; i++) { const v = (i / 200) * q.len; if (q.top(v) >= 6.5) xs.push(v); }
        const a0 = xs[0], a1 = xs[xs.length - 1], tri = new THREE.Shape(); tri.moveTo(a0, 6.5); tri.lineTo(a1, 6.5); for (const p of [...pts].reverse()) if (p[1] > 6.5) tri.lineTo(p[0], p[1]); tri.closePath();
        const t = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.05, bevelEnabled: false }), M.body); t.receiveShadow = true; g.add(t); if (a1 - a0 > 0.8) box(g, a1 - a0, 0.42, 0.13, M.trim, (a0 + a1) / 2, 6.62, 0.03);
      }
      for (const k of [0.16, q.len - 0.16]) { const h = Math.min(q.top(k), q.top(k < 1 ? 0 : q.len)); box(g, 0.44, h, 0.13, M.trim, k < 1 ? 0.13 : q.len - 0.13, h / 2, 0.03); }
      for (const p of c.openings) if (p.wall === w) g.add(this.opening(p, M, box));
    }
    // Roof
    const planes = c.style === 'leanto' ? [[[-W / 2 - o.eave, profile(c, W) - s * o.eave], [W / 2 + o.eave, profile(c, 0) + s * o.eave], -1]] : (() => { const rz = W / 2 - ridgeZ(c), py = profile(c, ridgeZ(c)); return [[[-W / 2 - o.eave, profile(c, W) - s * o.eave], [rz, py], -1], [[rz, py], [W / 2 + o.eave, profile(c, 0) - s * o.eave], 1]]; })();
    const th = 0.26, wid = L + 2 * o.end; this.roofPlanes = [];
    for (const [a, b, down] of planes) {
      let dz = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dz, dy); dz /= len; dy /= len; const ext = c.style === 'leanto' ? 0 : th * s, R = new THREE.Group();
      const s0 = down > 0 ? -ext : 0, s1 = down > 0 ? len : len + ext, mid = (s0 + s1) / 2, D = s1 - s0; R.position.set(0, FLOOR + a[1] + dy * mid, a[0] + dz * mid); R.rotation.x = Math.atan2(-dy, dz); G.add(R);
      const top = mat(c.roof, { map: own(T.shingle, wid / 2.8, (down * D) / 2.8), roughness: 0.95, envMapIntensity: 0.35 });
      box(R, wid, th - 0.05, D, M.trim, 0, (th - 0.05) / 2, 0); const t = box(R, wid + 0.12, 0.06, D + (down ? 0.06 : 0), M.roofEdge, 0, th - 0.02, 0); t.material = [M.roofEdge, M.roofEdge, top, M.trim, M.roofEdge, M.roofEdge];
      for (const e of [-1, 1]) box(R, 0.1, 0.62, D, M.trim, e * (wid / 2 - 0.05), th - 0.36, 0);
      const F = new THREE.Group(), ez = down > 0 ? b : a, dirs = c.style === 'leanto' ? [a, b] : [ez]; for (const q of dirs) box(F, wid, 0.6, 0.1, M.trim, 0, FLOOR + q[1] - 0.06, q[0] + (q[0] > 0 ? -0.03 : 0.03)); G.add(F);
      this.roofPlanes.push({ R, D, down });
    }
    const main = this.roofPlanes[this.roofPlanes.length - 1], mainD = main.D, back = this.roofPlanes[0];
    if (c.ex.ridgeVent && c.style !== 'leanto') { const rz = W / 2 - ridgeZ(c), y = FLOOR + profile(c, ridgeZ(c)) + th * Math.sqrt(1 + s * s); for (const e of [-1, 1]) { const v = box(G, L, 0.09, 0.55, mat(c.roof, { map: own(T.shingle, L / 2.8, 0.2), roughness: 1 }), 0, y - 0.05, rz + e * 0.24); v.rotation.x = e * Math.atan(s); } }
    let k = 0; const nSky = c.ex.sky14 + c.ex.sky24;
    for (const [key, sz] of [['sky24', 2], ['sky14', 1.17]]) for (let i = 0; i < c.ex[key]; i++) { const x = ((++k) / (nSky + 1) - 0.5) * L, F = new THREE.Group(); F.position.set(x, th, mainD * 0.02); box(F, sz + 0.2, 0.22, sz + 0.2, M.roofEdge, 0, 0.06, 0); box(F, sz, 0.06, sz, M.glass, 0, 0.19, 0); main.R.add(F); }
    for (let i = 0; i < c.ex.roofVent; i++) box(back.R, 0.9, 0.3, 0.9, M.roofEdge, ((i + 1) / (c.ex.roofVent + 1) - 0.5) * L, th + 0.12, 0.6);
    if (c.ex.bracket && c.style !== 'leanto') { const rz = W / 2 - ridgeZ(c), y = FLOOR + profile(c, ridgeZ(c)); for (const e of [1]) { const x0 = e * L / 2; box(G, o.end + 0.1, 0.34, 0.34, M.trim, x0 + (e * o.end) / 2, y - 0.32, rz); box(G, 0.2, 1.7, 0.34, M.trim, x0 + e * 0.12, y - 1.1, rz); const d = box(G, 0.2, 1.35, 0.3, M.trim, x0 + e * 0.5, y - 0.95, rz); d.rotation.z = -e * 0.75; } }
    if (c.ex.ramp) { const d = c.openings.find((q) => OPENINGS[q.type].kind === 'door'); if (d) { const r = box(this.walls[d.wall], 3.5, 0.12, 2.1, M.pt, d.pos, -0.36, 1.05); r.rotation.x = Math.asin(0.62 / 2.1); } }
    this.yard.position.z = 0; this.fence.position.z = -W / 2 - 8.5; this.trees.position.z = -W / 2 - 9; this.scene.add(G); this.queue();
  }
  opening(o, M, box) {
    const t = OPENINGS[o.type], g = new THREE.Group(), y0 = sill(o), cy = y0 + t.h / 2; g.position.x = o.pos; g.userData.id = o.id;
    const B = (w, h, d, m, x, y, z) => { const b = box(g, w, h, d, m, x, y, z); b.userData.id = o.id; this.hit.push(b); return b; };
    for (const e of [-1, 1]) B(0.3, t.h, 0.17, M.trim, e * (t.w / 2 + 0.15), cy, 0.05);
    B(t.w + 0.78, 0.34, 0.2, M.trim, 0, y0 + t.h + 0.17, 0.06);
    if (o.drip) B(t.w + 1, 0.09, 0.42, M.pt, 0, y0 + t.h + 0.39, 0.16);
    if (t.kind === 'window') {
      B(t.w + 0.78, 0.26, 0.24, M.trim, 0, y0 - 0.13, 0.08); B(t.w, t.h, 0.06, M.glass, 0, cy, 0.03);
      for (const e of [-1, 1]) { B(0.12, t.h, 0.1, M.white, e * (t.w / 2 - 0.06), cy, 0.06); B(t.w, 0.12, 0.1, M.white, 0, cy + e * (t.h / 2 - 0.06), 0.06); }
      const v = o.type === 'sh2x3' ? 2 : Math.round(t.w * 1.34), h = t.h > 2 ? 4 : 2;
      for (let k = 1; k < v; k++) B(o.type !== 'sh2x3' && k * 2 === v ? 0.13 : 0.045, t.h, 0.05, M.white, -t.w / 2 + (k * t.w) / v, cy, 0.06);
      for (let k = 1; k < h; k++) B(t.w, o.type === 'sh2x3' && k * 2 === h ? 0.13 : 0.045, 0.05, M.white, 0, y0 + (k * t.h) / h, 0.06);
      if (o.shutters) for (const e of [-1, 1]) { for (const k of [-1, 0, 1]) B(0.24, t.h + 0.4, 0.09, M.door, e * (t.w / 2 + 0.74) + k * 0.26, cy, 0.05); for (const k of [-1, 1]) B(0.76, 0.24, 0.05, M.door, e * (t.w / 2 + 0.74), cy + k * t.h * 0.33, 0.12); }
      if (o.box) { const y = y0 - 0.56; B(t.w + 0.1, 0.58, 0.7, M.door, 0, y, 0.42); const leaf = mat('#56703f', { roughness: 1 }), cols = ['#d9526b', '#f0e9e2', '#8d5aa3']; for (let i = 0; i < t.w * 7; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13 + (i % 3) * 0.04, 0), i % 3 ? leaf : mat(cols[(i / 3) % 3 | 0])); s.position.set(-t.w / 2 + 0.15 + (i / (t.w * 7)) * (t.w - 0.2), y + 0.38 + (i % 4) * 0.05, 0.3 + (i % 3) * 0.14); s.castShadow = true; g.add(s); } }
      return g;
    }
    const lw = t.w / t.leaves;
    for (let i = 0; i < t.leaves; i++) {
      const x = -t.w / 2 + lw * (i + 0.5), a = x - lw / 2; B(lw - 0.03, t.h, 0.07, M.door, x, cy, 0.02);
      const R = (rx, ry, w, h, m, z = 0.075, d = 0.05) => B(w, h, d, m, a + rx + w / 2, y0 + ry + h / 2, z);
      if (t.craft || o.type === 'steelCraft') {
        const gt = t.h - 0.5, gb = gt - 1.05, st = 0.42; R(0.02, 0, st, t.h, M.door); R(lw - st - 0.02, 0, st, t.h, M.door); R(0.02, 0, lw - 0.04, 0.5, M.door); R(0.02, t.h - 0.45, lw - 0.04, 0.45, M.door); R(0.02, gb - 0.42, lw - 0.04, 0.42, M.door, 0.085, 0.07); R(lw / 2 - 0.17, 0.4, 0.34, gb - 0.7, M.door);
        const gw = (lw - 2 * st) / 3; if (o.glass || !t.craft) R(st, gb, lw - 2 * st, gt - gb + 0.06, M.glass, 0.062, 0.02); for (let k = 1; k < 3; k++) R(st + k * gw - 0.06, gb, 0.12, gt - gb + 0.05, M.door);
      } else if (o.type === 'fullLite' || o.type === 'french') { R(0.4, 0.62, lw - 0.8, t.h - 1.05, M.glass, 0.066, 0.03); for (const q of [[0.34, 0.56, lw - 0.68, 0.09], [0.34, t.h - 0.46, lw - 0.68, 0.09], [0.34, 0.56, 0.09, t.h - 0.95], [lw - 0.43, 0.56, 0.09, t.h - 0.95]]) R(...q, M.door, 0.08, 0.06); }
      else if (o.type === 'steel9') { R(0.42, 3.1, lw - 0.84, 3, M.glass, 0.066, 0.03); for (const k of [0, 1, 2, 3]) { R(0.42 + (k * (lw - 0.92)) / 3, 3.1, 0.08, 3, M.door); R(0.42, 3.06 + k, lw - 0.84, 0.08, M.door); } R(0.42, 0.6, 1, 1.9, M.door); R(1.58, 0.6, 1, 1.9, M.door); }
      else for (const [yy, h] of [[0.5, 2], [2.9, 1.9], [5.15, 0.95]]) for (const q of [0.4, 1.6]) R(q, yy, 1, h, M.door, 0.075, 0.05);
      const kx = t.leaves > 1 ? (i ? 0.24 : lw - 0.24) : lw - 0.24; if (t.leaves === 1 || i === 1 || o.type === 'french') { R(kx - 0.07, 2.85, 0.14, 0.34, M.metal, 0.13, 0.05); B(0.4, 0.07, 0.07, M.metal, a + kx + (kx > lw / 2 ? -0.12 : 0.12), y0 + 3, 0.22); if (o.deadbolt) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 20), M.metal); d.rotation.x = Math.PI / 2; d.position.set(a + kx, y0 + 3.5, 0.15); g.add(d); } }
      if (t.craft) for (const h of [0.7, t.h / 2, t.h - 0.7]) B(0.05, 0.32, 0.06, mat('#c9cbc8', { metalness: 0.9, roughness: 0.3 }), a + (i ? lw - 0.02 : 0.02), y0 + h, 0.12);
    }
    return g;
  }
  view(name = 'corner', cfg = this.cfg) {
    const { W, L } = dims(cfg), a = { corner: 0.58, cornerL: -0.58, front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 }[name], el = name.startsWith('corner') ? 0.17 : 0.07, pk = profile(cfg, ridgeZ(cfg)) + 1.2, asp = this.cam.aspect;
    const ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a)), wide = (L + 2.6) * ca + (W + 2.6) * sa, half = Math.tan((this.cam.fov * Math.PI) / 360), depth = (L * sa + W * ca) / 2;
    const d = Math.max(wide / 2 / (half * asp), (pk + 2.2) / 2 / half) * 1.1 + depth; const ty = pk / 2 - 0.1;
    this.cam.position.set(Math.sin(a) * Math.cos(el) * d, ty + Math.sin(el) * d, Math.cos(a) * Math.cos(el) * d);
    if (this.ctl) { this.ctl.target.set(0, ty, 0); this.ctl.minDistance = Math.max(W, L) * 0.7 + 4; this.ctl.maxDistance = Math.max(46, d * 1.3); this.ctl.update(); } else this.cam.lookAt(0, ty, 0);
    this.viewName = name; this.fogFit(d); this.queue();
  }
  fogFit(d) { this.scene.fog.near = d + 26; this.scene.fog.far = d + 85; }
  size(w, h, pr) { this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  resize() { const p = this.canvas.parentElement, w = p.clientWidth, h = p.clientHeight; if (!w || !h) return; const first = !this.w, asp = Math.abs((this.w / this.h || 0) - w / h) > 0.05; this.w = w; this.h = h; this.size(w, h, Math.min(devicePixelRatio || 1, 2)); if (first || asp) this.view(this.viewName || 'corner'); this.draw(); }
  queue() { if (!this.interactive || this.q) return; this.q = requestAnimationFrame(() => { this.q = 0; this.draw(); }); }
  draw() { if (!this.root) return; this.yard.visible = true; const cz = this.cam.position.z; this.fence.visible = this.trees.visible = cz > this.fence.position.z + 2; this.r.render(this.scene, this.cam); }
  snapshot(cfg, w, h, name = 'corner') { this.size(w, h, 1); this.build(cfg); this.view(name, cfg); this.draw(); return this.canvas.toDataURL('image/jpeg', 0.86); }
  bindDrag() {
    const ray = new THREE.Raycaster(), p = new THREE.Vector2(), el = this.canvas; let cur = null;
    const aim = (e) => { const b = el.getBoundingClientRect(); p.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(p, this.cam); };
    const pick = (e) => { aim(e); const h = ray.intersectObjects(this.root ? [this.root] : [], true)[0]; return h?.object.userData.id; };
    const localX = (w) => { const g = this.walls[w]; g.updateMatrixWorld(); const n = new THREE.Vector3(0, 0, 1).transformDirection(g.matrixWorld), pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, g.getWorldPosition(new THREE.Vector3())), v = new THREE.Vector3(); return ray.ray.intersectPlane(pl, v) ? g.worldToLocal(v).x : null; };
    el.addEventListener('pointerdown', (e) => { const id = pick(e); if (!id) return; const o = this.cfg.openings.find((q) => q.id === id), x = localX(o.wall); cur = { id, wall: o.wall, off: o.pos - x }; this.ctl.enabled = false; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; this.onPick?.(id); }, true);
    el.addEventListener('pointermove', (e) => { if (!cur) { if (e.pointerType === 'mouse' && !e.buttons) el.style.cursor = pick(e) ? 'ew-resize' : 'grab'; return; } aim(e); const x = localX(cur.wall); if (x !== null) this.onMove?.(cur.id, x + cur.off); });
    const end = () => { if (cur) { cur = null; this.ctl.enabled = true; el.style.cursor = 'grab'; this.onDrop?.(); } }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  // Screen position of an opening, used by the keyboard/test helpers.
  project(id) { const o = this.cfg.openings.find((q) => q.id === id), v = new THREE.Vector3(o.pos, sill(o) + OPENINGS[o.type].h / 2, 0.1); this.walls[o.wall].updateMatrixWorld(); v.applyMatrix4(this.walls[o.wall].matrixWorld).project(this.cam); const b = this.canvas.getBoundingClientRect(); return { x: b.left + ((v.x + 1) / 2) * b.width, y: b.top + ((1 - v.y) / 2) * b.height }; }
}
