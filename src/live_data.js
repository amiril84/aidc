/* The maps of Part F. Units are free drawing units.
   nodes  id, x, y, w, h, t (type: colour), f (font size), g (groups for "only")      links  id, a, b, k (kind: colour), p (points), g, via (boxes the line passes)
   Sources   tray    NVIDIA NVL72 AI Factory design, Figure 3, and SuperPOD document, Figure 5 (SP p10)
             ports   the same two, SP p9, p20, p22-24, TG p7
             fabric  SP p20 (InfiniBand) and Figure 12, SP p23 (Ethernet)
             nvsw    NVIDIA, Hot Chips 34 (2022), "NVLink4 NVSwitch block diagram": one generation before GB300
             ups     Schneider RD110, Singapore version. The order on the picture is ours. */
const R = (n) => [...Array(n).keys()];
export const COLOR = { nv: "#3f9b2f", c2c: "#8a4fc9", clink: "#c2559a", g6: "#d99a00", g5: "#c4571b", g4: "#2272c8", ib: "#7b3fc4", sto: "#e07b10", inb: "#0f9a94", oob: "#6b757b", eth: "#2e8f5b", power: "#0a5a8c", gen: "#b06a00", batt: "#2f7a2b", bat: "#2f7a2b", water: "#1263c4", cool: "#1263c4", warm: "#d8433b", chip: "#5d6b72", sum: "#0a5a8c" };

/* ------------------------------ one server ------------------------------ */
const tray = { size: [1300, 760], phone: [20, 120, 540, 640], nodes: [], links: [], zones: [{ id: "tray", x: 20, y: 124, w: 1260, h: 530, tx: 1120, ty: 150 }, { id: "bA", x: 40, y: 172, w: 470, h: 142, c: "in", ty: 334, tx: 134 }, { id: "bB", x: 540, y: 172, w: 470, h: 142, c: "in", ty: 334, tx: 634 }, { id: "mA", x: 130, y: 420, w: 290, h: 112, c: "in2", tx: 275, ty: 552, ta: "middle" }, { id: "mB", x: 630, y: 420, w: 290, h: 112, c: "in2", tx: 775, ty: 552, ta: "middle" }],
  legendAt: [1070, 28], legend: [["c2c", "lC2c"], ["g6", "lG6"], ["g5", "lG5"], ["g4", "lG4"]] };
{
  const N = (id, t, x, y, w, h, o = {}) => tray.nodes.push({ id, t, x, y, w, h, ...o }), L = (id, a, b, k, p, o = {}) => tray.links.push({ id, a, b, k, p, ...o });
  N("nvs", "nv", 40, 18, 970, 62); [60, 370, 560, 870].forEach((x, i) => N("gpu:" + i, "gpu", x, 218, 120, 80)); [215, 715].forEach((x, i) => N("cpu:" + i, "cpu", x, 218, 120, 80));
  [150, 290, 650, 790].forEach((x, i) => N("cx:" + (i + 1), "nic", x, 440, 110, 72)); N("dpu", "dpu", 1090, 440, 140, 72); N("m2", "disk", 1130, 218, 120, 58);
  [40, 410, 540, 910].forEach((x, i) => N("nvme:" + (i + 1), "disk", x, 584, 100, 46)); N("netc", "out", 130, 694, 790, 52); N("nets", "out", 1000, 694, 280, 52);
  [120, 430, 620, 930].forEach((x, i) => { for (const s of R(5)) L(`nv:${i}${s ? "~" + s : ""}`, "gpu:" + i, "nvs", "nv", [[x - 24 + ((s + 2) % 5) * 12, 218], [x - 24 + ((s + 2) % 5) * 12, 80]]); });
  L("cl", "cpu:0", "cpu:1", "clink", [[275, 218], [275, 192], [775, 192], [775, 218]]);
  [[180, 215, 0, 0], [370, 335, 1, 0], [680, 715, 2, 1], [870, 835, 3, 1]].forEach(([x0, x1, i, c]) => L("cc:" + i, "gpu:" + i, "cpu:" + c, "c2c", [[x0, 258], [x1, 258]]));
  [[255, 205, 1, 0], [295, 345, 2, 0], [755, 705, 3, 1], [795, 845, 4, 1]].forEach(([x0, x1, n, c]) => L("pc:" + n, "cpu:" + c, "cx:" + n, "g5", [[x0, 298], [x0, 372], [x1, 372], [x1, 440]]));
  [[175, 120, 1], [375, 430, 2], [675, 620, 3], [875, 930, 4]].forEach(([x0, x1, n]) => L("pg:" + n, "cx:" + n, "gpu:" + (n - 1), "g6", [[x0, 440], [x0, 398], [x1, 398], [x1, 298]]));
  [[150, 90, 1], [400, 460, 2], [650, 590, 3], [900, 960, 4]].forEach(([x0, x1, n]) => L("pd:" + n, "cx:" + n, "nvme:" + n, "g4", [[x0, 476], [x1, 476], [x1, 584]]));
  L("pm", "cpu:1", "m2", "g4", [[825, 298], [825, 330], [1190, 330], [1190, 276]]); L("pb", "cpu:1", "dpu", "g5", [[810, 298], [810, 350], [1160, 350], [1160, 440]]);
  [205, 345, 705, 845].forEach((x, i) => L("out:" + (i + 1), "cx:" + (i + 1), "netc", "ib", [[x, 512], [x, 694]])); L("od:1", "dpu", "nets", "sto", [[1135, 512], [1135, 694]]); L("od:2", "dpu", "nets", "inb", [[1185, 512], [1185, 694]]);
}

