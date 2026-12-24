/* Part C: the SuperPOD. One set of objects with two positions each (Diagram and Real layout), one trace that works in both.
   Devices, links and routes come only from network.js. Measures in mm. */
import * as THREE from "three";
import { Builder, M, canvasTex, curveOf, parts } from "./engine.js";
import { ruY, srvRU, nvlRU, SRV_Z } from "./rack.js";
import { COL } from "./stage.js";
import { NETS, DEVICES, LINKS, EXAMPLES, route, parse, range, group, inStarter, rackOf, suOf, COUNT } from "./network.js";
import { ASM, defAsm, outlines, dashedBox } from "./water.js";
import { view, stage, rack, V3, B, S2, fly, setLabels, legend, nav, el, btn, TEXT, $, VIEWS } from "./ui.js";
import q3400 from "../assets/pod/q3400.jpg"; import sn5600 from "../assets/pod/sn5600.jpg";

const P = { on: false, built: false, mode: "diagram", size: "full", net: "ib", k: 0, show: null, trace: null, flows: [], off: new Set(), o: null, box: null, nums: [], assume: true, lab: null };
const R = {}; // built three.js things
const PITCH = 760, ZF = 366, TRAY = 2640, CX = -1590, SU2Z = -4000, reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches || window.__reduced;
const LANE = { ib: 330, sto: 210, inb: 210, oob: 90 };
const netCol = (n) => (n === "eth" ? NETS.sto.color : NETS[n].color);

/* ------------------------------ where everything stands ------------------------------ */
const slotX = (i) => CX + (i - 4.5) * PITCH;
export const REAL = {
  full: { racks: {}, N1: slotX(4), N2: slotX(5), M1: slotX(10) + 900, M2: slotX(11) + 900, S1: slotX(12) + 900 },
  starter: { racks: { "rack:1:1": -1.5 * PITCH, "rack:1:2": 0.5 * PITCH }, N: -0.5 * PITCH, S1: 1.5 * PITCH + 160 },
};
range(8).forEach((r) => { const x = slotX(r <= 4 ? r - 1 : r + 1); REAL.full.racks[`rack:1:${r}`] = x; REAL.full.racks[`rack:2:${r}`] = x; });
/* network racks: device -> [rack, rack unit of its lowest edge] */
const PLACE = { full: {}, starter: {} };
[["ibl:1:1:1", 30], ["ibl:1:1:2", 25], ["ibl:1:2:1", 20], ["ibl:1:2:2", 15], ["ecl:1:1", 39], ["ecl:1:2", 36]].forEach(([d, u]) => (PLACE.full[d] = ["N1", u]));
[["ibl:1:3:1", 30], ["ibl:1:3:2", 25], ["ibl:1:4:1", 20], ["ibl:1:4:2", 15], ["ecl:1:3", 39], ["ecl:1:4", 36]].forEach(([d, u]) => (PLACE.full[d] = ["N2", u]));
for (const d of Object.keys(PLACE.full)) PLACE.full[d.replace(":1:", ":2:")] = PLACE.full[d];
[["so:1", 47], ["so:2", 46], ["so:3", 45], ["so:4", 44], ["os:1", 41], ["os:2", 38], ["es:1", 35], ["es:2", 32], ["es:3", 29], ["es:4", 26], ["sl:1", 23], ["sl:2", 20], ["ml:1", 17], ["ml:2", 14], ["ufm:1", 12], ["ufm:2", 11], ["ms:1", 8], ["ms:2", 6], ["ms:3", 4], ["ms:4", 2]].forEach(([d, u]) => (PLACE.full[d] = ["M1", u]));
range(8).forEach((k) => (PLACE.full["ibs:" + k] = ["M2", 45 - k * 5]));
[["hps", 16], ["nfs", 7]].forEach(([d, u]) => { PLACE.full[d] = ["S1", u]; PLACE.starter[d] = ["S1", u]; });
[["so:3", 47], ["so:4", 46], ["os:1", 43], ["es:1", 40], ["ecl:1:1", 37], ["ecl:1:2", 34], ["sl:1", 31], ["ml:1", 28], ["ibs:1", 23], ["ibl:1:1:1", 18], ["ibl:1:2:1", 13], ["ufm:1", 11], ["ms:1", 8], ["ms:2", 5]].forEach(([d, u]) => (PLACE.starter[d] = ["N", u]));

/* size of each device type: rack units and look */
const DEV = { ibl: [4, "q"], ibs: [4, "q"], ecl: [2, "s"], es: [2, "s"], sl: [2, "s"], ml: [2, "s"], os: [2, "s"], so: [1, "n"], ufm: [1, "u"], ms: [2, "m"], hps: [20, "h"], nfs: [8, "h"] };
const ruH = (n) => n * 44.45 - 2;

/* diagram positions: id -> [x, y of the lower edge, scale]. One arrangement per network (SP p20, p23, p26) */
const DG = { ib: {}, eth: {}, oob: {} }, D = (net, id, x, y, s) => (DG[net][id] = [x, y, s]);
range(8).forEach((r) => { D("ib", `rack:1:${r}`, (r - 4.5) * 1000, 0, 0.62); D("eth", `rack:1:${r}`, -4500 + (r - 1) * 620, 0, 0.55); D("oob", `rack:1:${r}`, -4300 + (r - 1) * 740, 0, 0.6); });
range(4).forEach((rail) => [1, 2].forEach((g) => { const i = (rail - 1) * 2 + g; D("ib", `ibl:1:${rail}:${g}`, (i - 4.5) * 1000 + (g === 1 ? 40 : -40), 2350, 1.85); }));
range(8).forEach((k) => D("ib", "ibs:" + k, (k - 4.5) * 1000, 3950, 1.85));
D("ib", "rack:2:3", 5700, 0, 0.62); D("ib", "ibl:2:1:1", 5700, 2350, 1.85);
[[1, -4080], [2, -3100], [3, -1600], [4, -620]].forEach(([n, x]) => D("eth", `ecl:1:${n}`, x, 2150, 1.75)); [-2900, -1100, 700, 2500].forEach((x, i) => D("eth", `es:${i + 1}`, x, 3750, 1.9));
D("eth", "sl:1", 900, 2150, 1.75); D("eth", "sl:2", 1820, 2150, 1.75); D("eth", "ml:1", 3100, 2150, 1.75); D("eth", "ml:2", 4020, 2150, 1.75); D("eth", "hps", 1360, 0, 1.25);
range(4).forEach((k) => D("eth", "ms:" + k, 3060, 900 - (k - 1) * 230, 1.5)); D("eth", "nfs", 4180, 0, 1.25); D("eth", "cust", 4900, 1050, 0.8);
[[1, -2300], [2, -500]].forEach(([k, x]) => D("oob", "os:" + k, x, 3650, 1.9)); [[1, 2250], [2, 3150], [3, 4300], [4, 5200]].forEach(([k, x]) => D("oob", "so:" + k, x, 2250, 1.7));
D("oob", "coob", 4750, 3500, 1.2); D("oob", "hps", 2250, 0, 1.05); D("oob", "ms:1", 3200, 500, 1.4); D("oob", "nfs", 3200, 0, 0.85); D("oob", "ufm:1", 4750, 900, 1.7); D("oob", "ibs:1", 4750, 200, 1.4);
const dgNet = (n) => (n === "sto" || n === "inb" || n === "eth" ? "eth" : n === "oob" ? "oob" : "ib");
const DGBOX = { ib: [-4500, 4500, 0, 4400], eth: [-4900, 5300, 0, 4100], oob: [-4700, 5700, 0, 4100] };
const NVBOX = [-1500, 1500, 0, 2500];

/* position of a device in the current mode: { x, y, z, s } = lower edge, front face */
function realPos(id, size = P.size) {
  const p = parse(id), L = REAL[size];
  if (p.t === "rack") return { x: L.racks[id] ?? 0, y: 0, z: p.n[0] === 2 ? SU2Z : 0, s: 1, on: size === "full" || id in L.racks };
  if (p.t === "cust" || p.t === "coob") return { x: size === "full" ? REAL.full.S1 + 900 : REAL.starter.S1 + 820, y: p.t === "cust" ? 1500 : 2150, z: 0, s: 0.75, on: true };
  const q = PLACE[size][id]; if (!q) return { x: 0, y: 0, z: 0, s: 1, on: false };
  return { x: L[q[0]], y: ruY(q[1]), z: suOf(id) === 2 ? SU2Z : 0, s: 1, on: true };
}
function diagPos(id, net = P.net) { const q = DG[dgNet(net)][id]; return q ? { x: q[0], y: q[1], z: 0, s: q[2], on: true } : null; }
function posOf(id, mode = P.mode) {
  const p = parse(id);
  if (["srv", "nvl", "sn"].includes(p.t)) { const c = posOf(`rack:${p.n[0]}:${p.n[1]}`, mode); if (!c) return null; const ru = p.t === "srv" ? srvRU(p.n[2]) : p.t === "nvl" ? nvlRU(p.n[2]) : 48 - p.n[2]; return { x: c.x, y: c.y + ruY(ru) * c.s, z: c.z, s: c.s, on: c.on, h: 43 * c.s, w: 438 * c.s, inRack: c }; }
  const q = mode === "diagram" ? diagPos(id) : realPos(id); if (!q) return null; const d = DEV[p.t]; return { ...q, h: (d ? ruH(d[0]) : p.t === "rack" ? 2294 : 420) * q.s, w: (p.t === "rack" ? 750 : p.t === "cust" || p.t === "coob" ? 900 : 440) * q.s };
}

