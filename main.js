import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ============ ตั้งค่า: วาง Web App URL จาก Google Apps Script ตรงนี้ ============
   ถ้าเว้นว่างไว้ เกมจะรันเป็น "โหมดทดลอง" เก็บข้อมูลในเครื่องเท่านั้น */
const API_URL = 'https://script.google.com/macros/s/AKfycbyxD0oUqAQ--2RkMsK-qnU5tEAGqgKUNdbdwPsqDDDt_mpeqj2TBWmgAkavzMw4nwg/exec';

const $ = s => document.querySelector(s);
const TYPES = { ball: 'ลูกบอล', star: 'ดาว', heart: 'หัวใจ', hat: 'หมวกซานต้า', sock: 'ถุงเท้า', photo: 'รูปของฉัน' };
const COLORS = ['#d7263d', '#f4b942', '#2ec4b6', '#3a86ff', '#c77dff', '#f2e8d8'];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- ชั้นข้อมูล: Google Sheet หรือ localStorage (โหมดทดลอง) ---------- */
const store = API_URL ? {
  list: async () => (await (await fetch(API_URL + '?action=list')).json()).items || [],
  open: async id => (await fetch(API_URL + '?action=open&id=' + encodeURIComponent(id))).json(),
  add: async d => (await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) })).json()
} : (() => {
  const k = 'xmas-bfca-demo', get = () => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
  return {
    list: async () => get().map(a => ({ ...a, message: undefined, img: a.type === 'photo' ? a.img : '' })),
    open: async id => ({ ok: true, ...get().find(a => a.id === id) }),
    add: async d => { const a = get(); d.id = 'd' + Date.now(); a.push(d); try { localStorage.setItem(k, JSON.stringify(a)); } catch {} return { ok: true, id: d.id }; }
  };
})();
if (!API_URL) $('#demo').hidden = false;

/* ---------- ฉาก ---------- */
const cv = $('#c');
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2));
const S = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(38, 1, .1,60);
S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture;
S.add(new THREE.AmbientLight(0xffe9c8, .45));
const key = new THREE.DirectionalLight(0xfff0d8, 1.1); key.position.set(2, 4, 5); S.add(key);

const tex = await new THREE.TextureLoader().loadAsync('assets/tree.png');
tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
const TH = 5.2, TW = TH * tex.image.width / tex.image.height, HOME = new THREE.Vector3(0, .2, 0);
const FLOOR = HOME.y - TH / 2 + .15;
const tree = new THREE.Group(); tree.position.copy(HOME); S.add(tree);
const plane = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .03, color: 0xe6e6e6 }));
tree.add(plane);

function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
const glow = glowTex();
const glowSprite = (col, size, op = 1) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op }));
  s.scale.set(size, size, 1); return s;
};
const halo = glowSprite(0xffc46b, 7.5, .22); halo.position.set(0, .3, -.4); S.add(halo);
const floorGlow = glowSprite(0xffb55a, 6, .35); floorGlow.scale.set(6.5, 1.1, 1); floorGlow.position.set(0, FLOOR - .05, .2); S.add(floorGlow);

/* ไฟประดับ 3 มิติ (ด้านหลังต้นไม้) */
const bulbs = [], LIGHT = [0xffd27a, 0xff6f91, 0x7be0d0, 0x8ab6ff, 0xffffff];
const bulbG = new THREE.SphereGeometry(.045, 12, 8);
function garland(pts, n) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  S.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 80, .01, 5), new THREE.MeshBasicMaterial({ color: 0x24362f })));
  for (let i = 0; i <= n; i++) {
    const p = curve.getPoint(i / n), col = LIGHT[i % LIGHT.length];
    const b = new THREE.Mesh(bulbG, new THREE.MeshBasicMaterial({ color: col }));
    b.position.copy(p); b.position.y -= .05;
    const s = glowSprite(col, .55, .9); s.position.copy(b.position);
    S.add(b, s); bulbs.push({ s, ph: Math.random() * 6.28 });
  }
}
garland([[-3.8, 3.1, -1], [-2, 2.2, -.6], [0, 2.9, -.9], [2, 2.2, -.6], [3.8, 3.1, -1]], 30);
garland([[-3.6, 2.9, -1.2], [-3.9, .9, -1.2], [-3.5, -1.4, -1.1]], 14);
garland([[3.6, 2.9, -1.2], [3.9, .9, -1.2], [3.5, -1.4, -1.1]], 14);
garland([[-3.8, 1.1, -1.5], [-1.5, .4, -1.2], [1.5, .4, -1.2], [3.8, 1.1, -1.5]], 24);

