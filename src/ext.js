/* Parts B and C: which world is on screen (rack, CDU, water, SuperPOD), what is visible in it, and its camera views.
   Nothing here is built until a chapter of Part B or C, or one of its parts, is opened. */
import * as THREE from "three";
import { parts, curveOf, kindOf, M } from "./engine.js";
import { FLOWX, COL } from "./stage.js";
import { cduMaterials, buildCdu, PATH } from "./cdu.js";
import { waterMaterials, buildRackHoses, buildWater, buildKit, ROUTE, ASM, outlines } from "./water.js";
import { view, stage, rack, VIEWS, V3, B, S2, fly, setLabels, flow, nav, el, btn, TEXT, $, hideCard } from "./ui.js";
import { pod } from "./pod.js";
import { hall } from "./hall.js";
import { BENCH, show as showInside, hide as hideInside, anchorInside, ownsInside, groupOf } from "./inside.js";
import { live } from "./live.js";

const E = { world: null, built: {}, assume: true, valve: 1, tags: [], cur: null };
const HOME = V => new THREE.Vector3(0, 97, 457), OUT = 1150;
const REAR_OFF = ["whip", "srb", "bracket", "cart", "shroud"];
let C, H, W, K, KA, FL; // groups: CDU, rack hoses, water, kit, crate, liquid
const POS = { in: [0, 97, 457], out: [0, 97, 457 + OUT], crate: [0, 214, 1800] };

/* ------------------------------ build on demand ------------------------------ */
function needCdu() {
  if (E.built.cdu) return; E.built.cdu = 1; cduMaterials(); waterMaterials(); const sc = view.scene;
  C = buildCdu(sc); H = buildRackHoses(sc); K = buildKit(sc); K.position.set(...POS.in); KA = new THREE.Group(); sc.add(KA); KA.position.set(...POS.crate);
  for (const id of ["k-pallet", "k-foamb", "k-foamt", "k-box"]) { const p = parts.get(id); p.group = KA; p.meshes.forEach((m) => KA.add(m)); }
  for (const p of parts.values()) if (p.ext === "kit" || p.id === "c-caps" || p.ext === "hose") { p.hid = true; p.meshes.forEach((m) => (m.visible = false)); }
  FL = buildLiquid(); C.add(FL.group); C.visible = H.visible = K.visible = KA.visible = false; C.position.set(...POS.in);
  view.focus(view.focusIds); applyAssume();
}
function needWater() { needCdu(); if (E.built.water) return; E.built.water = 1; W = buildWater(view.scene); W.visible = false; view.focus(view.focusIds); applyAssume(); }

/* ------------------------------ visibility ------------------------------ */
const has = (list, id) => !!list && list.some((q) => id === q || kindOf(id) === q);
function setParts(o) {
  const show = o.show || [], hide = o.hide || [], cIn = o.pos === "in" || !o.pos;
  for (const p of parts.values()) {
    if (!p.ext || p.ext === "hall") continue; let v = 1;
    if (p.ext === "kit") v = has(show, p.id) ? 1 : 0;
    else if (p.ext === "hose") v = has(show, p.id) ? 1 : 0;
    else if (p.id === "c-lid") v = o.lid === 0 && !stage.keepLid ? 0 : 1;
    else if (p.id === "c-caps") v = has(show, p.id) ? 1 : 0;
    if (has(hide, p.id)) v = 0;
    stage.fade(p.id, v, o.fast ? 1 : 450);
  }
}
function moveCdu(pos, ms = 1000, from) {
  const a = from ? new THREE.Vector3(...POS[from]) : C.position.clone(), b = new THREE.Vector3(...POS[pos]); view.stop(E.mv); C.userData.at = pos;
  if (a.distanceTo(b) < 1) { C.position.copy(b); C.updateMatrixWorld(true); return; }
  E.mv = view.animate(ms, (k) => { C.position.lerpVectors(a, b, k); C.updateMatrixWorld(true); }, () => { view.shadowDirty = true; view.invalidate(2); });
}
function rackShown(on, centre) {
  if (on) { stage.lit = null; stage.showRack(true); } else { rack.group.visible = false; view.blob.visible = false; stage.lit = false; view.lights("server", centre || new THREE.Vector3(0, 180, POS.out[2] - 425)); view.shadowDirty = true; }
}
function limits(min, max, box, keep = null) { view.bounds = box; view.keepOut = keep; view.ctl.minDistance = min; view.ctl.maxDistance = max; }

/* ------------------------------ enter and leave ------------------------------ */
function enter(world) {
  if (world !== "pod" && E.world === "pod") pod.hide(); if (world !== "hall" && E.world === "hall") hall.hide(); if (world !== "live") live.hide();
  if (E.world !== world) document.body.dataset.world = world; if (!BENCH[world]) hideInside();
  E.world = world; view.cam.far = world === "cdu" ? 24e3 : world === "hall" ? 4e5 : world === "pod" ? 2e5 : 9e4; view.cam.near = world === "pod" || world === "hall" ? 120 : 20; view.cam.updateProjectionMatrix();
  if (world === "pod" || world === "hall" || world === "live") { if (C) C.visible = H.visible = K.visible = KA.visible = false; if (W) W.visible = false; stage.closeServer(); return; }
  if (BENCH[world]) { if (C) C.visible = H.visible = K.visible = KA.visible = false; if (W) W.visible = false; stage.mode !== "rack" && stage.closeServer(); view.cam.far = BENCH[world].big ? 9e4 : 24e3; view.cam.near = BENCH[world].big ? 40 : 20; view.cam.updateProjectionMatrix(); showInside(view, stage, world); applyAssume(); return; }
  world === "water" ? needWater() : needCdu(); stage.mode !== "rack" && stage.closeServer();
  C.visible = H.visible = K.visible = KA.visible = true; if (W) W.visible = world === "water";
}
function leave() {
  E.cur = null; tags([]); note(); live.hide(); if (!E.world) return; if (E.world === "pod") pod.hide(); if (E.world === "hall") hall.hide(); E.world = null; note(); delete document.body.dataset.world; stopSim();
  hideInside(); if (C) { C.visible = H.visible = K.visible = KA.visible = false; } if (W) W.visible = false; FL && (FL.group.visible = false);
  view.cam.far = 24e3; view.cam.near = 20; view.cam.updateProjectionMatrix(); stage.lit = null; stage.showRack(true); stage.rackBounds();
}

