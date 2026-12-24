/* Version 4: exploded view, X-ray view, view bar and Places.
   All offsets, orders and systems come from explode_table.js. This file only applies them. */
import * as THREE from "three";
import { parts, kindOf, Builder, M } from "./engine.js";
import { DEVICES, SYSTEMS, offsetAt, moveAt, shareAt } from "./explode_table.js";
import { FLOWX, flows, SLIDE } from "./stage.js";
import { reduced } from "./view.js";
import { srvCurves } from "./server.js";
import { ext } from "./ext.js";
import { BENCH, flowsInside } from "./inside.js";
import { view, stage, rack, V3, B, S2, el, btn, TEXT, $, narrow, setLabels, flow, legend, nav, toRack, inside, select, hideCard, closeCard, explore, inset, entry } from "./ui.js";

let L; // PAGE_TEXT.look, set in init
const EX = { on: false, k: 0, dev: null, step: -1, face: "front" }; // exploded view
const XR = { on: false, sys: null, play: false }; // X-ray. Stays on from rack to server to CDU
const UI = { slot: null, list: false };
const LS = { on: false, dev: null, pic: null, t: new Map() }; // a lesson that uses the exploded or the X-ray view
const FULL = 1.0;

/* ------------------------------ which device is on screen ------------------------------ */
export function device() {
  if (S2.mode === "learn" || S2.mode === "start") return null;
  if (BENCH[ext.world]) return ext.world;
  if (ext.world === "cdu") return ext.E.cur?.alone && (ext.E.cur.pos || "in") === "out" ? "cdu" : null;
  return ext.world ? null : stage.mode === "server" ? "server" : stage.mode === "rack" ? "rack" : null;
}
export function place() {
  if (ext.world) return ext.world;
  return stage.mode === "server" ? "server" : "rack";
}
const active = () => LS.on || ((XR.on || EX.on) && !!device()), onScreen = () => (LS.on ? LS.dev : device());
const has = (list, id) => list.some((q) => q === id || q === kindOf(id));
const xrOn = () => (LS.on ? !!LS.pic.xr : XR.on), sysOf = (dev) => (xrOn() && DEVICES[dev].xray.sys[LS.on ? LS.pic.xr : XR.sys]) || null;
const inDev = { rack: (p) => !p.ext && !p.id.startsWith("s-"), server: (p) => p.id.startsWith("s-"), cdu: (p) => p.ext === "cdu", ps: (p) => p.ext === "ps", nvl: (p) => p.ext === "nvl", chip: (p) => p.ext === "chip", over: (p) => p.ext === "over", icdu: (p) => p.ext === "icdu" };
const partsOf = (dev) => [...parts.values()].filter(inDev[dev]);

/* ------------------------------ solid or ghost ------------------------------ */
function solidTest(dev) {
  const D = DEVICES[dev], X = D.xray, s = sysOf(dev);
  if (!xrOn()) return null; const plus = (LS.on && LS.pic.plus) || [];
  if (!s) return (id) => !has(X.covers, id) && !(dev === "rack" && has(DEVICES.server.xray.covers, id));
  return (id) => has(s.ids, id) || has(plus, id) || (dev === "rack" && !!s.inlay && has(s.inlay, id));
}
const oldFocus = (ids) => (id) => ids.some((q) => id === q || (!q.includes(":") && kindOf(id) === q));
function focus(ids) {
  const dev = active() ? onScreen() : null, sel = ids && ids.length ? ids : null;
  const s = dev && sysOf(dev), partial = (!sel && s?.partial) || {};
  for (const k in rack.sets) rack.sets[k].partial = dev === "rack" ? partial[k] : undefined;
  view.ghostTarget = dev ? 0.1 : 0.17; view.edgesOn = !!dev;
  stage.setInlay(dev === "rack" && xrOn());
  view.focus(dev ? (sel ? oldFocus(sel) : solidTest(dev)) : ids);
  showPorts(dev === "rack" && !sel && !!s?.ports); edges(dev);
}

/* the network ports at the front of all servers, for X-ray Network */
let ports;
function showPorts(on) {
  if (on && !ports) {
    const b = new Builder(), u = (x) => (x + 219) / 438, f = (x0, x1, y0, y1) => b.face("f_srvF", x0, x1, y0, y1, 1.6, "+z", [u(x0), y0 / 43.6, u(x1), y1 / 43.6]);
    f(-219, -82.7, 0, 21.5); f(81.6, 219, 0, 43); ports = new THREE.InstancedMesh(b.geos().f_srvF, M.f_srvF.s, 18); ports.frustumCulled = false; ports.userData = { pick: false }; rack.group.add(ports);
  }
  if (!ports) return; ports.visible = on; if (!on) return;
  const m = new THREE.Matrix4(); let n = 0;
  for (const it of rack.sets.server.items) if (it.visible) ports.setMatrixAt(n++, m.makeTranslation(it.pos.x + it.offset.x, it.pos.y + it.offset.y, it.pos.z + it.offset.z));
  ports.count = n; ports.instanceMatrix.needsUpdate = true;
}

/* ------------------------------ thin outlines on ghosted parts ------------------------------
   Only edges where surfaces meet at a clear angle. Small pieces (screws, ports, cables) get none. */
