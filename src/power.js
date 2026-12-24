/* Chapter 18, step 1: the way of the power on one screen. A strip with seven stations, three scenarios, kW at every station.
   Loads come from Schneider RD110 (Singapore). The losses are assumed (see LOSS); everything else is worked out here from the racks back to the grid. */
import * as act from "./act.js";
import { stage, S2, setLabels, flow, el, btn, TEXT, narrow } from "./ui.js";

export const LOAD = { ai: 48, aiKw: 142, net: 48, netKw: 15, rows: 6, trains: 4, site: 11000 };
export const LOSS = { trafo: 0.01, ups: 0.025, dist: 0.005, bus: 0.005 }; // UPS: up to 97.5% in double conversion (Schneider Galaxy VXL). The others are assumed.
/* kW that arrive at each station; "part" = the same for one unit */
export function chain(sc = 0) {
  const n = sc === 1 ? 3 : 4, rack = LOAD.ai * LOAD.aiKw + LOAD.net * LOAD.netKw, bus = rack / (1 - LOSS.bus), dist = bus / (1 - LOSS.dist), ups = dist / (1 - LOSS.ups), swg = ups, trafo = swg / (1 - LOSS.trafo), off = sc === 2;
  const S = (id, kw, units, loss) => ({ id, kw: off && (id === "grid" || id === "trafo") ? 0 : kw, units, loss: off && (id === "grid" || id === "trafo") ? 0 : loss });
  return { n, gen: off ? swg : 0, list: [S("grid", trafo, n, 0), S("trafo", trafo, n, trafo - swg), S("swg", swg, n, 0), S("ups", ups, n, ups - dist), S("dist", dist, n, dist - bus), S("bus", bus, n * LOAD.rows, bus - rack), S("rack", rack, 0, 0)] };
}
const r10 = (x) => Math.round(x / 10) * 10, fmt = (x) => x.toLocaleString("en-US"), kw = (x, exact) => fmt(exact ? Math.round(x) : r10(x)) + " kW";
const KIND = { grid: ["h-grid"], trafo: ["h-trafo"], swg: ["h-swg"], ups: ["h-ups"], dist: ["h-dist"], bus: ["h-busway", "h-tap", "h-whip"], rack: ["h-rack", "h-net"], gen: ["h-gen"], batt: ["h-batt"], cool: ["h-cdu", "h-fan", "h-chill", "h-chillhot", "h-tank", "h-main", "h-chw", "h-loop"] };
const TRAIN = ["h-trafo", "h-gen", "h-swg", "h-ups", "h-batt", "h-dist", "h-busway", "h-cable"], REST = ["h-grid", "h-tap", "h-whip", "h-rack", "h-net", "h-hot", "h-plan", "h-floor", "h-land", "h-shade", "h-person", ...KIND.cool];
const P = { sc: 0, at: null, bar: null, box: null, on: false, pl: null, api: null };
export const attach = (api) => (P.api = api);
const ids = (l) => l.flatMap((k) => (P.sc === 1 && TRAIN.includes(k) ? [2, 3, 4].map((n) => k + ":" + n) : [k]));