/* หิมะ */
const N = 220, sp = new Float32Array(N * 3);
for (let i = 0; i < N; i++) { sp[i * 3] = (Math.random() - .5) * 11; sp[i * 3 + 1] = (Math.random() - .5) * 8; sp[i * 3 + 2] = Math.random() * 4 - 2.5; }
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
S.add(new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: .05, color: 0xffffff, transparent: true, opacity: .75, depthWrite: false })));

/* ---------- ของขวัญ (ลากย้ายได้) ---------- */
const mat = (c, r = .3, m = .5) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMapIntensity: .9 });
const gifts = [];
function gift(c1, c2, w, h, d, x) {
  const g = new THREE.Group(), rb = mat(c2, .35, .4);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c1, .5, .1)),
    new THREE.Mesh(new THREE.BoxGeometry(w + .02, h + .02, d * .16), rb),
    new THREE.Mesh(new THREE.BoxGeometry(w * .16, h + .02, d + .02), rb));
  for (const s of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(.09, .03, 8, 16), rb);
    t.position.set(s * .09, h / 2 + .06, 0); t.rotation.z = s * .5; g.add(t);
  }
  g.userData = { gift: true, h, vy: 0, held: false };
  g.position.set(x, FLOOR + h / 2, .7); gifts.push(g); S.add(g);
}
gift(0xb3243a, 0xe9b95b, .7, .55, .6, -1.5); gift(0x1f6f5c, 0xf2e8d8, .55, .75, .5, -.7);
gift(0x2e4a9e, 0xe9b95b, .8, .4, .6, 1.2); gift(0x8a4fbf, 0xf2e8d8, .5, .5, .5, 1.9);

/* ---------- ของประดับ 3 มิติ ---------- */
const WHITE = 0xf2e8d8, GOLD = 0xe9b95b;
const extrude = (s, c, d, center = true) => {
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2 });
  if (center) g.center(); return new THREE.Mesh(g, mat(c, .3, .55));
};
function starS() { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .08 : .2, a = i * Math.PI / 5 + Math.PI / 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return s; }
function heartS() { const s = new THREE.Shape(); s.moveTo(0, -.17); s.bezierCurveTo(-.05, -.1, -.2, -.03, -.2, .06); s.bezierCurveTo(-.2, .15, -.1, .18, 0, .1); s.bezierCurveTo(.1, .18, .2, .15, .2, .06); s.bezierCurveTo(.2, -.03, .05, -.1, 0, -.17); return s; }
function sockS() { const s = new THREE.Shape(); [[-.07, .2], [.07, .2], [.07, -.02], [.2, -.08], [.2, -.18], [0, -.18], [-.07, -.05]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); return s; }