const NOEDGE = new Set(["screw", "hole", "cable", "rubber", "red", "redDk", "black", "orange", "blue", "blueLt", "gold", "goldPcb", "fan", "white", "ivory", "caster", "copperTube", "slots", "perf", "perfDk", "perfLt", "srb", "cScreen", "cPrint", "brass"]);
const lineMat = [0.5, 0.26].map((o) => new THREE.LineBasicMaterial({ color: 0x5d6a71, transparent: true, opacity: o, depthWrite: false, toneMapped: false })), lines = new Map(), geoCache = new Map();
function edgeGeo(meshes, min, plain) {
  const out = [];
  for (const m of meshes) {
    if (plain && !plain.includes(m.userData.m)) continue; if (NOEDGE.has(m.userData.m) || m.userData.m.startsWith("f_")) continue;
    const e = new THREE.EdgesGeometry(m.geometry, 32), a = e.attributes.position.array, n = a.length / 6, up = new Map(), par = [];
    const find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, key = (o) => { const k = `${Math.round(a[o] * 4)},${Math.round(a[o + 1] * 4)},${Math.round(a[o + 2] * 4)}`; let i = up.get(k); if (i == null) { i = par.length; par.push(i); up.set(k, i); } return i; };
    const seg = []; for (let i = 0; i < n; i++) { const p = key(i * 6), q = key(i * 6 + 3); par[find(p)] = find(q); seg.push(p); }
    const box = new Map(), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { const r = find(seg[i]); let b = box.get(r); if (!b) box.set(r, (b = new THREE.Box3())); b.expandByPoint(v.fromArray(a, i * 6)); b.expandByPoint(v.fromArray(a, i * 6 + 3)); }
    for (let i = 0; i < n; i++) if (box.get(find(seg[i])).getSize(v).length() >= min) for (let j = 0; j < 6; j++) out.push(a[i * 6 + j]);
    e.dispose();
  }
  return out.length ? new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(out, 3)) : null;
}
function lineFor(p, dev) {
  if (lines.has(p.id)) return lines.get(p.id);
  const key = p.set ? p.kind : p.id; if (!geoCache.has(key)) geoCache.set(key, edgeGeo(p.set ? p.set.pairs.map((q) => q[0]) : p.meshes, DEVICES[dev].xray.edge, DEVICES[dev].xray.plain?.[p.kind]));
  const g = geoCache.get(key); let l = null;
  if (g) { l = new THREE.LineSegments(g, lineMat[1]); l.layers.set(3); l.matrixAutoUpdate = false; l.frustumCulled = false; l.userData.pick = false; (p.set ? rack.group : p.group).add(l); }
  lines.set(p.id, l); return l;
}
function edges(dev) {
  for (const l of lines.values()) if (l) l.visible = false; if (!dev) return;
  const list = partsOf(dev); if (dev === "rack" && stage.inlay) for (const p of partsOf("server")) if (has(["s-chassis", "s-fans", "s-coldplates"], p.id)) list.push(p);
  for (const p of list) {
    if (view.focusMatch(p.id) || p.optional || DEVICES[dev].xray.noEdge?.includes(p.kind) || (p.set ? !p.item.visible : (p.op ?? 1) < 0.5 || p.hid)) continue;
    const l = lineFor(p, p.id.startsWith("s-") ? "server" : dev); if (!l) continue;
    l.visible = true; l.material = lineMat[has(DEVICES[dev].xray.covers, p.id) ? 0 : 1]; const o = p.set ? p.item.offset : p.ex; l.position.set(0, 0, 0); if (p.set) l.position.copy(p.item.pos); if (o) l.position.add(o); l.updateMatrix(); l.updateMatrixWorld(true);
  }
}

/* ------------------------------ exploded view: moving the parts ------------------------------ */
const rowParts = new Map();
function partsIn(dev, row) { if (!rowParts.has(row)) rowParts.set(row, partsOf(dev).filter((p) => has(row.ids, p.id))); return rowParts.get(row); }
const tmp = [0, 0, 0];
function apply(dev, k) { EX.k = k; put(dev, (row) => shareAt(dev, row, k)); guide(); drawSlider(); }
function put(dev, share) { // share: how far each row is out, 0 to 1
  const sets = new Set();
  for (const row of DEVICES[dev].rows) {
    const [x, y, z] = moveAt(row, share(row), tmp), zero = !x && !y && !z;
    for (const p of partsIn(dev, row)) {
      if (p.set) { p.item.offset.set(x, y, z); sets.add(p.set); continue; }
      p.ex = zero ? null : (p.ex || V3(0, 0, 0)).set(x, y, z);
      for (const m of p.meshes) { m.position.set(x, y, z); m.updateMatrix(); m.updateMatrixWorld(true); }
    }
  }
  for (const s of sets) s.update((id) => !view.focusMatch(id));
  if (stage.inlay) stage.place(); if (ports?.visible) showPorts(true); if (view.edgesOn) edges(onScreen());
  view.shadowDirty = true; view.invalidate(2);
}
/* where a part has gone, for labels and leader lines */
export function offsetOf(id) { const q = id.split("@")[0], p = parts.get(q) || [...parts.values()].find((x) => x.kind === q); return p ? (p.set ? null : p.ex) : null; }