/* ------------------------------ building ------------------------------ */
const dims = new Map();
function dim(mat) { if (!dims.has(mat)) { const m = mat.clone(); m.transparent = true; m.opacity = 0.2; m.depthWrite = false; dims.set(mat, m); if (mat.userData.asm) ASM.push({ mat: m, on: mat.userData.asm[0], off: mat.userData.asm[1] }); } return dims.get(mat); }
function bake() { // take pictures of the detailed Dell rack and reuse them on the simple racks
  // show the complete rack in its normal look, whatever the last scene did with it
  const saved = [], items = [], focus = view.focusIds; view.focus(null); for (const p of parts.values()) { if (p.set) { if (!p.item.visible && p.kind === "server") { p.item.visible = true; items.push(p.item); } continue; } if (p.ext || p.id.startsWith("s-")) continue; for (const m of p.meshes) { saved.push([m, m.visible, m.material]); m.visible = !p.optional; m.material = M[m.userData.m].s; m.layers.set(0); } } view.refreshSets();
  const r = view.r, keep = { vis: rack.group.visible, pos: rack.group.position.clone() }, ex = [...view.scene.children].filter((c) => c !== rack.group && !c.isLight && !(c.isObject3D && c.type === "Object3D")).map((c) => [c, c.visible]);
  ex.forEach(([c]) => (c.visible = false)); rack.group.visible = true; rack.group.position.set(0, 0, 0); rack.group.updateMatrixWorld(true); view.lights("rack"); view.fill.position.set(900, 2200, 3000); view.fill.target.position.set(0, 1150, 0); view.fill.target.updateMatrixWorld();
  const shoot = (w, h, dir, half) => { const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 }); rt.texture.anisotropy = 8; const c = new THREE.OrthographicCamera(-half, half, 1147, -1147, 1, 5000); c.position.set(dir[0] * 2000, 1147, dir[2] * 2000); c.lookAt(0, 1147, 0); c.updateMatrixWorld(true); if (dir[2] < 0) view.fill.position.set(-900, 2200, -3000); r.shadowMap.needsUpdate = true; r.setRenderTarget(rt); r.setClearColor(0xcfd3d5, 1); r.clear(); r.render(view.scene, c); r.setRenderTarget(null); r.setClearColor(0, 0); return rt.texture; };
  const f = shoot(672, 2048, [0, 0, 1], 375), b = shoot(512, 1536, [0, 0, -1], 375), s = shoot(512, 1024, [-1, 0, 0], 600);
  ex.forEach(([c, v]) => (c.visible = v)); rack.group.visible = keep.vis; rack.group.position.copy(keep.pos); saved.forEach(([m, v, t]) => { m.visible = v; m.material = t; }); items.forEach((i) => (i.visible = false)); view.focus(focus); view.shadowDirty = true; return { f, b, s };
}
const plane = (w, h, uv, x, y, z, ry = 0) => { const g = new THREE.PlaneGeometry(w, h); const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, uv[0] + u.getX(i) * (uv[2] - uv[0]), uv[1] + u.getY(i) * (uv[3] - uv[1])); ry && g.rotateY(ry); g.translate(x, y, z); return g; };
const mergeG = (list) => { const b = new Builder(); list.forEach((g) => b.add("paint", g)); return b.geos().paint; };
function rackLOD(tx) {
  const U = (x) => (x + 375) / 750, Vv = (y) => y / 2294, fr = [], T = (x0, x1, y0, y1, z) => fr.push(plane(x1 - x0, y1 - y0, [U(x0), Vv(y0), U(x1), Vv(y1)], (x0 + x1) / 2, (y0 + y1) / 2, z));
  T(-299, 299, 97, 2247, ZF); T(-375, 375, 0, 97, 599); T(-375, 375, 2247, 2294, 599); T(-375, -299, 97, 2247, 599); T(299, 375, 97, 2247, 599);
  const in2 = []; for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(599 - ZF, 2150); g.rotateY((-s * Math.PI) / 2); g.translate(s * 299, 1172, (599 + ZF) / 2); in2.push(g); } { const g = new THREE.PlaneGeometry(598, 599 - ZF); g.rotateX(-Math.PI / 2); g.translate(0, 97, (599 + ZF) / 2); in2.push(g); const h = new THREE.PlaneGeometry(598, 599 - ZF); h.rotateX(Math.PI / 2); h.translate(0, 2247, (599 + ZF) / 2); in2.push(h); }
  const side = [plane(1200, 2294, [0, 0, 1, 1], -375, 1147, 0, -Math.PI / 2), plane(1200, 2294, [1, 0, 0, 1], 375, 1147, 0, Math.PI / 2)], top = new THREE.PlaneGeometry(750, 1200); top.rotateX(-Math.PI / 2); top.translate(0, 2294, 0);
  const mb = (map) => new THREE.MeshBasicMaterial({ map, side: THREE.FrontSide });
  R.rackG = [[mergeG(fr), mb(tx.f)], [plane(750, 2294, [0, 0, 1, 1], 0, 1147, -600, Math.PI), mb(tx.b)], [mergeG(side), mb(tx.s)], [mergeG(in2), new THREE.MeshBasicMaterial({ color: 0x5d6569 })], [mergeG([top]), M.paint.s]]; R.frontTex = tx.f;
}
function obj(id, meshes) { const g = new THREE.Group(); for (const [geo, mat] of meshes) { const m = new THREE.Mesh(geo, mat); m.userData = { pod: id, mat }; g.add(m); } g.userData.id = id; R.root.add(g); R.obj.set(id, g); return g; }
function frameRack(id) { // empty rack frame for network, management and storage equipment: assumed
  const b = new Builder(); for (const x of [-1, 1]) { for (const z of [-1, 1]) b.box("asm", x * 325, x * 375, 40, 2294, z * 550, z * 600); b.box("asm", x * 372, x * 375, 60, 2260, -550, 550); b.box("asmDk", x * 236, x * 262, 60, 2250, 340, 352); }
  b.box("asm", -375, 375, 2250, 2294, -600, 600); b.box("asm", -375, 375, 40, 90, -600, 600); b.box("asmDk", -325, 325, 90, 2250, -560, -556); const g = b.geos(); return obj(id, Object.keys(g).map((k) => [g[k], M[k].s]));
}
function faces() {
  const L = (src) => { const t = new THREE.Texture(), i = new Image(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; i.onload = () => { t.image = i; t.needsUpdate = true; view.invalidate(2); }; i.src = src; return t; };
  const dark = (h, f) => canvasTex(880, h, (c, w) => { c.fillStyle = "#25292c"; c.fillRect(0, 0, w, h); f(c, w, h); });
  const grille = (c, x, y, w, h, s = 9) => { c.fillStyle = "#0d0f10"; for (let i = x; i < x + w; i += s) for (let j = y; j < y + h; j += s) c.fillRect(i, j, s * 0.6, s * 0.6); };
  const t = { q: L(q3400), s: L(sn5600), n: null,
    u: dark(86, (c, w, h) => { grille(c, 60, 14, 520, 58, 7); c.fillStyle = "#3b4146"; c.fillRect(610, 16, 210, 54); c.fillStyle = "#5fbf5a"; c.fillRect(632, 34, 8, 8); }),
    m: dark(174, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = "#42494e"; c.fillRect(50 + i * 98, 20, 90, 134); grille(c, 56 + i * 98, 28, 78, 92, 8); c.fillStyle = "#6b757b"; c.fillRect(56 + i * 98, 130, 78, 16); } }),
    h: canvasTex(880, 352, (c, w, h) => { for (let r = 0; r < 4; r++) { const y = r * 88; c.fillStyle = "#30363a"; c.fillRect(0, y + 2, w, 84); grille(c, 40, y + 10, 800, 68, 8); c.fillStyle = "#e9edef"; for (const x of [440, 690]) { c.beginPath(); c.ellipse(x, y + 44, 30, 16, 0, 0, 7); c.fill(); } } }, { repeat: true }) };
  R.face = {}; for (const k in t) R.face[k] = new THREE.MeshStandardMaterial(k === "n" ? {} : { map: t[k], roughness: 0.6, metalness: 0.1 }); R.face.n = new THREE.MeshBasicMaterial({ map: R.frontTex });
  R.devG = {}; for (const ty in DEV) { const [ru, k] = DEV[ty], h = ruH(ru), key = ty === "hps" || ty === "nfs" ? ty : k; if (R.devG[key]) { DEV[ty][2] = key; continue; } DEV[ty][2] = key; const deep = k === "n" ? 432 : 640, f = plane(440, h, k === "n" ? [(375 - 214) / 750, (ruY(47) + 1) / 2294, (375 + 214) / 750, (ruY(47) + 43) / 2294] : k === "h" ? [0, 0, 1, ru / 16] : [0, 0, 1, 1], 0, h / 2, ZF); R.devG[key] = [f, new THREE.BoxGeometry(438, h, deep).translate(0, h / 2, ZF - deep / 2 - 1)]; }
}
function cloud() { const t = canvasTex(900, 420, (c) => { c.fillStyle = "#fff"; c.strokeStyle = "#8b969c"; c.lineWidth = 8; c.beginPath(); c.moveTo(190, 330); c.bezierCurveTo(20, 330, 30, 170, 170, 180); c.bezierCurveTo(170, 60, 340, 30, 400, 110); c.bezierCurveTo(480, 10, 690, 30, 690, 150); c.bezierCurveTo(860, 140, 880, 330, 710, 330); c.closePath(); c.fill(); c.stroke(); }); return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide }); }
function build() {
  P.built = true; R.root = new THREE.Group(); R.obj = new Map(); R.links = new THREE.Group(); R.cables = new THREE.Group(); R.path = new THREE.Group(); R.deco = new THREE.Group();
  if (!M.asm) { defAsm("asm", 0xf8f0cc, 0xdfe2e3); defAsm("asmDk", 0xe3d187, 0xa9b0b3); } for (const [k, a] of [["asm", [0xf8f0cc, 0xdfe2e3]], ["asmDk", [0xe3d187, 0xa9b0b3]]]) M[k].s.userData.asm = a.map((c) => new THREE.Color(c));
  rackLOD(bake()); view.scene.add(R.root); R.root.add(R.links, R.cables, R.path, R.deco); faces(); const cm = cloud(), cg = new THREE.PlaneGeometry(900, 420).translate(0, 210, 0);
  for (const s of [1, 2]) for (const r of range(8)) if (s === 1 || r) obj(`rack:${s}:${r}`, R.rackG);
  for (const d of DEVICES) { const ty = DEV[d.type]; if (!ty) continue; const [f, b] = R.devG[ty[2]]; obj(d.id, [[f, R.face[ty[1]]], [b, M.darker.s]]); }
  obj("cust", [[cg, cm]]); obj("coob", [[cg, cm]]); for (const n of ["N1", "N2", "M1", "M2", "S1", "N"]) frameRack("nrack:" + n);
  // SU 2 as one simple faded block
  const x0 = slotX(0) - 375, x1 = slotX(9) + 375, bt = canvasTex(1000, 300, (c) => { c.fillStyle = "#c3c9cc"; c.fillRect(0, 0, 1000, 300); c.strokeStyle = "#8f999e"; c.lineWidth = 3; for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(i * 100, 0); c.lineTo(i * 100, 300); c.stroke(); } }); R.su2 = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 2294, 1200), new THREE.MeshBasicMaterial({ map: bt, transparent: true, opacity: 0.3, depthWrite: false })); R.su2.position.set((x0 + x1) / 2, 1147, SU2Z); R.su2.userData = { pod: "su2" }; R.root.add(R.su2);
  // soft shadow under each rack
  R.blobs = []; R.blobM = view.blob.material;
  // cable trays above the racks: assumed
  R.trays = {}; for (const size of ["full", "starter"]) { const b = new Builder(), a = size === "full" ? REAL.full.racks["rack:1:1"] - 420 : -1.5 * PITCH - 420, z = size === "full" ? REAL.full.S1 + 420 : REAL.starter.S1 + 420; const lane = (y, zc, col, xa, xb) => { for (const d of [-46, 46]) b.box("asm", xa, xb, y - 30, y - 6, zc + d - 4, zc + d + 4); for (let x = xa + 60; x < xb; x += 240) b.box("asmDk", x - 8, x + 8, y - 30, y - 24, zc - 44, zc + 44); }; for (const k of ["ib", "sto", "oob"]) lane(TRAY, LANE[k], k, a, z); for (let x = a + 300; x < z; x += 1500) for (const s of [40, 380]) b.box("asmDk", x - 5, x + 5, TRAY - 6, TRAY + 260, s - 5, s + 5); if (size === "full") for (const k of ["ib", "sto", "oob"]) { lane(TRAY, SU2Z + LANE[k], k, a, slotX(9) + 520); const xc = slotX(9) + 500 + { ib: 40, sto: 160, oob: 280 }[k]; for (const d of [-46, 46]) b.box("asm", xc + d - 4, xc + d + 4, TRAY - 62, TRAY - 38, SU2Z + LANE[k], LANE[k]); } const g = b.geos(), G = new THREE.Group(); for (const k in g) { const m = new THREE.Mesh(g[k], M[k].s); m.userData = { pod: "tray", mat: M[k].s }; G.add(m); } R.root.add(G); R.trays[size] = G; }
  R.zone = {}; const zb = (n, ...a) => { const l = dashedBox(R.root, ...a, 90); (R.zone[n] ||= []).push(l); }; zb("full", REAL.full.N1 - 400, REAL.full.N2 + 400, -4, 2380, -640, 660); zb("full", REAL.full.M1 - 400, REAL.full.S1 + 400, -4, 2380, -640, 660); zb("starter", REAL.starter.racks["rack:1:1"] - 440, REAL.starter.S1 + 440, -4, 2380, -640, 700);
  // highlight frame around a traced server, packet, numbered stops
  R.hl = range(3).map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.95, depthTest: false })); m.layers.set(2); m.visible = false; m.renderOrder = 2; R.root.add(m); return m; });
  const dotTex = stage.dots.material.map; R.packets = range(14).map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: 0xffffff, depthTest: false, toneMapped: false })); s.layers.set(2); s.renderOrder = 9; s.visible = false; R.root.add(s); return s; });
  buildNv(); buildCables(); view.onFrame.push(tick); P.assume = true;
}
/* NVLink picture after SP p19: 72 GPUs in 18 groups above, 18 switch chips below */
function buildNv() {
  const G = (R.nv = new THREE.Group()); const gpu = new THREE.MeshStandardMaterial({ color: 0xb9c0c4, roughness: 0.6 }), hot = new THREE.MeshStandardMaterial({ color: NETS.nv.color, roughness: 0.5 }), chip = new THREE.MeshStandardMaterial({ color: 0x4d5a61, roughness: 0.5 });
  const gx = (i) => -1430 + Math.floor(i / 4) * 168 + (i % 4) * 34 - 48 + 50, cx = (i) => -1400 + i * 164.7; R.nvx = { gx, cx }; const b = new THREE.BoxGeometry(27, 90, 27), c = new THREE.BoxGeometry(96, 96, 40);
  for (let i = 0; i < 72; i++) { const m = new THREE.Mesh(b, i === 13 ? hot : gpu); m.position.set(gx(i), 1900, 0); m.userData = { pod: "gpu" }; G.add(m); } for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(c, chip); m.position.set(cx(i), 500, 0); m.userData = { pod: "nvl:1:1:1" }; G.add(m); }
  const q = new Builder(); for (let i = 0; i < 18; i++) ribbon(q, [gx(13), 1855], [cx(i), 548], 7, []); const l = (R.nvFan = new THREE.Mesh(q.geos().paint, new THREE.MeshBasicMaterial({ color: NETS.nv.color, toneMapped: false }))); G.add(l); R.root.add(G);
}
/* flat line in the diagram, with a dash pattern so that it can be read without colour */
function ribbon(b, a, c, w, dash, z = 0) { const dx = c[0] - a[0], dy = c[1] - a[1], L = Math.hypot(dx, dy), an = Math.atan2(dy, dx), put = (s, e) => { const g = new THREE.PlaneGeometry(e - s, w); g.translate((s + e) / 2, 0, 0); g.rotateZ(an); g.translate(a[0], a[1], z); b.add("paint", g); }; if (!dash.length) return put(0, L); for (let s = 0; s < L; s += dash[0] + dash[1]) put(s, Math.min(L, s + dash[0])); }

