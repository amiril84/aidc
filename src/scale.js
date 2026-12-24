/* Part E: scale and delivery. Four small stages that the building world (hall.js) can show, plus the controls inside the lesson cards.
   field: racks that multiply.  tiers: the network as bundles.  gates: the ten gates of a rack.  room: the control room.
   Everything here is drawn with plain meshes outside the parts table, so nothing slows down the other chapters. */
import * as THREE from "three";
import { Builder, M, canvasTex } from "./engine.js";
import { FLOWX } from "./stage.js";
import { NETS } from "./network.js";
import { routeLine } from "./pod.js";
import { view, V3, B, S2, el, btn, TEXT, narrow, next, setLabels, scene as uiScene, entry, bar } from "./ui.js";

const range = (n) => [...Array(n).keys()], reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches || window.__reduced;
export const AT0 = { field: { x: 0, z: 150000 }, tiers: { x: 0, z: -150000 }, gates: { x: 0, z: 200000 }, room: { x: 0, z: 250000 } };
const Z = {}, st = { n: 1, pass: 0, slow: 0, alarm: false }; let R, root;
const dum = new THREE.Object3D(), T = () => TEXT.scale;
const rackMats = () => ["hkF", "hkB", "hkS", "hkI", "hkT"].map((n) => M[n].s);
const mesh = (b, g) => { const q = b.geos(); for (const m in q) { const e = new THREE.Mesh(q[m], M[m].s); e.userData.pick = false; g.add(e); } return g; };
const many = (n, g) => { const l = rackMats().map((m, i) => { const im = new THREE.InstancedMesh(R.rackG[i][0], m, n); im.frustumCulled = false; im.count = 0; g.add(im); return im; }); return { n, l, set(i, x, y, z, s = 1) { dum.position.set(x, y, z); dum.scale.set(1, Math.max(0.001, s), 1); dum.updateMatrix(); for (const im of l) im.setMatrixAt(i, dum.matrix); }, show(c) { for (const im of l) { im.count = c; im.instanceMatrix.needsUpdate = true; } view.invalidate(2); } }; };

/* ------------------------------ field of racks ------------------------------ */
const COLS = [1, 2, 0, 3], fieldAt = (i, lay) => { if (lay === "su") return i < 8 ? [(i - 3.5) * 760 - 1700, 0] : [(i - 8) * 760 + 3000, 0]; const s = Math.floor(i / 8), k = i % 8; return [(COLS[s % 4] - 1.5) * 7600 + (k - 3.5) * 760, -Math.floor(s / 4) * 2900]; };
function buildField(g) {
  Z.rk = many(512, g); Z.pl = new THREE.InstancedMesh(new THREE.BoxGeometry(6400, 6, 1700), new THREE.MeshStandardMaterial({ color: 0xc9d6dc, roughness: 0.9 }), 64); Z.pl.frustumCulled = false; g.add(Z.pl);
}
export function grow(n, lay, ms = 1300) {
  const a = st.lay === lay ? st.shown || 0 : 0; st.lay = lay; st.n = n; view.stop(Z.ga); const c = AT0.field, put = (i, s) => { const [x, z] = fieldAt(i, lay); Z.rk.set(i, c.x + x, 0, c.z + z, s); };
  for (const i of range(Math.min(a, n))) put(i, 1); const lo = Math.min(a, n), wave = (k, i) => Math.min(1, Math.max(0, k * 2.2 - ((i - lo) / Math.max(1, n - lo)) * 1.2));
  const pls = lay === "su" ? [[-1700, 6400], [3380, 1840]] : range(Math.ceil(n / 8)).map((s) => { const [x, z] = fieldAt(s * 8); return [x + 3.5 * 760, 6400, z]; }); pls.forEach(([x, w, z = 0], i) => { dum.position.set(c.x + x, 0, c.z + z); dum.scale.set(n === 1 && !lay ? 0.16 : w / 6400, 1, 1); if (n === 1 && !lay) dum.position.x = c.x + fieldAt(0)[0]; dum.updateMatrix(); Z.pl.setMatrixAt(i, dum.matrix); }); Z.pl.count = pls.length; Z.pl.instanceMatrix.needsUpdate = true;
  Z.ga = view.animate(ms, (_, k) => { for (let i = lo; i < n; i++) put(i, wave(k, i)); Z.rk.show(n); }); st.shown = n;
}
const fieldBox = () => { const c = AT0.field, b = B(V3(1e9, 0, 1e9), V3(-1e9, 2300, -1e9)); for (const i of range(st.n)) { const [x, z] = fieldAt(i, st.lay); b.min.x = Math.min(b.min.x, c.x + x - 400); b.max.x = Math.max(b.max.x, c.x + x + 400); b.min.z = Math.min(b.min.z, c.z + z - 650); b.max.z = Math.max(b.max.z, c.z + z + 650); } return b; };