function boxes(dev, k = FULL, share) { // every part at slider position k (100%), in world axes: [part, box]
  if (dev === "server") { stage.place(); stage.srvRoot.updateMatrixWorld(true); }
  const D = DEVICES[dev], out = [], dz = dev === "server" ? V3(0, 0, SLIDE * (1 - stage.st.slide)) : dev === "cdu" ? ext.cduRest() : V3(0, 0, 0), add = (p, o) => {
    if (p.set ? !p.item.visible && p.kind !== "server" : p.id === "c-clip" || p.optional) return; const x = p.set ? p.set.lbox.clone().translate(p.item.pos).translate(V3(...o)) : p.box.clone().translate(V3(...o));
    if (!p.set) { p.group.updateWorldMatrix(true, false); x.applyMatrix4(p.group.matrixWorld); } out.push([p, x.translate(dz)]);
  };
  for (const row of D.rows) { const o = share ? moveAt(row, share(row)) : offsetAt(dev, row, k); for (const p of partsIn(dev, row)) add(p, o); }
  for (const p of partsOf(dev)) if (D.stays.includes(p.id)) add(p, [0, 0, 0]); return out;
}
const union = (list) => list.reduce((b, [, x]) => b.union(x), new THREE.Box3());
/* closest camera that still shows all boxes, looking along dir */
function tightPose(list, dir, ins, pad) {
  const d = dir.clone().normalize(), rt = V3(0, 1, 0).cross(d).normalize(), u = d.clone().cross(rt), tan = Math.tan((view.cam.fov * Math.PI) / 360), hv = (tan * (view.h - ins.t - ins.b)) / view.h / pad, hh = (tan * (view.w - ins.l - ins.r)) / view.h / pad, pts = [];
  for (const [, b] of list) for (let i = 0; i < 8; i++) pts.push(V3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z));
  const c = union(list).getCenter(V3(0, 0, 0)), q = V3(0, 0, 0); let D = 0;
  for (let n = 0; n < 14; n++) {
    D = 0; for (const p of pts) { q.copy(p).sub(c); const z = q.dot(d); D = Math.max(D, z + Math.abs(q.dot(rt)) / hh, z + Math.abs(q.dot(u)) / hv); }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { q.copy(p).sub(c); const w = D - q.dot(d), x = q.dot(rt) / w, y = q.dot(u) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    c.addScaledVector(rt, ((x0 + x1) / 2) * D * 0.9).addScaledVector(u, ((y0 + y1) / 2) * D * 0.9);
  }
  return { target: c, pos: c.clone().addScaledVector(d, Math.max(D, view.ctl.minDistance)), off: new THREE.Vector2((ins.r - ins.l) / 2, (ins.b - ins.t) / 2) };
}
function fly(face = EX.face, ms = 1500) {
  const dev = device(); if (!dev) return; EX.face = face; const D = DEVICES[dev], cut = D.cut?.[face], list = boxes(dev).filter(([p]) => !cut || !has(cut, p.id));
  view.inset = inset(true); S2.fitBox = union(list); S2.view = null; S2.lside = null; view.go(tightPose(list, V3(...D.dir[face]), view.inset, 1.03), ms);
}
function flyX(f, ms = 1300) { // the whole rack, a little from the side, for X-ray
  const D = DEVICES.rack.xray, list = partsOf("rack").filter((p) => p.id === "frame").map((p) => [p, p.box.clone()]); view.inset = inset(true); S2.fitBox = union(list); S2.view = f === "rear" ? "isoRear" : "iso"; S2.lside = null; view.go(tightPose(list, V3(...D.dir[f]), view.inset, 1.04), ms);
}
let saved = null, anim = null, spare = null;
function limits(dev) {
  saved = { bounds: view.bounds, keepOut: view.keepOut, min: view.ctl.minDistance, max: view.ctl.maxDistance, ...(view.camAnim && view.pose ? { target: view.pose.target, pos: view.pose.pos, off: view.pose.off } : { target: view.ctl.target.clone(), pos: view.cam.position.clone(), off: view.off.clone() }), fit: S2.fitBox, view: S2.view };
  const a = union(boxes(dev)).expandByScalar(150); a.min.y = Math.max(a.min.y, -100); view.bounds = a; view.keepOut = null; view.ctl.maxDistance = saved.max * 1.8;
}
function restore() { if (!saved) return; Object.assign(view, { bounds: saved.bounds, keepOut: saved.keepOut }); view.ctl.minDistance = saved.min; view.ctl.maxDistance = saved.max; }
function lid(dev) { // the lid is off in the normal view of server and CDU, and on in X-ray and exploded view
  const on = XR.on || EX.on; stage.keepLid = on && !!device();
  if (dev === "server" && stage.srv) { if (on) { const g = stage.srv.groups.lid; view.stop(g.userData.a); g.position.y = 0; stage.off["s-lid"] = 0; g.updateMatrixWorld(true); } stage.serverState({ open: true }); }
  if (dev === "nvl") stage.fade("n-lid", on ? 1 : 0, 300);
  if (dev === "cdu") { stage.fade("c-lid", on || ext.E.cur?.lid !== 0 ? 1 : 0, 300); stage.fade("c-clip", XR.on && XR.sys === "power" ? 1 : 0, 300); }
}
function run(to, ms, done) { view.stop(anim); const from = EX.k, dev = EX.dev; anim = view.animate(ms, (k) => apply(dev, from + (to - from) * k), done, (t) => t); }
export function openExplode(side) {
  const dev = device(); if (!dev || EX.on) return; Object.assign(EX, { on: true, k: 0, dev, step: -1, face: side || (view.cam.position.z < view.ctl.target.z ? "rear" : "front") }); stage.setHidden([]);
  if (S2.sel) { S2.sel = null; hideCard(); } flow(null); limits(dev); lid(dev); UI.slot = "ex"; UI.hinted && hintSeen(); stage.focus(null); relabel(); fly(EX.face); clearTimeout(spare); spare = setTimeout(() => EX.on && run(FULL, 2600), reduced() ? 0 : 350); sync();
}
function finish(back) {
  const dev = EX.dev; view.stop(anim); clearTimeout(spare); apply(dev, 0); Object.assign(EX, { on: false, dev: null, step: -1 }); restore(); if (UI.slot === "ex") UI.slot = null; if (!back) saved = null;
}
export function closeExplode() {
  if (!EX.on) return; const dev = EX.dev; clearTimeout(spare); EX.step = -1; if (S2.sel) { S2.sel = null; hideCard(); } setLabels([]); stage.focus(null); UI.slot = null; EX.closing = true;
  if (saved) { S2.fitBox = saved.fit; view.go({ target: saved.target, pos: saved.pos, off: saved.off }, 1500); S2.view = saved.view; }
  run(0, 1500, () => { EX.closing = false; finish(true); lid(dev); stage.focus(null); relabel(); sync(); }); sync();
}
/* leave at once, for a jump to another place or to a lesson */
export function snap() { if (!EX.on) return; EX.closing = false; finish(false); setLabels([]); stage.keepLid = XR.on; }
export function off() { endLesson(); snap(); if (XR.on) { XR.on = false; stage.keepLid = false; if (UI.slot === "xr") UI.slot = null; } XR.live = null; guide(null); list(false); }

