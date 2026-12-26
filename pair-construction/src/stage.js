import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const rnd = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
function tex(size, ft, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size, rnd(77));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / ft, 1 / ft); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const grain = (col, dark, n = 90) => (g, s, r) => { g.fillStyle = col; g.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { g.strokeStyle = dark; g.globalAlpha = 0.05 + r() * 0.2; g.lineWidth = 0.6 + r() * 2.2; const x = r() * s, a = r() * 9; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + a, s * 0.3, x - a, s * 0.7, x, s); g.stroke(); } g.globalAlpha = 1; };
const planks = (cols, dark) => (g, s, r) => { const n = 8, h = s / n; for (let i = 0; i < n; i++) { const off = ((i * 3) % 8) * (s / 8); for (let j = 0; j < 2; j++) { const x = (off + (j * s) / 2) % s; for (const xx of [x, x - s]) { g.fillStyle = cols[(i * 2 + j * 3) % cols.length]; g.fillRect(xx, i * h, s / 2, h); g.fillStyle = 'rgba(40,24,12,.55)'; g.fillRect(xx, i * h, 1.5, h); } } for (let k = 0; k < 22; k++) { g.strokeStyle = dark; g.globalAlpha = 0.06 + r() * 0.13; g.lineWidth = 1; const y = i * h + r() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y + r() * 2); g.stroke(); } g.globalAlpha = 1; g.fillStyle = 'rgba(40,24,12,.5)'; g.fillRect(0, i * h, s, 1.5); } };
const marble = (bg, vein, n) => (g, s, r) => { g.fillStyle = bg; g.fillRect(0, 0, s, s); for (let i = 0; i < n; i++) { g.strokeStyle = vein; g.globalAlpha = 0.12 + r() * 0.35; g.lineWidth = 0.6 + r() * 2.6; let x = r() * s, y = 0; g.beginPath(); g.moveTo(x, y); while (y < s) { y += 18 + r() * 40; x += (r() - 0.35) * 60; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; };
const tiles = (cols, grout, nx, ny, stag, v) => (g, s, r) => { g.fillStyle = grout; g.fillRect(0, 0, s, s); const w = s / nx, h = s / ny; for (let j = 0; j < ny; j++) for (let i = -1; i < nx; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const x = i * w + (stag && j % 2 ? w / 2 : 0); g.fillRect(x + 1.5, j * h + 1.5, w - 3, h - 3); if (v) { g.globalAlpha = 0.15; g.strokeStyle = v; g.beginPath(); g.moveTo(x + r() * w, j * h); g.lineTo(x + r() * w, j * h + h); g.stroke(); g.globalAlpha = 1; } } };
const ledger = (g, s, r) => { g.fillStyle = '#75614b'; g.fillRect(0, 0, s, s); const cols = ['#c9ae86', '#b99a70', '#d7c3a0', '#a98a63', '#cbb491', '#bfa47c']; let y = 0; while (y < s) { const h = 11 + r() * 9; let x = -r() * 60; while (x < s) { const w = 34 + r() * 80; g.fillStyle = cols[Math.floor(r() * 6)]; g.fillRect(x + 1, y + 1, w - 2, h - 2); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 1, y + 1, w - 2, 2); x += w; } y += h; } };

const cache = new Map(), memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0, envMapIntensity: 0.55, ...o });
function mat(role, cfg) {
  const { tier, pal } = cfg, bath = /primary|guest/.test(cfg.type), key = role + (/^(cab|ctr|tile|floor|metal|pull)$/.test(role) ? tier + pal + bath : '');
  return memo(key, () => {
    const P = {
      cab: () => pal === 'forest' ? std({ color: 0x3c5a48, roughness: 0.55 }) : std({ map: tex(512, 3, pal === 'walnut' ? grain('#704932', '#2c170c') : grain('#cdae84', '#8d6a42', 70)), roughness: 0.55 }),
      ctr: () => std({ map: tex(512, 5, tier === 'luxury' ? marble('#efece6', '#7c7468', 13) : tier === 'mid' ? marble('#f1eee8', '#bdb4a6', 9) : grain('#ddd7cd', '#c4bcaf', 10)), roughness: 0.25 }),
      tile: () => std({ map: tier === 'luxury' ? tex(512, 4, tiles(['#e6dfd4', '#e1d9cc', '#eae4da'], '#c9bfb0', 1, 2, 0, '#7b6b57')) : tier === 'mid' ? tex(512, 2, tiles(pal === 'forest' ? ['#e9e4da', '#e2dccf', '#eee9e0'] : ['#8fa394', '#86998b', '#98ab9d'], '#d8d2c7', 4, 8, 1)) : tex(512, 2, tiles(['#f3f1ec', '#efece6'], '#cfcac1', 4, 8, 1)), roughness: 0.28 }),
      floor: () => std(bath ? { map: tier === 'luxury' ? tex(512, 4, tiles(['#8b8a85', '#94928c', '#83827e'], '#6c6a66', 1, 2, 1, '#d6d2c8')) : tier === 'mid' ? tex(512, 4, tiles(['#b9b2a6', '#c1baae', '#b2ab9f'], '#958e82', 2, 4, 1)) : tex(512, 4, tiles(['#cfc8bc', '#c8c1b5'], '#b0a99c', 4, 4, 0)), roughness: 0.45 } : { map: tex(1024, tier === 'luxury' ? 8 : 6, pal === 'walnut' ? planks(['#c8a67a', '#bf9b6f', '#d0b086', '#c4a075'], '#6e4a26') : planks(['#a87f58', '#9d744f', '#b28a63', '#a47a54'], '#523318')), roughness: 0.5 }),
      metal: () => std(tier === 'luxury' ? { color: 0xb08a4c, metalness: 0.9, roughness: 0.32, envMapIntensity: 1 } : { color: 0xb9bcbe, metalness: 0.9, roughness: 0.28, envMapIntensity: 1 }),
      pull: () => std(tier === 'luxury' ? { color: 0xb08a4c, metalness: 0.9, roughness: 0.32, envMapIntensity: 1 } : pal === 'forest' ? { color: 0xc9b48a, metalness: 0.8, roughness: 0.35, envMapIntensity: 1 } : { color: 0x23262a, metalness: 0.4, roughness: 0.5 }),
      steel: () => std({ color: 0xb6babd, metalness: 0.75, roughness: 0.38, envMapIntensity: 0.9 }), steelrim: () => std({ color: 0xc9cccf, metalness: 0.7, roughness: 0.35, envMapIntensity: 0.9 }),
      basin: () => std({ color: 0x9aa0a3, roughness: 0.35 }), china: () => std({ color: 0xf7f6f3, roughness: 0.2 }), pan: () => std({ color: 0xd8d2c8, roughness: 0.4 }),
      dark: () => std({ color: 0x1f2327, roughness: 0.4 }), iron: () => std({ color: 0x2b2d30, roughness: 0.6 }), wall: () => std({ color: 0xf6f0e7, roughness: 0.95 }), plaster: () => std({ color: 0xf1ebe1, roughness: 0.9 }), cap: () => std({ color: 0x0b203f, roughness: 0.9 }), trim: () => std({ color: 0xffffff, roughness: 0.6 }),
      sky: () => new THREE.MeshBasicMaterial({ map: tex(128, 1, (g, s) => { const l = g.createLinearGradient(0, 0, 0, s); l.addColorStop(0, '#dbe8ec'); l.addColorStop(1, '#cddcd2'); g.fillStyle = l; g.fillRect(0, 0, s, s); }) }),
      glow: () => std({ color: 0xfff1d2, emissive: 0xffd99a, emissiveIntensity: 0.9 }), shade: () => std({ color: 0x1d3a2a, roughness: 0.45, side: THREE.DoubleSide }), ember: () => std({ color: 0xd8752e, emissive: 0xe0641c, emissiveIntensity: 0.8 }),
      glass: () => new THREE.MeshPhysicalMaterial({ color: 0xd9e8e4, transparent: true, opacity: 0.32, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }), mirror: () => std({ color: 0xcfd9dc, metalness: 0.85, roughness: 0.12, envMapIntensity: 1.1 }),
      wood: () => std({ map: tex(512, 3, grain('#7a5038', '#2c170c')) }), leather: () => std({ color: 0x8a5a38, roughness: 0.6 }), fabric: () => std({ color: 0xbcb4a6, roughness: 1 }), fabric2: () => std({ color: 0xd2cbbe, roughness: 1 }), cushion: () => std({ color: 0xcfc6b6, roughness: 1 }), linen: () => std({ color: 0xf0ebe2, roughness: 1 }), rug: () => std({ map: tex(256, 3, tiles(['#dcd4c6', '#d6cdbd'], '#c4baa8', 2, 16, 0)), roughness: 1 }), ledge: () => std({ map: tex(512, 5, ledger), roughness: 0.9 }),
      bk1: () => std({ color: 0x24456b }), bk2: () => std({ color: 0x7a3b2a }), bk3: () => std({ color: 0x47694f }), clay: () => std({ color: 0xcbc7c0, roughness: 1 }), clayfloor: () => std({ color: 0xd3cec5, roughness: 1 }),
    };
    return P[role]();
  });
}
function boxGeo(w, h, d) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, s = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const [a, c] = s[i >> 2]; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * c); } return g; }