/* one of the interiors: power shelf, NVLink switch, chip */
function bench(o, labels) {
  clearTimeout(S2.ft); clearTimeout(E.t1); flow(null); stopSim(); E.cur = o; const big = BENCH[o.w].big; enter(o.w); stage.setHidden([]);
  if (big) { stage.lit = null; stage.showRack(true); rack.group.visible = o.w === "over"; view.blob.visible = false; view.lights("rack", V3(0, 1150, 0)); view.shadowDirty = true; limits(350, 16e3, o.w === "over" ? B(V3(-2900, -650, -3600), V3(2900, 4600, 2200)) : B(V3(-3600, 0, -2500), V3(3600, 3300, 2600)));
    const U = groupOf(o.w).userData.extra || {}; for (const k in U) { U[k].visible = k === "floor" ? !o.grp?.includes("under") : k === "opp" ? !o.grp?.includes("solo") : !!o.grp?.includes(k); U[k].traverse((m) => m.isMesh && (m.visible = U[k].visible)); }
    for (const p of parts.values()) if (p.ext === o.w) stage.fade(p.id, has(o.hide, p.id) || (p.optional && !has(o.show, p.id)) ? 0 : 1, 450);
  } else rackShown(false, V3(0, BENCH[o.w].y + 40, 0));
  if (!big) limits(120, 3600, B(V3(-420, 20, -560), V3(420, 620, 560))); if (o.w === "nvl" && !stage.keepLid) stage.fade("n-lid", 0, 1);
  stage.focus(o.focus || null); setLabels(labels || []); if (o.view) fly(o.view, !!labels?.length); else if (o.look) fly(partDir(o.look[0]), false, 1300, o.look); S2.lside = null;
  if (o.flow) S2.ft = setTimeout(() => E.cur === o && flow(o.flow), matchMedia("(prefers-reduced-motion: reduce)").matches || window.__reduced ? 0 : 1100);
  tags(o.w === "chip" ? [[0, 90 - 24, 210]] : []); finish(o);
}

/* ------------------------------ one scene of Part B ------------------------------ */
function scene(o, labels) {
  if (BENCH[o.w]) return bench(o, labels);
  clearTimeout(S2.ft); flow(null); stopSim(); E.cur = o; clearTimeout(E.t1);
  if (o.w === "live") { enter("live"); live.scene(o); finish(o); return; }
  if (o.w === "pod") { enter("pod"); pod.scene(o, labels); finish(o); return; }
  if (o.w === "hall") { enter("hall"); tags([]); hall.scene(o, labels); applyAssume(); hall.dashes(E.assume); finish(o); return; }
  const was = E.world; enter(o.w); view.stop(E.sh); view.stop(E.lf); for (const id of moved) { shift(id, "z", 0); shift(id, "y", 0); } moved.clear();
  const alone = !!o.alone, pos = o.pos || "in";
  if (!alone) { rackShown(true); } else rackShown(false, new THREE.Vector3(0, (pos === "crate" ? 214 : 97) + 85, POS[pos][2] - 425));
  stage.setHidden(["cdu", "hoses", ...(o.rackHide || [])]);
  FL.group.visible = !!o.sim && o.lid === 0;
  setParts({ ...o, fast: was !== o.w && alone }); if (o.look) { view.stop(E.mv); C.userData.at = pos; C.position.set(...POS[pos]); C.updateMatrixWorld(true); } else moveCdu(pos, o.moveMs || 1100, o.from);
  if (o.w === "water") limits(400, 16e3, B(V3(-6600, -300, -900), V3(700, 2200, 700))); else if (alone) limits(170, 3600, B(V3(-330, 60, POS[pos][2] - 1100), V3(330, 420, POS[pos][2] + 320))); else { limits(260, 9e3, B(V3(-420, 60, -700), V3(420, 2300, 1900))); }
  stage.focus(o.focus || null); if (o.tint) tint(o.tint);
  outlines.forEach((l) => (l.visible = E.assume && o.w === "water"));
  setLabels(labels || []); const L = !!labels?.length; if (o.look) fly(o.dir ? V3(...o.dir) : partDir(o.look[0]), L, 1500, o.look); else fly(o.view, L); S2.lside = null;
  if (o.act) ACT[o.act]?.(o); if (o.sim) startSim(o.sim);
  if (o.flow) S2.ft = setTimeout(() => { if (E.cur === o) flow(o.flow); }, matchMedia("(prefers-reduced-motion: reduce)").matches || window.__reduced ? 0 : 1100);
  tags(o.w === "water" ? o.tags || [] : []); finish(o);
}
function finish(o) { S2.scene = o; note(); nav(); }
/* colour whole groups of parts, for "who owns what" */
const tintMats = {};
function tint(map) {
  for (const [col, ids] of map) { const mat = (tintMats[col] ||= new THREE.MeshStandardMaterial({ color: +col, roughness: 0.6, metalness: 0.05 })); for (const p of parts.values()) if (!p.set && has(ids, p.id)) for (const m of p.meshes) { m.material = mat; m.layers.set(0); } }
  view.invalidate(3); clearTimeout(E.tt); E.tt = setTimeout(() => { if (E.cur?.tint === map) { for (const [col, ids] of map) for (const p of parts.values()) if (!p.set && has(ids, p.id)) for (const m of p.meshes) m.material = tintMats[col]; view.invalidate(3); } }, 900);
}