/* ------------------------------ lessons that use these views (lesson_looks.js) ------------------------------ */
const outRow = (row) => ((LS.pic?.out || []).some((id) => row.ids.includes(id)) && !LS.closing ? 1 : 0);
function moveRows(ms, done) { // rows leave in service order and come back in reverse
  view.stop(LS.anim); const D = DEVICES[LS.dev], from = new Map(D.rows.map((r) => [r, LS.t.get(r) || 0])), go2 = D.rows.filter((r) => from.get(r) !== outRow(r)).sort((a, b) => a.g - b.g), out = go2.filter((r) => outRow(r)), back = go2.filter((r) => !outRow(r)).reverse(), n = Math.max(out.length, back.length, 1), d = 1 / (1 + 0.16 * (n - 1));
  const at = new Map(); for (const l of [out, back]) l.forEach((r, i) => at.set(r, i * 0.16 * d));
  LS.anim = view.animate(ms, (k) => { for (const r of go2) { const u = Math.min(1, Math.max(0, (k - at.get(r)) / d)), a = from.get(r), b = outRow(r); LS.t.set(r, k >= 1 ? b : a + (b - a) * u); } put(LS.dev, (r) => LS.t.get(r) || 0); }, done, (t) => t);
}
export function picture(o, labels) {
  const p = o.pic, dev = p.dev, sc = p.scene || o; clearTimeout(S2.ft); clearTimeout(LS.wait); if (!(LS.on && LS.dev === dev)) off(); snap(); XR.on = false;
  const fresh = !LS.on; Object.assign(LS, { on: true, dev, pic: p, closing: false }); view.stop(LS.anim); stage.keepLid = true; flow(null); setLabels([]); const lb = p.labels || labels || [], ms = p.out || !fresh ? 1500 : 0;
  if (BENCH[dev]) ext.scene({ w: dev, view: o.view, hide: p.skin ? [...ext.SKIN, "i-ats"] : [] }, []);
  else if (dev === "cdu") { ext.scene({ ...sc, flow: null, focus: p.xr ? null : sc.focus }, []); stage.fade("c-lid", 1, 200); }
  else { ext.leave(); if (dev === "server") { stage.openServer({}); flat(); stage.serverState({ open: true }); } else { stage.closeServer(); stage.setHidden(p.gone || []); } stage.focus(p.xr ? null : o.focus || null); }
  if (dev !== "rack") for (const q of DEVICES[dev].rows) for (const id of q.ids) if (id !== "c-clip" && !BENCH[dev]) stage.fade(id, p.hide && has(p.hide, id) ? 0 : 1, 700);
  if (p.fit) fitTo(p, lb.length); else if (dev !== "cdu" && !BENCH[dev]) ui.fly(o.view, !!lb.length);
  setLabels(lb); S2.lside = null; const start = () => moveRows(ms, () => { if (p.then === "close") LS.wait = setTimeout(() => LS.pic === p && LS.on && closeAll(o, lb), reduced() ? 0 : 2600); });
  const slow = dev === "server" && stage.st.slide < 1 && !reduced(); if (reduced()) start(); else LS.wait = setTimeout(() => LS.on && LS.pic === p && start(), slow ? 1000 : 60);
  const f = p.scene ? p.scene.flow : o.flow; if (f && !(p.out && p.out.length > 1)) S2.ft = setTimeout(() => LS.on && LS.pic === p && flow(f), reduced() ? 0 : slow ? 1700 : 1100);
  S2.scene = o; nav();
}
function closeAll(o, lb) { LS.closing = true; stage.fade("s-lid", 1, 200); moveRows(1700); ui.fly(o.view, !!lb.length, 1700); }
const flat = () => { const g = stage.srv.groups.lid; view.stop(g.userData.a); g.position.y = 0; stage.off["s-lid"] = 0; g.updateMatrixWorld(true); };
function fitTo(p, withLabels, ms = 1500) { const l = boxes(LS.dev, 0, outRow).filter(([q]) => has(p.fit, q.id)); view.inset = inset(!!withLabels); S2.fitBox = union(l); S2.view = null; view.go(tightPose(l, V3(...(p.dir || DEVICES[LS.dev].dir[p.side])), view.inset, 1.03), ms); }
export function endLesson() {
  if (!LS.on) return; const dev = LS.dev; view.stop(LS.anim); clearTimeout(LS.wait); LS.closing = false; put(dev, () => 0); LS.t.clear(); if (LS.pic?.gone) stage.setHidden([]); LS.on = false; LS.pic = null; stage.keepLid = false;
  if (dev !== "rack") for (const p of partsOf(dev)) if (p.op != null && p.op < 1 && !p.hid && !p.optional && !["c-caps", "c-clip"].includes(p.id)) stage.fade(p.id, 1, 1);
  if (dev === "server") stage.serverState({ open: true }); if (dev === "cdu") stage.fade("c-lid", ext.E.cur?.lid === 0 ? 0 : 1, 300); stage.focus(null);
}
export const inLesson = () => LS.on;
/* the window changed size during such a lesson */
export function refitLesson() { const o = S2.scene, p = LS.pic; if (!p) return; const n = S2.labels.length; if (p.fit && !LS.closing) fitTo(p, n, 0); else if (LS.dev === "cdu") ext.refit(); else ui.fly(o.view, !!n, 0); }

