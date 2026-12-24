/* Part F: live diagrams. A flat map drawn as SVG on top of the 3D picture: boxes, lines, and dots that travel along the lines.
   The maps are data (live_data.js). One scene: { w:'live', d:map, at:[x,y,w,h] region on a wide screen, p:[...] region on a phone,
   on:[ids] lit boxes, go:[{ path:['link','-link'], c:colour, n:gap, s:speed }], st:{id:'off'}, num:[ids in order], only:'group' } */
import { MAPS, COLOR } from "./live_data.js";
import { view, stage, rack, S2, el, btn, TEXT, $, narrow, inset, flow, setLabels, select, entry, scene as uiScene, tip, legend } from "./ui.js";

const NS = "http://www.w3.org/2000/svg", mk = (t, a = {}, ...k) => { const e = document.createElementNS(NS, t); for (const q in a) if (a[q] != null) e.setAttribute(q, a[q]); e.append(...k.filter((x) => x != null)); return e; };
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches || window.__reduced;
const L = { on: false, d: null, o: null, map: {}, cam: null, dots: [], t: 0, up: null };
let box, svg, g;

function make() {
  svg = mk("svg", { id: "live", role: "group" }); g = mk("g"); svg.append(g); $("#c").after(svg); box = svg;
  /* move and zoom by hand */
  const pts = new Map(); let last = null, moved = 0;
  svg.addEventListener("pointerdown", (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); last = null; moved = 0; });
  addEventListener("pointermove", (e) => { if (!L.on || !pts.has(e.pointerId)) return; const q = pts.get(e.pointerId); moved += Math.hypot(e.clientX - q[0], e.clientY - q[1]); pts.set(e.pointerId, [e.clientX, e.clientY]); if (moved < 5) return; const a = [...pts.values()], c = a.length > 1 ? [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2, Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1])] : [a[0][0], a[0][1], 0]; if (last && !!last[2] === !!c[2]) { view.stop(L.mv); put(L.cam.x + c[0] - last[0], L.cam.y + c[1] - last[1], L.cam.k); if (c[2] && last[2]) zoom(c[2] / last[2], c[0], c[1]); } last = c; });
  const up = (e) => { pts.delete(e.pointerId); last = null; L.drag = moved > 5; }; addEventListener("pointerup", up); addEventListener("pointercancel", up);
  svg.addEventListener("wheel", (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0014), e.clientX, e.clientY); }, { passive: false });
  svg.addEventListener("click", (e) => { if (L.drag) return; const n = e.target.closest("[data-id]"); if (n) press(n.dataset.id); else if (S2.card === "part") S2.closeLive?.(); });
  svg.addEventListener("keydown", (e) => { const n = e.target.closest?.("[data-id]"); if (n && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); press(n.dataset.id); } });
  svg.addEventListener("pointermove", (e) => { const n = e.pointerType !== "touch" && !pts.size && e.target.closest("[data-id]"), p = n && entry("v-" + n.dataset.id.split(":")[0]); tip.hidden = !p; if (p) { tip.textContent = p.name; tip.style.transform = `translate(${Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 14)}px,${Math.max(8, e.clientY - 34)}px)`; } }); svg.addEventListener("pointerleave", () => (tip.hidden = true));
}
function put(x, y, k) { L.cam = { x, y, k }; g.setAttribute("transform", `translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${k.toFixed(4)})`); }
function zoom(f, px, py) { const c = L.cam, k = Math.min(3.2, Math.max(0.12, c.k * f)), r = k / c.k; put(px - (px - c.x) * r, py - (py - c.y) * r, k); }
function press(id) { if (L.pick?.(id)) return; const k = "v-" + id.split(":")[0]; if (entry(k)) select(k + (id.includes(":") ? ":" + id.split(":")[1] : "")); }