/* ------------------------------ six ports ------------------------------ */
const ROW = [84, 178, 272, 366], ports = { size: [1240, 660], phone: [20, 40, 620, 610], nodes: [], links: [], zones: [{ id: "srv", x: 16, y: 40, w: 432, h: 606 }, { id: "zib", x: 610, y: 40, w: 616, h: 410, c: "ib" }, { id: "zeth", x: 610, y: 470, w: 616, h: 176, c: "eth" }] };
{
  const N = (id, t, x, y, w, h, o = {}) => ports.nodes.push({ id, t, x, y, w, h, ...o }), L = (id, a, b, k, p, o = {}) => ports.links.push({ id, a, b, k, p, ...o });
  ROW.forEach((y, i) => { const c = y + 32; N("gpu:" + i, "gpu", 36, y, 100, 64); N("cx:" + (i + 1), "nic", 196, y, 130, 64); N("port:" + (i + 1), "pib", 372, y + 10, 54, 44, { f: 22, r: 5 }); N("rail:" + (i + 1), "ibsw", 640, y, 200, 64); N("peer:" + (i + 1), "gpu", 990, y, 210, 64); L("a:" + (i + 1), "gpu:" + i, "cx:" + (i + 1), "g6", [[136, c], [196, c]]); L("b:" + (i + 1), "cx:" + (i + 1), "port:" + (i + 1), "ib", [[326, c], [372, c]]); L("c:" + (i + 1), "port:" + (i + 1), "rail:" + (i + 1), "ib", [[426, c], [640, c]]); L("d:" + (i + 1), "rail:" + (i + 1), "peer:" + (i + 1), "ib", [[840, c], [990, c]]); });
  N("cpus", "cpu", 36, 520, 100, 104); N("dpu", "dpu", 196, 510, 130, 124); N("port:5", "psto", 372, 516, 54, 44, { f: 22, r: 5 }); N("port:6", "pinb", 372, 584, 54, 44, { f: 22, r: 5 }); N("eleaf:1", "ethsw", 640, 510, 200, 56); N("eleaf:2", "ethsw", 640, 578, 200, 56); N("stor", "disk", 990, 510, 210, 56); N("mgr", "adm", 990, 578, 210, 56);
  L("cg", "cpus", "gpu:3", "c2c", [[86, 520], [86, 430]]); L("e", "cpus", "dpu", "g5", [[136, 572], [196, 572]]); [[538, 5, 1, "stor", "sto"], [606, 6, 2, "mgr", "inb"]].forEach(([y, p, n, d, k]) => { L("b:" + p, "dpu", "port:" + p, k, [[326, y], [372, y]]); L("c:" + p, "port:" + p, "eleaf:" + n, k, [[426, y], [640, y]]); L("d:" + p, "eleaf:" + n, d, k, [[840, y], [990, y]]); });
}