/* ------------------------------ step through, hover, guide line ------------------------------ */
const rowName = (row) => { const id = row.ids[0]; return L.plural[id] || TEXT.parts[id]?.name || TEXT.parts[kindOf(id)]?.name || id; };
const rowOf = (dev, id) => DEVICES[dev].rows.findIndex((r) => has(r.ids, id));
const stepRows = () => DEVICES[EX.dev].rows.map((r, i) => i).filter((i) => partsIn(EX.dev, DEVICES[EX.dev].rows[i]).some((p) => (p.set ? p.item.visible : (p.op ?? 1) > 0.5 && !p.hid)));
function step(d) {
  if (!EX.on || EX.closing) return; if (S2.sel) { S2.sel = null; hideCard(); } const r = stepRows(), at = r.indexOf(EX.step), n = at + d; if (EX.k < FULL && !(anim && view.anims.has(anim))) run(FULL, 900);
  if (n < 0 || n >= r.length) EX.step = -1; else EX.step = r[n]; const row = EX.step < 0 ? null : DEVICES[EX.dev].rows[EX.step]; stage.focus(row ? row.ids : null); relabel(); guide(); sync();
}
let gl, hov = null;
function guide(id) { // from the part back to its home, only from 60% on and only for one part
  if (id !== undefined) hov = id; const want = EX.on && EX.k >= 0.6 ? hov || S2.sel || (EX.step >= 0 ? DEVICES[EX.dev].rows[EX.step].ids[0] : null) : null;
  if (gl) gl.visible = false; view.top = !!want || !!ext.sim.n; if (!want) return void view.invalidate();
  const i = rowOf(EX.dev, want); if (i < 0) return; const row = DEVICES[EX.dev].rows[i], pts = [], list2 = partsIn(EX.dev, row).filter((p) => p.id === want || kindOf(want) === want), use = list2.length ? list2 : partsIn(EX.dev, row);
  for (const p of use.slice(0, 4)) {
    if (p.set && !p.item.visible) continue; const o = p.set ? p.item.offset : p.ex; if (!o) continue; const c = view.boxOf([p.id]).getCenter(V3(0, 0, 0)), now = [o.x, o.y, o.z]; let a = c.clone();
    for (const [ax, v] of row.go.slice().reverse()) { const n = a.clone(); n[ax] -= now["xyz".indexOf(ax)]; pts.push(a, n); a = n; }
  }
  if (!gl) { gl = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0x0a5a8c, dashSize: 16, gapSize: 10, transparent: true, opacity: 0.85, depthTest: false, toneMapped: false })); gl.layers.set(2); gl.frustumCulled = false; gl.renderOrder = 8; view.scene.add(gl); }
  gl.geometry.dispose(); gl.geometry = new THREE.BufferGeometry().setFromPoints(pts); gl.computeLineDistances(); const far = view.cam.position.distanceTo(view.ctl.target); gl.material.dashSize = far / 160; gl.material.gapSize = far / 260; gl.visible = pts.length > 0; view.invalidate(2);
}
export function hover(id, ghost) { const n = EX.on && !ghost ? id || null : null; if (n !== hov) guide(n); }

/* ------------------------------ labels ------------------------------ */
const nameOf = (id) => { if (L.short[id]) return L.short[id]; const n = TEXT.parts[id]?.name || entry(id)?.name || id; return n; };
export function relabel() {
  const dev = device(); if (!dev || S2.sel || S2.card) return; let l = [];
  const sy = !EX.closing && XR.on && sysOf(dev);
  if (EX.on && !EX.closing && !(sy && EX.step < 0)) { const r = EX.step >= 0 && DEVICES[dev].rows[EX.step]; l = r ? [firstOf(dev, r)].map((id) => [id, rowName(r)]) : DEVICES[dev].labels[EX.face].map((id) => [id, nameOf(id)]); }
  else if (sy) { l = sy ? sy.labels.map((x) => (Array.isArray(x) ? [x[0], L[x[1]]] : [x, nameOf(x)])) : []; }
  setLabels(narrow() ? l.slice(0, 3) : l); S2.lside = null;
}
const MID = { server: "server:9", nvl: "nvl:5", ps: "ps:42", cart: "cart:4", whip: "whip:42" };
const firstOf = (dev, row) => { const id = row.ids[0]; return MID[id] || (partsIn(dev, row).find((p) => (p.set ? p.item.visible : 1)) || {}).id || id; };