/* small scripted movements of chapter 11 */
const ACT = {
  unpack() { for (const id of ["k-box", "k-foamt"]) lift(id, 0, 1); E.t1 = setTimeout(() => { lift("k-box", 620); E.t1 = setTimeout(() => { stage.fade("k-box", 0, 500); lift("k-foamt", 420); E.t1 = setTimeout(() => stage.fade("k-foamt", 0, 500), 900); }, 1000); }, 1500); },
  clip() { slidePart("c-clip", -260, 0); }, hosesB() { for (const id of ["c-hose:bs", "c-hose:br"]) slidePart(id, -240, 0); }, hosesR() { for (const id of ["c-hose:s", "c-hose:r"]) slidePart(id, -240, 0); },
};
const moved = new Set();
function shift(id, axis, v) { const p = parts.get(id); moved.add(id); for (const m of p.meshes) { m.position[axis] = v; m.updateMatrix(); m.updateMatrixWorld(true); } }
function slidePart(id, from, to) { shift(id, "z", from); E.t1 = setTimeout(() => E.sh = view.animate(1300, (k) => shift(id, "z", from + (to - from) * k), () => { view.shadowDirty = true; view.invalidate(2); }), 1200); }
function lift(id, y, now) { const p = parts.get(id); if (now) { shift(id, "y", y); return; } const a = p.meshes[0].position.y; E.lf = view.animate(900, (k) => shift(id, "y", a + (y - a) * k)); }

/* ------------------------------ camera views ------------------------------ */
const cb = (x0, x1, y0, y1, z0, z1) => { const p = POS[E.cur?.pos || C.userData.at || "in"]; return B(V3(x0 + p[0], y0 + p[1], z0 + p[2]), V3(x1 + p[0], y1 + p[1], z1 + p[2])); };
Object.assign(FLOWX, {});
function views() {
  Object.assign(VIEWS, {
    cSlide: () => [B(V3(-375, 0, -300), V3(375, 1250, 1750)), V3(-0.75, 0.42, 1)],
    cFront: () => [cb(-250, 250, 0, 176, -60, 46), V3(-0.18, 0.14, 1)],
    cRear: () => [cb(-240, 240, 0, 178, -1010, -850), V3(0.2, 0.16, -1)],
    cOpen: () => [cb(-235, 235, 0, 178, -900, 46), V3(-0.55, 0.95, 0.75)],
    cOpenBack: () => [cb(-235, 235, 0, 178, -900, 46), V3(0.5, 0.95, -0.75)],
    cTop: () => [cb(-235, 235, 0, 178, -900, 46), V3(0, 1, 0.12)],
    cOpenR: () => [cb(-235, 235, 0, 178, -900, 46), V3(0.62, 0.9, 0.7)],
    cHx: () => [cb(-200, 230, 0, 178, -860, -440), V3(0.35, 0.95, -0.75)],
    cPumps: () => [cb(-225, 60, 0, 178, -500, -60), V3(-0.75, 0.75, 0.6)],
    cFill: () => [cb(-60, 235, 0, 178, -480, -60), V3(0.6, 0.85, 0.55)],
    cValve: () => [cb(-200, 230, 0, 178, -880, -640), V3(-0.25, 0.85, -0.9)],
    cSim: () => [cb(-340, 240, -80, 178, -960, 250), V3(-0.62, 0.8, 0.85)],
    cRackRear: () => [B(V3(-330, 60, -760), V3(330, 520, -420)), V3(0.32, 0.3, -1)],
    cRackFront: () => [B(V3(-370, 0, 300), V3(370, 520, 760)), V3(-0.45, 0.34, 1)],
    cSig: () => [cb(-300, 330, -10, 335, -1060, -850), V3(0.2, 0.16, -1)],
    cCrate: () => [B(V3(-420, 0, 700), V3(420, 1100, 2000)), V3(-0.7, 0.5, 1)],
    cPlace: () => [B(V3(-380, 0, 300), V3(380, 700, 1560)), V3(-0.62, 0.5, 0.9)],
    wNear: () => [B(V3(-1420, -430, -980), V3(420, 520, -500)), V3(-0.05, 0.42, -1)],
    wDrop: () => [B(V3(-700, -400, -980), V3(380, 420, -500)), V3(0.1, 0.35, -1)],
    wAll: () => [B(V3(-6700, -430, -1000), V3(560, 2100, 500)), V3(-0.12, 0.3, -1)],
    oAll: () => [B(V3(-1500, 0, -2700), V3(1500, 4560, 1500)), V3(1, 0.05, 0.62)],
    oTop: () => [B(V3(-1300, 2050, -700), V3(1300, 3650, 700)), V3(0.72, 0.1, 1)],
    oSide: () => [B(V3(-300, 1900, -900), V3(700, 3700, 800)), V3(1, 0.03, 0.1)],
    oFront: () => [B(V3(-700, 1900, -200), V3(700, 3100, 700)), V3(0.5, 0.12, 1)],
    oRack: () => [B(V3(-480, 150, 200), V3(480, 2960, 640)), V3(-0.12, 0.05, 1)],
    oRackTop: () => [B(V3(-2400, 1900, 200), V3(500, 2950, 640)), V3(0.45, 0.16, 1)],
    oPipes: () => [B(V3(-1300, 1800, -700), V3(1500, 3100, 0)), V3(0.55, 0.16, -1)],
    oUnder: () => [B(V3(-2300, -640, -900), V3(1500, 2700, 100)), V3(0.42, -0.02, -1)],
    oBack: () => [B(V3(-700, 100, -700), V3(700, 2300, 0)), V3(0.25, 0.08, -1)],
    oRear: () => [B(V3(-700, 1800, -700), V3(700, 3400, 100)), V3(0.6, 0.05, -1)],
    oAir: () => [B(V3(-900, 0, -3000), V3(900, 4560, 2000)), V3(1, 0.06, 0.32)],
    iIso: () => [B(V3(-460, 0, -620), V3(460, 2340, 640)), V3(-0.62, 0.22, 1)],
    iFront: () => [B(V3(-460, 0, -300), V3(460, 2130, 640)), V3(-0.5, 0.16, 1)],
    iRear: () => [B(V3(-460, 0, -620), V3(460, 2160, 200)), V3(0.55, 0.16, -1)],
    iLow: () => [B(V3(-460, 0, -400), V3(460, 1100, 640)), V3(-0.7, 0.3, 1)],
    iPumps: () => [B(V3(-420, 950, -200), V3(420, 1900, 600)), V3(-0.75, 0.3, 1)],
    iFillV: () => [B(V3(-460, 100, -620), V3(460, 2100, 200)), V3(0.8, 0.2, -1)],
    iConn: () => [B(V3(-460, 1500, -620), V3(460, 2340, 100)), V3(0.45, 0.5, -1)],
    iRow: () => [B(V3(-3150, 0, -1000), V3(3000, 3300, 700)), V3(-0.4, 0.2, 1)],
    iRowBack: () => [B(V3(-2300, 0, -2500), V3(2300, 3330, 600)), V3(0.5, 0.3, -1)],
    iClear: () => [B(V3(-900, 0, -1850), V3(900, 3330, 1850)), V3(-0.8, 0.42, 1)],
    iFork: () => [B(V3(-600, 0, -650), V3(600, 2340, 2500)), V3(-1, 0.28, 0.75)],
    wOut: () => [B(V3(-6700, -430, -1000), V3(-2100, 1000, 400)), V3(-0.25, 0.38, -1)],
  });
}
const REAR_C = new Set(["p-clip", "p-input", "n-nvlink", "n-power", "c-port", "c-vents", "c-sk1", "c-breaker", "c-clip"]), FRONT_C = new Set(["p-psu", "p-pmc", "c-front", "c-screen", "c-fill", "c-net"]);
function partDir(id) { const k = kindOf(id); return REAR_C.has(k) ? V3(0.25, 0.25, -1) : FRONT_C.has(k) ? V3(-0.2, 0.2, 1) : k.startsWith("o-r") && !["o-raceway", "o-rods"].includes(k) ? V3(-0.12, 0.05, 1) : k.startsWith("o-") ? V3(0.8, 0.12, ["o-whip", "o-tap", "o-wall", "o-busway", "o-pipe", "o-drip", "o-fws"].includes(k) ? -1 : 1) : k.startsWith("i-") ? V3(-0.55, 0.3, ["i-sec", "i-pri", "i-port", "i-valve", "i-meter", "i-relief", "i-tank", "i-fill", "i-back", "i-loop", "i-main"].includes(k) ? -1 : 1) : k === "c-filter" ? V3(1, 0.4, 0.35) : k === "c-fan" ? V3(-1, 0.4, 0.3) : k.startsWith("f-") ? V3(-0.1, 0.45, -1) : k === "c-hose" ? V3(0.3, 0.3, -1) : V3(-0.35, 1, 0.55); }

