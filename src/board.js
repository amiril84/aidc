/* The board under the picture in parts G, H and I. Three kinds:
   index  = a list of places: press one, the camera goes there and the card explains it
   chain  = stations of the fibre path in two lanes, with scenarios
   checks = the ten checks of the site, in order, with a proof for each
   Words are in T.board (text_h.js). */
import * as act from "./act.js";
import { sim } from "./fibre.js";
import { stage, setLabels, flow, el, btn, TEXT, narrow, rich } from "./ui.js";

const B = { on: false, k: null, at: null, sc: 0, done: new Set(), late: null, bar: null, box: null, api: null };
const cfg = () => TEXT.board[B.k];
export const attach = (api) => (B.api = api);
export const room = () => (B.on && !narrow() ? cfg().h[innerWidth < 1200 ? 2 : innerWidth < 1700 ? 1 : 0] : 0);
export function show(o) { const on = !!o.board; if (!on) return hide(); B.on = true; B.k = o.board; B.at = null; B.pl = null; B.sc = o.sc || 0; sim.a = sim.b = null; B.small = narrow(); if (cfg().kind === "checks") B.done = new Set(o.signed ? cfg().items.map((x) => x.id) : []); document.body.dataset.board = B.k; }
export function hide() { B.on = false; B.bar?.remove(); B.bar = null; delete document.body.dataset.board; document.body.removeAttribute("data-film"); }
const pin = (n, c) => el("i", { class: "pn c-" + c }, String(n));
const state = (x) => (B.done.has(x.id) ? "ok" : open(x) ? "now" : "no"), open = (x) => (x.after || []).every((n) => B.done.has(cfg().items[n - 1].id));