/* ------------------------------ X-ray ------------------------------ */
export function xray(on, sys = XR.sys) {
  const dev = device(); if (!dev) return; const was = XR.on; XR.on = on; if (on) { XR.sys = sys; UI.slot = "xr"; } else { if (UI.slot === "xr") UI.slot = null; XR.live = null; flow(null); }
  if (was !== on && S2.sel) { S2.sel = null; hideCard(); } stage.setHidden([]); if (on && dev === "rack" && !EX.on && !was) flyX(sysOf(dev)?.face || (view.cam.position.z < 0 ? "rear" : "front")); lid(dev); stage.focus(S2.sel ? [S2.sel] : null); EX.step = -1; relabel(); sync();
}
function pickSys(s) {
  const dev = device(); if (S2.sel) { S2.sel = null; hideCard(); } XR.sys = XR.sys === s ? null : s; XR.live = null; flow(null); lid(dev); stage.focus(null); EX.step = -1; relabel();
  const f = XR.sys && DEVICES[dev].xray.sys[XR.sys]?.face; if (dev === "rack" && f && !EX.on) { const back = view.cam.position.z < 0; if (back !== (f === "rear")) face(f); } sync();
}
/* flows that follow a whole system. Curves come from the existing models */
const S = (pts, c) => ({ pts, c, local: true }), W = (pts, c) => ({ pts, c }), T = () => flows(stage), all = (...n) => { const t = T(), f = n.map((k) => t[k]()); return f.flatMap((x) => x.paths); };
const leg = (...c) => c.map((k) => [k, { power: L.sys.power, cool: TEXT.ui.cool, warm: TEXT.ui.warm, nv: L.sys.nvlink, air: L.air }[k]]);
Object.assign(FLOWX, {
  xrPower: () => ({ paths: all("powerWhip", "powerShelf", "powerBus"), legend: leg("power"), size: 44 }),
  xrLiquid: () => ({ paths: all("coolHose", "coolUp", "warmDown", "warmHose"), legend: leg("cool", "warm"), size: 44, speed: 260 }),
  xrAir: () => ({ paths: [2050, 1750, 1350, 760, 560].map((y) => [W([[y % 3 ? 90 : -90, y, 900], [y % 3 ? 90 : -90, y, 400], [y % 3 ? 90 : -90, y, -300], [y % 3 ? 90 : -90, y, -900]], "air")]), legend: leg("air"), size: 44, speed: 260 }),
  xsPower: () => ({ paths: [[S(srvCurves.busIn, "power"), S(srvCurves.red, "power")], [S(srvCurves.pdbA, "power")], [S(srvCurves.pdbB, "power")]], legend: leg("power"), size: 18, speed: 100, gap: 26 }),
  xsLiquid: () => { const c = srvCurves, r = (a) => a.slice().reverse(), i = c.hoseIn[0], o = c.hoseOut[0]; return { paths: [[S([[i[0], i[1], -60], ...c.hoseIn], "cool"), S(c.inA, "cool"), S(c.plateA.slice(0, 7), "cool"), S(c.plateA.slice(6), "warm"), S(c.outA, "warm")], [S(c.inB, "cool"), S(c.plateB.slice(0, 7), "cool"), S(c.plateB.slice(6), "warm"), S(c.outB, "warm")], [S([...r(c.hoseOut), [o[0], o[1], -60]], "warm")]], legend: leg("cool", "warm"), size: 16, speed: 110, gap: 50 }; },
  xsAir: () => ({ paths: srvCurves.fans.filter((_, i) => i % 2 === 0).map(([x, y]) => [S([[x, y + 12, 860], [x, y + 14, 560], [x, y + 14, 330], [x, y + 14, -60]], "air")]), legend: leg("air"), size: 16, speed: 130, gap: 60 }),
  xsNvlink: () => ({ paths: srvCurves.nv.map((p) => [S(p, "nv")]), legend: leg("nv"), size: 14, speed: 80, gap: 24 }),
});