/* ------------------------------ cables in the real layout ------------------------------ */
const PORTX = { 1: -189, 2: -144, 3: 113, 4: 159, sto: 155, inb: 176, oob: 57 };
const SIDE = { ib: -338, sto: 336, inb: 336, oob: 318 }, DOWN = { ib: 452, sto: 452, inb: 470, oob: 430 };
/* corner points of one cable between two devices in the real layout */
function cable(a, b, net, opt = {}) {
  const A = posOf(a, "real"), Q = posOf(b, "real"); if (!A || !Q) return []; const port = (id, first) => { const t = parse(id).t; return t === "srv" ? PORTX[net === "ib" ? (first ? opt.rail || 1 : opt.railTo || opt.rail || 1) : net] : t === "sn" ? 120 : t === "cust" || t === "coob" ? 0 : net === "ib" ? -150 + ((parse(first ? b : a).n.at(-1) || 1) % 6) * 40 : -90 + ((parse(first ? b : a).n.at(-1) || 1) % 6) * 36; };
  const y = (p) => p.y + p.h / 2, z0 = (p) => p.z + ZF + 8, zs = (p) => p.z + DOWN[net], sx = SIDE[net], lane = LANE[net], far = (id) => ["cust", "coob"].includes(id);
  const pa = [A.x + port(a, true), y(A), z0(A)], pb = [Q.x + port(b, false), y(Q), far(b) ? 0 : z0(Q)], up = (p, P0) => [[P0[0], P0[1], zs(p) - 20], [p.x + sx * 0.8, P0[1], zs(p)], [p.x + sx, P0[1] + 30, zs(p)]];
  if (A.x === Q.x && A.z === Q.z) { const dir = Q.y > A.y ? 1 : -1; return [pa, [pa[0], pa[1], zs(A) - 20], [A.x + sx * 0.8, pa[1], zs(A)], [A.x + sx, pa[1] + 30 * dir, zs(A)], [A.x + sx, pb[1] - 30 * dir, zs(A)], [A.x + sx * 0.8, pb[1], zs(A)], [pb[0], pb[1], zs(A) - 20], pb]; }
  const out = [pa, ...up(A, pa), [A.x + sx, TRAY - 120, zs(A)], [A.x + sx, TRAY, A.z + lane]];
  if (A.z !== Q.z) { const xc = slotX(9) + 500 + { ib: 40, sto: 160, inb: 160, oob: 280 }[net]; out.push([xc, TRAY, A.z + lane], [xc, TRAY - 40, (A.z + Q.z) / 2], [xc, TRAY, Q.z + lane]); }
  if (far(b)) { out.push([Q.x - 120, TRAY, Q.z + lane], [Q.x, TRAY - 40, 60], [Q.x, pb[1] + 200, 20], pb); return out; }
  out.push([Q.x + sx, TRAY, Q.z + lane], [Q.x + sx, TRAY - 120, zs(Q)], ...up(Q, pb).reverse(), pb); return out;
}
const poly = (pts, r = 60) => { // straight cable runs with rounded corners
  const c = new THREE.CurvePath(), v = pts.map((p) => new THREE.Vector3(...p)).filter((p, i, a) => !i || p.distanceTo(a[i - 1]) > 1); let last = v[0];
  for (let i = 1; i < v.length; i++) { if (i === v.length - 1) { c.add(new THREE.LineCurve3(last, v[i])); break; } const a = v[i - 1], b = v[i], d = v[i + 1], q = Math.min(r, a.distanceTo(b) / 2.1, b.distanceTo(d) / 2.1), p1 = b.clone().add(a.clone().sub(b).setLength(q)), p2 = b.clone().add(d.clone().sub(b).setLength(q)); c.add(new THREE.LineCurve3(last, p1)); c.add(new THREE.QuadraticBezierCurve3(p1, b, p2)); last = p2; } return c; };