/* ------------------------------ network in layers: bundles, never single lines ------------------------------ */
const GX = [-11400, -3800, 3800, 11400], YL = 4700, YS = 7900, YT = 11800;
function buildTiers(g) {
  const c = AT0.tiers, col = { ib: new THREE.MeshBasicMaterial({ color: NETS.ib.color, transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), eth: new THREE.MeshBasicMaterial({ color: NETS.sto.color, transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }) }; Z.col = col;
  const band = (x0, x1, y0, X0, X1, y1, z) => { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute([x0, y0, z, x1, y0, z, X1, y1, z, X0, y1, z].map((v, i) => v + (i % 3 === 0 ? c.x : i % 3 === 2 ? c.z : 0)), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); return new THREE.Mesh(q, col.eth); };
  const sw = (b, x, y, w = 1300, h = 260) => { b.box("darker", c.x + x - w / 2, c.x + x + w / 2, y, y + h, c.z - 500, c.z + 300); const f = new THREE.PlaneGeometry(w, h); f.translate(c.x + x, y + h / 2, c.z + 303); b.add("hkSw", f); };
  Z.gr = GX.map((x) => { const G = new THREE.Group(); g.add(G); const b = new Builder(); for (const i of range(4)) { sw(b, x + (i - 1.5) * 1560, YL); sw(b, x + (i - 1.5) * 1560, YS); } b.box("hShade", c.x + x - 3200, c.x + x + 3200, 0, 4, c.z - 900, c.z + 900); mesh(b, G); const r = many(8, G); for (const i of range(8)) r.set(i, c.x + x + (i - 3.5) * 760, 0, c.z); r.show(8); G.userData.b = []; for (const m of range(4).flatMap((i) => { const u = x + (i - 1.5) * 1560; return [band(x - 3000, x + 3000, 2320, u - 560, u + 560, YL, -100 - i * 30), band(u - 560, u + 560, YL + 260, x - 2900, x + 2900, YS, -100 - i * 30)]; })) { G.add(m); G.userData.b.push(m); } return G; });
  Z.sup = new THREE.Group(); g.add(Z.sup); const b = new Builder(); for (const i of range(9)) sw(b, (i - 4) * 1900, YT, 1500, 300); mesh(b, Z.sup); GX.forEach((x, i) => Z.sup.add(band(x - 2600, x + 2600, YS + 260, -8300, 8300, YT, -160 - i * 40)));
}
function tiers(mode) { Z.gr.forEach((G, i) => { G.visible = mode === "three" || (mode === "two" ? i === 1 : i === 1 || i === 2); G.userData.b.forEach((m) => (m.material = mode === "pair" && i === 1 ? Z.col.ib : Z.col.eth)); }); Z.sup.visible = mode === "three"; }

/* ------------------------------ ten gates ------------------------------ */
const GS = 5400, dirOf = (g) => (g <= 5 ? 1 : -1), gx = (g) => AT0.gates.x + (g <= 5 ? g - 3 : 8 - g) * GS, gz = (g) => AT0.gates.z + (g <= 5 ? 0 : -9000); // g = 1..10: five gates to the right, then five back
function buildGates(g) {
  const c = AT0.gates; let b = new Builder(); const L = gx(1) - 3400, Rt = gx(5) + 3300; for (const z of [c.z, c.z - 9000]) { b.box("hTile", L, Rt, -8, 0, z - 1500, z + 1500); } b.box("hTile", Rt - 2600, Rt, -8, 0, c.z - 7500, c.z - 1500); const ln = (x0, x1, y0, y1) => b.box("asmDk", x0, x1, 0, 14, y0, y1); ln(L, Rt, c.z + 1460, c.z + 1540); ln(L, Rt - 2600, c.z - 1540, c.z - 1460); ln(L, Rt - 2600, c.z - 7540, c.z - 7460); ln(L, Rt, c.z - 10540, c.z - 10460); ln(Rt - 40, Rt + 40, c.z - 10500, c.z + 1500); ln(Rt - 2640, Rt - 2560, c.z - 7500, c.z - 1500);
  Z.arm = []; Z.plate = []; const red = (Z.red = new THREE.MeshStandardMaterial({ color: 0xc8402f, roughness: 0.5 })), green = (Z.green = new THREE.MeshStandardMaterial({ color: 0x2f9a57, roughness: 0.5 }));
  for (let n = 1; n <= 10; n++) { const x = gx(n), z = gz(n); for (const s of [-1, 1]) b.box("sheetIn", x - 90, x + 90, 0, 3000, z + s * 1120 - 90, z + s * 1120 + 90); b.box("sheetIn", x - 90, x + 90, 2820, 3000, z - 1120, z + 1120);
    const a = new THREE.Group(); a.position.set(x, 1150, z - 1050); const m = new THREE.Mesh(new THREE.BoxGeometry(110, 130, 2080).translate(0, 0, 1040), red); a.add(m); g.add(a); Z.arm.push(a);
    const t = canvasTex(256, 256, (k) => { k.fillStyle = "#0b5c93"; k.beginPath(); k.arc(128, 128, 122, 0, 7); k.fill(); k.fillStyle = "#fff"; k.font = "700 150px Inter, Arial, sans-serif"; k.textAlign = "center"; k.textBaseline = "middle"; k.fillText(String(n), 128, 138); }); const p = new THREE.Mesh(new THREE.CircleGeometry(620, 40), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); p.position.set(x, 3750, z + 1130); g.add(p); }
  props(b); mesh(b, g);
  Z.one = many(1, g); Z.tw = many(20, g); Z.lamp = new THREE.Mesh(new THREE.TorusGeometry(700, 60, 10, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b5c93, toneMapped: false })); g.add(Z.lamp);
}
function props(b) { // one simple object per gate, only as a memory aid
  let z = 0; const q = (n, f) => { z = gz(n) - 3300; f(gx(n)); }; const bx = (m, x, a, c, d, e, f, g) => b.box(m, x + a, x + c, d, e, z + f, z + g);
  q(1, (x) => { bx("asm", x, -1400, 1400, 0, 160, -900, 900); bx("hAmp", x, -900, -820, 160, 1500, -500, -420); b.cyl("hCool", [x - 200, 160, z - 400], [x - 200, 1300, z - 400], 80, 80, 14); b.cyl("hWarm", [x + 150, 160, z - 400], [x + 150, 1300, z - 400], 80, 80, 14); bx("asmDk", x, 500, 1100, 160, 175, -300, 500); });
  q(2, (x) => { bx("asm", x, -1500, 1500, 0, 1700, -900, 900); for (const i of range(3)) b.polyXY("asmDk", [[x - 1500 + i * 1000, 1700], [x - 500 + i * 1000, 1700], [x - 1500 + i * 1000, 2350]], z - 900, z + 900); bx("asmDk", x, -400, 400, 0, 1100, 900, 912); });
  q(3, (x) => { bx("asm", x, -1500, 700, 500, 2300, -600, 600); bx("asm", x, 820, 1550, 450, 1700, -580, 580); bx("darker", x, 1550, 1560, 1050, 1550, -460, 460); bx("asmDk", x, -1500, 1500, 340, 480, -520, 520); for (const u of [-1050, 1150]) b.cyl("darker", [x + u, 330, z - 640], [x + u, 330, z + 640], 330, 330, 22); });
  q(4, (x) => { bx("asm", x, -700, 700, 180, 2100, -500, 500); for (const s of [-1, 1]) { bx("asmDk", x, -900, 900, 40, 180, s * 640 - 90, s * 640 + 90); for (const u of [-800, 800]) b.cyl("darker", [x + u, 0, z + s * 640], [x + u, 60, z + s * 640], 90, 90, 14); } bx("hBatt", x, -420, 420, 2110, 2220, -90, 90); bx("white", x, -90, 90, 2130, 2226, -94, 94); });
  q(5, (x) => { bx("asm", x, -700, 700, 0, 1900, -500, 300); b.tube("hCool", [[x - 1500, 300, z + 500], [x - 900, 300, z + 700], [x - 400, 500, z + 500], [x - 400, 600, z + 300]], 70, { rad: 12, seg: 30 }); b.tube("hWarm", [[x + 1500, 300, z + 500], [x + 900, 300, z + 700], [x + 400, 500, z + 500], [x + 400, 600, z + 300]], 70, { rad: 12, seg: 30 }); b.tube("cable", [[x, 1900, z], [x + 100, 2500, z], [x + 900, 2700, z], [x + 1500, 2700, z]], 60, { rad: 10, seg: 24 }); });
  q(6, (x) => { b.cyl("asm", [x - 500, 0, z], [x - 500, 1500, z], 560, 560, 30); b.cyl("hCool", [x - 500, 300, z], [x - 500, 1150, z], 572, 572, 30); b.tube("hCool", [[x - 500, 1500, z], [x - 400, 1900, z], [x + 400, 1800, z], [x + 700, 1000, z]], 60, { rad: 10, seg: 24 }); bx("asm", x, 450, 1250, 0, 1000, -450, 450); b.ring("asmDk", [x + 850, 650, z + 455], 210, 40, [0, 0, 1], 26, 8); });
  q(7, (x) => { bx("asm", x, -800, 800, 0, 2100, -400, 400); b.polyXY("hAmp", [[x + 160, 1800], [x - 330, 950], [x - 40, 950], [x - 160, 300], [x + 330, 1180], [x + 40, 1180]], z + 400, z + 430); });
  q(8, (x) => { bx("darker", x, -1300, 1300, 700, 2200, -60, 60); for (const i of range(4)) { bx("hCool", x, -1050, -950 + 1500 - i * 260, 1900 - i * 300, 1990 - i * 300, 60, 72); bx("hBatt", x, 850, 1000, 1880 - i * 300, 2010 - i * 300, 60, 74); } bx("asmDk", x, -80, 80, 0, 700, -60, 60); bx("asmDk", x, -600, 600, 0, 60, -300, 300); });
  q(9, (x) => { for (const u of [-1100, 0, 1100]) bx("asm", x, u - 340, u + 340, 0, 1800, -450, 450); b.tube("hBatt", [[x - 1100, 1800, z], [x - 700, 2350, z], [x, 2450, z], [x + 700, 2350, z], [x + 1100, 1800, z]], 55, { rad: 10, seg: 40 }); b.cyl("hBatt", [x, 1800, z], [x, 2440, z], 55, 55, 10); });
  q(10, (x) => { bx("asm", x, -800, 800, 250, 2350, -60, 60); bx("asmDk", x, -300, 300, 2280, 2450, -80, 90); b.tube("hBatt", [[x - 420, 1350, z + 90], [x - 120, 950, z + 90], [x + 460, 1850, z + 90]], 75, { rad: 10, seg: 30, tension: 0 }); });
}
const arm = (i, open, ms = 700) => { const a = Z.arm[i], to = open ? -1.42 : 0, from = a.rotation.x; a.children[0].material = open ? Z.green : Z.red; if (Math.abs(to - from) < 0.01) return; view.stop(a.userData.a); a.userData.a = view.animate(ms, (k) => (a.rotation.x = from + (to - from) * k)); };
const before = (g) => [gx(g) - dirOf(g) * 1500, gz(g)]; // where a rack waits
function placeOne([x, z]) { Z.x = [x, z]; Z.one.set(0, x, 0, z); Z.one.show(1); Z.lamp.position.set(x, 30, z); }
function setPass(n, ms) { st.pass = n; for (const i of range(10)) arm(i, i < n, ms); const to = n >= 10 ? [gx(10) - 2300, gz(10)] : before(n + 1), from = Z.x ?? to; view.stop(Z.mv); if (!ms) placeOne(to); else Z.mv = view.animate(1500, (k) => placeOne([from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k])); }