/* ------------------------------ Places ------------------------------ */
const AUTO = new Set(["ps", "chip"]); // these show nothing while closed, so they open by themselves
export function go(id, quiet) {
  list(false); endLesson(); snap(); S2.mode = "explore"; S2.lesson && (S2.back = true); XR.live = null; const keep = XR.on, dev2 = !!DEVICES[id]; hintSeen(); if (keep && dev2) UI.slot = "xr"; S2.sel = null; stage.keepLid = keep && dev2;
  if (id === "server") inside(); else if (id === "rack") toRack("iso"); else { ext.open(id); if (dev2) { lid(id); if (BENCH[id]) home(id, "front"); } }
  if (narrow() && (id === "server" || id === "cdu")) { const l = boxes(id, 0); view.inset = inset(false); S2.fitBox = union(l); const q = tightPose(l, V3(-0.3, 1, 0.62), view.inset, 1); view.ctl.maxDistance = Math.max(view.ctl.maxDistance, q.pos.distanceTo(q.target) * 1.4); view.go(q, 1500); } // the wide desktop view would be cut off on a phone
  relabel(); sync(); if (AUTO.has(id) && !keep && !quiet) openExplode("front");
}
/* normal, closed view of one of the interiors */
function home(dev, f, ms = 1300) { const l = boxes(dev, 0); view.inset = inset(!!S2.labels.length); S2.fitBox = union(l); S2.view = f === "rear" ? "bRear" : "bFront"; S2.lside = null; const q = tightPose(l, V3(...DEVICES[dev].dir[f]), view.inset, 1.12); view.ctl.maxDistance = Math.max(3600, q.pos.distanceTo(q.target) * 1.4); view.go(q, ms); }
export const up = () => { const p = place(); if (p === "hall") return false; go(p === "pod" || p === "over" || p === "icdu" || p === "live" ? "hall" : p === "rack" ? "pod" : p === "water" ? "cdu" : p === "chip" ? "server" : "rack"); return true; };
function face(f) {
  const dev = device(); if (EX.on) { EX.face = f; relabel(); fly(f); return sync(); }
  if (BENCH[dev]) { S2.sel = null; hideCard(); stage.focus(null); relabel(); home(dev, f); } else if (dev === "cdu") { S2.sel = null; hideCard(); ext.navItems()[f === "rear" ? 1 : 0][1](); lid("cdu"); } else if (dev === "server") { inside(); S2.view = f === "rear" ? "serverRear" : "serverFront"; ui.fly(S2.view, !!S2.labels.length); } else if (dev === "rack") { toRack(f); if (XR.on) flyX(f); }
  UI.face = f; relabel(); sync();
}

/* ------------------------------ the bar, its slot, the Places button ------------------------------ */
const ui = {}; let bar, slot, placesB, menuL, hint, rng, nm, stops, exSlot;
const badge = (t) => el("span", { class: "mark our", title: t, tabindex: 0 }, TEXT.ui.our);
function drawSlider() { if (document.activeElement !== rng || (anim && view.anims.has(anim))) rng.value = Math.round(EX.k * 100); rng.style.setProperty("--p", EX.k * 100 + "%"); [...stops.children].forEach((b, i) => b.classList.toggle("on", Math.abs(EX.k - i / 2) < 0.02)); }
function make() {
  bar = el("div", { id: "vbar", role: "toolbar", "aria-label": L.view }); slot = el("div", { id: "slot", hidden: true }); menuL = el("div", { id: "plist", hidden: true }); hint = el("div", { id: "hint", hidden: true });
  placesB = btn("", () => list(!UI.list), "", { "aria-haspopup": "true", "aria-expanded": "false" });
  rng = el("input", { type: "range", min: 0, max: 100, step: 1, value: 0, "aria-label": L.slider }); nm = el("b", { class: "nm", "aria-live": "polite" });
  rng.addEventListener("input", () => { if (!EX.on || EX.closing) return; view.stop(anim); clearTimeout(spare); let v = +rng.value; if (reduced()) rng.value = v = v < 25 ? 0 : v < 75 ? 50 : 100; apply(EX.dev, v / 100); });
  rng.addEventListener("change", () => { if (!EX.on || EX.closing) return; const v = +rng.value; for (const s of [0, 50, 100]) if (Math.abs(v - s) <= 5 && v !== s) run(s / 100, 220); });
  stops = el("div", { class: "stops3" }, L.stops.map((t, i) => btn(t, () => EX.on && !EX.closing && run(i / 2, Math.abs(EX.k - i / 2) * 2200 + 200))));
  exSlot = el("div", { class: "exs" }, el("div", { class: "sld" }, rng, stops), el("div", { class: "stp" }, btn("‹", () => step(-1), "ghost ar", { "aria-label": L.back, title: L.back }), nm, btn("›", () => step(1), "ghost ar", { "aria-label": L.next, title: L.next })));
}
function drawSlot(dev) {
  const s = !EX.closing && dev ? UI.slot : null; slot.hidden = !(s === "ex" ? EX.on : s === "xr" ? XR.on : false); if (slot.hidden) return; hint.hidden = true; slot.className = s;
  if (s === "ex") { const r = EX.step >= 0 && DEVICES[EX.dev].rows[EX.step]; nm.textContent = r ? rowName(r) : L.step; nm.classList.toggle("none", !r); const own = !["rack", "ps", "chip"].includes(EX.dev) && badge(L.order); slot.replaceChildren(...[exSlot, own].filter(Boolean)); drawSlider(); return; }
  const X = DEVICES[dev].xray.sys, cur = X[XR.sys], chips = SYSTEMS.filter((k) => X[k]).map((k) => btn(L.sys[k], () => pickSys(k), "sy sy-" + k + (XR.sys === k ? " on" : ""), { "aria-pressed": String(XR.sys === k) }));
  slot.replaceChildren(el("div", { class: "sys", role: "group", "aria-label": L.system }, chips), ...(cur?.flow && !EX.on ? [btn(XR.play ? L.stop : L.play, () => { XR.play = !XR.play; XR.live = null; flow(null); sync(); }, "ghost play" + (XR.play ? " on" : ""), { "aria-pressed": String(XR.play) })] : []), ...(cur?.mark ? [badge(L.path)] : []));
}
function list(on) {
  UI.list = on; menuL.hidden = !on; placesB.setAttribute("aria-expanded", String(on)); if (!on) return; const p = place();
  menuL.replaceChildren(...L.list.map(([id, t, lv]) => btn(t, () => go(id), "row" + (id === p && S2.mode === "explore" ? " on" : ""), { style: `padding-left:${12 + lv * 18}px`, "aria-current": id === p ? "true" : null })));
}
const trail = { hall: ["hall"], chip: ["server", "chip"], pod: ["hall", "pod"], rack: ["pod", "rack"], server: ["rack", "server"], ps: ["rack", "ps"], nvl: ["rack", "nvl"], cdu: ["rack", "cdu"], water: ["cdu", "water"], over: ["hall", "over"], icdu: ["hall", "icdu"], live: ["live"] };
function hintSeen() { try { localStorage.setItem("xe9712.hint", "1"); } catch {} hint.hidden = true; }
function showHint() { let seen = UI.hinted; try { seen ||= !!localStorage.getItem("xe9712.hint"); } catch {} if (seen || S2.mode !== "explore") return; UI.hinted = true; hint.textContent = matchMedia("(pointer:coarse)").matches ? L.hintTouch : L.hint; hint.hidden = false; const end = () => { hintSeen(); view.canvas.removeEventListener("pointerdown", end); }; view.canvas.addEventListener("pointerdown", end); setTimeout(end, 9000); }