/* ------------------------------ the whole fabric: Ethernet above the racks, InfiniBand below ------------------------------ */
const fabric = { size: [1500, 850], phone: [30, 40, 700, 800], nodes: [], links: [], zones: [{ x: 68, y: 372, w: 660, h: 176, c: "back" }, { x: 56, y: 360, w: 660, h: 176, c: "back" }, { x: 44, y: 348, w: 660, h: 176, c: "su" }], texts: [{ id: "more", x: 700, y: 98, f: 26 }, { id: "tEth", x: 44, y: 46, a: "start", k: "eth", f: 21 }, { id: "tIb", x: 44, y: 838, a: "start", k: "ib", f: 21 }, { id: "su", x: 760, y: 612, a: "start", f: 19 }, { id: "sus", x: 760, y: 638, a: "start", f: 19 }, { id: "moreIb", x: 640, y: 790, f: 26 }] };
{
  const N = (id, t, x, y, w, h, o = {}) => fabric.nodes.push({ id, t, x, y, w, h, f: 19, ...o }), L = (id, a, b, k, p, o = {}) => fabric.links.push({ id, a, b, k, p, ...o }), rx = (i) => 58 + i * 80;
  for (const i of R(8)) N("rk:" + (i + 1), "rack", rx(i), 384, 70, 122, { g: "eth ib oob", f: 16 });
  const S = [380, 800]; S.forEach((x, i) => N("sp:" + (i + 1), "ethsw", x, 66, 220, 54, { g: "eth oob" })); for (const i of R(4)) N("cl:" + (i + 1), "ethsw", 50 + i * 164, 236, 150, 54, { g: "eth" });
  [[740, "sl:1"], [868, "sl:2"]].forEach(([x, id]) => N(id, "ethsw", x, 236, 118, 54, { g: "eth" })); [[1010, "bl:1"], [1138, "bl:2"]].forEach(([x, id]) => N(id, "ethsw", x, 236, 118, 54, { g: "eth oob" })); [[1270, "os:1"], [1384, "os:2"]].forEach(([x, id]) => N(id, "oobsw", x, 236, 104, 54, { g: "oob" }));
  N("hps", "disk", 760, 400, 200, 66, { g: "eth" }); N("mgt", "adm", 1000, 400, 126, 66, { g: "eth oob" }); N("nfs", "disk", 1140, 400, 116, 66, { g: "eth" }); N("oob", "oobsw", 1280, 400, 200, 60, { g: "oob" }); N("bmc", "out", 1210, 520, 250, 60, { g: "oob" }); N("edge", "out", 1090, 122, 210, 54, { g: "eth" });
  for (const i of R(8)) N("il:" + (i + 1), "ibsw", rx(i), 640, 70, 54, { g: "ib", f: 18 }); [70, 260, 450].forEach((x, i) => N("is:" + (i + 1), "ibsw", x, 756, 150, 54, { g: "ib" }));
  const v = (x, y, X, Y) => [[x, y], [X, Y]];
  for (const i of R(8)) for (const k of R(2)) L(`re:${i + 1}:${k + 1}`, "rk:" + (i + 1), "cl:" + ((i < 4 ? 0 : 2) + k + 1), k ? "inb" : "sto", v(rx(i) + 27 + k * 16, 384, 50 + ((i < 4 ? 0 : 2) + k) * 164 + 30 + (i % 4) * 30, 290), { g: "eth" });
  const top = [["cl", 4, (i) => 50 + i * 164 + 75, "eth"], ["sl", 2, (i) => 740 + i * 128 + 59, "sto"], ["bl", 2, (i) => 1010 + i * 128 + 59, "eth"], ["os", 2, (i) => 1270 + i * 114 + 52, "oob"]]; for (const [t, n, x, k] of top) for (const i of R(n)) for (const s of R(2)) L(`${t}:${i + 1}:${s + 1}`, `${t}:${i + 1}`, "sp:" + (s + 1), k, v(x(i) + (s ? 10 : -10), 236, S[s] + 20 + ((x(i) - 50) / 1400) * 180, 120), { g: t === "os" ? "oob" : t === "bl" ? "eth oob" : "eth" });
  L("sh:1", "sl:1", "hps", "sto", v(799, 290, 840, 400), { g: "eth" }); L("sh:2", "sl:2", "hps", "sto", v(927, 290, 890, 400), { g: "eth" }); L("bm:1", "bl:1", "mgt", "inb", v(1060, 290, 1050, 400), { g: "eth oob" }); L("bm:2", "bl:2", "mgt", "inb", v(1185, 290, 1090, 400), { g: "eth oob" }); L("bn:1", "bl:1", "nfs", "inb", v(1080, 290, 1185, 400), { g: "eth" }); L("bn:2", "bl:2", "nfs", "inb", v(1205, 290, 1210, 400), { g: "eth" }); L("be:1", "bl:1", "edge", "inb", v(1080, 236, 1160, 176), { g: "eth" }); L("be:2", "bl:2", "edge", "inb", v(1197, 236, 1220, 176), { g: "eth" });
  L("oo:1", "os:1", "oob", "oob", v(1322, 290, 1350, 400), { g: "oob" }); L("oo:2", "os:2", "oob", "oob", v(1436, 290, 1410, 400), { g: "oob" }); L("ob", "bmc", "oob", "oob", v(1390, 520, 1390, 460), { g: "oob" }); L("rb", "rk:8", "bmc", "oob", [[688, 455], [740, 455], [740, 550], [1210, 550]], { g: "oob" });
  for (const i of R(8)) for (const k of R(4)) { const n = (i < 4 ? 0 : 4) + k; L(`ri:${i + 1}:${k + 1}`, "rk:" + (i + 1), "il:" + (n + 1), "ib", v(rx(i) + 14 + k * 14, 506, rx(n) + 14 + (i % 4) * 14, 640), { g: "ib" }); } for (const i of R(8)) for (const s of R(3)) L(`is:${i + 1}:${s + 1}`, "il:" + (i + 1), "is:" + (s + 1), "ib", v(rx(i) + 21 + s * 14, 694, [70, 260, 450][s] + 24 + i * 15, 756), { g: "ib" });
}