/* ------------------------------ flows ------------------------------ */
const at = (k) => { const p = POS[C.userData.at || "in"]; return PATH[k].map(([x, y, z]) => [x + p[0], y + p[1], z + p[2]]); };
const cp = (k, c) => ({ pts: at(k), c }), rp = (k, c, rev) => ({ pts: rev ? ROUTE[k].slice().reverse() : ROUTE[k], c });
const half = (k, a, b) => { const q = at(k), n = Math.ceil(q.length / 2); return [{ pts: q.slice(0, n), c: a }, { pts: q.slice(n - 1), c: b }]; };
const priPath = () => [cp("priIn", "cool"), ...half("priHx", "cool", "warm"), cp("priOut", "warm")];
const secPath = (pump = "pump1", c = "cool") => [cp("secRet", "warm"), ...half("secHx", "warm", c), cp("secRes", c), cp(pump, c), { pts: pump === "pump1" ? at("secOut") : [at("pump2").at(-1), ...at("secOut").slice(1)], c }];
const both = () => [["cool", TEXT.ui.cool], ["warm", TEXT.ui.warm]];
Object.assign(FLOWX, {
  cBoth: () => ({ paths: [priPath(), secPath()], legend: both(), size: 15, speed: 95, gap: 70 }),
  cPri: () => ({ paths: [priPath()], legend: both(), size: 15, speed: 85, gap: 55 }),
  cSec2: () => ({ paths: [secPath("pump2")], legend: both(), size: 15, speed: 105, gap: 66 }),
  cSec: () => ({ paths: [secPath()], legend: both(), size: 15, speed: 105, gap: 66 }),
  cHoses: () => ({ paths: [[rp("hoseS", "cool")], [rp("hoseR", "warm")]], legend: both(), size: 22, speed: 120, gap: 40 }),
  wNear: () => ({ paths: [[{ pts: [[-1700, -190, -870], [-1300, -190, -870], ...ROUTE.mainS.slice(0, 7).reverse()], c: "cool" }, rp("dropS", "cool", 1)], [rp("dropR", "warm"), { pts: [...ROUTE.mainR.slice(0, 6), [-1700, -340, -760]], c: "warm" }]], legend: both(), size: 30, speed: 260, gap: 130 }),
  wSite: () => ({ paths: [[rp("dropR", "warm"), rp("mainR", "warm"), { pts: ROUTE.coil.slice(0, 9), c: "warm" }, { pts: ROUTE.coil.slice(8), c: "cool" }, rp("mainS", "cool", 1), rp("dropS", "cool", 1)]], legend: both(), size: 70, speed: 900, gap: 300 }),
  cValve: () => {
    const v = E.valve, mix = new THREE.Color(COL.warm).lerp(new THREE.Color(COL.cool), v), p = at("bypass"), q = at("priOut");
    return { paths: [Object.assign(priPath(), { w: v }), Object.assign([{ pts: at("priIn").slice(0, 3), c: "cool" }, { pts: p, c: "cool" }, { pts: q.slice(1), c: "cool" }], { w: 1 - v }), Object.assign(secPath("pump1", mix), { w: 1 })], legend: both(), size: 15, speed: 95, gap: 52, keep: 1 };
  },
});