export function labels() {
  const t = TEXT.path, small = narrow();
  return t.labels.filter((l) => (small ? l[2] || l[3] : innerWidth > 1199 || l[0] !== "h-tank")).map(([id, name, no, phone]) => [P.sc === 1 && id.endsWith(":1") ? id.replace(":1", ":2") : id, no ? [el("i", { class: "pn" }, String(no)), ...(small ? [] : [name])] : small ? phone : name, no ? "pw" : "co"]);
}
export function show(o) { // called by the scene of the hall
  P.on = !!o.path; if (!P.on) return hide(); P.sc = act.R.sc = 0; P.at = null; P.pl = null; P.small = narrow(); document.body.dataset.path = "1";
}
export function hide() { if (P.on) document.body.removeAttribute("data-film"); P.on = false; P.pl = null; P.bar?.remove(); P.bar = null; P.box = null; delete document.body.dataset.path; }
function apply() { stage.focus(P.at ? ids(KIND[P.at]) : P.sc === 1 ? ids(TRAIN).concat(REST) : P.sc === 2 ? TRAIN.filter((k) => k !== "h-trafo").concat(REST.filter((k) => k !== "h-grid")) : null); flow(["hPath", "hPath3", "hPathGen"][P.sc]); }
/* a pressed station plays its films: only its own parts are solid, only its own labels are on. Some sentences change with the scenario */
const films = (id) => { const f = TEXT.path.play[id]; return f && (f[P.sc] || f[0]); };
const setFilm = () => { const f = P.at && films(P.at), was = P.pl; P.pl = f ? act.playlist(f) : null; if (was && !f) { P.api.back(); P.api.look("path", true, 1300); setLabels(labels(), 20); } };
const pick = (id) => { P.at = P.at === id ? null : id; stage.focus(null); setFilm(); draw(); P.pl ? P.pl.begin() : apply(); };
function strip() {
  const t = TEXT.path, c = chain(P.sc), one = (n, x) => `${n} × ${kw(x / n)}`;
  const units = (s) => (!s.kw ? t.zero : s.id === "rack" ? t.rackUnits : one(s.units, s.kw));
  const cells = c.list.flatMap((s, i) => {
    const b = btn([el("span", { class: "ph" }, el("i", { class: "pn" }, String(i + 1)), t.st[s.id].s || t.st[s.id].n), el("b", {}, s.kw ? kw(s.kw, s.id === "rack") : "0 kW"), el("small", {}, units(s)), el("em", {}, t.st[s.id].f)], () => pick(s.id), "st" + (P.at === s.id ? " on" : "") + (s.kw ? "" : " zero"), { "aria-pressed": String(P.at === s.id) });
    return i < 6 ? [b, el("span", { class: "ar2", "aria-hidden": "true" }, s.loss > 1 ? el("small", {}, "−" + r10(s.loss)) : "", "→")] : [b];
  });
  const side = (id, txt, cls) => btn([el("b", {}, t.side[id].n + " "), txt], () => pick(id), "sd " + cls + (P.at === id ? " on" : ""), { "aria-pressed": String(P.at === id) });
  return el("div", { id: "path", role: "group", "aria-label": t.aria }, ...cells, side("gen", c.gen ? t.side.gen.on.replace("#", kw(c.gen)).replace("@", kw(c.gen / 4)) : t.side.gen.off, "s1"), side("batt", t.side.batt[P.sc === 2 ? "on" : "off"], "s2"), side("cool", t.side.cool.off, "s3"));
}
function draw() {
  if (!P.on || !P.box) return; const t = TEXT.path, c = chain(P.sc), at = P.at, s = at && c.list.find((x) => x.id === at);
  const cardEl = document.querySelector("#card"), top = cardEl.scrollTop, typed = document.activeElement?.closest?.("#path"); P.bar?.remove(); P.bar = strip(); document.body.toggleAttribute("data-film", !!P.pl);
  const out = [el("div", { class: "seg3", role: "group", "aria-label": t.choose }, t.sc.map(([n], i) => btn(n, () => { P.sc = act.R.sc = i; P.at = null; stage.focus(null); setFilm(); setLabels(labels(), 20); apply(); draw(); }, P.sc === i ? "on" : "", { "aria-pressed": String(P.sc === i) })))];
  const info = [];
  if (at) {
    const d = t.st[at] || t.side[at]; info.push(...(P.pl ? [el("p", { class: "body beat fh" }, el("b", {}, d.n)), P.pl] : [el("p", { class: "body beat", "aria-live": "polite" }, el("b", {}, d.n + ". "), d.d)]));
    if (s && s.kw && P.pl) { if (d.max) info.push(el("p", { class: "sm mx" }, d.max[0] + ": ", el("b", {}, d.max[1]))); } else if (s && s.kw) info.push(el("table", { class: "tbl" }, el("tbody", {}, [[t.in, kw(s.kw, at === "rack")], ...(s.loss > 1 ? [[t.lost, kw(s.loss)], [t.out, kw(s.kw - s.loss, at === "bus")]] : []), ...(d.max ? [[d.max[0], d.max[1]]] : [])].map(([a, b]) => el("tr", {}, el("th", { scope: "row" }, a), el("td", {}, b))))));
    if (at === "rack" && !P.pl) info.push(el("p", { class: "sm" }, t.feeds[P.sc === 1 ? 1 : 0]));
    if (!narrow()) out.push(...info);
  } else out.push(el("p", { class: "body beat", "aria-live": "polite" }, t.sc[P.sc][1]), el("p", { class: "sm" }, t.basis));
  P.box.replaceChildren(...out); if (narrow()) { P.box.append(P.bar); if (at) P.bar.querySelector(".on").after(el("div", { class: "inf" }, info)); cardEl.scrollTop = top; if (at) P.bar.querySelector(".inf").scrollIntoView({ block: "nearest" }); } else { document.querySelector("#ui").append(P.bar); document.body.style.setProperty("--ph", P.bar.offsetHeight + "px"); } if (at && typed) P.bar.querySelector(".on")?.focus({ preventScroll: true });
}
export function extra() { P.box = el("div", {}); draw(); return [P.box]; } // the card is built before the scene; start() fills it
export function start() { if (P.on) { apply(); draw(); } }
addEventListener("resize", () => { if (P.on && narrow() !== P.small) { P.small = narrow(); if (!P.pl) setLabels(labels(), 20); draw(); } });
export const room = () => (P.on && !narrow() ? (innerWidth < 1200 ? 290 : innerWidth < 1700 ? 222 : 206) : 0); // free space the camera must leave for the strip