export function labels() {
  const c = cfg(), small = narrow(); if (c.idle) return act.labels(c.idle);
  if (c.kind === "chain") { const sc = c.sc[B.sc]; return (sc.labels || c.labels).slice(0, small ? 6 : 24).map(([id, t, cls]) => [id, t, cls || "co"]); }
  return c.items.map((x, i) => [x.pin || x.focus[0], [pin(i + 1, c.kind === "checks" ? state(x) : x.c), ...(small ? [] : [x.n])], "pw"]);
}
function apply() {
  const c = cfg(), x = c.items?.find((q) => q.id === B.at);
  if (c.kind === "chain") { const sc = c.sc[B.sc]; B.api.cut(sc.cut); if (sc.on) B.api.fib(sc.on); stage.focus(sc.focus || null); setLabels(labels(), 24); flow(sc.flow); return; }
  if (c.idle && !x) { act.run(c.idle); return; }
  stage.focus(x ? [...x.focus, ...(c.keep || [])] : null); setLabels(labels(), 24); flow(x?.flow || null);
  if (x && x.v) B.api.look(x.v, true, 1500); else B.api.look(c.scene.v, true, 1300);
  if (c.kind === "checks") B.api.racks(B.done.size === c.items.length);
}
const films = () => cfg().items?.find((q) => q.id === B.at)?.play;
const pick = (id) => { B.at = B.at === id ? null : id; if (!B.at) sim.a = sim.b = null; stage.focus(null); setFilm(); draw(); B.pl ? B.pl.begin() : apply(); };
const setFilm = () => { const f = films(), was = B.pl; B.pl = f ? act.playlist(f) : null; B.sk = null; B.stop = null; if (was && !f && !cfg().idle) B.api.back(); };
function strip() {
  const c = cfg(), t = TEXT.board;
  if (c.kind === "chain") {
    const mine = Object.entries(sim).filter(([, v]) => v != null), all = { ...(B.pl ? B.stop : c.sc[B.sc].stop) }; for (const [r, v] of mine) all[r] = Math.min(all[r] ?? 9, v);
    const sc = { stop: Object.keys(all).length ? all : null }, lane = (r, k) => { const stop = sc.stop?.[r]; return stop == null || k < stop ? "ok" : k === stop ? "cut" : "dark"; };
    const row = (r) => c.items.map((x, i) => el("span", { class: "ln2 r" + r + " " + lane(r, i + 1), title: t.lane[lane(r, i + 1)] }, el("em", {}, i === 0 ? c.routes[r] : lane(r, i + 1) === "cut" ? t.lane.cut : "")));
    const up = lane("a", 9) === "ok" || lane("b", 9) === "ok";
    return el("div", { id: "board", class: "chain", role: "group", "aria-label": c.aria }, ...c.items.map((x, i) => btn([el("span", { class: "ph" }, pin(i + 1, "net"), x.n), el("em", {}, x.f)], () => pickStation(x.id), "st" + (B.at === x.id ? " on" : ""), { "aria-pressed": String(B.at === x.id) })), ...row("a"), ...row("b"), el("span", { class: "res " + (up ? "good" : "bad") }, up ? (sc.stop ? c.res[1] : c.res[0]) : c.res[2]));
  }
  return el("div", { id: "board", class: c.kind + (c.items.length > 12 ? " many" : ""), role: "group", "aria-label": c.aria }, ...c.items.map((x, i) => { const s = c.kind === "checks" ? state(x) : ""; return btn([el("span", { class: "ph" }, pin(i + 1, s || x.c), x.n), el("em", {}, s ? t.state[s] : x.f)], () => pick(x.id), "st " + s + (B.at === x.id ? " on" : ""), { "aria-pressed": String(B.at === x.id) }); }));
}
const pickStation = (id) => (films() || c0(id)?.play ? pick(id) : ((B.at = B.at === id ? null : id), draw())), c0 = (id) => cfg().items.find((q) => q.id === id);
/* a film can show a fault: the lanes on the board follow it */
act.attach({ hook: (a) => { if (!B.on || cfg().kind !== "chain" || !B.pl) return; const k = JSON.stringify(a.stop || 0); if (k === B.sk) return; B.sk = k; B.stop = a.stop || null; draw(); } });
/* the reader cuts a route at this station, or repairs it. A cut stays when another station is opened */
const cutBox = (c, i) => { const t = TEXT.board.cut, set = (r, v) => { sim[r] = v; B.sk = null; act.run("zsim"); }; return el("div", { class: "try" }, el("small", {}, t.try), el("div", { class: "seg3 two2", role: "group" }, ["a", "b"].map((r) => btn((sim[r] == null ? t.do : t.fix).replace("#", c.routes[r]), () => set(r, sim[r] == null ? i + 1 : null), sim[r] == null ? "" : "brk", { "aria-pressed": String(sim[r] != null) })))); };
const seg = (l, cur, f, off) => el("div", { class: "seg3" + (l.length > 3 ? " wrap" : ""), role: "group" }, l.map(([n], i) => btn(n, () => f(i), i === cur && !off ? "on" : "", { "aria-pressed": String(i === cur && !off) })));
function draw() {
  if (!B.on || !B.box) return; const c = cfg(), t = TEXT.board, card = document.querySelector("#card"), top = card.scrollTop, typed = document.activeElement?.closest?.("#board"); B.bar?.remove(); B.bar = strip(); document.body.toggleAttribute("data-film", !!B.pl);
  const x = c.items.find((q) => q.id === B.at), out = [], info = [];
  if (c.kind === "chain") { if (!B.pl) out.push(seg(c.sc.map((s) => [s.n]), B.sc, (i) => { B.sc = i; B.at = null; sim.a = sim.b = null; stage.focus(null); setFilm(); apply(); draw(); }, !!B.pl)); if (!x) out.push(el("p", { class: "body beat", "aria-live": "polite" }, c.sc[B.sc].t)); }
  if (c.kind === "checks") { const n = B.done.size, all = c.items.length; if (!x) out.push(el("div", { class: "bar big" }, el("i", { style: `width:${(n / all) * 100}%` })), el("p", { class: "sm" }, n === all ? "" : t.count.replace("#", n).replace("@", all))); if (n === all && !x) out.push(el("p", { class: "allgo", "aria-live": "polite" }, el("b", {}, t.go[0] + " "), t.go[1])); }
  if (x) {
    info.push(...(B.pl ? [el("p", { class: "body beat fh" }, el("b", {}, x.n)), B.pl] : [el("p", { class: "body beat", "aria-live": "polite" }, el("b", {}, (x.long || x.n) + ". "), ...[].concat(rich(x.d)))]));
    if (c.kind === "chain" && B.pl) { const i = c.items.indexOf(x), nx = c.items[i + 1]; if (nx) info.push(cutBox(c, i)); info.push(el("div", { class: "nxt" }, btn(t.allSt, () => pick(x.id), "ghost sml"), nx ? btn(t.nextSt.replace("#", nx.n), () => pick(nx.id), "ghost sml") : null)); }
    if (x.tbl) info.push(el("table", { class: "tbl" }, el("tbody", {}, x.tbl.map(([a, b]) => el("tr", {}, el("th", { scope: "row" }, a), el("td", {}, b))))));
    if (c.kind === "checks") { const s = state(x); info.push(el("div", { class: "gate" + (s === "ok" ? " ok" : "") }, el("small", {}, s === "no" ? t.first + " " + x.after.filter((q) => !B.done.has(c.items[q - 1].id)).map((q) => `${q}. ${c.items[q - 1].n}`).join(", ") : t.proof), btn((s === "ok" ? "✓ " : "") + x.proof, () => { B.done.add(x.id); const nx = c.items.find((q) => state(q) === "now"); B.at = nx ? nx.id : null; stage.focus(null); setFilm(); draw(); B.pl ? B.pl.begin() : apply(); }, "", { disabled: s !== "now" }))); }
  } else if (c.kind !== "chain" && !(c.kind === "checks" && B.done.size === c.items.length)) out.push(el("p", { class: "body beat" }, c.intro));
  if (!narrow()) out.push(...info);
  B.box.replaceChildren(...out);
  if (narrow()) { B.box.append(B.bar); const on = B.bar.querySelector(".st.on"); if (on) { on.after(el("div", { class: "inf" }, info)); } card.scrollTop = top; if (on) B.bar.querySelector(".inf").scrollIntoView({ block: "nearest" }); }
  else { document.querySelector("#ui").append(B.bar); document.body.style.setProperty("--ph", B.bar.offsetHeight + "px"); }
  if (typed) (B.bar.querySelector(".on") || B.bar.querySelector(".now"))?.focus({ preventScroll: true });
}
export function extra() { B.box = el("div", {}); return [B.box]; }
export function start() { if (B.on) { apply(); draw(); } }
addEventListener("resize", () => { if (B.on && narrow() !== B.small) { B.small = narrow(); if (!B.pl) setLabels(labels(), 24); draw(); } });