function makeOrn(o) {
  const g = new THREE.Group(), c = o.color || '#d7263d'; let m;
  if (o.type === 'star') m = extrude(starS(), c, .05);
  else if (o.type === 'heart') m = extrude(heartS(), c, .06);
  else if (o.type === 'sock') {
    m = new THREE.Group(); const cuff = new THREE.Mesh(new THREE.BoxGeometry(.18, .06, .09), mat(WHITE, .7, 0)); cuff.position.y = .2;
    m.add(extrude(sockS(), c, .07, false), cuff); m.children[0].position.z = -.035;
  } else if (o.type === 'hat') {
    m = new THREE.Group(); const w = mat(WHITE, .8, 0);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.14, .32, 24), mat(c, .5, .1)); cone.position.y = .05;
    const brim = new THREE.Mesh(new THREE.TorusGeometry(.14, .04, 12, 24), w); brim.rotation.x = Math.PI / 2; brim.position.y = -.11;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(.045, 12, 12), w); pom.position.y = .22; m.add(cone, brim, pom);
  } else if (o.type === 'photo') {
    m = new THREE.Group(); const t = new THREE.TextureLoader().load(o.img); t.colorSpace = THREE.SRGBColorSpace;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.16, .025, 12, 32), mat(GOLD, .25, .9));
    const face = new THREE.Mesh(new THREE.CircleGeometry(.158, 32), new THREE.MeshBasicMaterial({ map: t })); face.position.z = .012;
    const back = new THREE.Mesh(new THREE.CircleGeometry(.158, 32), mat(GOLD, .3, .8)); back.rotation.y = Math.PI; back.position.z = -.012;
    m.add(ring, face, back);
  } else {
    m = new THREE.Group(); const cap = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .05, 12), mat(GOLD, .25, .9)); cap.position.y = .17;
    m.add(new THREE.Mesh(new THREE.SphereGeometry(.16, 32, 24), mat(c, .16, .8)), cap);
  }
  const hit = new THREE.Mesh(new THREE.SphereGeometry(.24), new THREE.MeshBasicMaterial({ visible: false }));
  g.add(m, hit);
  g.userData = { id: o.id, data: o, ph: Math.random() * 6.28 };
  g.position.set((o.x - .5) * TW, (.5 - o.y) * TH, .14);
  return g;
}

const orns = new Map();
const setCount = () => $('#count').textContent = orns.size ? `แขวนแล้ว ${orns.size} ชิ้น · แตะของประดับเพื่ออ่านคำอวยพร` : 'ยังไม่มีใครแขวนของ เป็นคนแรกเลย';
function addOrn(o) { if (orns.has(o.id)) return; const g = makeOrn(o); tree.add(g); orns.set(o.id, g); setCount(); }

/* ---------- ควบคุม ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const pick = (e, objs) => { const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, cam); return ray.intersectObjects(objs, true); };
const owner = (o, k) => { while (o && !(o.userData && o.userData[k])) o = o.parent; return o; };
const planeAt = (e, z) => { pick(e, []); const p = new THREE.Vector3(); ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -z), p); return p; };

let down = null, mode = 'view', ghost = null, placed = null;
const target = HOME.clone(), look = { x: 0, y: 0 }, vel = { x: 0 };

cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, moved: false, kind: null };
  if (mode === 'place') { down.kind = 'place'; return; }
  let h = pick(e, [...orns.values()]);
  if (h.length) { down.kind = 'orn'; down.obj = owner(h[0].object, 'id'); return; }
  h = pick(e, gifts);
  if (h.length) { down.kind = 'gift'; down.obj = owner(h[0].object, 'gift'); return; }
  if (pick(e, [plane]).length) { down.kind = 'tree'; down.p0 = planeAt(e, 0); down.t0 = target.clone(); }
});
cv.addEventListener('pointermove', e => {
  look.x = (e.clientX / innerWidth - .5) * 2; look.y = (e.clientY / innerHeight - .5) * 2;
  if (!down) return;
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) down.moved = true;
  if (!down.moved) return;
  if (down.kind === 'gift') {
    const p = planeAt(e, .7), o = down.obj;
    o.userData.held = true; o.userData.vy = 0; o.position.x = clamp(p.x, -3.2, 3.2); o.position.y = Math.max(FLOOR + o.userData.h / 2, p.y);
  } else if (down.kind === 'tree') {
    const p = planeAt(e, 0); target.x = clamp(down.t0.x + p.x - down.p0.x, -2, 2); target.y = clamp(down.t0.y + p.y - down.p0.y, -1, 1);
  }
});
const end = e => {
  if (!down) return;
  if (down.kind === 'gift') down.obj.userData.held = false;
  if (!down.moved) {
    if (down.kind === 'orn') openCard(down.obj.userData.id);
    if (down.kind === 'place') placeAt(e);
  }
  down = null;
};
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);

/* ---------- แขวนของใหม่ ---------- */
const draft = { type: 'ball', color: COLORS[0], img: '' };
const chips = $('#types'), sw = $('#colors');
Object.entries(TYPES).forEach(([k, v]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = v; b.dataset.k = k; chips.append(b); });
COLORS.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.dataset.k = c; b.setAttribute('aria-label', 'สี ' + c); sw.append(b); });
function syncForm() {
  chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === draft.type));
  sw.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === draft.color));
  $('#colorset').hidden = draft.type === 'photo'; $('#photoset').hidden = draft.type !== 'photo';
}
chips.onclick = e => { const b = e.target.closest('button'); if (b) { draft.type = b.dataset.k; syncForm(); } };
sw.onclick = e => { const b = e.target.closest('button'); if (b) { draft.color = b.dataset.k; syncForm(); } };
syncForm();