/* 20 racks at once. Every gate handles one rack at a time; a slow gate makes the others wait. Example, not real data */
const sim = { on: false, r: [], busy: [], t: 0 };
function simReset() { sim.r = range(20).map((i) => ({ g: 1 + Math.floor(i / 2), seq: -i, x: 0, z: 0, fresh: true })); sim.busy = Array(11).fill(0); sim.t = 0; simStep(0); for (const q of sim.r) { q.x = q.tx; q.z = q.tz; } }
const queue = (g) => sim.r.filter((q) => q.g === g).sort((a, b) => a.seq - b.seq);
function simStep(dt) {
  sim.t += dt; const free = (g) => queue(g).length;
  for (let g = 10; g >= 1; g--) { const q = queue(g)[0]; if (!q) { sim.busy[g] = 0; continue; } sim.busy[g] += dt; const need = g === st.slow ? 7 : 1.25; if (sim.busy[g] >= need) { sim.busy[g] = 0; q.g = g === 10 ? 1 : g + 1; q.seq = sim.t * 1000 + g; if (g === 10) q.jump = true; } }
  for (let g = 1; g <= 10; g++) queue(g).forEach((q, j) => { const c = j < 12 ? Math.floor(j / 3) : Math.floor((j - 12) / 2), k = j < 12 ? [0, 1, -1][j % 3] : [2, -2][(j - 12) % 2]; q.tx = gx(g) - dirOf(g) * (1050 + c * 900); q.tz = gz(g) - AT0.gates.z + k * 1330; if (q.jump) { q.x = q.tx - 1500; q.z = q.tz; q.jump = false; } });
  return free(st.slow || 0);
}
function simDraw(dt) { sim.r.forEach((q, i) => { const m = 5200 * dt, dx = q.tx - q.x, dz = q.tz - q.z; q.x += Math.sign(dx) * Math.min(Math.abs(dx), m); q.z += Math.sign(dz) * Math.min(Math.abs(dz), m); Z.tw.set(i, q.x, 0, AT0.gates.z + q.z); }); Z.tw.show(20); }
function simTick(t) { if (!sim.on) return false; const dt = Math.min(0.1, sim.last ? (t - sim.last) / 1000 : 0.016); sim.last = t; simStep(dt); simDraw(dt); if ((sim.say = (sim.say || 0) + dt) > 0.4) { sim.say = 0; st.redraw?.(); } return true; }
function simFast() { simReset(); if (st.slow) for (let i = 0; i < 700; i++) simStep(0.1); for (const q of sim.r) { q.x = q.tx; q.z = q.tz; } simDraw(0); }