/* ------------------------------ liquid for the commissioning simulator ------------------------------ */
function buildLiquid() {
  const group = new THREE.Group(), mk = (col) => new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0, emissive: col, emissiveIntensity: 0.25 }), m2 = mk(0x2f86e0), m1 = mk(0x1fa39a), sets = { sec: [], pri: [] };
  const tube = (k, r, set, mat, rev) => { const c = curveOf(rev ? PATH[k].slice().reverse() : PATH[k]), L = c.getLength(), seg = Math.max(10, Math.round(L / 9)), g = new THREE.TubeGeometry(c, seg, r, 12, false), m = new THREE.Mesh(g, mat); m.userData.n = g.index.count; m.userData.L = L; group.add(m); sets[set].push(m); return m; };
  tube("fill", 4, "sec", m2); tube("secRes", 14, "sec", m2, true); tube("secHx", 9, "sec", m2, true); tube("pump1", 14, "sec", m2); tube("pump2", 14, "sec", m2); tube("secOut", 14, "sec", m2); tube("secRet", 14, "sec", m2, true);
  tube("priIn", 14, "pri", m1); tube("bypass", 11, "pri", m1); tube("priHx", 9, "pri", m1); tube("priOut", 14, "pri", m1);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(200, 1, 66).translate(98, 0.5, -416), m2); tank.position.y = 10; group.add(tank);
  const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x2 = cv.getContext("2d"); x2.fillStyle = "#fff"; x2.strokeStyle = "#17446b"; x2.lineWidth = 9; x2.beginPath(); x2.arc(32, 32, 25, 0, 7); x2.fill(); x2.stroke();
  const bub = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(26 * 3), 3)), new THREE.PointsMaterial({ size: 15, map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false, toneMapped: false })); bub.frustumCulled = false; bub.layers.set(2); bub.renderOrder = 5; group.add(bub);
  group.traverse((o) => (o.userData.pick = false));
  const curve = curveOf([...PATH.secRes.slice(6), ...PATH.vent]);
  return {
    group, bub, curve,
    level(set, p) { const S = sets[set], T = S.reduce((a, m) => a + m.userData.L, 0); let d = p * T; for (const m of S) { const k = Math.max(0, Math.min(1, d / m.userData.L)); d -= m.userData.L; const n = Math.round((m.userData.n * k) / 72) * 72; m.geometry.setDrawRange(0, n); m.visible = n > 0; } },
    tank(p) { tank.visible = p > 0.01; tank.scale.y = Math.max(0.01, p * 96); },
    bubbles(n, t) { const a = bub.geometry.attributes.position, v = new THREE.Vector3(); bub.geometry.setDrawRange(0, n); bub.visible = n > 0; for (let i = 0; i < n; i++) { this.curve.getPointAt((i / Math.max(1, n) + t) % 1, v); a.setXYZ(i, v.x + Math.sin(i * 7) * 4, v.y + 5 + Math.cos(i * 5) * 3, v.z + Math.sin(i * 3) * 4); } a.needsUpdate = true; },
  };
}

/* ------------------------------ commissioning simulator (chapter 12) ------------------------------
   sim keeps one state object. The card shows a copy of the touchscreen, a pressure gauge and the buttons. */