/* tube with few segments: only the corners are finely divided */
class Steps extends THREE.Curve { constructor(p) { super(); this.p = p; } getPointAt(u, t = new THREE.Vector3()) { const n = this.p.length - 1, k = Math.min(n - 1e-6, u * n), i = Math.floor(k); return t.lerpVectors(this.p[i], this.p[i + 1], k - i); } getTangentAt(u, t = new THREE.Vector3()) { const n = this.p.length - 1, i = Math.round(u * n), a = this.p[Math.max(0, i - 1)], b = this.p[Math.min(n, i + 1)]; return t.subVectors(b, a).normalize(); } getPoint(u, t) { return this.getPointAt(u, t); } getTangent(u, t) { return this.getTangentAt(u, t); } }
function tubeOf(pts, r) { const q = []; for (const c of poly(pts).curves) for (const v of c.isLineCurve3 ? [c.v1, c.v2] : c.getPoints(5)) if (!q.length || q.at(-1).distanceTo(v) > 0.5) q.push(v.clone()); return new THREE.TubeGeometry(new Steps(q), q.length - 1, r, 7, false); }
function buildCables() { // one neat bundle per rack and network, one trunk per tray lane
  R.bund = {}; for (const size of ["full", "starter"]) { P.size = size; for (const net of ["ib", "sto", "oob"]) { const b = new Builder(), racks = Object.keys(REAL[size].racks).filter((k) => k.startsWith("rack:1")), add = (a, c, r, o) => { const p = cable(a, c, net, o); if (p.length) b.add("paint", tubeOf(p, r)); };
    const has = (d) => PLACE[size][d];
    for (const rk of racks) { const [, s, r] = rk.split(":"); if (net === "ib") for (const rail of range(4)) { const l = `ibl:1:${rail}:${group(+r)}`; if (has(l)) for (const n of [18, 1]) add(`srv:1:${r}:${n}`, l, 8, { rail }); }
      if (net === "sto") for (const k of [1, 2]) { const l = `ecl:1:${(group(+r) - 1) * 2 + k}`; if (has(l)) for (const n of [18, 1]) add(`srv:1:${r}:${n}`, l, 8); }
      if (net === "oob") for (const k of [1, 2]) { const l = `os:${k}`; if (has(l)) add(`sn:1:${r}:${k}`, l, 6); } }
    const L = LINKS.filter((l) => !(l.net === "oob" && l.gb === 1) &&  (net === "sto" ? ["eth", "sto", "inb"].includes(l.net) : l.net === net) && has(l.a) && (has(l.b) || l.b === "coob" || l.b === "cust") && suOf(l.a) < 2 && (size === "starter" || !["cust"].includes(l.b))); for (const l of L) add(l.a, l.b, net === "ib" ? 7 : 6);
    for (const rk of racks) { const x = REAL[size].racks[rk]; if (net !== "oob") b.tube("paint", [[x + SIDE[net], ruY(12), DOWN[net]], [x + SIDE[net], 1300, DOWN[net]], [x + SIDE[net], TRAY - 100, DOWN[net]]], 15, { rad: 8, seg: 12 }); }
    const m = new THREE.Mesh(b.geos().paint, new THREE.MeshStandardMaterial({ color: net === "sto" ? NETS.sto.color : NETS[net].color, roughness: 0.6 })); m.userData = { pod: "bundle:" + net, mat: m.material }; (R.bund[size] ||= {})[net] = m; R.cables.add(m); } } P.size = "full";
}

/* ------------------------------ what is on screen ------------------------------ */
function ids() { // devices of this scene
  const o = P.o, real = P.mode === "real"; if (o.only) return new Set(o.only); const s = new Set();
  for (const [id] of R.obj) { if (id.startsWith("nrack:")) continue; const p = real ? realPos(id) : diagPos(id); if (!p || !p.on) continue; if (real && (suOf(id) === 2 || id === "cust" || id === "coob")) continue; if (!real && suOf(id) === 2) continue; s.add(id); } return s;
}
const SHOW = { racks: (t) => t === "rack", leaf: (t) => ["ibl", "ecl", "sl", "ml", "so"].includes(t), cleaf: (t) => t === "ecl" || t === "ibl", spine: (t) => ["ibs", "es", "os"].includes(t), end: (t) => ["hps", "nfs", "ms", "cust", "coob", "ufm"].includes(t) };
const shown = (id) => !P.o.show || P.o.show.some((q) => q === id || (q.endsWith("*") && id.startsWith(q.slice(0, -1))) || SHOW[q]?.(parse(id).t));
function visibleSet() { const o = P.o, all = ids(), show = o.show; if (!show || P.free || (P.mode === "real" && !o.noNet)) return all; // the real room is always complete: the rest is faded
  return new Set([...all].filter((id) => show.some((q) => q === id || (q.endsWith("*") && id.startsWith(q.slice(0, -1))) || SHOW[q]?.(parse(id).t)))); }