/* ------------------------------ the control room ------------------------------ */
function buildRoom(g) {
  const c = AT0.room; let b = new Builder(); b.box("hTile", c.x - 6200, c.x + 6400, -8, 0, c.z - 2600, c.z + 2600);
  const x = c.x - 1000; for (const s of [-1, 1]) for (const u of [-1, 1]) b.box("asm", x + s * 325, x + s * 375, 0, 2294, c.z + u * 550, c.z + u * 600); b.box("asm", x - 375, x + 375, 2240, 2294, c.z - 600, c.z + 600); b.box("asm", x - 375, x + 375, 0, 60, c.z - 600, c.z + 600); for (const k of range(4)) { b.box("darker", x - 310, x + 310, 1150 + k * 200, 1310 + k * 200, c.z - 300, c.z + 560); for (const i of range(6)) b.box("hVent", x - 290 + i * 98, x - 205 + i * 98, 1170 + k * 200, 1290 + k * 200, c.z + 560, c.z + 566); }
  const sx = c.x + 3300; b.box("asmDk", sx - 2150, sx + 2150, 1080, 3420, c.z - 760, c.z - 700); b.box("asm", sx - 1500, sx + 1500, 720, 770, c.z + 300, c.z + 1100); for (const s of [-1, 1]) b.box("asmDk", sx + s * 1400 - 40, sx + s * 1400 + 40, 0, 720, c.z + 350, c.z + 1050); for (const s of [-1, 1]) { b.box("darker", sx + s * 560 - 340, sx + s * 560 + 340, 850, 1230, c.z + 420, c.z + 450); b.box("asmDk", sx + s * 560 - 40, sx + s * 560 + 40, 770, 860, c.z + 420, c.z + 450); }
  b.tube("cable", [[c.x - 4200 + 120, 2150, c.z + 640], [c.x - 3850, 2300, c.z + 640], [c.x - 3750, 2650, c.z + 300], [c.x - 2000, 2750, c.z], [c.x - 1250, 2700, c.z], [c.x - 1000, 2290, c.z]], 26, { rad: 8, seg: 60 }); b.tube("cable", [[c.x - 900, 2290, c.z], [c.x - 700, 2700, c.z], [c.x + 200, 2850, c.z - 300], [c.x + 900, 2700, c.z - 730], [c.x + 1200, 2500, c.z - 730]], 26, { rad: 8, seg: 50 }); mesh(b, g);
  const pic = (al) => canvasTex(1024, 560, (k) => { k.fillStyle = "#0f1a21"; k.fillRect(0, 0, 1024, 560); k.fillStyle = "#dbe8ee"; k.font = "600 34px Inter, Arial, sans-serif"; k.fillText("Racks", 40, 58); for (const r of range(5)) for (const i of range(12)) { const bad = al && r === 2 && i === 7; k.fillStyle = bad ? "#e0493a" : "#2f9a57"; k.fillRect(40 + i * 50, 84 + r * 84, 40, 70); if (bad) { k.strokeStyle = "#fff"; k.lineWidth = 5; k.strokeRect(35 + i * 50, 79 + r * 84, 50, 80); } } T().screen.forEach((n, i) => { const y = 84 + i * 108; k.fillStyle = "#1c2c36"; k.fillRect(690, y, 294, 92); const bad = al && i === 3; k.fillStyle = bad ? "#e0493a" : "#2f9a57"; k.beginPath(); k.arc(738, y + 46, 20, 0, 7); k.fill(); k.fillStyle = "#fff"; k.font = "600 34px Inter, Arial, sans-serif"; k.fillText(n, 778, y + 58); }); });
  Z.scr = new THREE.Mesh(new THREE.PlaneGeometry(4120, 2253), new THREE.MeshBasicMaterial({ map: pic(false), toneMapped: false })); Z.tx = [Z.scr.material.map, pic(true)]; Z.scr.position.set(sx, 2250, c.z - 697); g.add(Z.scr);
}
Object.assign(FLOWX, {
  hCtl: () => { const c = AT0.room, q = (l) => l.map(([x, y, z]) => [c.x + x, y, c.z + z]); return { paths: [[{ pts: q([[-4080, 1700, 640], [-4080, 2150, 640], [-3850, 2300, 640], [-3750, 2650, 300], [-2000, 2750, 0], [-1250, 2700, 0], [-1000, 2290, 0], [-1000, 1800, 200]]), c: "mgmt" }, { pts: q([[-1000, 1800, 200], [-900, 2290, 0], [-700, 2700, 0], [200, 2850, -300], [900, 2700, -700], [1500, 2500, -690], [3000, 2300, -690]]), c: "mgmt" }]], legend: [["mgmt", TEXT.look.sys.mgmt]], size: 190, speed: 1500, gap: 420 }; },
});

