// Two hands-on explainers: a draggable ragdoll for the pose rules, and the zone test.
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

function stage(canvas, draw) {
  const g = canvas.getContext('2d');
  let w = 0, h = 0, on = false, last = 0;
  const frame = ms => {
    if (!on) return;
    const dt = Math.min(.033, (ms - last) / 1000 || .016); last = ms;
    g.clearRect(0, 0, w, h); draw(g, w, h, dt); requestAnimationFrame(frame);
  };
  new ResizeObserver(() => {
    const r = Math.min(devicePixelRatio, 2); w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * r; canvas.height = h * r; g.setTransform(r, 0, 0, r, 0, 0);
  }).observe(canvas);
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) requestAnimationFrame(frame); }).observe(canvas);
  return e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left - canvas.clientLeft, e.clientY - r.top - canvas.clientTop]; };
}
function grid(g, w, h) {
  g.strokeStyle = '#16213f'; g.lineWidth = 1; g.beginPath();
  for (let x = 0; x < w; x += 32) { g.moveTo(x, 0); g.lineTo(x, h); }
  for (let y = 0; y < h; y += 32) { g.moveTo(0, y); g.lineTo(w, y); }
  g.stroke();
}

// ---------- ragdoll ----------
{
  const canvas = $('doll');
  // x, y in "figure units": feet at y = 0, up is negative
  const base = { nose: [0, -255], neck: [0, -220], ls: [-34, -212], rs: [34, -212], le: [-52, -162], re: [52, -162], lw: [-58, -112], rw: [58, -112], lh: [-22, -122], rh: [22, -122], lk: [-28, -64], rk: [28, -64], la: [-32, -6], ra: [32, -6] };
  const poses = {
    stand: base,
    hands: { ...base, le: [-66, -238], re: [66, -238], lw: [-56, -292], rw: [56, -292] },
    crouch: { ...base, nose: [14, -165], neck: [0, -138], ls: [-34, -132], rs: [34, -132], le: [-62, -94], re: [62, -94], lw: [-34, -62], rw: [34, -62], lh: [-24, -62], rh: [24, -62], lk: [-66, -52], rk: [66, -52] }
  };
  const bones = [['nose', 'neck'], ['neck', 'ls'], ['neck', 'rs'], ['ls', 'le'], ['le', 'lw'], ['rs', 're'], ['re', 'rw'], ['ls', 'lh'], ['rs', 'rh'], ['lh', 'rh'], ['lh', 'lk'], ['lk', 'la'], ['rh', 'rk'], ['rk', 'ra']];
  const braces = [['ls', 'rs'], ['neck', 'lh'], ['neck', 'rh'], ['ls', 'rh'], ['rs', 'lh']];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const links = [...bones, ...braces].map(([a, b]) => [a, b, dist(base[a], base[b])]);
  const p = {}; for (const k in base) p[k] = { x: base[k][0], y: base[k][1], px: base[k][0], py: base[k][1] };
  let target = structuredClone(base), loose = false, held = null, mouse = [0, 0], scale = 1, ox = 0, oy = 0, downFor = 0;

  const at = stage(canvas, (g, w, h, dt) => {
    grid(g, w, h);
    scale = Math.min(w / 460, h / 360); ox = w / 2; oy = h - 34;
    const wall = w / 2 / scale - 12, roof = -oy / scale + 12;
    for (const k in p) {
      const q = p[k], vx = (q.x - q.px) * (loose ? .995 : .8), vy = (q.y - q.py) * (loose ? .995 : .8);
      q.px = q.x; q.py = q.y; q.x += vx; q.y += vy;
      if (loose) q.y += 900 * dt * dt;
      else { q.x += (target[k][0] - q.x) * (still ? 1 : .09); q.y += (target[k][1] - q.y) * (still ? 1 : .09); }
    }
    for (let n = 0; n < 8; n++) {
      if (held) { p[held].x = (mouse[0] - ox) / scale; p[held].y = (mouse[1] - oy) / scale; }
      for (const [a, b, len] of links) {
        const A = p[a], B = p[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, k = (d - len) / d / 2;
        const wa = a === held ? 0 : b === held ? 2 : 1, wb = b === held ? 0 : a === held ? 2 : 1;
        A.x += dx * k * wa; A.y += dy * k * wa; B.x -= dx * k * wb; B.y -= dy * k * wb;
      }
      for (const k in p) {
        const q = p[k];
        if (q.y > -4) { q.y = -4; if (loose) q.px += (q.x - q.px) * .3; }
        q.y = Math.max(roof, q.y); q.x = Math.max(-wall, Math.min(wall, q.x));
      }
    }
    // rules, as in app/engine.py
    const handsUp = p.lw.y < p.ls.y + 10 || p.rw.y < p.rs.y + 10;
    const xs = Object.values(p).map(q => q.x), ys = Object.values(p).map(q => q.y);
    const x1 = Math.min(...xs) - 14, x2 = Math.max(...xs) + 14, y1 = Math.min(...ys) - 22, y2 = Math.max(...ys) + 8;
    const ratio = (x2 - x1) / (y2 - y1), wide = ratio > 1.1, low = p.nose.y > (p.lh.y + p.rh.y) / 2, down = wide || low;
    downFor = down ? downFor + dt : 0;
    const fainted = downFor >= 3, color = fainted ? '#ff3d2e' : down || handsUp ? '#ffcc00' : '#5ce1ff';

    g.save(); g.translate(ox, oy); g.scale(scale, scale);
    g.strokeStyle = '#3a4a7c'; g.lineWidth = 3; g.beginPath(); g.moveTo(-w, 0); g.lineTo(w, 0); g.stroke();
    g.lineCap = 'round'; g.strokeStyle = '#eef1f8'; g.lineWidth = 13; g.beginPath();
    for (const [a, b] of bones) { g.moveTo(p[a].x, p[a].y); g.lineTo(p[b].x, p[b].y); }
    g.stroke();
    g.fillStyle = '#eef1f8'; g.beginPath(); g.arc(p.nose.x, p.nose.y, 20, 0, 7); g.fill();
    for (const k in p) { g.fillStyle = k === held ? '#ffcc00' : color; g.beginPath(); g.arc(p[k].x, p[k].y, k === held ? 11 : 7, 0, 7); g.fill(); }
    g.strokeStyle = color; g.lineWidth = 3; g.strokeRect(x1, y1, x2 - x1, y2 - y1);
    g.restore();

    $('r-hands').classList.toggle('on', handsUp); $('r-wide').classList.toggle('on', wide); $('r-nose').classList.toggle('on', low);
    $('ratio').textContent = ratio.toFixed(2);
    const v = $('verdict'), text = fainted ? 'CRITICAL: FAINTED' : down ? `Down: ${downFor | 0}s` : handsUp ? 'HANDS UP' : 'Standing';
    if (v.textContent !== text) v.textContent = text;
    v.className = 'verdict' + (fainted ? ' bad' : down || handsUp ? ' warn' : '');
    $('downbar').style.width = Math.min(100, downFor / 3 * 100) + '%';
  });

  const settle = () => { for (const k in p) target[k] = [p[k].x, p[k].y]; };
  canvas.onpointerdown = e => {
    mouse = at(e);
    let best = 38;
    for (const k in p) { const d = Math.hypot(p[k].x * scale + ox - mouse[0], p[k].y * scale + oy - mouse[1]); if (d < best) { best = d; held = k; } }
    if (held) canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = e => { mouse = at(e); };
  canvas.onpointerup = canvas.onpointercancel = () => { if (held && !loose) settle(); held = null; };
  document.querySelectorAll('[data-pose]').forEach(b => b.onclick = () => {
    const name = b.dataset.pose;
    if (name === 'fall') { loose = true; p.nose.px -= 9; p.neck.px -= 7; p.ls.px -= 5; p.rs.px -= 5; }
    else { loose = false; target = structuredClone(poses[name]); }
  });
}

// ---------- zone test ----------
{
  const canvas = $('geo');
  // positions as fractions of the canvas
  const zone = [[.36, .34], [.7, .27], [.62, .55], [.82, .83], [.3, .88]];
  const foot = [.17, .66];
  let held = null, W = 1, H = 1, t = 0, wasInside = false, burst = 9;
  const at = stage(canvas, (g, w, h, dt) => {
    W = w; H = h; t += dt; burst += dt; grid(g, w, h);
    const pts = zone.map(([x, y]) => [x * w, y * h]), fx = foot[0] * w, fy = foot[1] * h;
    const hits = [];
    pts.forEach(([ax, ay], i) => {
      const [bx, by] = pts[(i + 1) % pts.length];
      if ((ay > fy) !== (by > fy)) { const x = (bx - ax) * (fy - ay) / (by - ay) + ax; if (x > fx) hits.push(x); }
    });
    const inside = hits.length % 2 === 1, color = inside ? '#ff3d2e' : '#ffcc00';
    if (inside && !wasInside) burst = 0;
    wasInside = inside;
    g.beginPath(); pts.forEach(q => g.lineTo(...q)); g.closePath();
    g.fillStyle = inside ? 'rgba(255,61,46,.2)' : 'rgba(255,204,0,.1)'; g.fill();
    g.setLineDash([16, 10]); g.lineDashOffset = still ? 0 : -t * 30; g.strokeStyle = color; g.lineWidth = 5; g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#5ce1ff'; g.lineWidth = 2; g.setLineDash([6, 6]); g.lineDashOffset = still ? 0 : -t * 60; g.beginPath(); g.moveTo(fx, fy); g.lineTo(w, fy); g.stroke(); g.setLineDash([]);
    hits.sort((a, b) => a - b).forEach((x, i) => {
      g.fillStyle = '#5ce1ff'; g.beginPath(); g.arc(x, fy, 11 + (still ? 0 : Math.sin(t * 5 + i) * 2), 0, 7); g.fill();
      g.fillStyle = '#061022'; g.font = '600 13px Body, sans-serif'; g.textAlign = 'center'; g.fillText(i + 1, x, fy + 4.5);
    });
    if (burst < .8) { g.strokeStyle = `rgba(255,61,46,${1 - burst / .8})`; g.lineWidth = 4; g.beginPath(); g.arc(fx, fy, burst * 110, 0, 7); g.stroke(); }
    // person standing on the anchor point
    g.strokeStyle = '#eef1f8'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath();
    g.moveTo(fx - 13, fy); g.lineTo(fx, fy - 34); g.lineTo(fx + 13, fy); g.moveTo(fx, fy - 34); g.lineTo(fx, fy - 68); g.moveTo(fx - 18, fy - 40); g.lineTo(fx, fy - 62); g.lineTo(fx + 18, fy - 40); g.stroke();
    g.fillStyle = '#eef1f8'; g.beginPath(); g.arc(fx, fy - 83, 11, 0, 7); g.fill();
    g.strokeStyle = color; g.lineWidth = 2; g.strokeRect(fx - 28, fy - 100, 56, 100);
    g.fillStyle = color; g.beginPath(); g.arc(fx, fy, 7, 0, 7); g.fill();
    for (const [x, y] of pts) { g.fillStyle = color; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.fillStyle = '#080e20'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    const v = $('geoverdict'), text = `${hits.length} crossing${hits.length === 1 ? '' : 's'}: ${inside ? 'inside the zone' : 'outside'}`;
    if (v.textContent !== text) v.textContent = text;
    v.className = 'verdict' + (inside ? ' bad' : '');
  });
  const move = e => {
    const [x, y] = at(e), nx = Math.max(.02, Math.min(.98, x / W)), ny = Math.max(.04, Math.min(.97, y / H));
    held[0] = nx; held[1] = ny;
  };
  canvas.onpointerdown = e => {
    const [x, y] = at(e);
    const near = zone.find(([a, b]) => Math.hypot(a * W - x, b * H - y) < 24);
    held = near || foot; canvas.setPointerCapture(e.pointerId); move(e);
  };
  canvas.onpointermove = e => { if (held) move(e); };
  canvas.onpointerup = canvas.onpointercancel = () => { held = null; };
}
