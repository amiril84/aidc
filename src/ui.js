import * as THREE from "three";
import { parts, kindOf, makeMaterials } from "./engine.js";
import { ruY, SRV_Z, LAYOUTS, srvRU, nvlRU, buildRack } from "./rack.js";
import { reduced, View } from "./view.js";
import { X, Z } from "./server.js";
import { Stage, cssCol } from "./stage.js";
import { ext } from "./ext.js";
import { pod } from "./pod.js";
import * as look from "./look.js";
import * as links from "./links.js";
import { attach } from "./lesson_looks.js";

var TEXT = window.PAGE_TEXT;
attach(TEXT.chapters); // new pictures for chapters 3-7 and 9
var $ = (s, e = document) => e.querySelector(s),
  U2 = TEXT.ui,
  el = (t, a = {}, ...c) => {
    let e = document.createElement(t);
    for (let k in a)
      if (k === "on") for (let n in a.on) e.addEventListener(n, a.on[n]);
      else k === "html" ? (e.innerHTML = a[k]) : a[k] === !0 ? e.setAttribute(k, "") : a[k] !== !1 && a[k] != null && e.setAttribute(k, a[k]);
    for (let x of c.flat()) x != null && x !== !1 && e.append(x);
    return e;
  },
  btn = (txt, fn, cls = "", a = {}) => el("button", { type: "button", class: cls, on: { click: fn }, ...a }, txt);
makeMaterials();
var view = new View($("#c")),
  rack = buildRack(view.scene),
  stage = new Stage(view, rack),
  V3 = (x, y, z) => new THREE.Vector3(x, y, z),
  B = (a, b) => new THREE.Box3(a, b),
  S2 = { mode: "start", ch: 0, step: 0, q: -1, sel: null, card: null, lesson: !1, labels: [], done: new Set() };
try {
  /* finished chapters by their fixed id. Up to version 6.3 the page kept the place in the list, which is the id minus one */
  let kept = localStorage.getItem("xe9712.done.id");
  JSON.parse(kept || localStorage.getItem("xe9712.done") || "[]").forEach((i) => S2.done.add(kept ? i : i + 1));
} catch {}
var saveDone = () => {
    try {
      localStorage.setItem("xe9712.done.id", JSON.stringify([...S2.done]));
    } catch {}
  },
  RACK = B(V3(-375, 0, -600), V3(375, 2294, 600)),
  yb = (a, b) => B(V3(-330, a, -600), V3(330, b, 600)),
  slab = (z0, z1) => {
    let y = stage.item().pos.y;
    return B(V3(-240, y, SRV_Z + 1090 + z0), V3(240, y + 44, SRV_Z + 1090 + z1));
  },
  VIEWS = {
    iso: () => [RACK, V3(-0.45, 0.17, 1)],
    front: () => [yb(20, 2294), V3(-0.1, 0.03, 1)],
    frontTop: () => [B(V3(-250, 1700, 300), V3(250, 2270, 420)), V3(-0.22, 0.1, 1)],
    frontMid: () => [B(V3(-300, 500, 300), V3(300, 1800, 600)), V3(-0.28, 0.08, 1)],
    rear: () => [yb(20, 2294), V3(0.14, 0.04, -1)],
    rearLow: () => [B(V3(-300, 60, -640), V3(300, 540, -500)), V3(0.3, 0.22, -1)],
    rearTop: () => [B(V3(-375, 1650, -620), V3(375, 2300, -500)), V3(0.25, 0.1, -1)],
    isoRear: () => [RACK, V3(0.72, 0.2, -1)],
    isoRearTop: () => [B(V3(-300, 1550, -520), V3(300, 2150, 300)), V3(0.7, 0.32, -1)],
    slide: () => {
      let y = stage.item().pos.y;
      return [B(V3(-375, y - 600, -300), V3(375, y + 460, 1520)), V3(-0.72, 0.36, 0.95)];
    },
    serverIso: () => [slab(-75, 850), V3(-0.3, 1, 0.62)],
    serverRearTop: () => [slab(-20, 400), V3(-0.08, 1, 0.32)],
    serverFrontTop: () => [slab(430, 760), V3(-0.35, 1, 0.75)],
    serverFront: () => [slab(640, 850), V3(-0.32, 0.5, 1)],
    serverRear: () => [slab(-80, 230), V3(0.42, 0.62, -1)],
  },
  REAR = new Set(["cart", "bracket", "whip", "busbar", "shroud", "manifold", "hoses", "srb", "satellite", "drippan"]),
  S_REAR = new Set(["s-qd", "s-busconn", "s-nvlink"]),
  S_FRONT = new Set(["s-cx8", "s-e1s", "s-frontio", "s-levers", "s-tag"]),
  narrow = () => innerWidth < 760;