/* ------------------------------ showing a stage ------------------------------ */
const MAKE = { field: buildField, tiers: buildTiers, gates: buildGates, room: buildRoom };
export const is = (zone) => !!MAKE[zone];
export function show(zone, o, Rk, up) {
  R = Rk; root = up; for (const k in MAKE) if (Z["g_" + k]) Z["g_" + k].visible = false; sim.on = false; if (!is(zone)) { st.shown = 0; return; }
  if (!Z["g_" + zone]) { const g = (Z["g_" + zone] = new THREE.Group()); root.add(g); MAKE[zone](g); if (!Z.tick) { Z.tick = 1; view.onFrame.push(simTick); } } Z["g_" + zone].visible = true;
  if (zone === "field") grow(o.n || 1, o.lay); if (zone === "tiers") tiers(o.net || "three");
  if (zone === "gates") { const f = !!o.flow20; Z.tw.l.forEach((m) => (m.visible = f)); Z.one.l.forEach((m) => (m.visible = !f)); Z.lamp.visible = !f; if (f) { for (const i of range(10)) arm(i, true, 1); st.slow = 0; simReset(); simDraw(0); sim.last = 0; sim.on = !reduced(); } else setPass(o.pass || 0, 0); st.span = o.gates || [1, 10]; }
  if (zone === "room") { Z.scr.material.map = Z.tx[o.alarm ? 1 : 0]; Z.scr.material.needsUpdate = true; }
}
export function off() { sim.on = false; for (const k in MAKE) if (Z["g_" + k]) Z["g_" + k].visible = false; st.shown = 0; }
const bx = (a, d) => ({ box: B(V3(a[0], a[2], a[4]), V3(a[1], a[3], a[5])), dir: V3(...d), fov: 28 });
export const CAMS = {
  field: () => ({ box: fieldBox(), dir: st.n === 1 ? V3(-0.45, 0.17, 1) : st.n < 49 ? V3(-0.32, 0.34, 1) : V3(-0.3, 0.55, 1), fov: 28 }),
  tier2: () => bx([AT0.tiers.x - 7000, AT0.tiers.x - 600, 0, 8400, AT0.tiers.z - 600, AT0.tiers.z + 600], [-0.12, 0.08, 1]), tier3: () => bx([AT0.tiers.x - 14600, AT0.tiers.x + 14600, 0, 12200, AT0.tiers.z - 600, AT0.tiers.z + 600], [-0.1, 0.1, 1]), pair: () => bx([AT0.tiers.x - 7200, AT0.tiers.x + 7200, 0, 9000, AT0.tiers.z - 600, AT0.tiers.z + 600], [-0.06, 0.08, 1]),
  gates: () => { const [a, b] = st.span || [1, 10]; if (b - a > 4) return bx([gx(1) - 2800, gx(5) + 2800, 0, 4300, AT0.gates.z - 12600, AT0.gates.z + 1200], [-0.12, 0.55, 1]); const xs = [gx(a), gx(b)], zs = [gz(a), gz(b)]; return bx([Math.min(...xs) - 2500, Math.max(...xs) + 3400, 0, 4300, Math.min(...zs) - 3300, Math.max(...zs) + 1200], [-0.25, a === 5 ? 0.5 : 0.32, 1]); },
  room: () => bx([AT0.room.x - 4700, AT0.room.x + 5500, 0, 3500, AT0.room.z - 700, AT0.room.z + 900], [-0.16, 0.16, 1]), screen: () => bx([AT0.room.x + 1200, AT0.room.x + 5400, 900, 3500, AT0.room.z - 700, AT0.room.z + 300], [-0.2, 0.05, 1]),
};
const A = { "@rk": () => { const [x, z] = fieldAt(0); return V3(AT0.field.x + x, 2300, AT0.field.z + z); }, "@su8": () => V3(AT0.field.x - 1700, 2300, AT0.field.z), "@su2": () => V3(AT0.field.x + 3380, 2300, AT0.field.z), "@racks": () => V3(GX[1] - 2300, 1400, AT0.tiers.z + 610), "@leaf": () => V3(GX[1] + 780, YL + 260, AT0.tiers.z + 300), "@spine": () => V3(GX[1] + 780, YS + 260, AT0.tiers.z + 300), "@super": () => V3(0, YT + 300, AT0.tiers.z + 300), "@bund": () => V3(-5600, 10000, AT0.tiers.z - 200), "@ib": () => V3(GX[1], YS + 260, AT0.tiers.z + 300), "@eth": () => V3(GX[2], YS + 260, AT0.tiers.z + 300),
  "@one": () => V3(Z.x?.[0] ?? 0, 2320, (Z.x?.[1] ?? 0) + 300), "@srv": () => V3(AT0.room.x - 4200, 2320, AT0.room.z + 300), "@mc": () => V3(AT0.room.x - 1000, 2320, AT0.room.z + 300), "@scr": () => V3(AT0.room.x + 3300, 3420, AT0.room.z - 690) };
