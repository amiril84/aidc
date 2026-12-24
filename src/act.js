/* Chapter I: the small films. One film ("act") = one sentence on the card = one thing that happens in the picture.
   An act is a pure function of k (0 to 1), so it can be played, repeated or shown finished (reduced motion).
   ACT.name = { cam, vis: parts of the building that stay, props: things that only these films use, ms, at(k, t), lab: labels, flow, loop, racks(id), shell }.
   Everything drawn here is a teaching picture: shapes and places are assumed. Measures in mm, the same axes as hall.js. */
import * as THREE from "three";
import { Builder, M, def } from "./engine.js";
import { view, V3, S2, setLabels, flow, el, btn, narrow } from "./ui.js";

export const R = { on: false, cur: null, root: null, api: null, person: null, rackG: null, t0: null, end: null };
export const ACT = {}, DEF = {}, PR = {}, AT = {}, CAMS = {};
export const range = (n) => [...Array(n).keys()], cl = (x) => Math.min(1, Math.max(0, x)), seg = (k, a, b) => cl((k - a) / (b - a)), ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2), mix = (a, b, k) => a + (b - a) * k;
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || window.__reduced;
export const attach = (o) => Object.assign(R, o);

/* ------------------------------ building blocks ------------------------------ */
export function materials() {
  if (M.rOr) return; const d = (n, c, o = {}) => def(n, { color: c, roughness: 0.6, metalness: 0, ...o });
  d("rOr", 0xf08a24); d("rBl", 0x2f7fd6); d("rGr", 0x2f9a57); d("rRe", 0xc9352b); d("rYe", 0xf2c230); d("rIns", 0x3a4247, { roughness: 0.95 }); d("rWood", 0xd9b27a, { roughness: 0.9 }); d("rSteel", 0xaab3b8, { roughness: 0.4, metalness: 0.4 }); d("rPale", 0xe4e8ea); d("rInk", 0x22303a); d("rPur", 0x7b3fc4); d("rOg", 0xe07b10);
  d("rDust", 0xb99f72, { transparent: true, opacity: 0.62, depthWrite: false }); d("rWet", 0x5fa8e6, { transparent: true, opacity: 0.6, depthWrite: false }); d("rGlow", 0x6fd08c, { transparent: true, opacity: 0.5, depthWrite: false }); d("rBad", 0xe0493a, { transparent: true, opacity: 0.4, depthWrite: false }); d("rGlass", 0xcfe6f2, { transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
}
export const mesh = (b, g) => { const q = b.geos(); for (const m in q) { const e = new THREE.Mesh(q[m], M[m].s); e.userData.pick = false; g.add(e); } return g; };
export const mk = (up, f) => { const b = new Builder(), g = new THREE.Group(); f(b); mesh(b, g); up?.add(g); return g; };
/* a person with a helmet: orange = builder, blue = tester, green = rack team */
export const man = (up, c = "rOr", x = 0, z = 0, ry = 0) => { const g = mk(up, (b) => { R.person(b, 0, 0); const s = new THREE.SphereGeometry(140, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); s.translate(0, 1665, 0); b.add(c, s); b.cyl(c, [0, 1655, 0], [0, 1672, 0], 172, 172, 18); b.cyl(c, [0, 960, 0], [0, 1330, 0], 186, 213, 16); }); g.position.set(x, 0, z); g.rotation.y = ry; return g; };
export const walk = (g, t, on = 1) => (g.position.y = on ? Math.abs(Math.sin(t * 9)) * 28 : 0);
/* a picture that always faces the reader */
export function spr(g, w, h, ww, draw, at = [0, 0, 0]) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true, toneMapped: false })); s.scale.set(ww, (ww * h) / w, 1); s.userData.w = [ww, (ww * h) / w]; s.renderOrder = 9; s.position.set(...at); g.add(s); s.paint = (...a) => { const key = a.map((q) => (typeof q === "number" ? q.toFixed(3) : q)).join(); if (key === s.key) return; s.key = key; x.clearRect(0, 0, w, h); x.save(); draw(x, w, h, ...a); x.restore(); tex.needsUpdate = true; }; s.paint(0); return s;
}
export const font = (x, px, w = 700) => (x.font = `${w} ${px}px Inter, Arial, sans-serif`);
export const plate = (x, w, h, r = 26, line = "#c9d2d6") => { x.fillStyle = "rgba(255,255,255,.97)"; x.strokeStyle = line; x.lineWidth = 5; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, r); x.fill(); x.stroke(); };
const badge = (ok) => (x, w, h) => { x.fillStyle = ok ? "#1f8a45" : "#c9352b"; x.strokeStyle = "#fff"; x.lineWidth = 12; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fill(); x.stroke(); x.lineWidth = 15; x.lineCap = x.lineJoin = "round"; x.beginPath(); if (ok) x.moveTo(38, 66), x.lineTo(57, 85), x.lineTo(91, 46); else x.moveTo(43, 43), x.lineTo(85, 85), x.moveTo(85, 43), x.lineTo(43, 85); x.stroke(); };
export const tick = (g, at, s = 700) => spr(g, 128, 128, s, badge(1), at), cross = (g, at, s = 700) => spr(g, 128, 128, s, badge(0), at);
/* grows from nothing */
export const pop = (o, k) => { o.visible = k > 0.001; const e = k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2), v = Math.max(0.001, e); o.userData.w ? o.scale.set(o.userData.w[0] * v, o.userData.w[1] * v, 1) : o.scale.setScalar(v); };
export const line = (pts) => { const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(...pts[i].map((v, n) => v - pts[i - 1][n]))); return { pts, d, len: d.at(-1) }; };
export const on = (l, k) => { const a = cl(k) * l.len; let i = 1; while (i < l.d.length - 1 && l.d[i] < a) i++; const u = (a - l.d[i - 1]) / Math.max(1, l.d[i] - l.d[i - 1]), p = l.pts[i - 1], q = l.pts[i]; return { p: p.map((v, n) => mix(v, q[n], u)), ry: Math.atan2(q[0] - p[0], q[2] - p[2]) }; };
export const go = (g, l, k, turn = 1) => { const q = on(l, k); g.position.set(...q.p); if (turn) g.rotation.y = q.ry; };
/* many small things with one shape */
export const bits = (g, n, geo, mat) => { const im = new THREE.InstancedMesh(geo, mat, n), d = new THREE.Object3D(), c = new THREE.Color(); im.frustumCulled = false; im.userData.pick = false; g.add(im); im.put = (i, x, y, z, s = 1, ry = 0) => { d.position.set(x, y, z); d.rotation.set(0, ry, 0); Array.isArray(s) ? d.scale.set(...s.map((v) => Math.max(v, 0.0001))) : d.scale.setScalar(Math.max(s, 0.0001)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.instanceMatrix.needsUpdate = true; }; im.tint = (i, h) => { im.setColorAt(i, c.set(h)); im.instanceColor.needsUpdate = true; }; for (const i of range(n)) im.put(i, 0, -9e4, 0, 0); return im; };
export const flat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, toneMapped: false });
export const solid = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
/* real racks, as many as needed */
export const racks = (g, n) => { const l = R.rackG.map(([geo], i) => { const im = new THREE.InstancedMesh(geo, M[["hkF", "hkB", "hkS", "hkI", "hkT"][i]].s, n); im.frustumCulled = false; im.userData.pick = false; g.add(im); return im; }), d = new THREE.Object3D(); return { put(i, x, y, z, s = 1, ry = 0) { d.position.set(x, y, z); d.rotation.set(0, ry, 0); d.scale.set(s > 0 ? 1 : 0.0001, Math.max(s, 0.0001), s > 0 ? 1 : 0.0001); d.updateMatrix(); for (const im of l) { im.setMatrixAt(i, d.matrix); im.instanceMatrix.needsUpdate = true; } }, show(v) { for (const im of l) im.visible = v; } }; };
/* a load bank: a heater in the size of a rack */
export const heaterGeo = (b) => { b.box("rOr", -330, 330, 90, 2100, -480, 480); b.box("rInk", -290, 290, 1500, 1980, 480, 492); for (let y = 260; y < 1400; y += 120) b.box("rInk", -290, 290, y, y + 60, 480, 490); for (const x of [-260, 260]) for (const z of [-380, 380]) b.cyl("rInk", [x, 0, z], [x, 90, z], 60, 60, 10); };
export const prop = (n) => { if (!PR[n]) { const g = new THREE.Group(); R.root.add(g); PR[n] = DEF[n](g) || {}; PR[n].g = g; } return PR[n]; };
export const P = (n) => PR[n];