const sim = { n: 0, s: {}, ui: null, anims: [] };
const T0 = () => TEXT.sim, PAGE = { pri: 0, sec: 0, tank: 0, ps1: 0, min: 0, flow: 0, p1: 0, fill: 0, bub: 0, air: 1 };
function preset(n) { // state at the start of each step
  const s = { ...PAGE, done: 0, stage: 0 }; if (n > 1) s.pri = 1; if (n > 2) { s.sec = 1; s.ps1 = 1.3; s.air = 1; } if (n > 3) { s.air = 0.15; s.ps1 = 1.2; } if (n > 4) s.tank = 1; if (n > 5) s.air = 0.1; if (n > 6) { s.air = 0; s.p1 = 30; s.flow = 0.3; } return s;
}
function startSim(n) { view.top = true; sim.n = n; sim.s = preset(n); sim.opts = {}; needCdu(); FL.group.visible = E.cur?.lid === 0; paint3d(); drawSim(); }
function stopSim() { for (const a of sim.anims) view.stop(a); sim.anims = []; if (sim.n) view.top = false; sim.n = 0; FL && (FL.group.visible = false); }
function run(ms, fn, done) { const a = view.animate(ms, (k) => { fn(k); paint3d(); drawSim(true); }, () => { done?.(); paint3d(); drawSim(); }, (t) => t); sim.anims.push(a); }
function paint3d() { const s = sim.s; FL.level("pri", s.pri); FL.level("sec", s.sec); FL.tank(s.tank); FL.bubbles(Math.round(24 * s.bub), (s.bt || 0) % 1); view.invalidate(2); }
const lerp = (a, b, k) => a + (b - a) * k;
const DO = {
  valves() { sim.s.busy = 1; run(4200, (k) => (sim.s.pri = k), () => { sim.s.busy = 0; sim.s.done = 1; }); },
  manual() { sim.s.stage = 1; drawSim(); },
  fillOn() { const s = sim.s; s.fill = 1; s.busy = 1; run(7000, (k) => { s.min = Math.round(20 * k); s.sec = Math.min(1, k * 1.35); s.ps1 = Math.max(0, lerp(-0.45, 1.3, k)); s.bub = k > 0.2 ? 0.6 * (1 - k) + 0.2 : 0; s.bt = k * 5; }, () => { s.busy = 0; s.bub = 0; s.stage = 2; s.done = 1; }); },
  speed(v) { const s = sim.s, i = [50, 70, 100].indexOf(v); s.busy = 1; run(1500, (k) => { s.p1 = Math.round(lerp(i ? [50, 70, 100][i - 1] : 0, v, k)); s.ps1 = lerp(s.ps1, [1.05, 0.98, 0.95][i], k * 0.3); s.flow = s.p1 / 100; s.bub = 0.8 * s.air; s.bt = k * 2; }, () => { s.busy = 0; s.stage = i * 2 + 1; }); },
  vent() { const s = sim.s, a = s.air, b = [0.6, 0.3, 0][(s.stage - 1) / 2]; s.busy = 1; run(3000, (k) => { s.air = lerp(a, b, k); s.bub = s.air; s.bt = k * 4; s.sec5 = Math.ceil(5 * k); s.ps1 = Math.max(0.85, s.ps1 - 0.0004); }, () => { s.busy = 0; s.sec5 = 0; s.stage++; if (s.stage === 6) { s.done = 1; s.bub = 0; } }); },
  raise() { const s = sim.s; s.busy = 1; liftKit(320); run(4200, (k) => (s.tank = k), () => { s.busy = 0; s.done = 1; liftKit(0); }); },
  auto() { const s = sim.s; s.busy = 1; run(6500, (k) => { s.min = Math.round(30 * k); s.p1 = Math.round(lerp(0, 30, Math.min(1, k * 4))); s.flow = s.p1 / 100; s.air = lerp(0.15, 0, k); s.bub = s.air * 2.2; s.bt = k * 4; }, () => { s.busy = 0; s.bub = 0; s.done = 1; }); },
  full() { const s = sim.s; s.busy = 1; run(2600, (k) => { s.p1 = Math.round(lerp(30, 100, k)); s.flow = s.p1 / 100; }, () => { s.busy = 0; s.stage = 1; }); },
  back() { const s = sim.s; s.busy = 1; run(1800, (k) => { s.p1 = Math.round(lerp(100, 60, k)); s.flow = s.p1 / 100; }, () => { s.busy = 0; s.stage = 2; }); },
  setFlow() { sim.s.stage = 3; sim.s.done = 1; drawSim(); },
};
function liftKit(y) { for (const id of ["k-jug", "k-juice"]) lift(id, y); stage.fade("k-hose", y ? 0 : 1, 300); stage.fade("k-hoseup", y ? 1 : 0, 300); }
function simNodes() { sim.ui = el("div", { class: "sim" }); drawSim(); return [sim.ui]; }
function drawSim(live) {
  const u = sim.ui, s = sim.s, t = T0(); if (!u || !sim.n) return; const q = t.steps[sim.n - 1], pressure = sim.n > 1 && sim.n < 5;
  const kb = (txt, fn, on, cls = "") => btn(txt, fn, "tb " + cls, { disabled: !on || !!s.busy });
  let keys = [];
  if (sim.n === 1) keys = [kb(q.b[0], DO.valves, !s.done)];
  if (sim.n === 2) keys = [kb(q.b[0], DO.manual, s.stage === 0), kb(q.b[1], DO.fillOn, s.stage === 1, "go")];
  if (sim.n === 3) keys = [50, 70, 100].map((v, i) => kb(v + "%", () => DO.speed(v), s.stage === i * 2)).concat(kb(q.b[0], DO.vent, s.stage % 2 === 1, "go"));
  if (sim.n === 4) keys = [kb(q.b[0], DO.raise, !s.done, "go")];
  if (sim.n === 6) keys = [kb(q.b[0], DO.auto, !s.done, "go")];
  if (sim.n === 7) keys = [kb(q.b[0], DO.full, s.stage === 0), kb(q.b[1], DO.back, s.stage === 1), kb(q.b[2], DO.setFlow, s.stage === 2, "go")];
  const val = (l, v, un) => el("div", { class: "val" }, el("span", {}, l), el("b", {}, v), un && el("i", {}, un)), P = (n) => n.toFixed(2);
  let body;
  if (sim.n === 5) {
    body = t.rules.map(([name, ...o], i) => el("div", { class: "rule" }, el("span", {}, name), el("div", {}, o.map((x, j) => btn(x, () => { sim.opts[i] = j; s.done = t.rules.every((_, r) => sim.opts[r] != null) ? 1 : 0; drawSim(); }, "tb" + (sim.opts[i] === j ? " sel" : ""), { "aria-pressed": String(sim.opts[i] === j) })))));
  } else if (sim.n === 1) body = [el("div", { class: "vals" }, val(t.water, Math.round(s.pri * 100), "%"))];
  else body = [el("div", { class: "vals" }, pressure && sim.n < 4 && val("PS1", P(s.ps1), "bar"), sim.n === 2 && val(t.fillPump, s.fill && !s.done ? t.on : t.off), sim.n !== 2 && sim.n !== 4 && val(t.pump1, s.p1, "%"), sim.n === 4 && el("div", { class: "val tank" }, el("span", {}, t.tank), el("em", {}, el("i", { style: `height:${Math.round(s.tank * 100)}%` }))), (sim.n === 2 || sim.n === 6) && val(t.time, s.min, "min"))];
  const gauge = pressure && sim.n < 4 ? svgGauge(s.ps1, sim.n === 2 ? [1.2, 1.5] : [0.8, 1.5]) : null;
  const msg = s.busy ? (sim.n === 3 && s.sec5 ? t.even.replace("#", s.sec5) : q.run) : s.done ? "✓ " + q.ok : q.hint[Math.min(q.hint.length - 1, sim.n === 3 ? s.stage % 2 : s.stage)];
  u.replaceChildren(el("div", { class: "tscr" }, el("div", { class: "tbar" }, sim.n === 1 ? t.hand : sim.n === 5 ? t.config : t.title), el("div", { class: "trow" }, el("div", { class: "tcol" }, body, keys.length ? el("div", { class: "keys" }, keys) : null), gauge)), el("p", { class: "sm smsg" + (s.done && !s.busy ? " ok" : ""), "aria-live": live ? "off" : "polite" }, msg), el("p", { class: "ex" }, sim.n === 5 ? t.choose : sim.n === 1 ? t.fast : t.example));
}
function svgGauge(v, [a, b]) {
  const n = "http://www.w3.org/2000/svg", mk = (t, o) => { const e = document.createElementNS(n, t); for (const k in o) e.setAttribute(k, o[k]); return e; }, A = (x) => ((-120 + (240 * Math.min(2, Math.max(0, x))) / 2) * Math.PI) / 180, pt = (x, r) => [44 + r * Math.sin(A(x)), 46 - r * Math.cos(A(x))];
  const s = mk("svg", { viewBox: "0 0 88 84", width: 88, height: 84, role: "img", "aria-label": `${v.toFixed(2)} bar` }), arc = (x, y, c, w) => { const [p, q] = [pt(x, 34), pt(y, 34)]; s.append(mk("path", { d: `M${p}A34 34 0 ${y - x > 1.5 ? 1 : 0} 1 ${q}`, fill: "none", stroke: c, "stroke-width": w, "stroke-linecap": "butt" })); };
  arc(0, 2, "#3a4a52", 7); arc(a, b, "#39b36a", 7); const [nx, ny] = pt(v, 28); s.append(mk("path", { d: `M44 46L${nx} ${ny}`, stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round" }), mk("circle", { cx: 44, cy: 46, r: 4, fill: "#fff" })); const tx = mk("text", { x: 44, y: 76, fill: "#cfe3ee", "font-size": 11, "text-anchor": "middle" }); tx.textContent = "bar"; s.append(tx); return s;
}

/* ------------------------------ extra controls inside a lesson card ------------------------------ */
function checklist() {
  const t = TEXT.checklist, done = new Set(); try { JSON.parse(localStorage.getItem("xe9712.check") || "[]").forEach((i) => done.add(i)); } catch {}
  return [el("p", { class: "sm" }, t.intro), el("ul", { class: "chk" }, t.list.map(([a, b], i) => { const c = el("input", { type: "checkbox", checked: done.has(i), on: { change: () => { c.checked ? done.add(i) : done.delete(i); try { localStorage.setItem("xe9712.check", JSON.stringify([...done])); } catch {} } } }); return el("li", {}, el("label", {}, c, el("span", {}, el("b", {}, a), el("small", {}, b)))); }))];
}
function extra(s) {
  if (s.beats && s.tbl) return [...hall.extra({ ...s, tbl: null, small: null }), ...live.extra({ tbl: s.tbl, small: s.small })]; const lv = live.extra(s); if (lv) return lv; if (s.check) return checklist();
  if (s.sim) { sim.n = s.sim; sim.s = preset(s.sim); sim.opts = {}; return simNodes(); }
  if (s.slider) {
    E.valve = 1; const out = el("p", { class: "sm", "aria-live": "polite" }), t = TEXT.valve, say = () => (out.textContent = E.valve > 0.95 ? t.full : E.valve > 0.45 ? t.mid : E.valve > 0.05 ? t.low : t.zero), pct = el("b", {}, "100%");
    const r = el("input", { type: "range", min: 0, max: 100, step: 5, value: 100, "aria-label": t.label, on: { input: () => { E.valve = r.value / 100; pct.textContent = r.value + "%"; say(); flow("cValve"); } } }); say();
    return [el("label", { class: "slide" }, el("span", {}, t.label, " ", pct), r), out];
  }
  if (s.beats) return hall.extra(s); if (s.lab || s.w === "pod") return pod.extra(s); return hall.extra(s);
}

/* ------------------------------ assumptions: tags, tint, note ------------------------------ */
function tags(list) { E.tags.forEach((t) => t.el.remove()); E.tags = E.assume ? (list || []).map((pos) => { const e = el("span", { class: "atag" }, TEXT.ui.assumed); $("#labels").append(e); return { el: e, pos: V3(...pos) }; }) : []; E.tagList = list || []; }
function placeTags() { const mv = !!view.camAnim; for (const t of E.tags) { const p = view.project(t.pos); const w = t.el.offsetWidth, r = S2.card ? view.w - 372 : view.w; t.el.style.transform = `translate(${Math.round(Math.max(8, Math.min(r - w - 8, p.x - w / 2)))}px,${Math.round(Math.max(76, Math.min(view.h - 92, p.y - 12)))}px)`; t.el.hidden = mv || p.behind; } }
function applyAssume() { for (const a of ASM) a.mat.color.copy(E.assume ? a.on : a.off); outlines.forEach((l) => (l.visible = E.assume)); view.invalidate(2); }
function note() { const n = $("#anote"), t = E.cur?.note ?? TEXT.look.note[E.world], on = !!t || (!E.assume && (E.world === "water" || E.world === "pod")); n.hidden = !on; n.textContent = t || TEXT.ui.someAssumed; n.classList.toggle("own", !!t); }
function setAssume(on) { E.assume = on; applyAssume(); hall.built && E.world === "hall" && hall.dashes(on); pod.assume(on); tags(E.tagList); note(); }

/* ------------------------------ clicking a part ------------------------------ */
const INNER = new Set(["c-hx", "c-pump", "c-valve", "c-filter", "c-res", "c-exp", "c-tank", "c-fillpump", "c-sensors", "c-relief", "c-pipes", "c-pipesb", "c-flow", "c-fan", "c-boards", "c-vents"]);
function owns(id) { const k = kindOf(id); return k.startsWith("v-") ? "live" : k.startsWith("h-") ? "hall" : k.startsWith("c-") || k.startsWith("k-") ? "cdu" : k.startsWith("f-") ? "water" : ownsInside(id) ? ownsInside(id) : pod.owns(k) ? "pod" : null; }
function select(id) {
  const w = owns(id), k = kindOf(id); if (w === "pod") { enter("pod"); pod.select(id); note(); return; }
  if (w === "hall") { enter("hall"); hall.select(id); applyAssume(); hall.dashes(E.assume); note(); return; }
  if (w === "live") { stage.setHidden([]); stage.focus(null); enter("live"); live.chosen(id); E.cur = live.L.o; note(); return; }
  if (BENCH[w]) return bench({ w, focus: [id], look: [id], sel: 1, show: [k], hide: w === "icdu" && !["i-door", "i-lower", "i-side", "i-top", "i-back", "i-ats"].includes(k) ? SKIN : [], grp: ["i-loop", "i-main"].includes(k) ? ["row"] : [] }, []);
  if (w === "water") return scene({ w: "water", focus: ["c-body", "c-front", "c-port", "c-hose", "f-floor", "f-slab", id], rackHide: REAR_OFF, show: ["c-stub", "c-hose"], look: [id], dir: [-0.1, 0.45, -1], hideBig: 1, sel: 1 }, []);
    if (k.startsWith("k-")) return scene({ w: "cdu", focus: [id], rackHide: REAR_OFF, show: [id], look: [id], dir: [0.5, 0.5, -1], sel: 1 }, []);
  if (k === "c-hose" || k === "c-stub") return scene({ w: "cdu", focus: [id], rackHide: REAR_OFF, show: ["c-stub", "c-hose"], look: [id], sel: 1 }, []);
  scene({ w: "cdu", pos: "out", alone: 1, lid: INNER.has(k) ? 0 : 1, focus: k === "c-lid" || k === "c-body" ? null : [id], look: [id], hide: k === "c-clip" ? [] : ["c-clip"], show: k === "c-caps" ? ["c-caps"] : [], sel: 1 }, []);
}
const SKIN = ["i-door", "i-lower", "i-side", "i-top", "i-back"];
function explore() { // free look in the current world
  if (E.world === "live") { live.explore(); E.cur = live.L.o; return note(); } if (E.world === "icdu" && (E.cur?.grp || E.cur?.hide?.length)) return bench({ w: "icdu", view: "iIso" }, []);
  if (E.world === "pod") return pod.explore(); if (E.world === "hall") return hall.explore(); if (BENCH[E.world]) { stage.focus(null); tags(E.tagList); return; } const o = E.cur || {}; stopSim(); stage.focus(null); tags(E.world === "water" ? E.tagList : []);
  if (E.world === "cdu" && !(o.alone && o.pos === "out")) scene({ w: "cdu", pos: "out", alone: 1, lid: 0, hide: ["c-clip"], view: "cOpen" }, []);
}
/* where a label points, when the middle of the part is not a good place (CDU axes; hoses and building in world axes) */
const AT = { "c-sensors": [64, 163, -262], "c-net": [184, 76, 8], "c-pipes": [76, 166, -420], "c-pipesb": [80, 50, -776], "c-hose:s": [68, 262, -585], "c-hose:r": [-100, 266, -660], "c-hose:bs": [184, 112, -745], "c-hose:br": [-94, 112, -745], "c-clip": [0, 76, -960], "f-iso": [184, -90, -800], "f-filter": [-660, -140, -870], "f-limit": [-610, -395, -884], "f-link": [-1250, -260, -850], "f-pipes": [-300, -150, -870], "f-pumps": [-3420, 210, -870], "f-source": [-5850, 880, -300], "f-refill": [-2950, 540, -420], "k-rope": [120, -4, -875], "k-room": [275, 330, -895], "k-clear": [0, -92, 600], "c-breaker": [158, 88, -860], "manifold:supply": [-202, 420, -548], "manifold:return": [202, 420, -548], "c-lid": [0, 175, -700] };
/* buttons in the middle of the bar that belong to the current world */
function navItems() {
  const t = TEXT.ui; if (E.world === "pod") return pod.navItems(); if (E.world === "hall") return hall.navItems(go); if (E.world === "live") return live.navItems(go); if (BENCH[E.world]) return []; const v = S2.view;
  if (E.world === "water") return [[t.nearCdu, () => go({ w: "water", view: "wNear", rackHide: REAR_OFF, show: ["c-stub", "c-hose"], flow: "wNear" }), v === "wNear"], [t.wholeRoute, () => go({ w: "water", view: "wAll", rackHide: REAR_OFF, show: ["c-stub", "c-hose"], flow: "wSite", tags: TAGW }), v === "wAll"]];
  const c = (view, lid) => () => go({ w: "cdu", pos: "out", alone: 1, lid, view });
  return [[t.front, c("cFront", 1), v === "cFront"], [t.rear, c("cRear", 1), v === "cRear" || v === "cSig"], [t.insideCdu, c("cOpen", 0), v === "cOpen" || v === "cOpenR"]];
}
/* the places of Explore Mode that belong to Parts B and C */
const OPEN = {
  cdu: () => ({ w: "cdu", pos: "out", alone: 1, lid: 0, hide: ["c-clip"], view: "cOpen" }),
  water: () => ({ w: "water", view: "wAll", rackHide: REAR_OFF, show: ["c-stub", "c-hose"], flow: "wSite", tags: TAGW }),
  pod: () => ({ w: "pod", mode: "real", size: "full", net: "ib", nets: ["ib"], sw: 1 }),
  netrack: () => ({ w: "pod", mode: "real", size: "starter", net: "ib", noCables: 1, legend: 0, sw: 1, box: [-755, -5, 230, 2300, 200, 420], dir: [-0.35, 0.1, 1] }),
  hall: () => hall.OPEN(), ps: () => ({ w: "ps" }), nvl: () => ({ w: "nvl" }), chip: () => ({ w: "chip" }), over: () => ({ w: "over", view: "oAll" }), icdu: () => ({ w: "icdu", view: "iIso" }), live: () => live.OPEN(),
};
const TAGW = [[-3280, -470, -1080], [-5850, -470, -1080]];
function go(o) { S2.mode = "explore"; S2.sel = null; ext.closeCard(); scene(o, []); }

export const ext = {
  E, live, SKIN, hall, sysItems: () => (E.world === "hall" ? hall.sysItems(go) : []), scene, leave, enter, open: (place) => go(OPEN[place]()), extra, select, explore, owns, navItems, setAssume, placeTags, partDir, TAGW, sim, DO, PATH, ROUTE, needWater,
  init() { views(); pod.P.setTags = tags; ext.closeCard = () => { hideCard(); setLabels([]); }; }, refit() { if (E.world === "hall") return hall.refit(); if (E.world === "live") return live.refit(); const o = E.cur, L = S2.labels.length > 0; o?.look ? fly(o.dir ? V3(...o.dir) : partDir(o.look[0]), L, 0, o.look) : S2.view && fly(S2.view, L, 0); }, get active() { return !!E.world; }, get world() { return E.world; }, closeCard() {},
  pick: (x, y) => (E.world === "pod" ? pod.pick(x, y) : undefined), anchor(id) { if (E.world === "pod") return pod.anchor(id); if (E.world === "hall") return hall.anchor(id); if (BENCH[E.world]) return anchorInside(id.split("@")[0]); const a = AT[id.split("@")[0]]; if (!a || !E.world) return null; const o = id[0] === "k" ? K.position : id.startsWith("c-") && !id.startsWith("c-hose") ? C.position : V3(0, 0, 0); return V3(...a).add(o); }, pod,
  /* the way the CDU still has to go while it slides to its place, so the camera can aim at the end position */
  cduRest() { return C?.userData.at ? V3(...POS[C.userData.at]).sub(C.position) : V3(0, 0, 0); },
  /* used by the automatic test: smallest distance between the two liquids */
  gap() { const s = (ks) => ks.flatMap((k) => curveOf(PATH[k]).getSpacedPoints(120)), a = s(["priIn", "priHx", "priOut", "bypass"]), b = s(["secRet", "secHx", "secRes", "pump1", "pump2", "secOut"]); let d = 1e9; for (const p of a) for (const q of b) d = Math.min(d, p.distanceTo(q)); const r = (ks) => ks.flatMap((k) => curveOf(ROUTE[k]).getSpacedPoints(200)), c = r(["dropS", "dropR", "mainS", "mainR"]), e = r(["hoseS", "hoseR"]); let h = 1e9; for (const p of c) for (const q of e) h = Math.min(h, p.distanceTo(q)); return { inside: d, hoses: h }; },
};