/* ------------------------------ drawing one map ------------------------------ */
function draw(name) {
  if (L.d === name) return; L.d = name; const M = MAPS[name], W = TEXT.live.maps[name] || {}; L.map = { n: {}, l: {} }; g.replaceChildren(); L.dots = [];
  const G = (L.G = {}); for (const k of ["zone", "line", "node", "dot", "num", "txt"]) g.append((G[k] = mk("g", { class: "lv-" + k })));
  const word = (id) => W[id] ?? W[id.split(":")[0]] ?? id;
  for (const z of M.zones || []) { G.zone.append(mk("rect", { x: z.x, y: z.y, width: z.w, height: z.h, rx: z.r ?? 14, class: "zn " + (z.c || "") })); if (z.id) { const t = mk("text", { x: z.tx ?? z.x + 14, y: z.ty ?? z.y + 24, class: "zt", "text-anchor": z.ta || "start" }); t.textContent = word(z.id); G.zone.append(t); } }
  for (const l of M.links) { const p = mk("path", { d: "M" + l.p.map((q) => q.join(" ")).join("L"), class: "ln k-" + l.k, "data-l": l.id }); p.style.setProperty("--c", COLOR[l.k] || "#8b979d"); G.line.append(p); const len = [0]; for (let i = 1; i < l.p.length; i++) len.push(len[i - 1] + Math.hypot(l.p[i][0] - l.p[i - 1][0], l.p[i][1] - l.p[i - 1][1])); L.map.l[l.id] = { ...l, el: p, len, tot: len.at(-1) }; }
  for (const n of M.nodes) {
    const w = [].concat(word(n.id)), live = !!entry("v-" + n.id.split(":")[0]), e = mk("g", { class: "nd t-" + n.t, "data-id": n.id, transform: `translate(${n.x},${n.y})`, ...(live ? { tabindex: 0, role: "button", "aria-label": w.join(", ") } : {}) }), fs = n.f || 20, big = w.length > 1 ? n.h / 2 - 3 : n.h / 2 + fs * 0.34;
    e.append(mk("rect", { width: n.w, height: n.h, rx: n.r ?? 9, class: "bx" })); if (n.t === "rack") for (let i = 0; i < 7; i++) e.append(mk("rect", { x: 7, y: 26 + i * 12, width: n.w - 14, height: 7, rx: 1.5, class: "sl" }));
    const t = mk("text", { x: n.w / 2, y: n.t === "rack" ? 19 : big, "text-anchor": "middle", "font-size": fs, class: "nt" }); t.textContent = w[0]; e.append(t); if (w[1]) { const u = mk("text", { x: n.w / 2, y: big + (n.f ? n.f * 0.95 : 20), "text-anchor": "middle", "font-size": Math.max(16, fs - 3), class: "ns" }); u.textContent = w[1]; e.append(u); }
    G.node.append(e); L.map.n[n.id] = { ...n, el: e };
  }
  for (const t of M.texts || []) { const e = mk("text", { x: t.x, y: t.y, class: "ft " + (t.c || ""), "text-anchor": t.a || "middle", "font-size": t.f || 17 }); e.textContent = word(t.id); if (t.k) { e.style.fill = COLOR[t.k]; } G.txt.append(e); }
  (M.legend || []).forEach(([k, id], i) => { const [x, y] = M.legendAt, yy = y + i * 24; const p = mk("path", { d: `M${x} ${yy}h34`, class: "ln k-" + k }); p.style.setProperty("--c", COLOR[k]); G.txt.append(p); const t = mk("text", { x: x + 44, y: yy + 5, class: "ft", "text-anchor": "start", "font-size": 16 }); t.textContent = W[id]; G.txt.append(t); });
}