/* ------------------------------ inside an NVLink switch chip ------------------------------ */
const nvsw = { size: [1240, 760], phone: [330, 20, 600, 720], nodes: [], links: [], zones: [{ id: "chip", x: 40, y: 72, w: 1160, h: 616, tx: 62, ty: 102 }], texts: [{ id: "mTop", x: 1010, y: 178, f: 18 }, { id: "mBot", x: 1010, y: 588, f: 18 }] };
{
  const N = (id, t, x, y, w, h, o = {}) => nvsw.nodes.push({ id, t, x, y, w, h, ...o }), L = (id, a, b, k, p, o = {}) => nvsw.links.push({ id, a, b, k, p, ...o }), X = (i) => 340 + (i % 4) * 146;
  N("xbar", "xb", 340, 320, 560, 120, { f: 24 }); N("sharp", "sum", 960, 320, 210, 120); N("ctrl", "adm", 70, 320, 210, 54, { f: 18 }); N("sec", "adm", 70, 386, 210, 54, { f: 18 });
  for (const i of R(8)) { const x = X(i), up = i < 4, y = (a, h) => (up ? a : 760 - a - h); N("g:" + (i + 1), "gpu", x, y(8, 44), 122, 44, { f: 18 }); N("phy:" + (i + 1), "blk", x, y(92, 36), 122, 36, { f: 17 }); N("lnk:" + (i + 1), "blk", x, y(134, 52), 122, 52, { f: 17 }); N("plo:" + (i + 1), "blk2", x, y(194, 92), 122, 92, { f: 17 }); L("u:" + (i + 1), "g:" + (i + 1), "xbar", "nv", up ? [[x + 11, 52], [x + 11, 320]] : [[x + 11, 708], [x + 11, 440]], { via: ["phy", "lnk", "plo"].map((q) => `${q}:${i + 1}`) }); }
  [[1, 7, 380], [1, 6, 380], [2, 5, 350], [3, 8, 365], [4, 6, 410], [2, 8, 350], [3, 5, 365], [4, 7, 395], [1, 4, 350], [1, 3, 350], [1, 2, 350]].forEach(([a, b, y]) => { const A = X(a - 1) + 11, B = X(b - 1) + (b <= 4 ? 111 : 11), up = (n) => (n <= 4 ? 320 : 440); L(`x:${a}:${b}`, "xbar", "xbar", "nv", [[A, up(a)], [A, y], [B, y], [B, up(b)]]); });
  for (const i of R(4)) L("v:" + (i + 1), "xbar", "g:" + (i + 1), "nv", [[X(i) + 111, 320], [X(i) + 111, 52]], { via: ["phy", "lnk", "plo"].map((q) => `${q}:${i + 1}`) }); for (const i of R(4)) L("s:" + (i + 1), "xbar", "sharp", "sum", [[X(i) + 11, 320], [X(i) + 11, 332 + i * 9], [960, 332 + i * 9]]); for (const i of R(4)) L("r:" + (i + 1), "sharp", "xbar", "sum", [[960, 402 + i * 9], [X(i) + 111, 402 + i * 9], [X(i) + 111, 320], [X(i) + 111, 52]]);
}