/* the plan of the ten checks: each starts when the checks before it are done. A press makes one two weeks late */
export function schedule(late = {}) {
  const it = TEXT.board.ready.items, D = TEXT.plan.dur, s = [], e = []; it.forEach((x, i) => { s[i] = Math.max(0, ...x.after.map((n) => e[n - 1])); e[i] = s[i] + D[i] + (late[i] || 0); }); const go = Math.max(...e), ls = [];
  for (let i = it.length - 1; i >= 0; i--) { const next = it.map((x, k) => (x.after.includes(i + 1) ? ls[k] - 0 : null)).filter((v) => v != null); const lf = next.length ? Math.min(...next) : go; ls[i] = lf - (e[i] - s[i]); }
  return { s, e, go, crit: s.map((v, i) => Math.abs(v - ls[i]) < 1e-6) };
}
export function plan() {
  const t = TEXT.plan, it = TEXT.board.ready.items, box = el("div", {}), base = schedule(); let late = null;
  const draw = () => { const q = schedule(late == null ? {} : { [late]: 2 }), W = 14, d = q.go - base.go;
    box.replaceChildren(el("div", { class: "gantt", role: "group" }, it.map((x, i) => btn([el("span", {}, `${i + 1}. ${x.n}`), el("i", { class: "trk" }, el("i", { class: (q.crit[i] ? "cr" : "") + (late === i ? " lt" : ""), style: `left:${(q.s[i] / W) * 100}%;width:${((q.e[i] - q.s[i]) / W) * 100}%` }))], () => { late = late === i ? null : i; draw(); }, "", { "aria-pressed": String(late === i) }))),
      el("p", { class: "sm" }, late == null ? t.hint : ""), el("p", { class: "body", "aria-live": "polite" }, el("b", {}, t.go.replace("#", q.go)), late == null ? "" : ": " + (d ? t.late.replace("#", d === 1 ? "1 week" : d + " weeks") : t.same), "."), el("p", { class: "sm lg" }, el("i", {}), t.crit)); };
  draw(); return [box];
}