async function shrink(file) {
  const b = await createImageBitmap(file), s = 160, c = document.createElement('canvas'); c.width = c.height = s;
  const m = Math.min(b.width, b.height); c.getContext('2d').drawImage(b, (b.width - m) / 2, (b.height - m) / 2, m, m, 0, 0, s, s);
  let q = .8, u; do { u = c.toDataURL('image/jpeg', q); q -= .1; } while (u.length > 40000 && q > .2); return u;
}
let tt; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2600); }

$('#add').onclick = () => $('#compose').showModal();
$('#fcancel').onclick = () => $('#compose').close();
$('#f').onsubmit = async e => {
  e.preventDefault();
  if (draft.type === 'photo') {
    const f = $('#file').files[0]; if (!f) return toast('เลือกรูปก่อนนะ');
    try { draft.img = await shrink(f); } catch { return toast('อ่านรูปนี้ไม่ได้ ลองรูปอื่น'); }
  } else draft.img = '';
  $('#compose').close(); mode = 'place'; placed = null;
  $('#placebar').hidden = false; $('#dock').hidden = true; $('#pok').disabled = true;
};
function placeAt(e) {
  const h = pick(e, [plane]); if (!h.length) return;
  placed = { x: clamp(h[0].uv.x, .05, .95), y: clamp(1 - h[0].uv.y, .04, .96) };
  if (ghost) tree.remove(ghost);
  ghost = makeOrn({ id: 'ghost', type: draft.type, color: draft.color, img: draft.img, ...placed }); tree.add(ghost);
  $('#pok').disabled = false;
}
function endPlace() { mode = 'view'; if (ghost) tree.remove(ghost); ghost = null; $('#placebar').hidden = true; $('#dock').hidden = false; }
$('#pcancel').onclick = endPlace;
$('#pok').onclick = async () => {
  if (!placed) return; $('#pok').disabled = true;
  const body = { name: $('#name').value.trim(), type: draft.type, color: draft.color, x: placed.x, y: placed.y, message: $('#message').value.trim(), img: draft.img };
  try {
    const r = await store.add(body); if (!r.ok) throw new Error(r.error);
    addOrn({ id: r.id, name: body.name, type: body.type, color: body.color, x: body.x, y: body.y, img: body.img });
    endPlace(); $('#f').reset(); toast('แขวนเรียบร้อย ขอให้เป็นคริสต์มาสที่ดี');
  } catch { $('#pok').disabled = false; toast('ส่งไม่สำเร็จ ลองกดแขวนเลยอีกครั้ง'); }
};

