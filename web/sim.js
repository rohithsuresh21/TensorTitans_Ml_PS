// Playable warehouse. The zone, hands-up and fall tests mirror app/engine.py and run
// on the keypoints as seen by the fixed camera (the inset), not on the 3D scene.
import * as T from './vendor/three.module.min.js';

const $ = id => document.getElementById(id);
const canvas = $('world'), header = $('top'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FAINT_S = 3, COOLDOWN_S = 4;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { canvas.insertAdjacentHTML('afterend', '<p class="note">This browser cannot draw 3D. The tools below still work.</p>'); throw new Error('no webgl'); }

const scene = new T.Scene();
scene.background = new T.Color(0x0b1226);
scene.fog = new T.Fog(0x0b1226, 30, 60);
const camera = new T.PerspectiveCamera(42, 1, .1, 200);
const hemi = new T.HemisphereLight(0xbfd0ff, 0x1a1430, 1.5);
const sun = new T.DirectionalLight(0xffffff, 1.3); sun.position.set(6, 14, 8);
const red = new T.PointLight(0xff3d2e, 0, 24, 1.2); red.position.set(0, 4, 0);
scene.add(hemi, sun, red);

// ---------- warehouse ----------
function texture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const floorTex = texture(1024, 1024, g => {
  g.fillStyle = '#1b2646'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .045})`; g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2); }
  g.strokeStyle = 'rgba(140,165,230,.2)'; g.lineWidth = 2;
  for (let i = 0; i <= 1024; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); }
});
const floor = new T.Mesh(new T.PlaneGeometry(26, 26), new T.MeshLambertMaterial({ map: floorTex }));
floor.rotation.x = -Math.PI / 2; scene.add(floor);

const box = new T.BoxGeometry(1, 1, 1);
function block(x, y, z, w, h, d, color, parent = scene) {
  const m = new T.Mesh(box, new T.MeshLambertMaterial({ color }));
  m.position.set(x, y, z); m.scale.set(w, h, d); parent.add(m); return m;
}
const crateColors = [0x8a6a45, 0x9c7a4f, 0x6d7fa8, 0x7a5c3c];
function rack(x, z, turn) {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g);
  for (const px of [-2, 0, 2]) for (const pz of [-.5, .5]) block(px, 1.5, pz, .1, 3, .1, 0x3c4f86, g);
  for (const y of [.15, 1.35, 2.55]) {
    block(0, y, 0, 4.2, .1, 1.15, 0x2f3f6e, g);
    for (let i = -1.5; i <= 1.5; i += 1) if (Math.random() > .25) { const s = .55 + Math.random() * .3; block(i, y + s / 2, 0, s, s, .8, crateColors[Math.random() * 4 | 0], g); }
  }
}
for (const x of [-7, -2.3, 2.4, 7.1]) rack(x, -11, 0);
for (const z of [-6, -1.2]) rack(-11.5, z, Math.PI / 2);

// ---------- fixed camera (what the model sees) ----------
const cctv = new T.PerspectiveCamera(52, 16 / 9, .5, 60);
cctv.position.set(1.5, 8.5, 14.5); cctv.lookAt(0, .4, 0); cctv.updateMatrixWorld();
const mount = new T.Group(); mount.position.set(-10.2, 4.4, -9.6); scene.add(mount);
block(-10.2, 2.2, -9.6, .18, 4.4, .18, 0x3c4f86);
block(0, 0, 0, .6, .5, 1, 0xdfe5f5, mount);
const lens = new T.Mesh(new T.CylinderGeometry(.18, .18, .25, 20), new T.MeshBasicMaterial({ color: 0x5ce1ff }));
lens.rotation.x = Math.PI / 2; lens.position.z = .62; mount.add(lens);
const beam = new T.Mesh(new T.ConeGeometry(2.4, 13, 32, 1, true), new T.MeshBasicMaterial({ color: 0x5ce1ff, transparent: true, opacity: .05, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
beam.geometry.translate(0, -6.5, 0); beam.geometry.rotateX(-Math.PI / 2); mount.add(beam);

// ---------- zone ----------
const corners = [V(-1, 0, -2.5), V(5.5, 0, -2), V(5, 0, 3), V(-.5, 0, 2.5)];
const tapeTex = texture(128, 32, g => { g.fillStyle = '#ffcc00'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#141000'; for (let i = -64; i < 160; i += 40) { g.beginPath(); g.moveTo(i, 32); g.lineTo(i + 32, 0); g.lineTo(i + 52, 0); g.lineTo(i + 20, 32); g.fill(); } });
tapeTex.wrapS = T.RepeatWrapping;
const fadeTex = texture(4, 128, g => { const f = g.createLinearGradient(0, 0, 0, 128); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(1, 'rgba(255,255,255,.75)'); g.fillStyle = f; g.fillRect(0, 0, 4, 128); });
const tapes = [], walls = [];
for (let i = 0; i < 4; i++) {
  const map = tapeTex.clone(); map.needsUpdate = true;
  const tape = new T.Mesh(new T.PlaneGeometry(1, .28), new T.MeshBasicMaterial({ map }));
  tape.geometry.rotateX(-Math.PI / 2);
  const wall = new T.Mesh(new T.PlaneGeometry(1, 1.5), new T.MeshBasicMaterial({ map: fadeTex, color: 0xffcc00, transparent: true, opacity: .35, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
  wall.geometry.translate(0, .75, 0);
  scene.add(tape, wall); tapes.push(tape); walls.push(wall);
}
const fill = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0xffcc00, transparent: true, opacity: .1, side: T.DoubleSide, depthWrite: false }));
fill.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(18), 3)); scene.add(fill);
function layoutZone() {
  const p = fill.geometry.attributes.position;
  [0, 1, 2, 0, 2, 3].forEach((c, i) => p.setXYZ(i, corners[c].x, .015, corners[c].z));
  p.needsUpdate = true; fill.geometry.computeBoundingSphere();
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4], len = a.distanceTo(b), turn = -Math.atan2(b.z - a.z, b.x - a.x);
    for (const m of [tapes[i], walls[i]]) { m.position.set((a.x + b.x) / 2, .02, (a.z + b.z) / 2); m.rotation.y = turn; m.scale.x = len; }
    tapes[i].material.map.repeat.set(len, 1);
  });
}
layoutZone();
const zoneCentre = () => corners.reduce((s, c) => s.add(c), V()).multiplyScalar(.25);

// ---------- people ----------
const J = { nose: 0, ls: 1, rs: 2, le: 3, re: 4, lw: 5, rw: 6, lh: 7, rh: 8, lk: 9, rk: 10, la: 11, ra: 12 };
const BONES = [['ls', 'rs'], ['ls', 'le'], ['le', 'lw'], ['rs', 're'], ['re', 'rw'], ['ls', 'lh'], ['rs', 'rh'], ['lh', 'rh'], ['lh', 'lk'], ['lk', 'la'], ['rh', 'rk'], ['rk', 'ra']];
const limbGeo = new T.CylinderGeometry(.095, .095, 1, 8), dotGeo = new T.SphereGeometry(.13, 10, 8), headGeo = new T.SphereGeometry(.27, 18, 14);
class Person {
  constructor(color, x, z) {
    this.pos = V(x, 0, z); this.goal = this.pos.clone(); this.face = 0; this.phase = Math.random() * 6;
    this.hands = 0; this.fall = 0; this.wantHands = false; this.wantFall = false; this.downFor = 0; this.wait = Math.random() * 3; this.moving = 0;
    this.mat = new T.MeshLambertMaterial({ color });
    this.joints = Array.from({ length: 13 }, () => V());
    this.dots = this.joints.map((_, i) => { const m = new T.Mesh(i ? dotGeo : headGeo, this.mat); scene.add(m); return m; });
    this.limbs = BONES.map(() => { const m = new T.Mesh(limbGeo, this.mat); scene.add(m); return m; });
    this.shadow = new T.Mesh(new T.CircleGeometry(.55, 20), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: .4, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2; scene.add(this.shadow);
  }
  update(dt, speed) {
    this.hands += ((this.wantHands ? 1 : 0) - this.hands) * Math.min(1, dt * 8);
    this.fall += ((this.wantFall ? 1 : 0) - this.fall) * Math.min(1, dt * (this.wantFall ? 6 : 3));
    const to = this.goal.clone().sub(this.pos), d = to.length();
    const go = d > .08 && this.fall < .1;
    this.moving += ((go ? 1 : 0) - this.moving) * Math.min(1, dt * 7);
    if (go) {
      this.pos.addScaledVector(to.normalize(), Math.min(d, speed * dt));
      let a = Math.atan2(to.x, to.z) - this.face; a = Math.atan2(Math.sin(a), Math.cos(a)); this.face += a * Math.min(1, dt * 10);
      this.phase += dt * speed * 3.1;
    }
    this.pose();
  }
  pose() {
    const s = Math.sin(this.phase) * this.moving, c = Math.cos(this.phase) * this.moving, h = this.hands, bob = Math.abs(c) * .06;
    const L = (i, x, y, z) => this.joints[i].set(x, y, z);
    L(J.nose, 0, 2.2 + bob, .08);
    for (const [side, S, E, W, H, K, A] of [[-1, J.ls, J.le, J.lw, J.lh, J.lk, J.la], [1, J.rs, J.re, J.rw, J.rh, J.rk, J.ra]]) {
      const swing = s * side;
      L(S, side * .38, 1.82 + bob, 0);
      L(E, side * (.52 + .2 * h), 1.38 + .5 * h + bob, -swing * .22 * (1 - h));
      L(W, side * (.58 + .06 * h), .98 + 1.55 * h + bob, -swing * .45 * (1 - h));
      L(H, side * .22, 1.12 + bob, 0);
      L(K, side * .24, .6 + Math.max(0, swing) * .1, swing * .3 + .04);
      L(A, side * .25, .1 + Math.max(0, c * side) * .22, swing * .55);
    }
    // falling: tip sideways about the feet, across the fixed camera's view
    const turn = this.fall > .01 ? this.face * (1 - this.fall) : this.face, tip = this.fall * 1.5, ct = Math.cos(tip), st = Math.sin(tip), cf = Math.cos(turn), sf = Math.sin(turn);
    for (const p of this.joints) {
      const x = p.x * ct + p.y * st, y = -p.x * st + p.y * ct + .12 * this.fall, z = p.z;
      p.set(this.pos.x + x * cf + z * sf, Math.max(.1, y), this.pos.z - x * sf + z * cf);
    }
    this.joints.forEach((p, i) => this.dots[i].position.copy(p));
    BONES.forEach(([a, b], i) => {
      const p = this.joints[J[a]], q = this.joints[J[b]], m = this.limbs[i], d = q.clone().sub(p), len = d.length();
      m.position.copy(p).addScaledVector(d, .5); m.scale.y = len; m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    });
    this.shadow.position.set((this.joints[J.lh].x + this.pos.x) / 2, .03, (this.joints[J.lh].z + this.pos.z) / 2);
    this.shadow.scale.set(1 + this.fall * .9, 1, 1);
  }
}
const you = new Person(0xffcc00, -6, 4);
const staff = [new Person(0xb9c6ee, -6, -4), new Person(0x8fd8c4, 6, 6), new Person(0xc9a7ff, -3, 7)];
const people = [you, ...staff];
const marker = new T.Mesh(new T.RingGeometry(.35, .46, 32), new T.MeshBasicMaterial({ color: 0xffcc00, transparent: true, side: T.DoubleSide }));
marker.rotation.x = -Math.PI / 2; marker.visible = false; scene.add(marker);
const waves = Array.from({ length: 3 }, () => { const m = new T.Mesh(new T.RingGeometry(.9, 1, 48), new T.MeshBasicMaterial({ color: 0xff3d2e, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.userData.t = 9; scene.add(m); return m; });

// responder vehicle
const van = new T.Group(); van.visible = false; scene.add(van);
block(0, .8, 0, 2.6, 1.1, 1.4, 0xf2f4fb, van); block(1.1, 1.45, 0, .8, .5, 1.3, 0x2c3a66, van);
for (const x of [-.85, .85]) for (const z of [-.7, .7]) block(x, .25, z, .5, .5, .25, 0x090d18, van);
const blue = block(-.25, 1.5, -.3, .3, .22, .3, 0x2f7bff, van), flash = block(-.25, 1.5, .3, .3, .22, .3, 0xff3d2e, van);
let vanT = -1;

// ---------- camera view + rules ----------
const feed = $('cctv'), g = feed.getContext('2d'), W = feed.width, H = feed.height;
const project = (p, cam, w, h) => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; };
const inPoly = (x, y, poly) => poly.reduce((c, [ax, ay], i) => { const [bx, by] = poly[(i + 1) % poly.length]; return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !c : c; }, false);
function analyse(dt) {
  const poly = corners.map(c => project(c, cctv, W, H));
  for (const p of people) {
    const k = p.joints.map(j => project(j, cctv, W, H));
    const xs = k.map(a => a[0]), ys = k.map(a => a[1]);
    const x1 = Math.min(...xs) - 5, x2 = Math.max(...xs) + 5, y1 = Math.min(...ys) - 9, y2 = Math.max(...ys) + 4;
    const hipY = (k[J.lh][1] + k[J.rh][1]) / 2;
    const handsUp = k[J.lw][1] < k[J.ls][1] + 7 || k[J.rw][1] < k[J.rs][1] + 7;
    const down = (x2 - x1) / (y2 - y1) > 1.1 || k[J.nose][1] > hipY;
    p.downFor = down ? p.downFor + dt : 0;
    p.see = { k, x1, y1, x2, y2, handsUp, down, fainted: p.downFor >= FAINT_S, inside: inPoly((x1 + x2) / 2, y2, poly) };
  }
  return poly;
}
function drawFeed(poly, breach) {
  g.fillStyle = '#060b18'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#1c2a52'; g.lineWidth = 1;
  for (let i = -12; i <= 12; i += 2) for (const [a, b] of [[V(i, 0, -12), V(i, 0, 12)], [V(-12, 0, i), V(12, 0, i)]]) { g.beginPath(); g.moveTo(...project(a, cctv, W, H)); g.lineTo(...project(b, cctv, W, H)); g.stroke(); }
  g.beginPath(); poly.forEach(p => g.lineTo(...p)); g.closePath();
  g.fillStyle = breach ? 'rgba(255,61,46,.28)' : 'rgba(255,204,0,.14)'; g.fill(); g.strokeStyle = breach ? '#ff3d2e' : '#ffcc00'; g.lineWidth = 3; g.stroke();
  g.font = '600 17px Body, sans-serif';
  for (const p of people) {
    const s = p.see, color = s.inside ? '#ff3d2e' : '#5ce1ff';
    g.strokeStyle = '#ffffffcc'; g.lineWidth = 2.5; g.beginPath();
    for (const [a, b] of BONES) { g.moveTo(...s.k[J[a]]); g.lineTo(...s.k[J[b]]); }
    g.stroke();
    g.fillStyle = color; for (const [x, y] of s.k) g.fillRect(x - 2.5, y - 2.5, 5, 5);
    g.strokeStyle = color; g.strokeRect(s.x1, s.y1, s.x2 - s.x1, s.y2 - s.y1);
    const label = s.fainted ? 'CRITICAL: FAINTED' : s.down ? `Down: ${p.downFor | 0}s` : s.handsUp ? 'HANDS UP' : p === you ? 'you' : 'person';
    g.fillText(label, s.x1, Math.max(16, s.y1 - 6));
  }
  g.fillStyle = '#fff'; g.fillText(new Date().toLocaleTimeString('en-GB'), 12, H - 12);
}

// ---------- alerts ----------
let armed = true, wasInside = false, wasFaint = false, lastAlert = -99, sound = null, lastBeep = 0, now = 0;
const phone = $('phone'), keys = $('pkeys');
function alert(kind) {
  lastAlert = now;
  const count = f => people.filter(p => f(p.see)).length;
  $('ptype').textContent = kind;
  $('pshot').src = feed.toDataURL('image/jpeg', .8);
  $('ptext').textContent = `Camera: Camera 1\nZone: restricted bay\nTime: ${new Date().toLocaleTimeString()}\nFaints: ${count(s => s.fainted && s.inside)}  |  Intruders: ${count(s => s.inside)}  |  Hands up: ${count(s => s.handsUp)}`;
  keys.hidden = false; phone.hidden = true; void phone.offsetWidth; phone.hidden = false;
  for (const w of waves) { w.position.set(you.pos.x, .04, you.pos.z); w.userData.t = -waves.indexOf(w) * .25; }
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(120);
}
keys.onclick = e => {
  const a = e.target.dataset.a; if (!a) return;
  if (a === 'dismiss') { phone.hidden = true; lastAlert = -99; return; }
  keys.hidden = true;
  $('ptype').textContent = 'DISPATCH INITIATED';
  $('ptext').textContent = `${a === '911' ? 'Emergency services have' : a + ' has'} been notified (simulated).`;
  vanT = 0; van.visible = true;
  setTimeout(() => { phone.hidden = true; }, 3500);
};
function beep() {
  const o = sound.createOscillator(), v = sound.createGain(); o.frequency.value = 990; v.gain.value = .06;
  o.connect(v).connect(sound.destination); o.start(); o.stop(sound.currentTime + .1);
}

// ---------- controls ----------
let yaw = -.32, spin = 0, drag = null, touched = false, hoverX = 0;
const ray = new T.Raycaster(), ground = new T.Plane(V(0, 1, 0), 0);
function floorAt(e) {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
  return ray.ray.intersectPlane(ground, V());
}
function walk(to) {
  you.wantFall = false; $('b-fall').setAttribute('aria-pressed', 'false');
  you.goal.set(clamp(to.x, -9, 10), 0, clamp(to.z, -8.5, 9));
  marker.position.set(you.goal.x, .05, you.goal.z); marker.visible = true; marker.userData.t = 0;
}
canvas.onpointerdown = e => { touched = true; drag = { x: e.clientX, y: e.clientY, last: e.clientX, moved: false }; canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = e => {
  hoverX = e.clientX / innerWidth - .5;
  if (!drag) return;
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
  if (drag.moved) { spin = (e.clientX - drag.last) * -.005; yaw += spin; }
  drag.last = e.clientX;
};
canvas.onpointerup = e => {
  if (drag && !drag.moved) {
    const hit = floorAt(e);
    // clicking a worker knocks them over, or helps them up
    const near = staff.find(p => { const [x, y] = project(V(p.pos.x, 1.2, p.pos.z), camera, canvas.clientWidth, canvas.clientHeight), r = canvas.getBoundingClientRect(); return Math.hypot(e.clientX - r.left - x, e.clientY - r.top - y) < 34; });
    if (near) near.wantFall = !near.wantFall; else if (hit) walk(hit);
  }
  drag = null;
};
canvas.onpointercancel = () => { drag = null; };
addEventListener('keydown', e => {
  if (scrollY > header.clientHeight * .6 || e.target.closest?.('#handles')) return;
  const m = { w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[e.key.toLowerCase()];
  if (!m) return;
  touched = true;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  walk(you.pos.clone().add(V(m[0] * c + m[1] * s, 0, -m[0] * s + m[1] * c).multiplyScalar(1.4)));
});
$('b-enter').onclick = () => {
  touched = true;
  const c = zoneCentre();
  if (you.see?.inside) walk(V(c.x - 8, 0, c.z + 3)); else walk(c);
};
for (const [id, key] of [['b-hands', 'wantHands'], ['b-fall', 'wantFall']]) $(id).onclick = e => {
  touched = true; you[key] = !you[key]; e.currentTarget.setAttribute('aria-pressed', you[key]);
  if (key === 'wantFall' && you[key]) you.goal.copy(you.pos);
};
$('b-arm').onclick = e => { armed = !armed; e.currentTarget.textContent = armed ? 'Armed' : 'Disarmed'; e.currentTarget.setAttribute('aria-pressed', armed); if (!armed) phone.hidden = true; };
$('b-sound').onclick = e => { sound = sound ? (sound.close(), null) : new AudioContext(); e.currentTarget.textContent = sound ? 'Sound on' : 'Sound off'; e.currentTarget.setAttribute('aria-pressed', !!sound); };

const handles = corners.map((c, i) => {
  const b = document.createElement('button'); b.setAttribute('aria-label', `Zone corner ${i + 1}. Drag, or use arrow keys.`); $('handles').append(b);
  const move = p => { c.set(clamp(p.x, -9, 10), 0, clamp(p.z, -8.5, 9)); layoutZone(); };
  b.onpointerdown = e => { touched = true; b.setPointerCapture(e.pointerId); };
  b.onpointermove = e => { if (b.hasPointerCapture(e.pointerId)) { const p = floorAt(e); if (p) move(p); } };
  b.onkeydown = e => { const m = { ArrowLeft: [-.4, 0], ArrowRight: [.4, 0], ArrowUp: [0, -.4], ArrowDown: [0, .4] }[e.key]; if (m) { e.preventDefault(); move(V(c.x + m[0], 0, c.z + m[1])); } };
  return b;
});

// ---------- loop ----------
let ratio = Math.min(devicePixelRatio, 1.5), slow = 0, last = 0, visible = true, feedClock = 0;
function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  camera.aspect = w / h;
  if (w > 900) camera.setViewOffset(w, h, -w * .1, -h * .02, w, h); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
new ResizeObserver(size).observe(canvas);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) $('phone').hidden = true; }).observe(canvas);

renderer.setAnimationLoop(ms => {
  const dt = Math.min(.05, (ms - last) / 1000 || .016);
  if (!visible || document.hidden) { last = ms; return; }
  if (ms - last > 26) slow++; else slow = Math.max(0, slow - 1);
  if (slow > 60 && ratio > 1) { ratio = 1; size(); }
  last = ms; now += dt;

  if (!touched && now > 3.5) { touched = true; walk(zoneCentre()); }
  for (const p of staff) {
    if (p.wantFall) continue;
    if (p.pos.distanceTo(p.goal) < .1 && (p.wait -= dt) < 0) {
      p.wait = 1 + Math.random() * 4;
      const c = zoneCentre();
      for (let i = 0; i < 20; i++) { const q = V(Math.random() * 18 - 9, 0, Math.random() * 16 - 8); if (q.distanceTo(c) > 6 && p.pos.clone().add(q).multiplyScalar(.5).distanceTo(c) > 5) { p.goal.copy(q); break; } }
    }
  }
  people.forEach(p => p.update(still ? dt * 2 : dt, p === you ? 4.2 : still ? 0 : 1.5));

  const poly = analyse(dt);
  const intruders = people.filter(p => p.see.inside), inside = intruders.length > 0, faint = intruders.some(p => p.see.fainted);
  const breach = armed && inside;
  const kind = armed && faint && !wasFaint ? 'MEDICAL EMERGENCY' : breach && !wasInside && now - lastAlert > COOLDOWN_S ? 'ZONE BREACH' : null;
  if (kind) { drawFeed(poly, true); alert(kind); } // redraw first so the snapshot shows this frame
  wasInside = inside; wasFaint = faint;
  if (breach && sound && now - lastBeep > 1.2) { beep(); lastBeep = now; }

  header.classList.toggle('breach', breach);
  const label = !armed ? 'Disarmed' : faint ? 'Person down in zone' : breach ? `Breach: ${intruders.length} inside` : 'Armed, zone clear';
  if ($('state').textContent !== label) $('state').textContent = label;

  const pulse = .5 + .5 * Math.sin(now * 9), color = breach ? 0xff3d2e : armed ? 0xffcc00 : 0x6b7596;
  for (const w of walls) { w.material.color.setHex(color); w.material.opacity = breach ? .45 + .4 * pulse : .28; }
  fill.material.color.setHex(color); fill.material.opacity = breach ? .18 + .14 * pulse : .09;
  tapes.forEach(t => { if (!still) t.material.map.offset.x = -now * (breach ? 1.6 : .15); });
  red.intensity = breach ? 18 + 22 * pulse : 0; const zc = zoneCentre(); red.position.set(zc.x, 4, zc.z);

  const target = (inside ? intruders[0] : you).pos;
  mount.lookAt(target.x, 1, target.z); beam.material.color.setHex(breach ? 0xff3d2e : 0x5ce1ff); lens.material.color.copy(beam.material.color); beam.material.opacity = breach ? .12 : .05;

  if (marker.visible) { marker.userData.t += dt; marker.scale.setScalar(1 + .25 * Math.sin(marker.userData.t * 8)); if (you.pos.distanceTo(you.goal) < .15) marker.visible = false; }
  for (const w of waves) { w.userData.t += dt; const t = w.userData.t; w.material.opacity = t > 0 && t < 1.2 ? 1 - t / 1.2 : 0; w.scale.setScalar(.5 + Math.max(0, t) * 6); }
  if (vanT >= 0) {
    vanT += dt;
    const c = zoneCentre(), k = 1 - Math.pow(1 - Math.min(1, vanT / 2.2), 3);
    van.position.set(14 + (c.x + 3.6 - 14) * k, 0, 7.5 + (c.z + 3.5 - 7.5) * k); van.rotation.y = Math.PI + (1 - k) * -.3;
    blue.visible = Math.sin(now * 18) > 0; flash.visible = !blue.visible;
    if (vanT > 7) { vanT = -1; van.visible = false; }
  }

  yaw += drag ? 0 : spin; spin *= .92;
  const a = yaw + (still ? 0 : hoverX * .12), far = camera.aspect < 1 ? 34 : 25;
  camera.position.set(Math.sin(a) * far * .72, far * .6, Math.cos(a) * far * .72); camera.lookAt(0, 0, 0);

  if ((feedClock += dt) > 1 / 30) { drawFeed(poly, breach); feedClock = 0; }
  renderer.render(scene, camera);

  const w = canvas.clientWidth, h = canvas.clientHeight;
  corners.forEach((c, i) => { const [x, y] = project(c, camera, w, h); handles[i].style.transform = `translate(${x + canvas.offsetLeft}px,${y + canvas.offsetTop}px)`; handles[i].hidden = x < 0 || x > w || y < 0 || y > h; });
});