function layout(ms = 0) { // put every object where it belongs, moving if needed
  const vis = visibleSet(), tr = P.trace, path = tr ? new Set(tr.stops.map((s) => (["srv", "nvl", "sn"].includes(parse(s).t) ? `rack:${suOf(s)}:${rackOf(s)}` : s))) : null, real = P.mode === "real", moves = [];
  const nvReal = P.net === "nv" && real; if (nvReal) vis.clear(); if (path) for (const id of path) vis.add(id); P.vis = vis; const nvDiag = P.net === "nv" && !real; R.nv.visible = nvDiag; R.nvFan.visible = !tr; if (nvDiag) { vis.clear(); P.o.only = null; }
  for (const [id, g] of R.obj) { if (id.startsWith("nrack:")) { const n = id.slice(6), L = REAL[P.size]; g.visible = real && !nvReal && n in L && !(P.o.only && !P.o.only.includes(id)) && !P.o.noNet; if (g.visible) { g.position.set(L[n], 0, 0); g.scale.setScalar(1); paint(g, path ? 1 : 0); } continue; }
    const q = vis.has(id) && !(P.detail === id) ? (real ? realPos(id) : diagPos(id)) : null; if (!q) { g.visible = false; continue; }
    const was = g.visible; g.visible = true; paint(g, path && !path.has(id) ? 1 : !path && real && !P.o.noNet && !shown(id) ? 1 : P.o.focus && !P.o.focus.some((f) => id === f || (f.endsWith("*") && id.startsWith(f.slice(0, -1)))) ? 1 : 0); const z = real ? q.z : -ZF * q.s;
    if (ms && was) moves.push([g, g.position.clone(), new THREE.Vector3(q.x, q.y, z), g.scale.x, q.s]); else { g.position.set(q.x, q.y, z); g.scale.setScalar(q.s); } }
  R.su2.visible = real && !nvReal && P.size === "full" && !!P.o.su2; R.trays.full.visible = real && !nvReal && P.size === "full" && !P.o.noNet; R.trays.starter.visible = real && !nvReal && P.size === "starter"; for (const k in R.trays) R.trays[k].children.forEach((m) => (m.material = path ? dim(m.userData.mat) : m.userData.mat));
  for (const k in R.zone) R.zone[k].forEach((l) => (l.visible = P.assume && real && !nvReal && k === P.size && !P.o.noNet));
  R.links.clear(); R.cables.children.forEach((m) => (m.visible = false)); R.deco.clear(); blobs();
  const after = () => { real ? cables(path) : links(vis, path); drawTrace(); view.invalidate(3); };
  if (moves.length) { R.path.clear(); hideStops(); P.moving = true; P.anim = view.animate(ms, (k) => { for (const [g, a, b, s, t] of moves) { g.position.lerpVectors(a, b, k); g.scale.setScalar(s + (t - s) * k); } }, () => { P.moving = false; after(); }); } else after();
}
const offMat = new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.6 });
function paint(g, d) { const bad = P.off.has(g.userData.id); for (const m of g.children) m.material = bad ? offMat : d ? dim(m.userData.mat) : m.userData.mat; }
function blobs() { for (const m of R.blobs) R.root.remove(m); R.blobs = []; if (P.mode !== "real") return; for (const [id, g] of R.obj) if (g.visible && (id.startsWith("rack") || id.startsWith("nrack"))) { const m = new THREE.Mesh(view.blob.geometry, R.blobM); m.rotation.copy(view.blob.rotation); const q = id.startsWith("rack") ? realPos(id) : { x: REAL[P.size][id.slice(6)], z: 0 }; m.position.set(q.x, 0.2, q.z); m.userData.pick = false; R.root.add(m); R.blobs.push(m); } }
const edge = (id, up) => { const q = posOf(id, "diagram"); if (!q) return null; if (q.inRack) { const c = q.inRack; return [c.x, up ? c.y + 2294 * c.s : c.y]; } return [q.x, up ? q.y + q.h : q.y]; };
const LAY = { rack: 0, srv: 0, sn: 0, hps: 0, nfs: 0, ms: 0, cust: 0, ufm: 0, ibl: 1, ecl: 1, sl: 1, ml: 1, so: 1, coob: 2, ibs: 2, es: 2, os: 2 };
function links(vis, path) { // diagram: one line per pair of devices, bundled
  if (P.net === "nv" || P.o.noLinks) return; const seen = new Map(), up = (id) => (["srv", "sn"].includes(parse(id).t) ? `rack:${suOf(id)}:${rackOf(id)}` : id), nets = P.net === "ib" ? ["ib"] : P.net === "oob" ? ["oob"] : P.net === "sto" ? ["sto", "eth"] : P.net === "inb" ? ["inb", "eth"] : ["sto", "inb", "eth"];
  for (const l of LINKS) { if (!nets.includes(l.net)) continue; let a = up(l.a), b = up(l.b); if (a === b || !vis.has(a) || !vis.has(b)) continue; if (P.net === "sto" && (/^ml/.test(a) || /^ml/.test(b))) continue; if (P.net === "inb" && (/^sl/.test(a) || /^sl/.test(b))) continue; const k = a + "|" + b, e = seen.get(k); e ? (e.n += l.n) : seen.set(k, { a, b, n: l.n, net: l.net === "eth" ? (P.net === "eth" ? "sto" : P.net) : l.net }); }
  if (P.net === "ib" && vis.has("ibl:1:1:2") && vis.has("ibl:1:4:1")) { const b = new Builder(); for (const r of range(4)) { const x0 = (r - 1) * 2000 - 3990, x1 = x0 + 1980, y0 = 2230, y1 = 2830; for (const [p, q] of [[[x0, y0], [x1, y0]], [[x0, y1], [x1, y1]], [[x0, y0], [x0, y1]], [[x1, y0], [x1, y1]]]) ribbon(b, p, q, 9, [60, 40], -40); } R.links.add(new THREE.Mesh(b.geos().paint, new THREE.MeshBasicMaterial({ color: 0x98a3a8, toneMapped: false, side: THREE.DoubleSide }))); }
  P.agg = seen; const by = {}; for (const l of seen.values()) (by[l.net] ||= []).push(l);
  for (const net in by) { const b = new Builder(); for (const l of by[net]) { const lo = LAY[parse(l.a).t] <= LAY[parse(l.b).t], A = edge(lo ? l.a : l.b, true), C = edge(lo ? l.b : l.a, false); if (A && C) ribbon(b, A, C, 11, NETS[net].dash, -30); } const m = new THREE.Mesh(b.geos().paint, new THREE.MeshBasicMaterial({ color: NETS[net].color, toneMapped: false, transparent: true, opacity: path ? 0.13 : 0.62, side: THREE.DoubleSide, depthWrite: false })); R.links.add(m); }
}
function cables(path) { const B0 = R.bund[P.size]; if (P.o.noNet || P.o.noCables || P.net === "nv") return; const mine = P.net === "inb" || P.net === "eth" ? "sto" : P.net; for (const k in B0) { const on = !path && P.o.nets ? P.o.nets.includes(k) : k === mine; B0[k].visible = on; B0[k].material = path ? dim(B0[k].userData.mat) : B0[k].userData.mat; } }