/* ------------------------------ one scene ------------------------------ */
const hit = (list, id) => !!list && list.some((q) => q === id || q === id.split(":")[0]);
function paint(o) {
  const M = L.map, lit = new Set(), way = new Map(); for (const f of o.go || []) for (const s of f.path) { const id = s.replace(/^-/, ""); if (!M.l[id]) { console.error("live: no line", id); continue; } way.set(id, f.c); lit.add(M.l[id].a); lit.add(M.l[id].b); (M.l[id].via || []).forEach((q) => lit.add(q)); }
  const some = !(o.d === "ups" && o.st) && !!(o.on || o.go?.length || o.only);
  for (const id in M.n) { const n = M.n[id], on = !some || hit(o.on, id) || lit.has(id) || (o.only && (n.g || "").split(" ").includes(o.only)); const s = o.st?.[id] ?? o.st?.[id.split(":")[0]]; n.el.classList.toggle("dim", !on && !s); n.el.dataset.st = s || ""; }
  for (const id in M.l) { const l = M.l[id], c = way.get(id), on = !some || !!c || (o.on && !o.go && M.n[l.a] && M.n[l.b] && !M.n[l.a].el.classList.contains("dim") && !M.n[l.b].el.classList.contains("dim")) || (o.only && (l.g || "").split(" ").includes(o.only)); l.el.classList.toggle("dim", !on); l.el.classList.toggle("way", !!c); l.el.classList.toggle("idle", o.d === "ups" && !!o.st && !c); l.el.style.setProperty("--w", c ? COLOR[c] || c : "transparent"); l.el.dataset.st = o.cut && hit(o.cut, id) ? "cut" : ""; }
  L.G.num.replaceChildren(...(o.num || []).flatMap((id, i) => { const n = M.n[id]; if (!n) return []; const t = mk("text", { x: 0, y: 5.5, "text-anchor": "middle", "font-size": 16 }); t.textContent = i + 1; return [mk("g", { transform: `translate(${n.x + 4},${n.y + 2})`, class: "nb" }, mk("circle", { r: 14 }), t)]; }));
  dots(o.go || []);
}
function dots(list) {
  L.G.dot.replaceChildren(); L.dots = []; for (const f of list) {
    const seg = f.path.map((s) => { const r = s[0] === "-", l = L.map.l[r ? s.slice(1) : s]; return l && { l, r }; }).filter(Boolean), tot = seg.reduce((a, s) => a + s.l.tot, 0), gap = f.n || 95, n = Math.max(1, Math.round(tot / gap)), col = COLOR[f.c] || f.c;
    for (let i = 0; i < n; i++) { const e = f.arrow ? null : mk("circle", { r: f.r || 6.5, fill: col, class: "dt" }); L.G.dot.append(e); L.dots.push({ e, seg, tot, o: (i / n) * tot, v: f.s || 150 }); }
  }
  step(0);
}
function at(q, d) { for (const s of q.seg) { if (d > s.l.tot) { d -= s.l.tot; continue; } let x = s.r ? s.l.tot - d : d, i = 1; const { len, p } = s.l; while (i < len.length - 1 && len[i] < x) i++; const k = (x - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; } const s = q.seg.at(-1); return s.r ? s.l.p[0] : s.l.p.at(-1); }
function step(t) { for (const q of L.dots) { const [x, y] = at(q, (q.o + t * q.v) % q.tot); q.e.setAttribute("cx", x.toFixed(1)); q.e.setAttribute("cy", y.toFixed(1)); } }
function tick(now) { if (!L.on) return (L.raf = 0); if (L.dots.length && !reduced()) step(now / 1000); L.raf = requestAnimationFrame(tick); }
function region(o) { const M = MAPS[o.d]; return (narrow() && (o.p || (!o.at && M.phone))) || o.at || [0, 0, ...M.size]; }
function look(o, ms = 900) {
  const i = inset(false), r = region(o), l = i.l * 0.5 + 6, rr = S2.card && !narrow() ? 376 : 24, t = narrow() ? (o.note ? 100 : i.t) : 78, b = narrow() ? i.b + 6 : S2.mode === "explore" ? 74 : o.note ? 100 : 26, w = innerWidth - l - rr, h = innerHeight - t - b, k = Math.min(w / r[2], h / r[3], 1.35), to = { k, x: l + (w - r[2] * k) / 2 - r[0] * k, y: t + (h - r[3] * k) / 2 - r[1] * k }, a = L.cam; view.stop(L.mv);
  if (!a || !ms || reduced()) return put(to.x, to.y, to.k); L.mv = view.animate(ms, (q) => put(a.x + (to.x - a.x) * q, a.y + (to.y - a.y) * q, a.k + (to.k - a.k) * q));
}
export function scene(o) {
  if (o.go === "normal") o = { ...o, go: null, norm: 1 }; if (!svg) make(); const was = L.on && L.d === o.d; L.on = true; L.o = o; svg.style.display = "block"; document.body.classList.add("flat"); rack.group.visible = false; view.blob.visible = false; flow(null); setLabels([]); draw(o.d); L.pick = o.pick ? (id) => o.pick(id) : null; if (!was) L.cam = null; if (o.d === "ups" && !o.st && !o.on) o = L.o = { ...o, st: state(0, 0), go: power(0, 0) }; paint(o); look(o, was ? 900 : 0); svg.setAttribute("aria-label", TEXT.live.names[o.d]); if (!L.raf) L.raf = requestAnimationFrame(tick);
}
export function hide() { if (!L.on) return; L.on = false; svg.style.display = "none"; tip.hidden = true; document.body.classList.remove("flat"); }
export const refit = () => L.on && look(L.o, 0);
export function chosen(id) { const k = id.slice(2), base = k.split(":")[0], d = Object.keys(MAPS).find((m) => (L.d === m || !L.d) && MAPS[m].nodes.some((n) => n.id === k || n.id.split(":")[0] === base)) || Object.keys(MAPS).find((m) => MAPS[m].nodes.some((n) => n.id.split(":")[0] === base)); if (!d) return; const M = MAPS[d], ns = M.nodes.filter((n) => (k.includes(":") ? n.id === k : n.id.split(":")[0] === base)), x0 = Math.min(...ns.map((n) => n.x)), x1 = Math.max(...ns.map((n) => n.x + n.w)), y0 = Math.min(...ns.map((n) => n.y)), y1 = Math.max(...ns.map((n) => n.y + n.h)), pad = 150; L.note = TEXT.live.note[d] ?? ""; scene({ w: "live", d, note: L.note, on: ns.map((n) => n.id), at: narrow() ? null : [0, 0, ...M.size], p: [x0 - 60, y0 - 60, Math.max(420, x1 - x0 + 120), Math.max(260, y1 - y0 + 120)], pad }); }

/* ------------------------------ the maps as a place in Explore Mode ------------------------------ */
export const OPEN = (d = "tray") => ({ w: "live", d, note: TEXT.live.note[d] ?? "", ...(TEXT.live.demo[d] || {}) });
export const navItems = (go) => Object.keys(MAPS).map((d) => [TEXT.live.nav[d], () => go(OPEN(d)), L.d === d]);
export function explore() { if (L.o) scene({ ...OPEN(L.d) }); }

/* ------------------------------ controls inside a lesson card ------------------------------ */
const seg = (items, cls = "") => el("div", { class: "seg3 " + cls, role: "group" }, items.map(([t, f, on]) => btn(t, f, on ? "on" : "", { "aria-pressed": String(!!on) })));
export function extra(s) {
  if (s.outage) return outage(s); if (s.tbl) return [el("table", { class: "tbl t" + s.tbl[0].length }, el("tbody", {}, s.tbl.map((r, i) => el("tr", {}, r.map((c, j) => el(i && j ? "td" : "th", { scope: i ? "row" : "col" }, c)))))), s.small && el("p", { class: "ex" }, s.small)].filter(Boolean);
  if (s.run) return runner(s); return null;
}
/* a power cut, moment by moment, with four versions of the site */
function outage() {
  const t = TEXT.live.outage, st = { v: 0, k: 0 }, bx = el("div", {});
  const draw = () => { const V = t.what[st.v], m = V.at[st.k]; uiScene({ w: "live", d: "ups", st: state(st.v, st.k), go: power(st.v, st.k) }, []); bx.replaceChildren(el("p", { class: "sm" }, t.choose), seg(t.what.map((q, i) => [q.n, () => { st.v = i; draw(); }, i === st.v]), "wrap"), el("p", { class: "sm" }, t.time), seg(t.steps.map((n, i) => [n, () => { st.k = i; draw(); }, i === st.k]), "wrap"), el("p", { class: "body beat", "aria-live": "polite" }, m)); };
  draw(); L.outage = { st, draw }; return [bx];
}
/* what every box does. v: 0 as designed, 1 no UPS for the pumps, 2 generators do not start, 3 no cold water store.  k: 0 normal, 1 grid fails, 2 generators, 3 chillers back */
export function state(v, k) {
  const all = MAPS.ups.nodes.map((n) => n.id), S = Object.fromEntries(all.map((i) => [i, "on"])), set = (s, ...l) => l.forEach((i) => (S[i] = s)); S.ctl = "ask"; if (v === 3) S.store = "none"; if (v === 1) set("none", "mups", "mbat"); if (!k) return S;
  set("off", "grid", "tr:1", "tr:2"); if (k === 1) { set("off", "sw:1", "sw:2", "fan", "chill"); set("start", "gen:1", "gen:2"); set("batt", "ups", "bat", "bus", "racks", "net"); if (v !== 1) set("batt", "mups", "mbat", "cdu", "pump"); else { set("off", "cdu", "pump"); set("hot", "racks"); } if (v !== 3) S.store = "batt"; return S; }
  if (v === 2) { set("off", "sw:1", "sw:2", "gen:1", "gen:2", "fan", "chill"); set(k === 2 ? "batt" : "off", "ups", "bat", "bus", "racks", "net", "mups", "mbat", "cdu", "pump"); S.store = k === 2 ? "batt" : "off"; return S; }
  set("gen", "gen:1", "gen:2", "sw:1", "sw:2", "ups", "bus", "net", "fan", "cdu", "pump"); if (v !== 1) set("gen", "mups"); S.racks = v === 1 ? (k === 2 ? "off" : "gen") : v === 3 && k === 2 ? "hot" : "gen"; S.chill = k === 2 ? "start" : "gen"; if (v !== 3) S.store = k === 2 ? "batt" : "gen"; return S;
}
const POWER = { on: "power", gen: "gen", batt: "batt" };
function power(v, k) { // which lines carry something now
  const S = state(v, k), go = [], add = (id, c) => go.push({ path: [id], c, n: 70, s: 110, r: 5.5 });
  for (const l of MAPS.ups.links) { const a = S[l.a], b = S[l.b]; if (l.k === "water") { if (a === "batt") add(l.id, "cool"); } else if (l.k === "bat" ? a === "batt" && b === "batt" : l.k === "gen" ? a === "gen" : POWER[a] && !["none", "off", "ask"].includes(b) && !(b === "batt" && a === "off")) add(l.id, POWER[a]); }
  if (v === 1) MAPS.ups.links.filter((l) => l.id === "m1" || l.id === "m2").forEach((l) => k !== 1 && go.push({ path: ["s2", l.id], c: k ? "gen" : "power", n: 80, s: 110, r: 5.5 })); return go;
}
/* buttons that must be pressed in order; each one runs a small animation with readings */
function runner(s) {
  const t = TEXT.live.run, bx = el("div", { class: "sim" }), R = s.run; let i = 0, busy = false, k = 0; clearTimeout(L.rt); const show = (v, un) => (Math.abs(v) < 10 && un === "bar" ? v.toFixed(1) : Math.round(v).toLocaleString("en-US"));
  const draw = () => { const q = R[Math.min(i, R.length - 1)], done = i >= R.length, v = (q.vals || []).map(([n, a, b, un]) => el("div", { class: "val" }, el("span", {}, n), el("b", {}, show(done ? b : a + (b - a) * k, un)), un && el("i", {}, un))); bx.replaceChildren(el("div", { class: "tscr" }, el("div", { class: "tbar" }, s.bar || t.bar), el("div", { class: "trow" }, el("div", { class: "tcol" }, el("div", { class: "vals" }, v), el("div", { class: "keys" }, R.map((r, j) => btn((j < i ? "✓ " : "") + r.b, () => go(), "tb" + (j === i ? " go" : ""), { disabled: busy || j !== i })))))), el("p", { class: "sm smsg" + (busy ? "" : i ? " ok" : ""), "aria-live": busy ? "off" : "polite" }, busy ? q.run : i ? "✓ " + R[i - 1].ok : t.hint), el("p", { class: "ex" }, t.ex)); };
  const go = () => { const q = R[i]; busy = true; k = 0; if (q.scene) uiScene({ ...q.scene }, q.labels || []); const ms = reduced() ? 1 : q.ms || 3200, t0 = performance.now(), f = () => { if (!bx.isConnected) return; k = Math.min(1, (performance.now() - t0) / ms); if (k >= 1) { busy = false; i++; k = 0; draw(); return; } draw(); L.rt = setTimeout(f, 60); }; f(); };
  draw(); return [bx];
}
export const live = { scene, hide, refit, chosen, navItems, OPEN, explore, extra, L, MAPS, state, look };