/* ------------------------------ what the UPS protects ------------------------------ */
const ups = { size: [1240, 720], phone: [560, 20, 680, 690], nodes: [], links: [], zones: [{ id: "zU", x: 930, y: 44, w: 294, h: 330, c: "green" }, { id: "zG", x: 930, y: 386, w: 294, h: 164, c: "amber" }], texts: [{ id: "tIt", x: 178, y: 72, a: "start", f: 19 }, { id: "tMe", x: 178, y: 372, a: "start", f: 19 }] };
{
  const N = (id, t, x, y, w, h, o = {}) => ups.nodes.push({ id, t, x, y, w, h, ...o }), L = (id, a, b, k, p, o = {}) => ups.links.push({ id, a, b, k, p, ...o });
  N("grid", "src", 16, 250, 120, 80); N("tr:1", "eq", 180, 100, 138, 62, { f: 18 }); N("sw:1", "eq", 366, 100, 138, 62, { f: 18 }); N("gen:1", "eq", 366, 214, 138, 58, { f: 18 }); N("ups", "eq", 552, 100, 138, 62); N("bat", "eq", 552, 214, 138, 48, { f: 18 }); N("bus", "eq", 742, 100, 130, 62);
  N("tr:2", "eq", 180, 400, 138, 62, { f: 18 }); N("sw:2", "eq", 366, 400, 138, 62, { f: 18 }); N("gen:2", "eq", 366, 516, 138, 58, { f: 18 }); N("mups", "eq", 552, 316, 138, 62); N("mbat", "eq", 552, 420, 138, 48, { f: 18 });
  N("racks", "ld", 950, 78, 254, 62); N("net", "ld", 950, 150, 254, 62); N("cdu", "ld", 950, 222, 254, 62); N("pump", "ld", 950, 294, 254, 62); N("fan", "ld", 950, 422, 254, 52); N("chill", "ld", 950, 484, 254, 52); N("store", "wt", 552, 600, 138, 62, { f: 18 }); N("ctl", "ask", 950, 600, 254, 62);
  L("g1", "grid", "tr:1", "power", [[76, 250], [76, 131], [180, 131]]); L("g2", "grid", "tr:2", "power", [[76, 330], [76, 431], [180, 431]]); L("t1", "tr:1", "sw:1", "power", [[318, 131], [366, 131]]); L("t2", "tr:2", "sw:2", "power", [[318, 431], [366, 431]]); L("n1", "gen:1", "sw:1", "gen", [[435, 214], [435, 162]]); L("n2", "gen:2", "sw:2", "gen", [[435, 516], [435, 462]]);
  L("s1", "sw:1", "ups", "power", [[504, 131], [552, 131]]); L("b1", "bat", "ups", "bat", [[621, 214], [621, 162]]); L("u1", "ups", "bus", "power", [[690, 131], [742, 131]]); L("k1", "bus", "racks", "power", [[872, 125], [912, 125], [912, 109], [950, 109]]); L("k2", "bus", "net", "power", [[872, 140], [912, 140], [912, 181], [950, 181]]);
  L("s2", "sw:2", "mups", "power", [[504, 420], [528, 420], [528, 347], [552, 347]]); L("b2", "mbat", "mups", "bat", [[621, 420], [621, 378]]); L("m1", "mups", "cdu", "power", [[690, 340], [826, 340], [826, 253], [950, 253]]); L("m2", "mups", "pump", "power", [[690, 356], [872, 356], [872, 325], [950, 325]]); L("f1", "sw:2", "fan", "power", [[504, 442], [524, 442], [524, 498], [780, 498], [780, 448], [950, 448]]); L("f2", "sw:2", "chill", "power", [[490, 462], [490, 510], [950, 510]]); L("w1", "store", "chill", "water", [[690, 631], [800, 631], [800, 527], [950, 527]]);
}
export const MAPS = { tray, ports, fabric, nvsw, ups };