/* ------------------------------ the trace ------------------------------ */
function pathOf(r, mode) { // points of the whole route and the distance of every stop
  const S = r.stops, pts = [], cut = []; if (r.net === "nv") return nvPath(r, mode);
  if (mode === "diagram") { S.forEach((id, i) => { const q = posOf(id, "diagram"), z = 60; if (!i) { pts.push([q.x, q.y + q.h / 2, z]); cut.push(0); } else { const lo = LAY[parse(S[i - 1]).t] < LAY[parse(id).t] || (parse(S[i - 1]).t === "srv" && parse(id).t === "sn"), A = parse(id).t === "sn" ? null : edge(S[i - 1], lo), C = parse(id).t === "sn" ? null : edge(id, !lo); A && pts.push([A[0], A[1], z]); C && pts.push([C[0], C[1], z]); pts.push([q.x, q.y + q.h / 2, z]); cut.push(pts.length - 1); } }); }
  else S.forEach((id, i) => { if (!i) { const c = cable(id, S[1], r.net, r.opt); pts.push(c[0]); cut.push(0); return; } const back = i === S.length - 1 && parse(id).t === "srv", c = back ? cable(id, S[i - 1], r.net, { rail: r.opt.railTo || r.opt.rail }).reverse() : parse(id).t === "sn" ? snCable(S[i - 1], id) : cable(S[i - 1], id, r.net, r.opt); const last = pts[pts.length - 1]; if (Math.hypot(last[0] - c[0][0], last[1] - c[0][1]) > 2) pts.push(c[0]); c.slice(1).forEach((p) => pts.push(p)); cut.push(pts.length - 1); });
  return { pts, cut };
}
function snCable(a, b) { const A = posOf(a, "real"), Q = posOf(b, "real"), x = A.x + SIDE.oob, z = A.z + DOWN.oob; return [[A.x + PORTX.oob, A.y + 26, A.z + ZF + 8], [A.x + PORTX.oob, A.y + 26, z - 20], [x - 40, A.y + 26, z], [x, A.y + 60, z], [x, Q.y - 10, z], [x - 40, Q.y + 22, z], [Q.x + 90, Q.y + 22, z - 20], [Q.x + 90, Q.y + 22, Q.z + ZF + 8]]; }
function nvPath(r, mode) {
  if (mode === "diagram") { const { gx, cx } = R.nvx, a = parse(r.stops[0]).n[2], b = parse(r.stops[2]).n[2], n = (parse(r.stops[1]).n[2] - 1) * 2, A = gx((a - 1) * 4 + 1), C = gx((b - 1) * 4 + 1); return { pts: [[A, 1900, 60], [A, 1855, 60], [cx(n), 548, 60], [cx(n), 500, 60], [cx(n), 548, 60], [C, 1855, 60], [C, 1900, 60]], cut: [0, 3, 6] }; }
  const c = realPos(`rack:${suOf(r.stops[0])}:${rackOf(r.stops[0])}`), y = r.stops.map((s) => posOf(s, "real").y + 24), x = c.x - 145, x2 = c.x + 70; return { pts: [[x2, y[0], -120], [x2, y[0], -480], [x2, y[1], -480], [x2, y[1], -200], [x, y[1], -200], [x, y[1], -480], [x, y[2], -480], [x, y[2], -120]].map(([a, b, d]) => [a, b, d + c.z]), cut: [0, 3, 7] };
}
function makePath(r, mode) {
  const { pts, cut } = pathOf(r, mode), c = poly(pts, mode === "diagram" ? 24 : 46), n = Math.max(40, Math.min(700, Math.round(c.getLength() / 18))), sp = c.getSpacedPoints(n), L = [0]; for (let i = 1; i < sp.length; i++) L.push(L[i - 1] + sp[i].distanceTo(sp[i - 1]));
  const at = cut.map((k, i) => { if (!i) return 0; if (i === cut.length - 1) return L.at(-1); const v = new THREE.Vector3(...pts[k]); let b = 0, d = 1e9; const from = Math.floor((sp.length * (i - 0.5)) / (cut.length * 2)); for (let j = from; j < sp.length; j++) { const e = sp[j].distanceTo(v); if (e < d - 0.01) { d = e; b = j; } } return L[b]; }); return { sp, L, at };
}
const pointAt = (p, d) => { let a = 0, b = p.L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; p.L[m] <= d ? (a = m) : (b = m); } const u = (d - p.L[a]) / Math.max(1e-6, p.L[b] - p.L[a]); return p.sp[a].clone().lerp(p.sp[b], Math.min(1, Math.max(0, u))); };
const HOP = 1050, DWELL = 520;
function start(r, { step = false } = {}) { P.trace = r; P.t = null; P.play = !step; P.stop = 0; P.many = null; }
function hideStops() { P.nums.forEach((e) => e.remove()); P.nums = []; R.hl.forEach((m) => (m.visible = false)); R.packets.forEach((s) => (s.visible = false)); }
function drawTrace() {
  R.path.clear(); hideStops(); const r = P.trace; if (!r) return; const col = netCol(r.net), dg = P.mode === "diagram", list = P.many || [r], mat = new THREE.MeshBasicMaterial({ color: col, toneMapped: false, depthTest: false, transparent: true, opacity: P.many ? 0.8 : 1 });
  P.paths = list.map((q) => makePath(q, P.mode)); P.paths.forEach((p, i) => { const w = dg ? (P.many ? 9 : 17) : P.many ? 6 : P.size === "starter" || r.net === "nv" ? 9 : 14, k = new THREE.CatmullRomCurve3(p.sp, false, "centripetal"), m = new THREE.Mesh(new THREE.TubeGeometry(k, p.sp.length, w, 8, false), P.o.trs ? manyMat(list[i].net) : mat); m.layers.set(2); m.userData.pick = false; R.path.add(m); });
  view.top = true; const srv = P.many ? [] : r.stops.filter((s) => ["srv", "sn", "nvl"].includes(parse(s).t)); srv.slice(0, 3).forEach((s, i) => { const q = posOf(s), m = R.hl[i]; if (!q || (r.net === "nv" && dg)) return; m.visible = true; m.material.color.set(col); m.scale.set(q.w * 1.03, Math.max(q.h, dg ? 34 : 40), 6); m.position.set(q.x, q.y + q.h / 2, dg ? 30 : r.net === "nv" ? q.z - 520 : q.z + ZF + 12); m.material.opacity = 0.55; });
  if (!P.many) P.nums = r.stops.map((_, i) => { const e = el("span", { class: "num", style: `background:#${col.toString(16).padStart(6, "0")}` }, String(i + 1)); $("#labels").append(e); return e; });
  P.t = null; if (reduced() && P.play) { P.stop = r.stops.length - 1; P.play = false; } lit(); movePackets(0); P.onStop?.();
}
const mm = {}, manyMat = (n) => (mm[n] ||= new THREE.MeshBasicMaterial({ color: netCol(n), toneMapped: false, depthTest: false, transparent: true, opacity: 0.85 }));
function lit() { P.nums.forEach((e, i) => e.classList.toggle("wait", i > P.stop)); }
function movePackets(t) {
  const r = P.trace; if (!r || !P.paths) return; const size = P.mode === "diagram" ? 330 : P.size === "starter" || r.net === "nv" ? 150 : 260;
  P.paths.slice(0, 14).forEach((p, i) => { const s = R.packets[i], n = p.at.length - 1; let d; if (P.many) { const T = n * (HOP * 0.8), u = ((t || 0) + i * 260) % (T + 500); d = Math.min(1, u / T) * p.L.at(-1); } else if (P.play && P.t0 != null) d = P.d; else d = p.at[Math.min(P.stop, n)]; s.visible = true; s.position.copy(pointAt(p, d ?? 0)); s.scale.setScalar(size * (P.many ? 0.6 : 1)); s.material.color.set(P.many ? 0xffffff : 0xffffff); });
}
function tick(t) {
  if (!P.on || !P.trace || P.moving || !P.paths) return false; placeNums();
  if (P.many) { if (reduced()) return false; P.t ??= t; movePackets(t - P.t); return true; }
  if (!P.play && !P.hop) return false; const p = P.paths[0], n = p.at.length - 1;
  if (P.hop) { P.hop.t ??= t; const k = Math.min(1, (t - P.hop.t) / HOP); P.d = p.at[P.hop.a] + (p.at[P.hop.b] - p.at[P.hop.a]) * ease(k); R.packets[0].visible = true; R.packets[0].position.copy(pointAt(p, P.d)); if (k >= 1) { P.stop = P.hop.b; P.hop = null; lit(); P.onStop?.(); } return true; }
  P.t ??= t; P.t0 = 1; const u = t - P.t, i = Math.min(n, Math.floor(u / (HOP + DWELL))), in2 = u - i * (HOP + DWELL); if (i !== P.stop) { P.stop = i; lit(); P.onStop?.(); }
  if (i >= n) { P.play = false; P.t0 = null; P.stop = n; movePackets(0); return true; } const k = in2 < DWELL ? 0 : ease((in2 - DWELL) / HOP); P.d = p.at[i] + (p.at[i + 1] - p.at[i]) * k; movePackets(0); return true;
}
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
function placeNums() { if (!P.paths) return; const p = P.paths[0], used = []; P.nums.forEach((e, i) => { const v = view.project(pointAt(p, p.at[i])); let x = v.x, y = v.y; for (const u of used) if (Math.hypot(u[0] - x, u[1] - y) < 27) { x = u[0] + 28; y = u[1]; } used.push([x, y]); e.style.transform = `translate(${Math.round(x - 13)}px,${Math.round(y - 13)}px)`; e.hidden = !!view.camAnim || P.moving; }); }
function hop(d) { if (!P.trace || P.many) return; const n = P.trace.stops.length - 1; P.play = false; P.t0 = null; const a = P.hop ? P.hop.b : P.stop, b = Math.max(0, Math.min(n, a + d)); if (a === b) return; if (reduced()) { P.stop = b; lit(); movePackets(0); P.onStop?.(); view.invalidate(2); return; } P.hop = { a, b, t: null }; view.invalidate(2); }

/* ------------------------------ cameras ------------------------------ */
function viewBox() {
  const o = P.o, r = P.trace, bx = (a, d) => [B(V3(a[0], a[2], a[4] ?? -200), V3(a[1], a[3], a[5] ?? 200)), V3(...d)];
  if (P.mode === "diagram") { if (P.net === "nv") return bx(NVBOX, [0, 0.02, 1]); const b = [...DGBOX[dgNet(P.net)], 0, 60]; if (r && r.stops.some((s) => suOf(s) === 2)) b[1] = 6100; if (o.crop) return bx([...o.crop, 0, 60], [0, 0.02, 1]); return bx(b, [0, 0.02, 1]); }
  if (o.box) return bx(o.box, o.dir || [-0.4, 0.22, 1]);
  if (P.net === "nv") { const c = realPos(r ? `rack:${suOf(r.stops[0])}:${rackOf(r.stops[0])}` : "rack:1:1"); return bx([c.x - 375, c.x + 375, 0, 2300, -600, 600], [0.6, 0.18, -1]); }
  if (P.size === "starter") return bx([REAL.starter.racks["rack:1:1"] - 420, REAL.starter.S1 + (r && r.net === "oob" ? 1200 : 420), 0, 2800, -300, 600], [-0.32, 0.16, 1]);
  if (r) { const xs = r.stops.map((s) => posOf(s, "real").x), far = r.stops.some((s) => suOf(s) === 2); return bx([Math.min(...xs) - 450, Math.max(...xs) + 450, 0, 2850, far ? SU2Z - 500 : -300, 600], far ? [-0.35, 0.55, 1] : [-0.3, 0.2, 1]); }
  return bx([slotX(0) - 420, (o.noNet ? slotX(9) : REAL.full.S1) + 420, 0, 2800, o.su2 ? SU2Z - 600 : -500, 600], o.su2 ? [-0.38, 0.5, 1] : [-0.36, 0.3, 1]);
}
/* the diagram uses a long lens, so that it looks flat */
function setFov(f) { const c = view.cam, t = view.ctl.target; if (c.fov === f) return; const k = Math.tan((c.fov * Math.PI) / 360) / Math.tan((f * Math.PI) / 360); c.position.sub(t).multiplyScalar(k).add(t); c.fov = f; c.updateProjectionMatrix(); }
function bounds() { const d = P.mode === "diagram"; setFov(d ? 9 : 28); view.keepOut = null; view.bounds = d ? B(V3(-5600, 0, -50), V3(6600, 4600, 50)) : B(V3(-5600, 60, SU2Z - 400), V3(7200, 2700, 600)); view.ctl.minDistance = 700; view.ctl.maxDistance = d ? 11e4 : 34e3; view.ctl.minDistance = d ? 5000 : 700; view.ctl.maxPolarAngle = d ? 1.75 : 1.6; if (d) { view.ctl.minAzimuthAngle = -0.7; view.ctl.maxAzimuthAngle = 0.7; } else { view.ctl.minAzimuthAngle = -Infinity; view.ctl.maxAzimuthAngle = Infinity; } }
const refly = (L, ms) => { VIEWS.pod = viewBox; fly("pod", L, ms); };