function inset(labels) {
  if (!narrow() && ["pod", "water", "hall"].includes(ext.world)) return { l: 40, r: S2.card ? 388 : 40, t: 104, b: 62 };
  let g = labels ? 168 : 36;
  let ex = S2.mode === "explore" ? 62 + (look.slotOpen() ? (narrow() ? 112 : 66) : 0) : 0; // room for the view bar
  if (narrow()) return { l: labels && ex ? 40 : 24, r: labels && ex ? 40 : 24, t: labels && ex ? 104 : 70, b: S2.card ? cardRoom() + (ex ? 58 : 0) : 30 + ex };
  let c = S2.card ? 372 : 0;
  return { l: g, r: c + (labels ? 168 : S2.card ? 24 : 36), t: 74, b: 34 + (ex ? ex - 8 : 0) };
}
function settled(ids) {
  let b = view.boxOf(ids);
  if (!ids[0].startsWith("s-")) return b;
  let g = stage.srv.groups[ids[0].slice(2).split(":")[0]];
  return b.translate(V3(0, (stage.off[ids[0]] || 0) - g.position.y, 1090 * (1 - stage.st.slide)));
}
/* phone: the picture is narrow, so move or step back until every labelled part is in the free space above the card */
function holdLabels(pose, labels) {
  if (!labels || !narrow() || S2.mode !== "learn" || !["pod", "water", "hall"].includes(ext.world)) return pose;
  let pts = S2.labels.map((l) => anchor(l.id, 0)).filter(Boolean);
  if (!pts.length) return pose;
  let d = pose.pos.clone().sub(pose.target),
    dist = d.length(),
    ins = view.inset,
    tan = Math.tan((view.cam.fov * Math.PI) / 360),
    hw = (tan * (view.w - ins.l - ins.r - 24)) / view.h,
    hh = (tan * (view.h - ins.t - ins.b - 60)) / view.h;
  d.normalize();
  let rt = V3(0, 1, 0).cross(d).normalize(),
    up = d.clone().cross(rt),
    c = pose.target.clone(),
    out = (lo, hi, h) => (hi - lo > 2 * h ? (hi + lo) / 2 : hi > h ? hi - h : lo < -h ? lo + h : 0);
  for (let n = 0; n < 24; n++) {
    let P = pts.map((p) => {
        let q = p.clone().sub(c),
          w = dist - q.dot(d);
        return [q.dot(rt) / w, q.dot(up) / w];
      }),
      X = P.map((q) => q[0]),
      Y = P.map((q) => q[1]),
      [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)],
      dx = out(x0, x1, hw),
      dy = out(y0, y1, hh);
    if (Math.abs(dx) < 0.002 && Math.abs(dy) < 0.002 && x1 - x0 <= 2.02 * hw && y1 - y0 <= 2.02 * hh) break;
    (c.addScaledVector(rt, dx * dist).addScaledVector(up, dy * dist), (x1 - x0 > 2 * hw || y1 - y0 > 2 * hh) && (dist *= 1.08));
  }
  view.ctl.maxDistance = Math.max(view.ctl.maxDistance, dist * 1.3);
  return { ...pose, target: c, pos: c.clone().addScaledVector(d, dist) };
}
function fly(name, labels = !1, ms = 1500, look) {
  let box, dir;
  if (look && ext.active) {
    // parts of the CDU and the building
    box = view.boxOf(look);
    let s = box.getSize(V3(0, 0, 0)),
      c = box.getCenter(V3(0, 0, 0));
    for (let k of ["x", "y", "z"]) s[k] < 190 && ((box.min[k] = c[k] - 95), (box.max[k] = c[k] + 95));
    ((view.inset = inset(labels)), (S2.view = null), (S2.fitBox = box));
    return view.go(holdLabels(view.poseFor(box, name, 1.35), labels), ms);
  }
  if (look) {
    box = settled(look);
    let s = box.getSize(V3(0, 0, 0)),
      min = stage.mode === "rack" ? 330 : 120,
      c = box.getCenter(V3(0, 0, 0));
    for (let k of ["x", "y", "z"]) s[k] < min && ((box.min[k] = c[k] - min / 2), (box.max[k] = c[k] + min / 2));
    ((dir = name),
      box.max.z > 300 && dir.z > 0.5 && stage.mode === "rack" && look[0] !== "driptray" && (box.min.z = Math.max(box.min.z, 200)),
      dir.z < -0.5 && stage.mode === "rack" && box.min.z < -400 && (box.max.z = Math.min(box.max.z, -350)));
  } else [box, dir] = VIEWS[name]();
  ((view.inset = inset(labels)), (S2.view = look ? null : name), (S2.fitBox = box), view.go(holdLabels(view.poseFor(box, dir, 1.05), labels), ms));
}
function partDir(id) {
  let k = kindOf(id);
  return k.startsWith("s-")
    ? S_REAR.has(k)
      ? V3(0.4, 0.62, -1)
      : S_FRONT.has(k)
        ? V3(-0.35, 0.55, 1)
        : V3(-0.32, 1, 0.55)
    : REAR.has(k)
      ? V3(0.3, 0.1, -1)
      : k === "side"
        ? V3(id === "side:r" ? 1 : -1, 0.12, 0.55)
        : k === "frame" || k === "rails" || k === "stab"
          ? V3(-0.62, 0.2, 1)
          : k === "driptray"
            ? V3(-0.35, 1.1, 1)
            : V3(-0.3, 0.12, 1);
}
var GL = Object.keys(TEXT.glossary).sort((a, b) => b.length - a.length),
  GRX = new RegExp("(?<![\\w-])(" + GL.map((g) => g.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(s?)(?![\\w-])", "gi"),
  gKey = (w) => GL.find((g) => g === w) || GL.find((g) => g.toLowerCase() === w.toLowerCase());
function rich(t, seen = new Set(), skip = "") {
  let f = document.createDocumentFragment(),
    i = 0;
  for (let m of t.matchAll(GRX)) {
    let k = gKey(m[1]),
      up = k === k.toUpperCase();
    !k ||
      seen.has(k) ||
      (up && m[1] !== k) ||
      skip.toLowerCase().includes(k.toLowerCase()) ||
        (!S2.podText && TEXT.glossaryC.includes(k)) ||
        (!S2.hallText && TEXT.glossaryD.includes(k)) ||
        (!S2.siteText && TEXT.glossaryG.includes(k)) || // words of parts G to I: only there, so that the older chapters look the same
      (seen.add(k), f.append(t.slice(i, m.index), el("span", { class: "g", tabindex: 0, "data-g": k }, m[0])), (i = m.index + m[0].length));
  }
  return (f.append(t.slice(i)), f);
}
var srcText = (s) =>
  s
    .split(/;\s*/)
    .map((x) => ({ BG: U2.bg, OUR: U2.our, ASM: U2.assumed, CALC: U2.calc })[x.trim()] || x.trim().replace(/^(SP|IR|TG|XE|VC)\b/, (c) => TEXT.sources.names[c]))
    .join(" · ");
/* small badge: our reading, or assumed */
var mark = (m) => m && el("span", { class: "mark " + m }, m === "asm" ? U2.assumed : U2.our);
function source(s) {
  let box = el("span", { class: "srcbox", hidden: !0 }, srcText(s)),
    b = btn(
      U2.source,
      () => {
        ((box.hidden = !box.hidden), b.setAttribute("aria-expanded", !box.hidden));
      },
      "link src",
      { "aria-expanded": "false" },
    );
  return el("span", { class: "srcw" }, b, box);
}
var card = $("#card");
function show(kind, ...nodes) {
  ((S2.card = kind), (card.className = "card k-" + kind), card.replaceChildren(grab, ...nodes.flat().filter(Boolean)), (card.hidden = !1), (card.scrollTop = 0));
  sheet(["lesson", "quiz", "part"].includes(kind) ? 0.34 : 0.62);
}
/* phone: the card is a sheet at the bottom. It opens at one third of the height and can be dragged up */
var STOPS = [0.34, 0.62, 0.86],
  grab = el("div", { class: "grab", role: "slider", tabindex: 0, "aria-label": U2.cardSize, "aria-valuemin": 0, "aria-valuemax": 2, "aria-valuenow": 0 }, el("i")),
  sheetAt = 0.34;
function sheet(f, moving) {
  sheetAt = f;
  card.style.setProperty("--sheet", Math.round(f * innerHeight) + "px");
  document.body.classList.toggle("tallcard", f > 0.7);
  moving || grab.setAttribute("aria-valuenow", STOPS.indexOf(f));
  document.body.style.setProperty("--cardh", (card.hidden ? 0 : card.offsetHeight) + "px");
}
var cardRoom = () => Math.min(card.offsetHeight || innerHeight * 0.34, innerHeight * 0.62) + 16; // height the 3D view gives away on a phone
new ResizeObserver(() => document.body.style.setProperty("--cardh", (card.hidden ? 0 : card.offsetHeight) + "px")).observe(card);
{
  let y0 = 0,
    f0 = 0,
    on = !1;
  grab.addEventListener("pointerdown", (e) => {
    ((on = !0), (y0 = e.clientY), (f0 = card.offsetHeight / innerHeight), grab.setPointerCapture(e.pointerId), card.classList.add("drag"), sheet(f0, !0), e.preventDefault());
  });
  grab.addEventListener("pointermove", (e) => {
    on && sheet(Math.min(0.86, Math.max(0.2, f0 + (y0 - e.clientY) / innerHeight)), !0);
  });
  let end = (e) => {
    if (!on) return;
    ((on = !1), card.classList.remove("drag"));
    let tap = Math.abs(e.clientY - y0) < 6,
      i = STOPS.reduce((a, s, j) => (Math.abs(s - sheetAt) < Math.abs(STOPS[a] - sheetAt) ? j : a), 0);
    (sheet(tap ? STOPS[f0 > 0.5 ? 0 : 1] : STOPS[i]), reflow());
  };
  (grab.addEventListener("pointerup", end), grab.addEventListener("pointercancel", end));
  grab.addEventListener("keydown", (e) => {
    let d = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (!d) return;
    (e.preventDefault(), e.stopPropagation(), sheet(STOPS[Math.min(2, Math.max(0, STOPS.indexOf(sheetAt) + d))]), reflow());
  });
}
function hideCard() {
  ((S2.card = null), (card.hidden = !0), card.replaceChildren());
  (document.body.classList.remove("tallcard"), document.body.style.setProperty("--cardh", "0px"));
}
var head = (t, onClose = closeCard, sub) =>
    el("div", { class: "head" }, el("div", {}, sub && el("div", { class: "sub" }, sub), el("h2", {}, t)), btn("✕", onClose, "x", { "aria-label": U2.close })),
  LB = $("#labels"),
  SVG = $("#lines"),
  MAX = 6, // labels
  ANCH = {
    "s-boards@gpu": () => srvP(339, 286, 12),
    "s-boards@cpu": () => srvP(803, 478, 12),
    "s-qd@in": () => srvP(248, 90, 26),
    "s-innerman@in": () => srvP(251, 770, 36),
    "s-coldplates": () => srvP(418, 300, 38),
    "s-boards": () => srvP(300, 560, 16),
    "s-fans": () => srvP(266, 870, 40),
    "s-e1s": () => srvP(560, 1550, 40),
    "s-cx8": () => srvP(270, 1535, 12),
    "s-bf3": () => srvP(890, 1535, 32),
    "s-pdb": () => srvP(700, 1100, 32),
    "s-power": () => srvP(632, 560, 32),
    "s-bmc": () => srvP(484, 1120, 38),
    "s-innerman": () => srvP(251, 770, 36),
    "s-qd": () => srvP(248, 90, 26),
    "s-busconn": () => srvP(611, 60, 30),
    hoses: () => V3(-10, 142, -634),
    cdu: () => (view.cam.position.z > 0 ? V3(-150, 190, 458) : V3(150, 120, -479)),
    bracket: () => V3(222, 1296, -565),
    busbar: () => V3(0, 1150, -505),
    "manifold:return": () => V3(202, 1350, -548),
    "manifold:supply": () => V3(-202, 1350, -548),
    "cart:1": () => V3(-145, 1180, -550),
    "srb:2": () => V3(-220, 2080, -600),
    "whip:42": () => V3(312, 1960, -560),
  };
ANCH["nvl:5@x"] = () => V3(219, ruY(nvlRU(5)) + 24, -60); // side of the unit, for X-ray from the rear
ANCH["ps:42@x"] = () => V3(224, ruY(42) + 22, -60);
ANCH.pmc = () => V3(-212, ruY(42) + 22, 375);
ANCH.psu = () => V3(-140, ruY(42) + 40, 372);
var TALL = new Set(["busbar", "manifold", "cart", "whip", "bracket"]),
  REARZ = { ps: -363, server: SRV_Z, nvl: -295, sn: -67 };
function srvP(x, y, h) {
  let g = stage.srvRoot;
  return V3(X(x), h, Z(y) + SRV_Z).add(g.position);
}
function anchor(id, side) {
  let xa = ext.anchor(id, side), mv = look.offsetOf(id); // how far the exploded view has moved this part
  if (xa) return mv ? xa.add(mv) : xa;
  if (ANCH[id] || !ext.owns(id)) return anchor0(id, side);
  let b = view.boxOf([id]),
    c = b.getCenter(V3(0, 0, 0)),
    rear = view.cam.position.z < view.ctl.target.z;
  if (id.startsWith("p-") && id !== "p-body") return c.setZ(id === "p-psu:3" || id === "p-pmc" || !rear ? b.max.z : b.min.z);
  return id.startsWith("c-port") || id === "c-screen" || id === "c-net" || id === "c-fill" ? c.setZ(rear ? b.min.z : b.max.z) : c.setY(b.max.y);
}
function anchor0(id, side) {
  let lift = (id.startsWith("s-") && stage.srv && stage.srv.groups[id.split("@")[0].slice(2).split(":")[0]]?.position.y) || 0;
  if (ANCH[id]) {
    let a = ANCH[id](),
      mv = look.offsetOf(id);
    mv && a.add(mv);
    if (((a.y += lift), TALL.has(kindOf(id)) && S2.fitBox)) {
      let f = S2.fitBox,
        h = f.max.y - f.min.y;
      a.y = Math.min(f.max.y - h * 0.2, Math.max(f.min.y + h * 0.25, a.y));
    }
    return a;
  }
  let b = view.boxOf([id]),
    c = b.getCenter(V3(0, 0, 0));
  if (/^s-.*:/.test(id)) return c.setY(b.max.y - 1); // one chip or one cold plate
  return (
    (c.x = view.cam.position.z > 0 ? side * b.max.x * 0.82 : -side * b.max.x * 0.82),
    (c.z = view.cam.position.z > 0 ? b.max.z : b.min.z),
    c.z < 0 && REARZ[kindOf(id)] && !look.state.EX.on && (c.z = REARZ[kindOf(id)]),
    id === "cdu" && c.z < 0 && ((c.z = -478), (c.x = side * -60), (c.y = 118)),
    c
  );
}
function setLabels(list, max = MAX) {
  ((S2.labels = (list || []).slice(0, max).map(([id, t, f], i) => ({ id, t, i, f }))), LB.querySelectorAll(".lab").forEach((e) => e.remove()), SVG.replaceChildren());
  for (let l of S2.labels)
    ((l.el = btn(l.t, () => select(l.id.split("@")[0]), typeof l.f === "string" ? "lab " + l.f : "lab")),
      LB.append(l.el),
      (l.ln = document.createElementNS("http://www.w3.org/2000/svg", "path")),
      (l.dot = document.createElementNS("http://www.w3.org/2000/svg", "circle")),
      l.dot.setAttribute("r", 3),
      SVG.append(l.ln, l.dot));
  ((S2.lside = null), placeLabels());
}
function placeLabels() {
  let L = S2.labels;
  ext.placeTags();
  ext.world === "pod" && pod.placeNums();
  if (!L.length) return;
  let r = S2.card && !narrow() ? view.w - 372 : view.w,
    moving = !!view.camAnim;
  (LB.classList.toggle("dim", moving), SVG.classList.toggle("dim", moving));
  if (["pod", "water", "hall"].includes(ext.world)) return placeNear(L, r);
  let bb = S2.fitBox,
    x0 = 1e9,
    x1 = -1e9;
  for (let i = 0; i < 8; i++) {
    let p = view.project(V3(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z));
    ((x0 = Math.min(x0, p.x)), (x1 = Math.max(x1, p.x)));
  }
  let mid = (x0 + x1) / 2;
  (S2.wasMoving && !moving && (S2.lside = null), (S2.wasMoving = moving)); // choose the sides again once the camera stands still
  if (moving || !S2.lside) {
    let n = [0, 0],
      pos = L.map((l) => ({ l, p: view.project(anchor(l.id, 0) || V3(0, 0, 0)) })).sort((a, b) => a.p.y - b.p.y);
    for (let { l, p } of pos) {
      let off = p.x - mid,
        lim = (x1 - x0) * 0.1,
        s = off < -lim ? -1 : off > lim ? 1 : n[0] <= n[1] ? -1 : 1;
      l.f && (s = l.f);
      (n[s < 0 ? 0 : 1] >= 4 && (s = -s), n[s < 0 ? 0 : 1]++, (l.s = s));
    }
    S2.lside = 1;
  }
  for (let s of [-1, 1]) {
    let q = L.filter((l) => l.s === s);
    for (let l of q)
      ((l.p = view.project(anchor(l.id, s))), (l.w = l.el.offsetWidth), (l.h = l.el.offsetHeight || 30), (l.y = l.p.y - (Math.abs(l.p.x - mid) < 1e9, 0)));
    q.sort((a, b) => a.y - b.y);
    let gap = 8;
    for (let it = 0; it < 30; it++)
      for (let i = 1; i < q.length; i++) {
        let d = q[i - 1].y + q[i - 1].h / 2 + gap + q[i].h / 2 - q[i].y;
        d > 0 && ((q[i - 1].y -= d / 2), (q[i].y += d / 2));
      }
    let top = narrow() && !$("#legend").hidden ? $("#legend").getBoundingClientRect().bottom + 6 : 78,
      bot = view.h - 26;
    for (let l of q) l.y = Math.min(bot - l.h / 2, Math.max(top + l.h / 2, l.y));
    for (let i = 1; i < q.length; i++) q[i].y = Math.max(q[i].y, q[i - 1].y + q[i - 1].h / 2 + gap + q[i].h / 2);
    for (let l of q) {
      let x = s < 0 ? Math.max(10, Math.min(x0 - 26, l.p.x - 30) - l.w) : Math.min(r - 12 - l.w, Math.max(x1 + 26, l.p.x + 30));
      l.el.style.transform = `translate(${Math.round(x)}px,${Math.round(l.y - l.h / 2)}px)`;
      let ex = s < 0 ? x + l.w : x;
      (l.ln.setAttribute("d", `M${ex} ${l.y}L${l.p.x} ${l.p.y}`), l.dot.setAttribute("cx", l.p.x), l.dot.setAttribute("cy", l.p.y));
    }
  }
}
/* wide scenes of Parts B and C: each label stands just above its object */
function placeNear(L, r) {
  let used = [],
    hit = (x, y, w, h) => used.find((u) => x < u[0] + u[2] + 8 && u[0] < x + w + 8 && y < u[1] + u[3] + 6 && u[1] < y + h + 6),
    bd = document.body.dataset.board, // a board covers the lower part: labels that would lie on it, or on the note, are left out
    nr = bd && !$("#anote").hidden && $("#anote").getBoundingClientRect(), low0 = bd && !narrow() && $("#board") ? view.h - $("#board").offsetHeight - 18 : 1e9;
  if (bd) for (let l of L) l.el.hidden = false; // a hidden label has no width
  if (S2.siteText && narrow() && !$("#legend").hidden) { let q = $("#legend").getBoundingClientRect(); q.width && used.push([q.left, q.top, q.width, q.height]); }
  for (let l of L) {
    let p = view.project(anchor(l.id, 0)),
      w = l.el.offsetWidth,
      h = l.el.offsetHeight || 30,
      x = Math.max(8, Math.min(r - w - 12, p.x - w / 2)),
      y = p.y - h - 16,
      q,
      low = l.id.endsWith("@b"),
      off = ext.world === "hall" && (p.behind || p.x < 6 || p.x > r - 6 || p.y < 60); // standing in an aisle: some places are out of sight
    l.el.hidden = off;
    l.ln.style.display = l.dot.style.display = off ? "none" : "";
    if (off) continue;
    if (!low) for (let n = 0; n < 12 && (q = hit(x, y, w, h)); n++) y = q[1] - h - 7;
    if (low || y < 74) for (let n = ((y = p.y + 18), 0); n < 12 && (q = hit(x, y, w, h)); n++) y = q[1] + q[3] + 7;
    if (bd && (y + h > low0 || hit(x, y, w, h) || (nr && x < nr.right + 4 && y < nr.bottom + 4 && y + h > nr.top - 4 && ((x = nr.right + 6) + w > r - 12 || hit(x, y, w, h))))) {
      l.el.hidden = true;
      l.ln.style.display = l.dot.style.display = "none";
      continue;
    }
    used.push([x, y, w, h]);
    l.el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    l.ln.setAttribute("d", `M${Math.max(x + 8, Math.min(x + w - 8, p.x))} ${y < p.y ? y + h : y}L${p.x} ${p.y}`);
    l.dot.setAttribute("cx", p.x);
    l.dot.setAttribute("cy", p.y);
  }
}
view.afterDraw = placeLabels;
function legend(items) {
  let g = $("#legend");
  ((g.hidden = !items), g.replaceChildren(...(items || []).slice(0, 2).map(([c, t, k]) => el("span", {}, el("i", { class: k != null ? "ln " + k + " n-" + c : "", style: k != null ? `--c:${cssCol(c)}` : `background:${cssCol(c)}` }), t))));
}
function flow(name) {
  legend(stage.setFlow(name));
}
function scene(o, labels) {
  if (o.pic) return look.picture(o, labels); // exploded or X-ray picture
  look.off(); // other lessons start from the closed, normal view
  if (o.w) return ext.scene(o, labels);
  ext.leave();
  let sv = o.view.startsWith("server") || o.view === "slide";
  (flow(null),
    sv
      ? (stage.openServer({ slideOnly: o.view === "slide" }),
        stage.serverState(o.view === "slide" ? {} : { open: !0, ...(o.server || {}) }),
        stage.focus(o.focus || null))
      : (stage.closeServer(), stage.setHidden(o.hide), stage.focus(o.focus || null)),
    setLabels(labels || []));
  let L = !!(labels && labels.length);
  (o.look ? fly(partDir(o.look[0]), L, 1500, o.look) : fly(o.view, L),
    (S2.lside = null),
    clearTimeout(S2.ft),
    o.flow &&
      (S2.ft = setTimeout(
        () => {
          S2.scene === o && flow(o.flow);
        },
        reduced() ? 0 : sv && stage.st.slide < 1 ? 1700 : 1100,
      )),
    (S2.scene = o),
    nav());
}
function lesson(ch, step, q = -1) {
  ((S2.mode = "learn"), (S2.lesson = !0), (S2.ch = ch), (S2.step = step), (S2.q = q), (S2.sel = null));
  let C = TEXT.chapters[ch];
  if (q >= 0) return quiz(ch, q);
  let s = C.steps[step],
    n = C.steps.length;
  S2.podText = s.w === "pod";
  S2.hallText = C.id >= 18;
  S2.siteText = C.id >= 34;
  (show(
    "lesson",
    el("div", { class: "head" }, el("div", { class: "sub" }, `${ch + 1}. ${C.title}`), el("div", { class: "count" }, `${step + 1} / ${n}`)),
    bar((step + 1) / (n + 2)),
    s.h && el("h2", {}, s.h),
    s.t && el("p", { class: "body" }, rich(s.t)),
    s.ask && el("p", { class: "ask" }, el("b", {}, U2.ask + " "), s.ask),
    ...ext.extra(s),
    el(
      "div",
      { class: "foot" },
      source(s.src),
      mark(s.mark),
      el("span", { class: "sp" }),
      btn(U2.back, prev, "ghost", { disabled: ch === 0 && step === 0 }),
      btn(U2.next, next, "pri"),
    ),
  ),
    scene(s, s.labels));
}
var bar = (k) => el("div", { class: "bar" }, el("i", { style: `width:${Math.round(k * 100)}%` }));
function quiz(ch, q, ans) {
  ans == null && look.endLesson();
  let C = TEXT.chapters[ch],
    Q = C.quiz[q],
    n = C.steps.length,
    last = q === C.quiz.length - 1,
    good = ans === Q.ok,
    hd = el("div", { class: "head" }, el("div", { class: "sub" }, `${U2.quiz}`), el("div", { class: "count" }, `${q + 1} / ${C.quiz.length}`));
  if (ans == null) {
    (show(
      "quiz",
      hd,
      bar((n + q + 1) / (n + 2)),
      el("p", { class: "body q" }, Q.q),
      ...(Q.lab ? ext.extra(Q.s) : []),
      el(
        "div",
        { class: "opts" },
        Q.a.map((a, i) => btn(a, () => quiz(ch, q, i), "opt")),
      ),
      el("div", { class: "foot" }, el("span", { class: "sp" }), btn(U2.back, prev, "ghost")),
    ),
      (S2.scene = null),
      clearTimeout(S2.ft),
      flow(null),
      setLabels([]),
      Q.lab ? scene(Q.s, []) : !ext.active && stage.mode === "rack" && (stage.focus(null), stage.setHidden([])),
      (view.inset = inset(!1)),
      nav());
    return;
  }
  (last && ch !== void 0 && (S2.done.add(C.id), saveDone()),
    show(
      "quiz",
      hd,
      bar((n + q + 1) / (n + 2)),
      el("h2", { class: good ? "ok" : "no" }, good ? U2.right : U2.wrong),
      el("p", { class: "body" }, Q.why),
      el("div", { class: "foot" }, el("span", { class: "sp" }), btn(last ? U2.done : U2.next, next, "pri")),
    ),
    good || Q.lab || scene(Q.s || { view: Q.view, focus: Q.focus, hide: Q.hide, server: Q.server }, []));
}
function next() {
  let C = TEXT.chapters[S2.ch];
  if (S2.q < 0 && (S2.step < C.steps.length - 1 || C.quiz.length)) return S2.step < C.steps.length - 1 ? lesson(S2.ch, S2.step + 1) : lesson(S2.ch, S2.step, 0);
  if (S2.q < C.quiz.length - 1) return lesson(S2.ch, S2.step, S2.q + 1);
  (S2.done.add(C.id), saveDone());
  S2.ch + 1 < TEXT.chapters.length ? lesson(S2.ch + 1, 0) : (soft(), chapters());
}
function prev() {
  if (S2.q > 0) return lesson(S2.ch, S2.step, S2.q - 1);
  if (S2.q === 0) return lesson(S2.ch, S2.step);
  if (S2.step > 0) return lesson(S2.ch, S2.step - 1);
  if (S2.ch > 0) return lesson(S2.ch - 1, TEXT.chapters[S2.ch - 1].steps.length - 1);
}
/* the parts, all closed at first; one open at a time */
function chapters(keep) {
  keep || (S2.openG = -1);
  let res = S2.lesson;
  (show(
    "list",
    head(U2.chapters),
        TEXT.groups.map(([name, a, b, subs], g) => {
      let open = S2.openG === g,
        list = TEXT.chapters.slice(a, b),
        n = list.filter((c) => S2.done.has(c.id)).length;
      return el(
        "div",
        { class: "grpc" },
        btn([el("span", {}, name), el("small", {}, `${n} / ${b - a}`)], () => ((S2.openG = open ? -1 : g), chapters(1)), "row gh", { "aria-expanded": String(open) }),
        open &&
          el(
            "ol",
            { class: "chs" },
            list.flatMap((c, j) => [
              ...subs.filter((s) => s[0] && s[1] === a + j).map((s) => el("li", { class: "sh" }, s[0])),
              el(
                "li",
                {},
                btn([el("b", {}, String(a + j + 1)), el("span", {}, c.title), S2.done.has(c.id) && el("em", { "aria-label": U2.done }, "✓")], () => lesson(a + j, 0), "row"),
              ),
            ]),
          ),
      );
    }),
    res &&
      el(
        "div",
        { class: "foot" },
        btn(U2.resume, () => lesson(S2.ch, S2.step, S2.q), "pri"),
      ),
  ),
    nav());
}
var base = (id) => {
  let k = kindOf(id);
    let u = id.replace(/\d+$/, ""); // "s-boards:gpu1" and "s-boards:gpu3" share one text
    return TEXT.parts[id] ? id : TEXT.parts[u] ? u : k === "srv" ? "server" : k;
};
function entry(id) {
  let b = base(id),
    p = TEXT.parts[b];
  return p?.base ? { ...TEXT.parts[p.base], ...p, main: 0 } : p;
}
function numberLine(id, p) {
  if (kindOf(id) === "p-psu") return `No. ${id.split(":")[1]} of 6`;
  if (ext.owns(id)) return p?.n;
  let k = kindOf(id),
    n = id.split(":")[1];
  if (!n || !p) return p?.n;
  if (k === "server") return `No. ${n} of 18, rack unit ${srvRU(+n)}`;
  if (k === "nvl") return `No. ${n} of 9, rack unit ${nvlRU(+n)}`;
  if (k === "ps") {
    let m = Object.keys(LAYOUTS[stage.layout].ps).length;
    return `No. ${stage.psName(+n)} of ${m}, rack unit ${n}`;
  }
  return k === "filler"
    ? `Rack unit ${n}`
    : k === "cart"
      ? `No. ${n} of 4`
      : k === "sn" || k === "rpdu"
        ? `No. ${n} of 2`
        : k === "trim"
          ? `Rack unit ${n}`
          : p.n;
}
var cap = (t) => t && t[0].toUpperCase() + t.slice(1);
function shortName(id) {
  let p = entry(id);
  if (!p) return "";
  if (ext.world === "pod" && ext.owns(id) === "pod") return pod.nameOf(id);
  let n = id.split(":")[1],
    k = kindOf(id);
  return ["server", "nvl", "sn", "rpdu", "cart"].includes(k) && n ? `${p.name} ${n}` : k === "ps" && n ? `${p.name} ${stage.psName(+n)}` : p.name;
}
var ALIAS = { psu: "p-psu:3", pmc: "p-pmc", "p-psu": "p-psu:3", "n-chip": "n-chip:1", "s-boards:gpu": "s-boards:gpu1", "s-boards:cpu": "s-boards:cpu1", "s-coldplates:gpu": "s-coldplates:gpu1", "s-coldplates:cpu": "s-coldplates:cpu1" };
function select(id, { fromSearch = !1 } = {}) {
  id = ALIAS[id] || id;
  look.endLesson();
  let b = base(id),
    p = entry(id);
  if (!p) return;
  let k = kindOf(id),
    tgt = p.target || id,
    wasLesson = S2.mode === "learn";
  if (look.state.EX.on) {
    // exploded: the part keeps its place, the rest fades, the panel opens
    if (!fromSearch && look.inDevice(id)) {
      ((S2.sel = id), setLabels([]), panel(id, p, !1), look.selectHere(p.target || id), (S2.scene = null), nav());
      return;
    }
    look.snap();
  }
  let xr = look.state.XR.on;
  if (ext.owns(id)) {
    ((S2.mode = "explore"), (S2.sel = id), clearTimeout(S2.ft), flow(null), setLabels([]), panel(id, p, wasLesson), ext.select(id), (S2.scene = null), nav());
    return;
  }
  ext.leave();
  if (((S2.mode = "explore"), (S2.sel = id), clearTimeout(S2.ft), (S2.scene = null), flow(null), setLabels([]), panel(id, p, wasLesson), p.textOnly)) {
    (stage.closeServer(), stage.setHidden([]), stage.focus(null), fly("iso"), nav());
    return;
  }
  if (k.startsWith("s-"))
    (stage.openServer({}), stage.serverState(k === "s-lid" ? {} : { open: !0, away: k === "s-boards" && !xr ? "cool" : null }), stage.focus([id]));
  else {
    stage.closeServer();
    let kind = kindOf(tgt),
      cov =
        {
          cart: ["bracket", "whip", "srb"],
          shroud: ["bracket", "whip", "srb"],
          busbar: ["bracket", "cart", "shroud", "whip", "srb"],
          manifold: ["bracket", "cart", "shroud", "whip", "srb"],
          bracket: ["whip", "srb"],
          hoses: ["whip"],
          satellite: ["whip", "bracket", "cart", "shroud"],
          drippan: ["whip", "bracket", "cart", "shroud"],
        }[kind] || [];
    (stage.setHidden(xr ? [] : cov), stage.focus([tgt]));
  }
  let many = !tgt.includes(":") && !k.startsWith("s-");
  (fly(partDir(tgt), !1, 1300, many && ["server", "nvl", "ps", "sn", "rpdu", "filler", "srb", "trim"].includes(k) ? [k] : [tgt]),
    p.target && (setLabels([[id, id.toUpperCase()]]), fly(partDir(tgt), !0, 1300, [tgt]), (S2.lside = null)),
    nav());
}
function panel(id, p, wasLesson) {
  S2.podText = ext.owns(id) === "pod";
  S2.hallText = ext.owns(id) === "hall";
  let seen = new Set(),
    more = el("div", { class: "more", hidden: !0 });
  (p.more?.length &&
    more.append(
      el("h3", {}, U2.numbers),
      el(
        "ul",
        {},
        p.more.map(([t, s]) => el("li", {}, rich(t, seen, p.name), " ", el("span", { class: "tag" + (s === "BG" ? " bg" : "") }, srcText(s)))),
      ),
    ),
    p.links?.length &&
      more.append(
        el("h3", {}, U2.linked),
        el(
          "div",
          { class: "chips" },
          p.links.map((l) => btn(TEXT.parts[l].name, () => select(l), "chip")),
        ),
      ));
  let mb = btn(
    U2.more,
    () => {
      ((more.hidden = !more.hidden), (mb.textContent = more.hidden ? U2.more : U2.less), mb.setAttribute("aria-expanded", !more.hidden));
    },
    "ghost",
    { "aria-expanded": "false" },
  );
  (show(
    "part",
    head(p.name, closeCard, cap(numberLine(id, p))),
    el("p", { class: "body" }, rich(p.what, seen, p.name)),
    el("p", { class: "body two" }, el("b", {}, U2.like + " "), p.like + "."),
    el("p", { class: "body two" }, el("b", {}, U2.why + ": "), rich(cap(p.why), seen, p.name)),
    el(
      "div",
      { class: "foot" },
      source(p.src),
      mark(p.mark),
      el("span", { class: "sp" }),
      kindOf(id) === "server" && btn(U2.look, () => (look.snap(), inside(+(id.split(":")[1] || 14))), "pri"),
      kindOf(id) === "ps" && btn(U2.look, () => look.go("ps"), "pri"),
      kindOf(id) === "nvl" && ext.world !== "pod" && btn(U2.look, () => look.go("nvl"), "pri"),
      id.startsWith("s-boards:gpu") && btn(U2.look, () => look.go("chip"), "pri"),
      id === "nrack" && btn(U2.look, () => (hideCard(), (S2.sel = null), ext.open("netrack")), "pri"),
      kindOf(id) === "cdu" && btn(U2.look, () => look.go("cdu"), "pri"),
      kindOf(id) === "h-rack" && btn(U2.look, () => look.go("rack"), "pri"),
      id === "rack" && btn(U2.look, () => look.go("rack"), "pri"),
      (p.more?.length || p.links?.length) && mb,
    ),
    wasLesson || (S2.lesson && S2.back)
      ? el(
          "div",
          { class: "foot" },
          btn("← " + U2.resume, () => lesson(S2.ch, S2.step, S2.q), "link"),
        )
      : null,
    more,
  ),
    (S2.back = wasLesson || S2.back));
}
function explore() {
  let fresh = S2.mode !== "explore"; // coming from the start screen or a lesson
  look.endLesson();
  ((S2.mode = "explore"),
    (S2.sel = null),
    (S2.back = S2.lesson),
    (S2.scene = null),
    clearTimeout(S2.ft),
    hideCard(),
    flow(null),
    setLabels([]));
  if (ext.active) return (ext.explore(), look.relabel(), reflow(), nav());
  (stage.mode === "slide" && stage.closeServer(),
    stage.mode === "server" ? (stage.serverState({ open: !0 }), stage.focus(null)) : (stage.setHidden([]), stage.focus(null)),
    look.relabel(),
    look.state.EX.on ? look.refit(700) : fresh && (S2.view ? VIEWS[S2.view] : !S2.sel) ? fly(S2.view || (stage.mode === "server" ? "serverIso" : "iso"), !1, 700) : reflow(),
    nav());
}
function closeCard() {
  if ((S2.card === "part" && (S2.sel = null), S2.mode === "learn" && ["list", "search", "menu", "text"].includes(S2.card)))
    return lesson(S2.ch, S2.step, S2.q);
  if (S2.mode === "start") {
    hideCard();
    return;
  }
  explore();
}
function reflow() {
  view.inset = inset(!1);
  let o = new THREE.Vector2((view.inset.r - view.inset.l) / 2, S2.mode === "explore" || narrow() ? (view.inset.b - view.inset.t) / 2 : 0),
    a = view.off.clone();
  view.animate(400, (k) => {
    (view.off.lerpVectors(a, o, k), view.applyOffset());
  });
}
function inside(n) {
  ext.leave();
  ((S2.mode = "explore"),
    (S2.sel = null),
    (S2.scene = null),
    clearTimeout(S2.ft),
    hideCard(),
    flow(null),
    setLabels([]),
    stage.openServer({ n }),
    stage.serverState({ open: !0 }),
    stage.focus(null),
    fly("serverIso"),
    nav());
}
function toRack(v = "iso") {
  ext.leave();
  ((S2.mode = "explore"),
    (S2.sel = null),
    (S2.scene = null),
    clearTimeout(S2.ft),
    hideCard(),
    flow(null),
    setLabels([]),
    stage.closeServer(),
    stage.setHidden([]),
    stage.focus(null),
    fly(v),
    nav());
}
function search() {
  let list = el("div", { class: "res" }),
    inp = el("input", { type: "search", placeholder: U2.searchHint, "aria-label": U2.search, autocomplete: "off", spellcheck: "false" }),
    all = Object.entries(TEXT.parts)
      .filter(([, p]) => !p.base)
      .map(([id, p]) => ({ id, n: p.name, main: p.main, t: (p.name + " " + p.what).toLowerCase() })),
    fill2 = () => {
      let q = inp.value.trim().toLowerCase(),
        r = q
          ? all
              .filter((a) => a.t.includes(q))
              .sort(
                (a, b) => b.n.toLowerCase().startsWith(q) - a.n.toLowerCase().startsWith(q) || b.n.toLowerCase().includes(q) - a.n.toLowerCase().includes(q),
              )
          : all.filter((a) => a.main),
        g = q
          ? Object.keys(TEXT.glossary)
              .filter((k) => k.toLowerCase().includes(q))
              .slice(0, 4)
          : [];
      list.replaceChildren(
        ...r
          .slice(0, q ? 9 : 30)
          .map((a) =>
            btn(
              [el("span", {}, a.n), el("small", {}, U2.where[ext.owns(a.id) || (a.id.startsWith("s-") ? "server" : a.id === "capshelf" ? "text" : "rack")])],
              () => select(a.id, { fromSearch: !0 }),
              "row",
            ),
          ),
        ...g.map((k) => el("p", { class: "gl" }, el("b", {}, k + ". "), TEXT.glossary[k])),
        ...(!r.length && !g.length ? [el("p", { class: "sm" }, U2.nothing)] : []),
      );
    };
  (inp.addEventListener("input", fill2),
    inp.addEventListener("keydown", (e) => {
      (e.key === "Enter" && $(".row", list)?.click(),
        e.key === "ArrowDown" && (e.preventDefault(), $(".row", list)?.focus()),
        e.key !== "Escape" && e.stopPropagation());
    }),
    list.addEventListener("keydown", (e) => {
      let n = e.key === "ArrowDown" ? "nextElementSibling" : e.key === "ArrowUp" ? "previousElementSibling" : null;
      n && (e.preventDefault(), e.stopPropagation(), (document.activeElement[n] || inp).focus?.());
    }),
    soft(),
    show("search", head(U2.search), inp, list),
    fill2(),
    inp.focus({ preventScroll: !0 }),
    nav());
}
function soft() {
  (clearTimeout(S2.ft), flow(null), setLabels([]), S2.mode === "start" && (S2.mode = "explore"));
}
function menu() {
  let m = TEXT.menu,
    L = TEXT.layouts;
  soft();
  let row = (t, f, v) => btn([el("span", {}, t), v != null ? el("small", {}, v) : el("small", { "aria-hidden": "true" }, "›")], f, "row");
  (show(
    "menu",
    head(U2.menu),
    narrow() && row(U2.learn, chapters),
    narrow() && S2.lesson && row(U2.explore, explore),
    row(m.layout, layouts, L[stage.layout][0]),
    row(
        m.assume,
        () => {
          (ext.setAssume(!ext.E.assume), menu());
        },
        ext.E.assume ? m.on : m.off,
      ),
    row(m.glossary, glossary),
    row(m.sources, sources),
    row(m.home, () => (location.href = "../index.html")),
  ),
    nav());
}
var backMenu = () => el("div", { class: "foot" }, btn("← " + U2.menu, menu, "link"));
function layouts() {
  look.snap();
  ext.active && (ext.leave(), (S2.view = null));
  let L = TEXT.layouts,
    opt = (k) =>
      btn(
        [el("span", {}, el("b", {}, L[k][0]), el("br"), L[k][1]), stage.layout === k && el("em", {}, "✓")],
        () => {
          (stage.setLayout(k), layouts());
        },
        "row big",
        { "aria-pressed": String(stage.layout === k) },
      );
  ((S2.mode = "explore"),
    (stage.mode !== "rack" || S2.view !== "front") && (stage.closeServer(), stage.setHidden([]), stage.focus(null), (S2.card = "menu"), fly("front")),
    show("menu", head(L.title), opt("rec"), opt("cost"), el("p", { class: "sm" }, L.note), el("div", { class: "foot" }, source(L.src)), backMenu()),
    nav());
}
function glossary() {
  show(
    "text",
    head(TEXT.menu.glossary),
    el(
      "dl",
      {},
      Object.entries(TEXT.glossary)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([k, v]) => [el("dt", {}, k), el("dd", {}, v)])
        .flat(),
    ),
    el("p", { class: "sm" }, U2.bg),
    backMenu(),
  );
}
/* where the facts come from. Codes such as "IR p13" in a source line are explained here */
function sources() {
  const t = TEXT.sources;
  show(
    "text",
    head(TEXT.menu.sources),
    ...t.about.map((x) => el("p", { class: "df" }, x)),
    el("h3", {}, t.title),
    el("p", { class: "sm" }, t.note),
    el("dl", {}, t.list.flatMap(([code, name, url]) => [el("dt", {}, code), el("dd", {}, url ? el("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, name) : name)])),
    backMenu(),
  );
}
var NAV = {
  learn: btn(U2.learn, () => (S2.card === "list" ? closeCard() : (soft(), chapters()))),
  explore: btn(U2.explore, () => {
    (S2.mode === "explore" && !S2.card) || explore();
  }),
  search: btn(U2.search, () => (S2.card === "search" ? closeCard() : search())),
  menu: btn(U2.menu, () => (S2.card === "menu" ? closeCard() : menu())),
};
$("#nav").append(
  el("div", { class: "left" }, el("div", { class: "grp modes" }, NAV.learn, NAV.explore), el("div", { class: "grp pl" }, look.init({ fly, address: () => links.write() }))),
  el("div", { class: "grp" }, NAV.search, NAV.menu),
);
/* Diagram | Real layout while a lesson is open. In Explore Mode it sits in the view bar */
var SEGX = el("div", { class: "seg", role: "group", "aria-label": "View", hidden: !0 });
$("#nav .left").after(SEGX);
function nav() {
  document.body.dataset.mode = S2.mode;
  let on = (b, v) => {
    (b.classList.toggle("on", !!v), b.setAttribute("aria-pressed", String(!!v)));
  };
  (on(NAV.learn, S2.mode === "learn" || S2.card === "list"),
    on(NAV.explore, S2.mode === "explore" && S2.card !== "list" && S2.card !== "search" && S2.card !== "menu"),
    on(NAV.search, S2.card === "search"),
    on(NAV.menu, S2.card === "menu" || S2.card === "text"));
  let xi = ext.world === "pod" && S2.mode === "learn" ? ext.navItems() : [];
  SEGX.hidden = !xi.length;
  SEGX.replaceChildren(...xi.map(([t, f, v]) => btn(t, f, v ? "on" : "", { "aria-pressed": String(!!v) })));
  document.body.dataset.card = S2.card || "";
  look.sync();
}
$("#start").append(
  el("h1", {}, TEXT.start.title),
  el("p", {}, TEXT.start.line),
  btn(TEXT.start.button, () => (S2.done.size ? ((S2.mode = "explore"), chapters()) : lesson(0, 0)), "pri big"),
);
function startScreen() {
  ((S2.mode = "start"),
    (document.body.dataset.mode = "start"),
    (view.inset = narrow() ? { l: 20, r: 20, t: 20, b: innerHeight * 0.4 } : { l: Math.min(560, innerWidth * 0.42), r: 40, t: 34, b: 34 }));
  let [b, d] = VIEWS.iso();
  ((S2.fitBox = b), view.go(view.poseFor(b, d, 1.03), 0));
}
var tip = $("#tip"),
  cv = view.canvas,
  down = null,
  hoverT = 0,
  ghost = { id: null, t: 0, ok: !1 }, // X-ray: a ghosted part reacts only after half a second
  ghostTip;
cv.addEventListener("pointerdown", (e) => {
  ((down = [e.clientX, e.clientY, performance.now()]), (tip.hidden = !0));
});
var pickId = (e) => {
  let q = ext.pick(e.clientX, e.clientY);
  return q === undefined ? view.pick(e.clientX, e.clientY) : q;
};
cv.addEventListener("pointerup", (e) => {
  if (!down) return;
  let mv = Math.hypot(e.clientX - down[0], e.clientY - down[1]),
    t0 = down[2];
  if (((down = null), mv > 5)) {
    nav();
    return;
  }
  let held = performance.now() - t0,
    id = pickId(e);
  if (id && look.isOn() && view.pickGhost && !(ghost.id === id && ghost.ok) && !(e.pointerType === "touch" && held > 480)) return;
  if (id && S2.find && S2.mode === "learn" && S2.card === "lesson") return S2.find(id); // chapter 25: find ten parts
  if (id && ext.world === "pod" && pod.P.o?.lab && ["lesson", "quiz"].includes(S2.card)) return pod.P.pickEnd?.(id);
  if (ext.world === "pod" && /^(sn|nvl):/.test(id || "")) id = id.split(":")[0] + ":" + id.split(":")[3];
  id && entry(id)
    ? (S2.mode === "start" && (S2.mode = "explore"), select(id))
    : S2.mode !== "start" &&
      ((S2.card && S2.mode !== "learn") || (S2.mode === "learn" && ["search", "menu", "text", "list"].includes(S2.card))) &&
      closeCard();
});
cv.addEventListener("pointermove", (e) => {
  if (down || e.pointerType === "touch" || view.camAnim) {
    tip.hidden = !0;
    return;
  }
  let t = performance.now();
  if (t - hoverT < 90) return;
  hoverT = t;
  let id = pickId(e),
    gh = look.isOn() && !!id && view.pickGhost;
  if (gh) {
    if (ghost.id !== id) {
      (clearTimeout(ghostTip), (ghost = { id, ok: !1 }));
      let { clientX, clientY } = e;
      ghostTip = setTimeout(() => {
        ((ghost.ok = !0), showTip(id, clientX, clientY));
      }, 500);
    }
    if (!ghost.ok) return ((cv.style.cursor = ""), (tip.hidden = !0));
  } else (clearTimeout(ghostTip), (ghost = { id: null, ok: !1 }));
  look.hover(id, gh);
  showTip(id, e.clientX, e.clientY);
});
function showTip(id, x, y) {
  let n = id && shortName(id),
    lab = ext.world === "pod" && pod.P.o?.lab;
  if (((cv.style.cursor = n ? "pointer" : ""), n && S2.mode !== "start" && (S2.mode !== "learn" || lab))) {
    ((tip.textContent = n), (tip.hidden = !1));
    let w = tip.offsetWidth;
    tip.style.transform = `translate(${Math.min(innerWidth - w - 8, x + 14)}px,${Math.max(8, y - 34)}px)`;
  } else tip.hidden = !0;
}
cv.addEventListener("pointerleave", () => {
  tip.hidden = !0;
});
cv.addEventListener("dblclick", (e) => e.preventDefault());
addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  let inField = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  if (e.key === "Escape") {
    if (!gt.hidden) {
      gt.hidden = !0;
      return;
    }
    return S2.mode === "learn" && ["lesson", "quiz"].includes(S2.card) ? explore() : S2.card ? closeCard() : S2.mode === "explore" ? look.escape() : void 0;
  }
  if (inField) return;
  if (e.key === "/" && S2.mode !== "start") return (e.preventDefault(), search());
  if (S2.mode === "learn" && ["lesson", "quiz"].includes(S2.card)) {
    if (e.key === "ArrowRight") {
      if ((e.preventDefault(), S2.card === "quiz" && $(".opts"))) return;
      next();
    }
    e.key === "ArrowLeft" && (e.preventDefault(), prev());
    return;
  }
  if (S2.mode === "start") return;
  let rot = { ArrowLeft: [-0.16, 0], ArrowRight: [0.16, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key],
    zm = { "+": 0.88, "=": 0.88, "-": 1.14 }[e.key];
  if ((!rot && !zm) || (S2.card && ["search", "menu", "list", "text"].includes(S2.card))) return;
  (e.preventDefault(), view.stopCam());
  let c = view.cam,
    t = view.ctl.target,
    s = new THREE.Spherical().setFromVector3(c.position.clone().sub(t));
  (rot
    ? ((s.theta += rot[0]), (s.phi = Math.min(view.ctl.maxPolarAngle, Math.max(view.ctl.minPolarAngle, s.phi + rot[1]))))
    : (s.radius = Math.min(view.ctl.maxDistance, Math.max(view.ctl.minDistance, s.radius * zm))),
    c.position.copy(t).add(V3(0, 0, 0).setFromSpherical(s)),
    (view.userMoved = !0),
    view.ctl.update(),
    view.clamp(),
    view.invalidate(2),
    nav());
});
var gt = $("#gtip"),
  showG = (e) => {
    let s = e.target.closest?.(".g");
    if (!s) return;
    ((gt.textContent = TEXT.glossary[s.dataset.g]), (gt.hidden = !1));
    let r = s.getBoundingClientRect(),
      w = gt.offsetWidth,
      h = gt.offsetHeight;
    gt.style.transform = `translate(${Math.max(8, Math.min(innerWidth - w - 8, r.left))}px,${r.top - h - 8 > 0 ? r.top - h - 8 : r.bottom + 8}px)`;
  };
card.addEventListener("pointerover", showG);
card.addEventListener("focusin", showG);
card.addEventListener("pointerout", (e) => {
  e.target.closest?.(".g") && (gt.hidden = !0);
});
card.addEventListener("focusout", () => {
  gt.hidden = !0;
});
view.ctl.maxPolarAngle = 1.72;
view.ctl.minDistance = 260;
view.ctl.maxDistance = 9e3;
view.ctl.addEventListener("end", nav);
var rz;
view.onResize = () => {
  (clearTimeout(rz),
    (rz = setTimeout(() => {
      if (S2.mode === "start") startScreen();
      else if (look.inLesson()) look.refitLesson();
      else if (look.state.EX.on) look.refit();
      else if (ext.active) ext.refit();
      else if (S2.mode === "learn" && S2.scene) {
        let o = S2.scene,
          L = S2.labels.length > 0;
        o.look ? fly(partDir(o.look[0]), L, 0, o.look) : fly(o.view, L, 0);
      } else S2.sel ? select(S2.sel) : S2.view && fly(S2.view, !1, 0);
    }, 120)));
};
ext.init();
startScreen();
links.init(); // #lesson-6-3, #explore-rack-busbar
document.body.classList.add("ready");
window.__app = {
  S: S2,
  view,
  stage,
  parts,
  lesson,
  select,
  search,
  menu,
  layouts,
  glossary,
  sources,
  explore,
  inside,
  toRack,
  next,
  prev,
  quiz,
  chapters,
  TEXT,
  VIEWS,
  ext,
  pod,
  look,
  links,
};
export { holdLabels, TEXT, $, U2, el, btn, view, rack, stage, V3, B, S2, saveDone, RACK, yb, slab, VIEWS, REAR, S_REAR, S_FRONT, narrow, inset, settled, fly, partDir, GL, GRX, gKey, rich, srcText, source, card, show, hideCard, head, LB, SVG, MAX, ANCH, TALL, REARZ, srvP, anchor, setLabels, placeLabels, legend, flow, scene, lesson, bar, quiz, next, prev, chapters, base, entry, numberLine, cap, shortName, select, panel, explore, closeCard, reflow, inside, toRack, search, soft, menu, backMenu, layouts, glossary, sources, NAV, nav, startScreen, tip, cv, down, hoverT, gt, showG, rz };