/* ---------- การ์ดคำอวยพร (ข้อความจริงถูกโหลดเมื่อกดเปิดเท่านั้น) ---------- */
function openCard(id) {
  const o = orns.get(id).userData.data, img = $('#cimg'), btn = $('#reveal'), msg = $('#cmsg');
  $('#cname').textContent = 'จาก ' + (o.name || 'ไม่ระบุชื่อ');
  img.hidden = !o.img; if (o.img) img.src = o.img;
  btn.hidden = false; btn.disabled = false; btn.textContent = 'เปิดอ่านคำอวยพร'; msg.hidden = true;
  btn.onclick = async () => {
    btn.disabled = true; btn.textContent = 'กำลังเปิด…';
    try { const r = await store.open(id); if (!r.ok) throw 0; msg.textContent = r.message; msg.hidden = false; btn.hidden = true; }
    catch { btn.disabled = false; btn.textContent = 'เปิดไม่ได้ แตะเพื่อลองอีกครั้ง'; }
  };
  $('#card').showModal();
}
$('#cclose').onclick = () => $('#card').close();
$('#reset').onclick = () => { target.copy(HOME); gifts.forEach((g, i) => { g.userData.held = false; g.position.x = [-1.5, -.7, 1.2, 1.9][i]; g.position.y = FLOOR + 1 + i * .3; }); };

/* ---------- วนลูป ---------- */
function fit() {
  const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h;
  const t = Math.tan(cam.fov * Math.PI / 360), d = Math.max(TH * 1.3 / 2 / t, TW * 1.35 / cam.aspect / 2 / t);
  cam.position.set(0, .35, d); cam.lookAt(0, .35, 0); cam.updateProjectionMatrix();
}
addEventListener('resize', fit); fit();

let last = performance.now();
R.setAnimationLoop(now => {
  const dt = Math.min((now - last) / 1000, .05), t = now / 1000; last = now;
  const px = tree.position.x; tree.position.x += (target.x - px) * Math.min(1, dt * 8); tree.position.y += (target.y - tree.position.y) * Math.min(1, dt * 8);
  vel.x += (((tree.position.x - px) / Math.max(dt, .001)) - vel.x) * .2;
  const sway = calm ? 0 : Math.sin(t * .8) * .012;
  tree.rotation.z += ((-vel.x * .05 + sway) - tree.rotation.z) * .12;
  tree.rotation.y += (look.x * (calm ? 0 : .16) - tree.rotation.y) * .06;
  tree.rotation.x += (look.y * (calm ? 0 : .05) - tree.rotation.x) * .06;
  for (const g of orns.values()) { g.rotation.z = calm ? 0 : Math.sin(t * 1.3 + g.userData.ph) * .07; g.rotation.y = calm ? 0 : Math.sin(t * .9 + g.userData.ph) * .25; }
  if (ghost) ghost.scale.setScalar(1 + Math.sin(t * 6) * .08);
  for (const g of gifts) { const u = g.userData; if (!u.held && g.position.y > FLOOR + u.h / 2) { u.vy -= 9 * dt; g.position.y += u.vy * dt; if (g.position.y < FLOOR + u.h / 2) { g.position.y = FLOOR + u.h / 2; u.vy = Math.abs(u.vy) > .8 ? -u.vy * .25 : 0; } } }
  bulbs.forEach(b => b.s.material.opacity = calm ? .8 : .55 + .4 * Math.sin(t * 2 + b.ph));
  if (!calm) { const a = snowGeo.attributes.position; for (let i = 0; i < N; i++) { let y = a.getY(i) - dt * .3; if (y < -4) y = 4; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(t + i) * .0015); } a.needsUpdate = true; }
  R.render(S, cam);
});

/* ---------- โหลดและซิงก์ข้อมูล ---------- */
async function sync() { try { (await store.list()).forEach(addOrn); } catch { /* ออฟไลน์ชั่วคราว */ } setCount(); }
sync(); setInterval(() => { if (!document.hidden && mode === 'view') sync(); }, 25000);