/* ------------------------------ one scene ------------------------------ */
function scene(o, labels) {
  if (!P.built) build(); view.stop(P.anim); clearTimeout(P.lt); P.moving = false; P.on = true; R.root.visible = true; view.blob.visible = false; P.o = o; P.free = !!o.lab; P.many = null; P.hop = null; P.onStop = null;
  const was = P.mode; P.net = o.net || (own(o) ? route(own(o).from, own(o).to, own(o).opt).net : "ib"); P.size = o.lab && P.lab?.starter ? "starter" : o.size || "full"; P.mode = o.sw && P.userMode && P.userCh === S2.ch ? P.userMode : o.mode || "real"; // keep the view the reader chose, within one chapter
  P.trace = null; P.off.clear(); if (o.off) o.off.forEach((q) => P.off.add(q)); if (o.lab) P.lab ||= { ex: 1, from: EXAMPLES[1].from, to: EXAMPLES[1].to, opt: { ...EXAMPLES[1].opt }, side: "to" };
  if (own(o)) start(trace(own(o))); if (o.trs) startAll(o.trs); if (o.lab) labRoute(false);
  P.labels = labels || []; stageRack(); layout(0); bounds(); setLabels(goodLabels()); refly(!!P.labels.length); S2.lside = null; legend(leg()); tagsFor();
}
const own = (o) => o.tr || (o.ex != null ? EXAMPLES[o.ex] : null); /* o.tr: one route of its own, o.trs: several at once, each in the colour of its network */
function startAll(l) { const q = l.map(trace); start({ net: q[0].net, opt: q[0].opt, stops: [...new Set(q.flatMap((r) => r.stops))] }); P.many = q; }
const exNet = (i) => trace(EXAMPLES[i]).net, trace = (e) => { const r = route(e.from, e.to, { ...e.opt, off: P.off, starter: P.size === "starter" }); if (r) r.opt = e.opt; return r; };
function leg() { if (P.o.noNet && !P.trace) return null; const n = P.net === "eth" ? ["sto", "inb"] : [P.net], t = TEXT.pod.nets; return P.o.legend === 0 ? null : n.map((k) => [k, t[k][0], NETS[k].dash.length ? "dash" : ""]); }
function stageRack() { // the full Dell model stands in for one rack when we look closely
  const id = P.mode === "real" ? (P.net === "nv" && !P.trace ? "rack:1:1" : P.trace?.net === "nv" ? `rack:${suOf(P.trace.stops[0])}:${rackOf(P.trace.stops[0])}` : P.o.detail) : null; P.detail = id && realPos(id).on ? id : null; rack.group.visible = !!P.detail;
  if (P.detail) { const q = realPos(P.detail); rack.group.position.set(q.x, 0, q.z); rack.group.updateMatrixWorld(true); view.lights("rack", V3(q.x, 1150, q.z)); stage.setHidden(P.net === "nv" ? ["whip", "srb", "bracket", "shroud", "side"] : []); stage.focus(P.net === "nv" ? ["cart", "nvl", ...(P.trace?.stops || ["srv:1:1:14"]).filter((s) => s.startsWith("srv")).map((s) => "server:" + parse(s).n[2])] : null); } else { view.lights("rack", V3(0, 1150, 0)); stage.focus(null); } view.shadowDirty = true;
}
function setMode(m) { if (m === P.mode || P.moving) return; P.mode = P.userMode = m; P.userCh = S2.ch; if (P.o.lab) labRoute(false); else if (P.o.trs) startAll(P.o.trs); else if (P.trace && own(P.o)) { const t = trace(own(P.o)); if (t) P.trace = t; } P.play = true; P.t = null; P.t0 = null; P.stop = 0; bounds(); stageRack(); setLabels([]); const ms = 1100; layout(ms); refly(false, 1300); clearTimeout(P.lt); if (P.labels.length && !P.o.lab) P.lt = setTimeout(() => P.on && !P.o.lab && (setLabels(goodLabels()), S2.lside = null, placeSoon()), reduced() ? 0 : 1350); tagsFor(); P.redraw?.(); nav(); }
const goodLabels = () => P.labels.filter(([id]) => anchor(id));
const placeSoon = () => view.invalidate(2);
function tagsFor() { const t = []; if (P.mode === "real" && P.net !== "nv" && !P.o.noNet && !P.o.box) { if (P.size === "starter") t.push([REAL.starter.racks["rack:1:1"], -60, 700]); else t.push([REAL.full.N2, -60, 700], [REAL.full.M2, -60, 700]); } P.tagList = t; P.setTags?.(t); }
function hide() { if (!P.on) return; P.on = false; view.stop(P.anim); clearTimeout(P.lt); P.moving = false; setFov(28); R.root.visible = false; hideStops(); R.path.clear(); P.trace = null; view.top = false; rack.group.position.set(0, 0, 0); rack.group.updateMatrixWorld(true); stage.setHidden([]); view.ctl.minAzimuthAngle = -Infinity; view.ctl.maxAzimuthAngle = Infinity; view.ctl.maxPolarAngle = 1.72; P.setTags?.([]); legend(null); }

/* ------------------------------ anchors, clicking ------------------------------ */
function anchor(id) {
  const [a, w] = id.split("@"); const real = P.mode === "real"; if (a === "gpu" || a === "chip") { if (real) { const q = posOf(a === "gpu" ? "srv:1:1:14" : "nvl:1:1:5"); return V3(q.x + 200, q.y + 24, a === "gpu" ? -400 : -290); } return a === "gpu" ? V3(R.nvx.gx(13), 1960, 0) : V3(R.nvx.cx(8), 440, 0); } if (!real && /^(nrack|cnt|tray|su)/.test(a)) return null; if (real && a.startsWith("link:")) return null; if (a === "su2") return V3((slotX(0) + slotX(9)) / 2, 2320, SU2Z); if (a === "su1") return V3(CX, 2320, 600); if (a === "tray") return V3(P.size === "starter" ? 0 : slotX(2), TRAY + 30, LANE.ib);
  if (a.startsWith("cnt:")) { const x = posOf("rack:1:1").x; return a === "cnt:ib" ? V3(x + SIDE.ib, 2080, DOWN.ib) : V3(x + SIDE.sto, 1900, DOWN.sto); } if (a.startsWith("nrack:")) { const L = REAL[P.size]; return V3(L[a.slice(6)], 2320, 500); } if (a.startsWith("link:")) { const [x, y] = a.slice(5).split(">"), A = edge(x, true), C = edge(y, false); return A && C ? V3(A[0] + (C[0] - A[0]) * 0.42, A[1] + (C[1] - A[1]) * 0.42, 0) : null; }
  const q = posOf(a); if (!q) return null; if (P.mode === "diagram") return V3(q.x, w === "low" ? q.y : q.y + q.h, 0); if (P.o.box || w === "side") return V3(q.x + (w === "r" ? 1 : -1) * 200, q.y + q.h / 2, q.z + ZF + 6); return V3(q.x, q.y + q.h, q.z + ZF);
}
function pick(x, y) {
  if (!P.on) return null; const rc = (R.rc ||= new THREE.Raycaster()); rc.layers.set(0); rc.setFromCamera(new THREE.Vector2((x / view.w) * 2 - 1, -(y / view.h) * 2 + 1), view.cam); const L = []; R.root.traverseVisible((o) => { if (o.isMesh && o.userData.pod && !String(o.userData.pod).startsWith("bundle")) L.push(o); }); if (P.detail) rack.group.traverseVisible((o) => o.isMesh && o.userData.pick && L.push(o)); const h = rc.intersectObjects(L, false)[0]; if (!h) return null; const u = h.object.userData; let id = u.pod;
  if (!id) id = P.detail; if (id === "gpu") return "s-boards"; if (id.startsWith("rack:")) { const q = posOf(id), ru = Math.floor(((h.point.y - q.y) / q.s - 96) / 44.45) + 1, [, s, r] = id.split(":"); if (ru >= 47) return `sn:${s}:${r}:${48 - Math.min(47, ru)}`; for (const n of range(18)) if (srvRU(n) === ru) return `srv:${s}:${r}:${n}`; return P.o.lab ? null : id; } return id;
}
const TYPES = new Set(["rack", "srv", "ibl", "ibs", "ecl", "es", "sl", "ml", "os", "so", "ufm", "ms", "hps", "nfs", "cust", "coob", "tray", "nrack", "su2"]);
function select(id) { // show one device type in the starter layout
  if (!P.built) build(); const t = parse(id).t, first = { ibl: "ibl:1:1:1", ibs: "ibs:1", ecl: "ecl:1:1", es: "es:1", sl: "sl:1", ml: "ml:1", os: "os:1", so: "so:3", ufm: "ufm:1", ms: "ms:1", rack: "rack:1:1", srv: "rack:1:1", nrack: "nrack:N", su2: "su2" }[t] || t, full = t === "su2";
  if (t === "cust" || t === "coob") return scene({ mode: "diagram", net: t === "cust" ? "inb" : "oob", focus: [t], sel: 1 }, []);
  scene({ size: full ? "full" : "starter", net: "ib", su2: t === "su2", noCables: 1, legend: 0, focus: ["rack", "srv", "nrack", "tray", "su2"].includes(t) ? null : [first], box: boxFor(first), dir: [-0.35, 0.16, 1], sel: 1 }, []);
}
function boxFor(id) { if (!DEV[parse(id).t] || !PLACE.starter[id]) return null; const q = realPos(id, "starter"), h = ruH(DEV[parse(id).t][0]); return [q.x - 330, q.x + 330, q.y - 160, q.y + h + 160, 250, 400]; }
function explore() { P.trace = null; P.many = null; P.o = { ...P.o, sw: 1, lab: null, nets: [P.net === "inb" || P.net === "eth" ? "sto" : P.net], noCables: 0, box: null, focus: null, show: null, only: null, ex: null, crop: null, noNet: 0, detail: null }; stageRack(); layout(0); setLabels([]); refly(false); legend(leg()); tagsFor(); }
function navItems() { const t = TEXT.ui; return P.o?.sw || (S2.mode === "explore" && !P.o?.sel) || P.o?.sel ? [[t.diagram, () => setMode("diagram"), P.mode === "diagram"], [t.realLayout, () => setMode("real"), P.mode === "real"]] : []; }