export class Stage {
  constructor(canvas, onPick, onHover) {
    this.c = canvas; const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }));
    r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.92;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0xe4dbd0);
    this.scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xcbb79f, 0.5));
    const s = (this.sun = new THREE.DirectionalLight(0xfff0dc, 1.9)); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.03; s.shadow.radius = 5; this.scene.add(s, s.target);
    this.cam = new THREE.PerspectiveCamera(28, 1, 1, 400); this.o = new OrbitControls(this.cam, canvas); Object.assign(this.o, { enablePan: false, minPolarAngle: 0.35, maxPolarAngle: 1.38, minAzimuthAngle: -0.1, maxAzimuthAngle: 1.45, enableZoom: false });
    canvas.style.touchAction = 'pan-y'; this.o.addEventListener('change', () => this.draw());
    this.root = new THREE.Group(); this.scene.add(this.root); this.ray = new THREE.Raycaster();
    let dn = null; canvas.addEventListener('pointerdown', (ev) => (dn = [ev.clientX, ev.clientY]));
    canvas.addEventListener('pointerup', (ev) => { if (dn && Math.hypot(ev.clientX - dn[0], ev.clientY - dn[1]) < 5) { const h = this.hit(ev); if (h) onPick(h); } dn = null; });
    canvas.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse' && !ev.buttons) { const h = this.hit(ev); canvas.style.cursor = h ? 'pointer' : 'grab'; onHover(h, ev); } }); canvas.addEventListener('pointerleave', () => onHover(null));
    new ResizeObserver(() => this.size()).observe(canvas.parentElement);
  }
  hit(ev) { this.scene.updateMatrixWorld(); const b = this.c.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2(((ev.clientX - b.left) / b.width) * 2 - 1, 1 - ((ev.clientY - b.top) / b.height) * 2), this.cam); for (const h of this.ray.intersectObjects(this.root.children, true)) { const u = h.object.userData; if (u.skip) continue; return u.t ? u : null; } return null; }
  part(p, m) {
    const [k, u, y, v, w, h, d] = p; let g;
    if (k === 'b') { g = new THREE.Mesh(boxGeo(w, h, d), m); g.position.set(u + w / 2, y + h / 2, v + d / 2); }
    else if (k === 'e') { g = new THREE.Mesh(memo('cyl', () => new THREE.CylinderGeometry(0.5, 0.5, 1, 36)), m); g.scale.set(w, h, d); g.position.set(u, y + h / 2, v); }
    else if (k === 'k') { g = new THREE.Mesh(memo('cone', () => new THREE.CylinderGeometry(0.16, 0.5, 1, 32, 1, true)), m); g.scale.set(w, h, d); g.position.set(u, y + h / 2, v); }
    else if (k === 's') { g = new THREE.Mesh(memo('sph', () => new THREE.SphereGeometry(0.5, 24, 16)), m); g.scale.set(w, h, d); g.position.set(u, y, v); }
    else { const R = d / 2, c = new THREE.CurvePath(); c.add(new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, h - R, 0))); c.add(new THREE.CubicBezierCurve3(new THREE.Vector3(0, h - R, 0), new THREE.Vector3(0, h + R * 0.33, 0), new THREE.Vector3(0, h + R * 0.33, d), new THREE.Vector3(0, h - R, d))); g = new THREE.Mesh(new THREE.TubeGeometry(c, 28, w, 10), m); g.position.set(u, y, v); }
    g.castShadow = g.receiveShadow = true; return g;
  }
  set(room, cfg) {
    this.root.traverse((o) => { if (o.geometry && ![...cache.values()].includes(o.geometry)) o.geometry.dispose(); }); this.root.clear();
    const { W, D, H } = room, on = (k) => cfg.on.includes(k), M = (r) => mat(r, cfg), put = (g, u) => { Object.assign(g.userData, u); this.root.add(g); return g; };
    put(this.part(['b', -0.4, -0.3, -0.4, W + 0.8, 0.28, D + 0.8], M('cap')));
    put(this.part(['b', 0, -0.03, 0, W, 0.03, D], M(on('tile') ? 'floor' : 'clayfloor')), { t: 'tile', name: 'Flooring' }).castShadow = false;
    const [dx, dw] = room.walls.door, wb = (a, m, u) => put(this.part(['b', ...a], M(m)), u);
    for (const [x, z, w, d, h] of [[-0.4, -0.4, W + 0.8, 0.4, H], [-0.4, 0, 0.4, D + 0.4, H], [W, 0, 0.4, D + 0.4, 0.3], [0, D, dx, 0.4, 0.3], [dx + dw, D, W - dx - dw, 0.4, 0.3]]) { wb([x, 0, z, w, h, d], 'wall'); wb([x, h, z, w, 0.06, d], 'cap'); }
    wb([0, 0, 0, W, 0.4, 0.05], 'trim'); wb([0, 0, 0, 0.05, 0.4, D], 'trim');
    for (const i of room.items) {
      const g = new THREE.Group(); g.position.set(i.x, 0, i.z); g.rotation.y = (i.rot * Math.PI) / 180;
      const ex = i.t && !on(i.t), ghost = i.sym === 'demo' && on('layout');
      if (ghost) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(i.w, i.h, i.d)), memo('gl', () => new THREE.LineDashedMaterial({ color: 0xa4452c, dashSize: 0.35, gapSize: 0.22 }))); e.computeLineDistances(); e.position.set(i.w / 2, i.h / 2, i.d / 2); e.userData.skip = true; const f = new THREE.Mesh(new THREE.BoxGeometry(i.w, 0.02, i.d), memo('gf', () => new THREE.MeshBasicMaterial({ color: 0xa4452c, transparent: true, opacity: 0.45 }))); f.position.set(i.w / 2, 0.03, i.d / 2); f.userData = { t: 'layout', name: 'Removed wall' }; g.add(e, f); }
      else for (const p of i.parts) { if (ex && p[7] === 'glow' && i.t === 'elec') continue; const role = p[7], o = this.part(p, M(ex && !/glass|dark|sky|wall|cap|bk|linen/.test(role) ? 'clay' : role)); o.userData = { t: i.t, name: i.name, skip: role === 'glass' }; if (role === 'glass' || role === 'glow') o.castShadow = false; g.add(o); }
      if (i.sym === 'demo' && !ghost) g.add(this.part(['b', 0, i.h, 0, i.w, 0.06, i.d], M('cap')));
      this.root.add(g);
    }
    const R = Math.max(W, D) * 0.75 + 4, s = this.sun; s.target.position.set(W / 2, 0, D / 2); s.position.set(W / 2 + R * 0.75, R * 1.5 + 8, D / 2 + R * 0.95); Object.assign(s.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: R * 4 + 20 }); s.shadow.camera.updateProjectionMatrix();
    const k = cfg.type + Math.round(W * 10) + this.asp; if (this.k !== k) { const first = this.ty !== cfg.type; this.k = k; this.ty = cfg.type; this.room = room; this.fit(first); } this.room = room; this.draw();
  }
  fit(reset) {
    const { W, D, H } = this.room, t = this.o.target; let az = reset ? 0.52 : this.o.getAzimuthalAngle(), po = reset ? 0.98 : this.o.getPolarAngle(); t.set(W / 2, H * 0.36, D / 2);
    const cs = []; for (const x of [-0.4, W + 0.4]) for (const z of [-0.4, D + 0.4]) for (const y of [-0.3, H]) if (!(y === H && x > 0 && z > 0)) cs.push(new THREE.Vector3(x, y, z));
    for (let r = 10; r < 300; r *= 1.025) { this.cam.position.setFromSphericalCoords(r, po, az).add(t); this.cam.lookAt(t); this.cam.updateMatrixWorld(); if (cs.every((c) => { const p = c.clone().project(this.cam); return Math.abs(p.x) < 0.93 && p.y < 0.93 && p.y > -0.86; })) break; }
    this.o.update();
  }
  size() { const p = this.c.parentElement, w = p.clientWidth, h = p.clientHeight; if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = this.asp = w / h; this.cam.updateProjectionMatrix(); if (this.room) { this.fit(false); this.k = this.ty + Math.round(this.room.W * 10) + this.asp; this.draw(); } }
  draw() { if (this.q) return; this.q = requestAnimationFrame(() => { this.q = 0; this.r.render(this.scene, this.cam); }); }
}
