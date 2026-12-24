/* Direct links: #lesson-6-3, #lesson-6-q1, #explore-rack, #explore-rack-busbar, #explore-server-explode, #explore-cdu-xray-liquid.
   They work from a local file. The address follows what is on screen, so the reader can copy it at any moment. */
import { parts, kindOf } from "./engine.js";
import { ext } from "./ext.js";
import { S2, TEXT, lesson, select, narrow } from "./ui.js";
import * as look from "./look.js";

const PRE = { rack: "", server: "s-", cdu: "c-", water: "f-", ps: "p-", nvl: "n-", chip: "g-", pod: "", hall: "h-", over: "o-", icdu: "i-", live: "v-" };
const slug = (id, place) => { const p = PRE[place]; return (p && id.startsWith(p) ? id.slice(p.length) : id).replaceAll(":", "-"); };
const SYS = ["power", "liquid", "air", "nvlink", "network", "mgmt"];

/* what is on screen now, as an address */
export function current() {
  if (S2.mode === "learn") return `lesson-${S2.ch + 1}-${S2.q >= 0 ? "q" + (S2.q + 1) : S2.step + 1}`; if (S2.mode !== "explore") return "";
  const p = look.place(), { EX, XR } = look.state, a = ["explore", p]; if (S2.sel) a.push(slug(S2.sel, p)); else if (p === "live") a.push(ext.live.L.d); else if (EX.on && !EX.closing && p !== "ps" && p !== "chip") a.push("explode"); else if (XR.on && look.device()) a.push("xray", ...(XR.sys ? [XR.sys] : [])); return a.join("-");
}
let mine = "";
export function write() { const h = current(); if (h === mine) return; mine = h; try { history.replaceState(null, "", h ? "#" + h : location.pathname + location.search); } catch { /* some browsers refuse this for local files: the page still works */ } }

function find(place, rest) { // the part that belongs to "busbar", "whip-42" or "manifold-supply"
  const pre = PRE[place], tries = []; for (const base of [pre + rest, rest]) { tries.push(base); for (let i = base.lastIndexOf("-"); i > 0; i = base.lastIndexOf("-", i - 1)) tries.push(base.slice(0, i) + ":" + base.slice(i + 1)); }
  const fits = (id) => { const o = ext.owns(id), pl = o || (id.startsWith("s-") ? "server" : "rack"); return pl === place; };
  return tries.find((id) => (TEXT.parts[id] || TEXT.parts[id.replace(/\d+$/, "")] || (id.includes(":") && TEXT.parts[kindOf(id)] && /:\w+$/.test(id) && (!parts.has(kindOf(id)) || parts.has(id)))) && fits(id));
}
/* open an address. Returns false when it names nothing on this page */
export function open(hash) {
  const h = decodeURIComponent(hash || "").replace(/^#\/?/, "").toLowerCase(); if (!h) return false; let m = h.match(/^lesson-(\d+)(?:-(q?)(\d+))?$/);
  if (m) { const c = m[1] - 1, C = TEXT.chapters[c]; if (!C) return false; if (m[2]) lesson(c, C.steps.length - 1), lesson(c, C.steps.length - 1, Math.min(C.quiz.length, Math.max(1, +m[3])) - 1); else lesson(c, Math.min(C.steps.length, Math.max(1, +(m[3] || 1))) - 1); mine = current(); return true; }
  m = h.match(/^explore(?:-([a-z]+))?(?:-(.+))?$/); if (!m) return false; const place = m[1] || "rack", rest = m[2]; if (!(place in PRE)) return false;
  look.off(); if (!rest) { look.go(place); return true; }
  if (place === "live" && ext.live.MAPS[rest]) { look.go(place, true); S2.scene = null; ext.scene(ext.live.OPEN(rest), []); return true; }
  if (rest === "explode") { look.go(place, true); look.openExplode("front"); return true; }
  const x = rest.match(/^xray(?:-(\w+))?$/); if (x) { look.go(place, true); look.xray(true, SYS.includes(x[1]) && look.state.DEVICES[place]?.xray.sys[x[1]] ? x[1] : null); return true; }
  const id = find(place, rest); if (place !== "rack" || !id) look.go(place, true); if (id) select(id); return true;
}
export function init() { addEventListener("hashchange", () => { const h = location.hash.slice(1); if (h !== mine) { mine = h; open(h); } }); return open(location.hash); }