/* ------------------------------ traffic lab ------------------------------ */
const T = () => TEXT.pod;
export function nameOf(id) { const p = parse(id), n = T().names; if (p.t === "srv") return n.srv.replace("#", p.n[2]).replace("@", p.n[1]) + (p.n[0] === 2 ? n.inSu2 : ""); if (p.t === "nvl") return n.nvl.replace("#", p.n[2]); return (n[p.t] || p.t).replace("#", p.n.at(-1) ?? "").replace("%", p.n[1] ?? ""); }
function stopLines(r) { const s = T().stop; return r.stops.map((id, i) => { const t = parse(id).t, p = parse(id), k = i === 0 ? (r.net === "oob" ? "startOob" : r.net === "nv" ? "startGpu" : "start") : i === r.stops.length - 1 ? "end" : t; return [(T().line[t] || nameOf(id)).replace("#", p.n.at(-1) ?? "").replace("%", p.n[1] ?? ""), s[k] || s[t] || ""]; }); }
function list(r) { const lines = stopLines(r), ol = el("ol", { class: "stops" }, lines.map(([a, b]) => el("li", {}, el("b", {}, a + ". "), b))), mark = () => [...ol.children].forEach((li, i) => li.classList.toggle("on", i <= P.stop)); mark(); P.onStop = mark; return ol; }
export const routeLine = (e) => { const r = route(e.from, e.to, e.opt); return el("p", { class: "route" }, r.stops.map((id, i) => el("span", {}, el("i", { style: `background:#${netCol(r.net).toString(16).padStart(6, "0")}` }, String(i + 1)), e.stops?.[i] || T().short[parse(id).t]))); };
export const shortRoute = (i) => { const e = EXAMPLES[i], r = route(e.from, e.to, e.opt); return r.stops.map((id) => T().short[parse(id).t]); };
function extra(s) { if (s.lab) return [lab(s)]; if (s.ex != null && s.lines) { const box = el("p", { class: "route" }, shortRoute(s.ex).map((n, i) => el("span", {}, el("i", { style: `background:#${netCol(exNet(s.ex)).toString(16).padStart(6, "0")}` }, String(i + 1)), n))); return [box]; } return []; }
function labRoute(play) { const L = P.lab, r = trace({ from: L.from, to: L.to, opt: { ...L.opt, pick: L.pick } }); if (!r) { P.trace = null; return null; } P.net = r.net; start(r); P.play = !!play; if (!play) P.stop = 0; return r; }
function lab(s) {
  const t = T().lab, L = (P.lab ||= { ex: 1, from: EXAMPLES[1].from, to: EXAMPLES[1].to, opt: { ...EXAMPLES[1].opt }, side: "to" }), root = el("div", { class: "tlab" });
  const sel = (label, opts, val, fn, cls = "") => { const e = el("select", { "aria-label": label, class: cls, on: { change: () => fn(e.value) } }, opts.map(([v, n]) => el("option", { value: v, selected: String(v) === String(val) }, n))); return e; };
  const again = (send) => { P.many = null; const n0 = P.net; labRoute(send); stageRack(); layout(0); bounds(); refly(false, 900); legend(leg()); tagsFor(); draw(); };
  const setEnd = (side, id) => { L[side] = id; L.ex = ""; if (L.from === L.to) { const p = parse(id); L[side] = `srv:${p.n[0]}:${p.n[1]}:${(p.n[2] % 18) + 1}`; } delete L.pick; again(false); };
  const endRow = (side) => { const p = parse(L[side]), isS = p.t === "srv", racks = range(L.starter ? 2 : 8).map((r) => [`1:${r}`, `${t.rack} ${r}`]).concat(side === "to" && L.starter ? [["hps", nameOf("hps")], ["nfs", nameOf("nfs")], ["ms:1", nameOf("ms:1")], ["coob", nameOf("coob")]] : side === "to" ? range(8).map((r) => [`2:${r}`, `${t.su2} ${r}`]).concat([["hps", nameOf("hps")], ["nfs", nameOf("nfs")], ["ms:1", nameOf("ms:1")], ["cust", nameOf("cust")], ["coob", nameOf("coob")]]) : []); return el("div", { class: "end" + (L.side === side ? " on" : ""), on: { pointerdown: () => { L.side = side; root.querySelectorAll(".end").forEach((x) => x.classList.toggle("on", x.dataset.s === side)); } }, "data-s": side }, el("span", {}, side === "from" ? t.from : t.to), sel(side === "from" ? t.from : t.to, racks, isS ? `${p.n[0]}:${p.n[1]}` : L[side], (v) => setEnd(side, /^\d/.test(v) ? `srv:${v}:${isS ? p.n[2] : 14}` : v)), isS && sel(t.server, range(18).map((n) => [n, `${t.server} ${n}`]), p.n[2], (v) => setEnd(side, `srv:${p.n[0]}:${p.n[1]}:${v}`))); };
  function draw() {
    const r = P.trace, ib = r?.net === "ib", ex = el("div", {}, sel(t.examples, [["", t.free]].concat(T().examples.map((n, i) => [i, `${i + 1}. ${n}`]).filter(([i]) => !L.starter || EXAMPLES[i].starter)), L.ex, (v) => { if (v === "") return; const e = EXAMPLES[+v]; Object.assign(L, { ex: +v, from: e.from, to: e.to, opt: { ...e.opt } }); delete L.pick; P.off.clear(); again(false); }, "wide"));
    setTimeout(fold, 0); const moreOpen = L.more, tools = el("div", { class: "tools", hidden: !moreOpen }, btn(P.many ? t.one : t.many, () => { if (P.many) { P.many = null; } else many(); layout(0); draw(); }, "ghost sml", { disabled: !r || r.net === "nv" }), btn(P.off.size ? t.fixed : t.fail, fail, "ghost sml", { disabled: !P.off.size && (!r || r.stops.length < 5) }), btn(L.starter ? t.big : t.small, small, "ghost sml"));
    const stops = r ? list(r) : el("p", { class: "sm" }, t.none);
    root.replaceChildren(s.task ? "" : ex, endRow("from"), endRow("to"), ib ? el("div", { class: "end rails" }, el("span", {}, t.rail), sel(t.railFrom, range(L.starter ? 2 : 4).map((n) => [n, n]), L.opt.rail || 1, (v) => { L.opt = { rail: +v, railTo: +v }; L.ex = ""; again(false); }), el("i", {}, "→"), sel(t.railTo, range(L.starter ? 2 : 4).map((n) => [n, n]), L.opt.railTo || L.opt.rail || 1, (v) => { L.opt.railTo = +v; L.ex = ""; again(false); })) : "", el("div", { class: "foot tight" }, btn(t.send, () => { P.many = null; P.hop = null; start(P.trace || labRoute(true)); layout(0); draw(); }, "pri", { disabled: !r }), btn("‹", () => hop(-1), "ghost", { "aria-label": t.back, title: t.back }), btn("›", () => hop(1), "ghost", { "aria-label": t.fwd, title: t.fwd }), el("span", { class: "sp" }), btn(moreOpen ? TEXT.ui.less : TEXT.ui.more, () => { L.more = !L.more; draw(); }, "link")), tools, P.off.size ? el("p", { class: "sm" }, t.rerouted.replace("#", nameOf([...P.off][0]))) : "", P.many ? el("p", { class: "sm" }, t.manyNote) : stops);
  }
  function many() { const r = P.trace, a = parse(r.stops[0]), list = []; for (let i = 0; i < 12; i++) { const q = route(`srv:${a.n[0]}:${a.n[1]}:${i + 1}`, parse(L.to).t === "srv" ? `srv:${parse(L.to).n[0]}:${parse(L.to).n[1]}:${i + 1}` : L.to, { ...L.opt, pick: i, off: P.off }); if (q) { q.opt = L.opt; list.push(q); } } P.many = list; P.play = false; }
  function small() { L.starter = !L.starter; P.size = L.starter ? "starter" : "full"; P.off.clear(); if (L.starter && !(route(L.from, L.to, { ...L.opt, starter: 1 }))) Object.assign(L, { ex: 1, from: EXAMPLES[1].from, to: EXAMPLES[1].to, opt: { ...EXAMPLES[1].opt } }); again(false); }
  function fail() { if (P.off.size) P.off.clear(); else P.off.add(P.trace.stops[2]); again(true); }
  const fold = () => { const b = root.parentElement?.querySelector(".body"); if (b) b.hidden = !!L.more; };
  P.redraw = draw; P.pickEnd = (id) => { const ty = parse(id).t; if (L.side === "from" && ty !== "srv") return; if (!["srv", "hps", "nfs", "ms", "cust", "coob"].includes(ty)) return; const side = L.side; L.side = side === "from" ? "to" : "from"; setEnd(side, id); };
  setTimeout(() => P.on && draw(), 0); draw(); return root;
}

export const pod = { P, R, racks() { if (!P.built) { build(); R.root.visible = false; } return R; }, scene, hide, select, explore, navItems, pick, anchor, extra, setMode, hop, owns: (k) => TYPES.has(k), assume(on) { P.assume = on; if (P.built) { for (const k in R.zone) R.zone[k].forEach((l) => (l.visible = on && P.on && P.mode === "real" && k === P.size && !P.o.noNet)); } }, posOf, makePath, placeNums, nameOf, route: (i) => trace(EXAMPLES[i]) };