/* called at the end of every navigation step (from nav in ui.js) */
export function sync() {
  const dev = device(), ex = S2.mode === "explore", p = place(); document.body.classList.toggle("look", active());
  const nm2 = (id) => L.list.find((x) => x[0] === id)[1]; placesB.replaceChildren(el("span", { class: "pin", "aria-hidden": "true" }), el("span", { class: "tr" }, S2.mode === "learn" ? L.places : trail[p].slice(narrow() ? -1 : 0).map(nm2).join(" › ")), el("i", { class: "car", "aria-hidden": "true" }));
  const items = []; if (ex && dev) {
    const z = EX.on ? EX.face : { front: "front", rear: "rear", cFront: "front", cRear: "rear", bFront: "front", bRear: "rear", serverFront: "front", serverRear: "rear", iso: XR.on ? "front" : "", isoRear: "rear" }[S2.view], b = (t, f, on, cls = "") => btn(t, f, cls + (on ? " on" : ""), { "aria-pressed": String(!!on) });
    items.push(el("div", { class: "seg2", role: "group" }, b(L.front, () => face("front"), z === "front"), b(L.rear, () => face("rear"), z === "rear")));
    items.push(b(L.explode, () => (!EX.on ? openExplode() : EX.closing ? 0 : UI.slot !== "ex" ? ((UI.slot = "ex"), sync()) : closeExplode()), EX.on && !EX.closing));
    items.push(b(L.xray, () => (XR.on && UI.slot !== "xr" ? ((UI.slot = "xr"), sync()) : xray(!XR.on)), XR.on));
  } else if (ex && ext.world) { const seg = (l, c = "") => l.length && items.push(el("div", { class: "seg2" + c, role: "group" }, l.map(([t, f, v, k]) => btn(t, f, (v ? "on" : "") + (k ? " sy-" + k : ""), { "aria-pressed": String(!!v) })))); seg(ext.navItems()); seg(ext.sysItems(), " sys2"); }
  bar.replaceChildren(...items); bar.hidden = !items.length; drawSlot(ex ? dev : null); ex && showHint(); ui.address?.(); if (p === "live") hint.hidden = true;
  /* flow of the chosen system: only while the device is closed */
  const f = ex && dev && XR.on && XR.play && !EX.on && !S2.sel ? DEVICES[dev].xray.sys[XR.sys]?.flow : null;
  if (f && dev === "server" && stage.st.slide < 1) { clearTimeout(UI.t); UI.t = setTimeout(sync, 400); return; }
  if (f && (XR.live !== f || !stage.flow)) { XR.live = f; flow(f); } else if (!f && XR.live) { XR.live = null; flow(null); }
}
export const slotOpen = () => !!UI.slot && !EX.closing && !!device(), isOn = () => active(), state = { EX, XR, UI, DEVICES };
export function init(fns) {
  L = TEXT.look; Object.assign(ui, fns); make(); flowsInside(leg); stage.look = { focus }; $("#ui").append(slot, bar, hint, menuL);
  addEventListener("pointerdown", (e) => { if (UI.list && !menuL.contains(e.target) && !placesB.contains(e.target)) list(false); }, true);
  return placesB;
}
/* a click on a part while the device is exploded: the part keeps its place, the rest fades */
export const inDevice = (id) => EX.on && !EX.closing && (rowOf(EX.dev, TEXT.parts[id]?.target || id) >= 0 || DEVICES[EX.dev].stays.includes(kindOf(id)));
export const refit = (ms = 0) => fly(EX.face, ms);
export function selectHere(id) { EX.step = -1; stage.focus([id]); guide(null); fly(EX.face, 700); }
export function escape() { if (UI.list) { list(false); return true; } if (EX.on) { closeExplode(); return true; } return up(); }
/* used by the automatic tests */
export const math = { offsetAt };
export const test = { LS, boxes, apply: (k) => apply(EX.dev, k), pickSys, step, face, partsIn, partsOf, rowParts, edgesFor: () => lines };