export const anchor = (id) => (A[id] ? A[id]() : null);
export const rackSpot = () => [AT0.room.x - 4200, AT0.room.z, false];

/* ------------------------------ controls inside the lesson card ------------------------------ */
const ctl = (items, cls = "") => el("div", { class: "seg3 " + cls, role: "group" }, items.map(([t, f, on, a]) => btn(t, f, on ? "on" : "", { "aria-pressed": String(!!on), ...(a ? { "aria-label": a } : {}) })));
const fmt = (n) => n.toLocaleString("en-US");
let fly = 0; // the automatic flight of chapter 25
export function extra(s, H) {
  clearTimeout(Z.ft); st.redraw = null; S2.find = null; const t = T(), box = el("div", {});
  if (s.grow) { let cur = 0; const mw = (n) => (n * 142 >= 1000 ? fmt(Math.round((n * 142) / 100) / 10) + " MW" : n * 142 + " kW"); const draw = () => { const [n, name, src] = t.stages[cur]; box.replaceChildren(ctl(t.stages.map(([k], i) => [fmt(k), () => { cur = i; grow(t.stages[i][0], undefined); H.look("field", true, 1500); setLabels([["@rk", i ? fmt(t.stages[i][0]) + " " + t.racks : t.stages[0][1]]]); draw(); }, i === cur, `${k} racks`]), "wrap"), el("div", { class: "cnts" }, [[fmt(n), n === 1 ? t.rack : t.racks], [fmt(n * 72), t.gpus], [mw(n), t.power]].map(([a, b]) => el("div", {}, el("b", {}, a), el("small", {}, b)))), el("p", { class: "sm", "aria-live": "polite" }, name + ". ", el("span", { class: "tag" }, src))); }; draw(); return [box]; }
  if (s.table) return [el("table", { class: "tbl" }, el("tbody", {}, t.table.map((r, i) => el("tr", {}, r.map((c, j) => el(i && j ? "td" : "th", { scope: i ? "row" : "col" }, c)))))), el("p", { class: "ex" }, t.tableNote)];
  if (s.gates) { const [a, b] = s.gates; const draw = () => box.replaceChildren(...range(b - a + 1).map((k) => { const n = a + k, g = t.gates[n - 1], ok = st.pass >= n; return el("div", { class: "gate" + (ok ? " ok" : "") }, el("div", {}, el("b", {}, `${n}. ${g[0]}`), el("small", {}, g[1])), btn(ok ? "✓ " + g[2] : t.proof + ": " + g[2], () => { setPass(n, 700); setTimeout(draw, 0); }, "", { disabled: ok || st.pass !== n - 1 })); })); st.pass = a - 1; draw(); return [box]; }
  if (s.flow20) { const draw = () => { const w = st.slow ? queue(st.slow).length - 1 : 0; if (!box.childElementCount) box.replaceChildren(el("p", { class: "sm" }, t.slow), ctl(range(10).map((i) => [String(i + 1), () => { st.slow = st.slow === i + 1 ? 0 : i + 1; [...box.querySelectorAll(".seg3 button")].forEach((e, k) => { e.classList.toggle("on", st.slow === k + 1); e.setAttribute("aria-pressed", String(st.slow === k + 1)); }); if (reduced()) simFast(); draw(); }, false, t.gates[i][0]]), "ten"), el("p", { class: "sm say", "aria-live": "polite" })); box.querySelector(".say").textContent = st.slow ? t.wait.replace("@", t.gates[st.slow - 1][0]).replace("#", Math.max(0, w)) : t.even; }; draw(); st.redraw = draw; return [box]; }
  if (s.beats) { let cur = 0; const draw = () => box.replaceChildren(ctl(s.beats.map((q, i) => [q.n || t.beats[i], () => { cur = i; uiScene(q.scene, q.labels || []); draw(); }, i === cur]), s.wrap ? "wrap" : ""), el("p", { class: "body beat", "aria-live": "polite" }, s.beats[cur].t), ...(s.beats[cur].scene.tr ? [routeLine(s.beats[cur].scene.tr)] : [])); draw(); return [box]; }
  if (s.ready) { let cur = -1; const draw = () => box.replaceChildren(el("ul", { class: "chk rdy" }, t.ready.map(([n, d, f], i) => el("li", {}, btn([el("b", {}, n), el("small", {}, d)], () => { cur = i; uiScene({ view: f[1], focus: f[0], hide: f[2] }, []); draw(); }, "row" + (cur === i ? " on" : ""), { "aria-pressed": String(cur === i) }))))); draw(); return [box]; }
  if (s.fly) { const go = () => { clearTimeout(Z.ft); if (fly) Z.ft = setTimeout(() => fly && S2.mode === "learn" && S2.card === "lesson" && next(), 7500); }; if (S2.step === 0 && !s.keepFly) fly = Z.keep ? fly : 0; const draw = () => { box.replaceChildren(btn(fly ? t.flyOff : t.flyOn, () => { fly = fly ? 0 : 1; go(); draw(); }, "ghost sml")); }; draw(); go(); return [box]; }
  if (s.find) return [find(box)];
  return null;
}
export const stopFly = () => { fly = 0; clearTimeout(Z.ft); };
/* ten parts to remember: read the clue, click the part */
const got = { i: 0, done: new Set() };
function find(box) {
  const t = T().find; got.i = 0; got.done.clear(); fly = 0; let msg = "", hint = false; const cur = () => t.list[got.i], show = (first) => { const q = cur(); uiScene({ ...q.scene, focus: hint ? q.ids : null }, []); };
  const draw = () => { const over = got.done.size === t.list.length; box.replaceChildren(...[el("div", { class: "dots" }, t.list.map((_, i) => el("i", { class: got.done.has(i) ? "ok" : i === got.i ? "on" : "" }))), over ? el("p", { class: "body ok" }, t.end) : el("p", { class: "body" }, el("b", {}, `${got.i + 1}. `), cur().clue), msg && !over ? el("p", { class: "sm", "aria-live": "polite" }, msg) : null, over ? null : el("div", { class: "foot" }, btn(t.hint, () => { hint = true; show(); draw(); }, "ghost sml", { disabled: hint })), over ? null : el("p", { class: "ex" }, t.how)].filter(Boolean)); };
  S2.find = (id) => { if (got.done.size === t.list.length) return; const q = cur(), k = id.split(":")[0]; if (q.ids.includes(k)) { got.done.add(got.i); msg = "✓ " + q.why; hint = false; if (got.i < t.list.length - 1) { got.i++; setTimeout(show, 350); } } else msg = t.no.replace("@", entry(id)?.name || ""); draw(); };
  setTimeout(() => S2.find && show(), 0); draw(); return box;
}
export const state = { st, sim, got, Z, setPass, simStep, queue, simReset };