/* ------------------------------ playing ------------------------------ */
function frame(t) {
  const a = R.cur; if (!R.on || !a) return false; if (R.hold != null) return false; R.t0 ??= t + R.wait; const s = (t - R.t0) / 1000, k = still() ? 1 : cl((s * 1000) / (a.ms || 3000)); if (s < 0 && !still()) return true;
  a.at?.(k, Math.max(0, s)); if (k >= 1 && !R.done) { R.done = true; if (a.lab2) setLabels(lab(a.lab2), 24); const f = R.end; R.end = null; f?.(); }
  return k < 1 || (!!a.loop && !still());
}
const lab = (l) => l.map(([id, t, c]) => [id, t, c || "co"]);
export const labels = (n) => lab(ACT[n].lab || []);
export const camOf = (n) => ACT[n].cam;
export function run(n, { end, cam = true } = {}) {
  const a = ACT[n]; if (!a) throw new Error("no act " + n); if (!R.tick) { R.tick = 1; view.onFrame.push(frame); } materials(); const same = R.on && R.cur?.cam === a.cam && !view.camAnim;
  R.on = true; R.cur = a; R.name = n; R.done = false; R.t0 = null; R.hold = null; R.end = end; R.wait = same ? 150 : 1150; for (const q of a.props || []) prop(q); for (const q in PR) PR[q].g.visible = !!a.props?.includes(q);
  R.api.room(CAMS[a.cam]?.[0][4] > 200000); R.api.only(a.vis || [], a.racks); soft(a); if (a.fade) R.api.fade(a.fade); R.hook?.(a); a.own ? R.api.free() : R.api.shell(a.shell ?? 1); view.stop(R.fl); flow(null); clearTimeout(S2.ft); setLabels(labels(n), 24); if (a.fade) a.at?.(0.5, 0); if (cam && !same) R.api.look(a.cam, !!a.lab?.length, 1300); if (a.flow) S2.ft = setTimeout(() => R.on && R.cur === a && flow(a.flow), still() ? 0 : same ? 100 : 1100);
  a.start?.(); a.at?.(still() ? 1 : 0, 0); view.shadowDirty = true; view.invalidate(3);
}
/* faded surroundings: paler than in the lessons, and the pictures that face the reader are drawn after them */
const soft = (a) => { const f = !!a?.fade; view.film = f; if (f) { R.gt ??= view.ghostTarget || 0.17; view.ghostTarget = 0.09; } else if (R.gt != null) { view.ghostTarget = R.gt; R.gt = null; } if (a) for (const q in PR) if (PR[q].g.visible) PR[q].g.traverse((o) => o.isSprite && o.layers.set(f ? 2 : 0)); };
export function off() { if (!R.on) return; soft(null); R.on = false; R.cur = null; R.end = null; clearTimeout(R.nx); for (const q in PR) PR[q].g.visible = false; view.invalidate(2); }
export const anchor = (id) => { const f = AT[id.replace(/@b$/, "")]; return !f ? null : typeof f === "function" ? f() : V3(...f); };
/* for tests: stop the clock and show one moment */
window.__act = { R, ACT, seek(n, k, t = k * 3) { run(n, { cam: true }); R.hold = 1; R.cur.at?.(k, t); if (k >= 1 && R.cur.lab2) setLabels(lab(R.cur.lab2), 24); view.invalidate(3); }, names: () => Object.keys(ACT) };

/* ------------------------------ the list on the card: one line per film ------------------------------ */
export function playlist(items, { auto = true, words } = {}) {
  const box = el("ol", { class: "films" }), seen = new Set(); let cur = -1;
  const draw = () => box.replaceChildren(...items.map((x, i) => el("li", {}, btn([el("i", { class: "fm" }, i === cur && !seen.has(i) ? "▶" : seen.has(i) ? "✓" : String(i + 1)), el("span", {}, x.t)], () => play(i, false), (i === cur ? "on" : "") + (seen.has(i) ? " ok" : ""), { "aria-pressed": String(i === cur) }))));
  const play = (i, chain = auto) => { cur = i; if (still()) seen.add(i); draw(); run(items[i].act, { end: () => { seen.add(i); draw(); if (chain && !still() && i + 1 < items.length) R.nx = setTimeout(() => box.isConnected && R.on && R.name === items[i].act && play(i + 1, true), items[i].hold || 1400); } }); };
  draw(); box.begin = () => { clearTimeout(R.nx); seen.clear(); play(0); }; return box;
}
