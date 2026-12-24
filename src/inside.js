/* Interiors that open from the rack: power shelf, NVLink switch and one chip. Built only when opened.
   ps    Dell IR p20-23, p69-71 (documented). Local axes: z = 0 at the front, -726.5 at the rear, as in the rack.
   nvl   NVIDIA's own version, measured from the top view of the GB300 switch tray in the DGX GB Rack Scale Systems User Guide.
         Its empty middle bay is shortened, so that the depth is Dell's 660 mm (IR p29). z = 0 at the front, -660 at the rear.
   chip  a teaching model: assumed, enlarged, not to scale. */
import * as THREE from "three";
import { Builder, addPart, def, parts } from "./engine.js";
import { defAsm, dashedBox } from "./water.js";
import { FLOWX } from "./stage.js";
import { buildOver, buildInrow, overFlows, inrowFlows } from "./above.js";

export const BENCH = { ps: { y: 90 }, nvl: { y: 90 }, chip: { y: 90 }, over: { y: 0, z: 0, big: 1 }, icdu: { y: 0, z: 0, big: 1 } };
const G = {}, U = 43.6;

/* ------------------------------ power shelf ------------------------------ */
const px = (p) => -224 + (p * 448) / 1600; // pixels of the front picture to mm
const SLOT = [[72, 325], [325, 580], [580, 838], [838, 1091], [1091, 1351], [1351, 1600]]; // the six supplies in the picture
function buildPs(root) {
  const g = new THREE.Group(), P = (id, b) => { const p = addPart(id, b, g); p.ext = "ps"; return p; }; root.add(g); let b = new Builder();
  const cut = (m, x0, x1, y0, y1, z, f = "+z") => b.face(m, x0, x1, y0, y1, z, f, f === "+z" ? [(x0 + 224) / 448, y0 / U, (x1 + 224) / 448, y1 / U] : [(224 - x1) / 448, y0 / U, (224 - x0) / 448, y1 / U]);
  /* enclosure: open at the front, seven bays */
  b.box("sheet", -224, 224, 0, 1, -726.5, 0).box("sheet", -224, 224, U - 1, U, -726.5, 0); for (const s of [-1, 1]) b.box("sheet", s * 223, s * 224, 1, U - 1, -726.5, 0);
  b.box("gap", -223, 223, 1, 1.4, -726, -2).box("gap", -223, 223, U - 1.4, U - 1, -726, -2).box("gap", -223, 223, 1, U - 1, -690, -688);
  for (const [a] of SLOT) b.box("dark", px(a) - 0.6, px(a) + 0.6, 1, U - 1, -690, -1);
  b.box("sheetIn", -223, 223, 1, U - 1, -726, -725); b.face("f_psR", -224, 224, 0, U, -727.2, "-z");
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = -190 + i * 74 + (j % 2) * 22, z = -90 - j * 165; b.box("hole", x - 9, x + 9, U, U + 0.3, z - 1.4, z + 1.4).box("hole", x - 9, x - 6.5, U, U + 0.3, z - 9, z); } // louvres of Fig 20
  for (const s of [-1, 1]) { b.polyXY("paint", [[s * 224, 5], [s * 224, 38], [s * 236, 31], [s * 246, 30], [s * 248, 27], [s * 248, 16], [s * 246, 13], [s * 236, 12]], -2, 0); b.screw(s * 238, 21.5, 0, 5); }
  P("p-body", b);
  /* six supplies: 68 x 40 x 630 mm (IR p23) */
  SLOT.forEach(([a, c], i) => {
    b = new Builder(); const x0 = px(a) + 1, x1 = px(c) - 1, m = (x0 + x1) / 2, w = 34;
    b.box("sheet", m - w, m + w, 1.8, 41.8, -630, -0.5); b.face("f_psF", x0, x1, 1.6, U - 1.6, 0.6, "+z", [(x0 + 224) / 448, 1.6 / U, (x1 + 224) / 448, (U - 1.6) / U]);
    b.box("black", m - 24, m + 24, 41.8, 42.2, -86, -22); for (let k = 0; k < 9; k++) for (let j = 0; j < 3; j++) b.box("hole", m - 26 + k * 6.2, m - 22.5 + k * 6.2, 41.8, 42.3, -15 + j * 4.4, -12.4 + j * 4.4); // grille behind the fan (Fig 21)
    b.box("gap", m - w + 0.4, m + w - 0.4, 41.7, 42, -231, -230); for (const z of [-150, -330, -520]) for (const s of [-1, 1]) b.disc("hole", [m + s * 24, 41.95, z], 2, [0, 1, 0], 10);
    b.box("black", m - 20, m + 20, 10, 30, -652, -630); for (let k = 0; k < 8; k++) b.box("gold", m - 17 + k * 4.6, m - 14.6 + k * 4.6, 12, 28, -656, -652); // rear contacts: our reading
    const h = px([104 + 13, 364 + 13, 620 + 12, 879 + 12, 1131 + 12, 1393 + 12][i]); b.tube("orange", [[h, 4, 1], [h, 5, 20], [h, 9, 26], [h, 21.8, 27], [h, 34.6, 26], [h, 38.6, 20], [h, 39.6, 1]], 3.6, { rad: 8, seg: 18, caps: false });
    const l = px([293, 552, 808, 1068, 1319, 1577][i]); b.rbox("orange", l - 2.4, l + 2.4, 11, 29, 0, 9, 1.8); P("p-psu:" + (i + 1), b);
  });
  b = new Builder(); { const x0 = -223.4, x1 = px(72) - 1; b.box("sheet", x0 + 0.4, x1 - 0.4, 1.8, 41.8, -190, -0.5); b.face("f_psF", x0, x1, 1.6, U - 1.6, 0.6, "+z", [(x0 + 224) / 448, 1.6 / U, (x1 + 224) / 448, (U - 1.6) / U]); b.rbox("blue", px(7), px(62), 34, 41, 0, 12, 1.5); b.box("pcb", x0 + 2, x1 - 2, 6, 8, -200, -190); b.box("gold", x0 + 4, x1 - 4, 7.9, 8.3, -200, -192); } P("p-pmc", b);
  b = new Builder(); b.box("sheet", -45, 43, 0.5, U - 0.5, -787, -726.5); b.face("f_psR", -45, 43, 0.5, U - 0.5, -787.4, "-z", [585 / 1463, 0, 875 / 1463, 1]); b.box("black", -14, -5, 2, 41, -839.5, -787).box("black", 5, 14, 2, 41, -839.5, -787); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.box("gold", s * 4.6, s * 5, 6 + k * 9, 11 + k * 9, -835, -800); P("p-clip", b);
  b = new Builder(); { const x1 = 224 - 232 * 0.28, x0 = 224 - 566 * 0.28; b.rbox("blue", x0, x1, 9, 27, -738, -727, 1.5); cut("f_psR", x0, x1, 9, 27, -738.4, "-z"); } P("p-input", b);
  return g;
}

/* ------------------------------ NVLink switch, NVIDIA's own version ------------------------------ */
const zN = (X) => -660 + (X <= 475 ? (X - 242) * 1.369 : 319 + (X - 475) * 1.012), xN = (Y) => (365 - Y) * 1.369; // pixels of the picture to mm
const N3 = (list) => list.map(([X, Y, y]) => [xN(Y), y, zN(X)]);
export const NPATH = {
  inlet: N3([[208, 512, 26], [242, 512, 26], [330, 512, 26], [425, 512, 24], [441, 505, 22], [441, 470, 24], [441, 455, 30]]),
  toCold: N3([[441, 455, 30], [425, 462, 30], [400, 470, 28], [380, 477, 27], [357, 477, 26]]),
  cold: N3([[357, 477, 26], [320, 477, 26], [303, 474, 26], [297, 463, 26], [299, 452, 26], [320, 448, 26], [352, 448, 26], [365, 440, 26], [367, 420, 26], [367, 300, 26], [366, 265, 26], [358, 253, 26], [300, 253, 26], [289, 262, 26], [288, 300, 26], [293, 322, 26], [305, 326, 24], [324, 325, 22]]),
  warm: N3([[324, 325, 22], [343, 326, 24], [385, 326, 26], [401, 332, 26], [405, 348, 26], [405, 384, 26], [401, 399, 26], [385, 404, 26], [343, 404, 24], [324, 404, 22], [305, 404, 24], [290, 402, 26], [280, 392, 26], [279, 370, 26], [279, 270, 26], [282, 250, 26], [296, 242, 26], [345, 241, 26], [357, 241, 26]]),
  toHot: N3([[357, 241, 26], [380, 243, 27], [396, 250, 28], [408, 264, 29], [425, 273, 30], [441, 274, 30]]),
  outlet: N3([[441, 274, 30], [441, 240, 24], [436, 222, 22], [425, 217, 24], [330, 217, 26], [242, 217, 26], [208, 217, 26]]),
  comeCold: N3([[441, 487, 30], [452, 493, 29], [480, 500, 26], [520, 511, 22], [558, 516, 20], [575, 516, 20]]),
  comeWarm: N3([[575, 435, 20], [558, 435, 20], [530, 430, 22], [500, 412, 25], [472, 375, 27], [452, 330, 29], [441, 306, 30]]),
};
function buildNvl(root) {
  def("nPcb", { color: 0x7d9a5a, roughness: 0.6, metalness: 0.05 }); def("nHose", { color: 0xb4b8b9, roughness: 0.5, metalness: 0.05 }); def("nTube", { color: 0xd08a45, roughness: 0.32, metalness: 0.55 }); def("nRed", { color: 0xe2543f, roughness: 0.45, metalness: 0.05 }); def("nBlue", { color: 0x3f6fd0, roughness: 0.45, metalness: 0.05 });
  const g = new THREE.Group(), P = (id, b) => { const p = addPart(id, b, g); p.ext = "nvl"; return p; }; root.add(g); let b = new Builder(); const R = (m, X0, X1, Y0, Y1, y0, y1, r = 0) => (r ? b.rbox(m, xN(Y1), xN(Y0), y0, y1, zN(X0), zN(X1), r) : b.box(m, xN(Y1), xN(Y0), y0, y1, zN(X0), zN(X1)));
  /* body, with the plain front of the rack model */
  b.box("floorIn", -219, 219, 0, 1.6, -660, -20); for (const s of [-1, 1]) b.box("sheet", s * 217.6, s * 219, 0, 42, -660, -20);
  b.box("sheet", -219, 219, 1.6, 8, -660, -658.6); b.box("sheet", -219, 219, 40, 42, -660, zN(264)); b.box("gap", -221, 221, -0.4, U + 0.4, -20, -3); b.rbox("paint", -219, 219, 1.4, U - 1, -4, 1, 1.6); b.box("paint2", -219, 219, 1.6, 7, 0, 1.3);
  b.box("sheet", -219, 219, 41, 42.4, zN(718), -20); for (const [X, Y] of [[740, 212], [770, 218], [795, 212], [740, 268], [772, 270], [795, 268], [740, 322], [772, 328], [740, 372], [772, 372], [740, 425], [772, 430], [795, 425], [740, 470], [772, 480], [740, 512], [795, 512]]) b.disc("hole", [xN(Y), 42.6, zN(X)], 2.2, [0, 1, 0], 10);
  R("sheet", 428, 474, 206, 524, 1.6, 6); R("sheet", 716, 720, 206, 428, 1.6, 41); R("sheet", 550, 720, 426, 430, 1.6, 34); for (const [X, Y] of [[497, 312], [497, 416], [550, 240], [565, 252], [590, 224], [590, 316], [575, 407], [590, 418], [630, 290], [630, 408]]) b.disc("hole", [xN(Y), 1.9, zN(X)], 3, [0, 1, 0], 12); R("paint", 640, 645, 245, 388, 1.6, 3); R("black", 648, 653, 307, 320, 1.6, 4); P("n-body", b);
  b = new Builder(); b.rbox("sheet", -219, 219, 42.8, 44.2, -659, zN(718) - 1, 0.6); for (const s of [-1, 1]) b.box("sheet", s * 218.2, s * 219.4, 34, 44, -657, zN(718) - 2); P("n-lid", b);
  /* switch board, two chips */
  b = new Builder(); R("nPcb", 286, 388, 228, 495, 8, 10); R("sheet", 268, 400, 226, 498, 4, 8); R("black", 288, 365, 272, 290, 10, 12); R("black", 348, 365, 228, 345, 10, 12); R("black", 285, 303, 388, 460, 10, 12); R("black", 288, 365, 440, 458, 10, 12); for (const Y of [252, 262, 285, 307, 330, 350, 385, 408, 430, 455]) R("black", 380, 388, Y, Y + 6, 10, 15);
  for (const [X, Y] of [[298, 293], [345, 293], [318, 365], [342, 365], [370, 365], [297, 436], [345, 436], [383, 300], [383, 425]]) b.screw(xN(Y), 10, zN(X), 4, [0, 1, 0]); R("black", 345, 382, 488, 498, 10, 24, 1); P("n-board", b);
  for (const [n, Y] of [[1, 325], [2, 404]]) { b = new Builder(); R("chipSub", 300, 348, Y - 24, Y + 24, 10, 12); R("chip", 309, 339, Y - 15, Y + 15, 12, 13.6); for (const s of [-1, 1]) for (let k = 0; k < 6; k++) R("hole", 304 + k * 7, 308 + k * 7, Y + s * 20 - 2, Y + s * 20 + 2, 12, 13); P("n-chip:" + n, b); }
  /* cold plates with their copper pipes */
  b = new Builder(); for (const Y of [325, 404]) { R("nTube", 305, 343, Y - 17, Y + 17, 14, 28, 2); R("nTube", 311, 337, Y - 13, Y + 13, 28, 30, 1); for (const s of [-1, 1]) { R("black", 299, 350, Y + s * 21 - 4, Y + s * 21 + 4, 14, 20, 1); for (const X of [303, 346]) b.cyl("steel", [xN(Y + s * 21), 20, zN(X)], [xN(Y + s * 21), 27, zN(X)], 3.2, 3.2, 12); } }
  for (const k of ["cold", "warm"]) { const p = NPATH[k]; if (k === "cold") b.tube("nTube", p.slice(0, -1), 5.2, { rad: 12, seg: 150 }); else { b.tube("nTube", p.slice(1, 9), 5.2, { rad: 12, seg: 90 }); b.tube("nTube", p.slice(10), 5.2, { rad: 12, seg: 110 }); } } for (const Y of [241, 477]) { R("black", 344, 364, Y - 6, Y + 6, 19, 33, 2); } P("n-cold", b);
  /* inlet and outlet */
  b = new Builder(); for (const [Y, m] of [[217, "nRed"], [512, "nBlue"]]) { const x = xN(Y), c = (mt, X0, X1, r, r2) => b.cyl(mt, [x, 26, zN(X0)], [x, 26, zN(X1)], r, r2 ?? r, 24); c("steel", 212, 226, 6.5, 7); c("steel", 226, 232, 9); c("steel", 232, 242, 7.5); R("sheet", 242, 266, Y - 12, Y + 12, 8, 40, 1); c("steel", 266, 272, 13); for (let k = 0; k < 28; k++) c(k % 2 ? "nHose" : "steel", 272 + k * 4, 276 + k * 4, k % 2 ? 9.5 : 11.5); c("steel", 384, 410, 13); c(m, 410, 422, 13.5); } P("n-qd", b);
  /* the two manifold blocks */
  b = new Builder(); for (const [Y0, Y1, ports, m] of [[207, 326, [274, 306], "nRed"], [403, 523, [455, 487], "nBlue"]]) { R("sheet", 428, 457, Y0, Y1, 6, 20, 2); R("sheetTop", 422, 455, m === "nRed" ? 207 : 500, m === "nRed" ? 238 : 523, 10, 40, 2); for (const Y of ports) { b.cyl("steel", [xN(Y), 20, zN(441)], [xN(Y), 26, zN(441)], 9, 9, 24); b.cyl(m, [xN(Y), 26, zN(441)], [xN(Y), 32, zN(441)], 8, 7, 24); b.cyl("nHose", [xN(Y), 32, zN(441)], [xN(Y), 36, zN(441)], 5.5, 5, 20); } for (const Y of [Y0 + 8, Y1 - 6]) for (const X of [432, 453]) b.screw(xN(Y), 20, zN(X), 3, [0, 1, 0]); } P("n-man", b);
  /* thin hoses, control module, flat cables */
  b = new Builder(); for (const k of ["toCold", "toHot"]) b.tube("nHose", NPATH[k], 4.6, { rad: 12, seg: 40 }); for (const k of ["comeCold", "comeWarm"]) b.tube("nHose", NPATH[k], 4.6, { rad: 12, seg: 80 }); P("n-hoses", b);
  b = new Builder(); R("black", 551, 718, 430, 523, 2, 5); R("nPcb", 584, 620, 432, 508, 5, 7); R("nPcb", 632, 716, 432, 442, 5, 7); for (const [Y, m] of [[435, "nRed"], [516, "nBlue"]]) { b.cyl(m, [xN(Y), 20, zN(572)], [xN(Y), 20, zN(588)], 9.5, 9.5, 24); b.cyl("steel", [xN(Y), 20, zN(560)], [xN(Y), 20, zN(572)], 8, 8, 20); } R("black", 617, 630, 430, 523, 5, 36, 1); R("sheet", 631, 662, 465, 506, 7, 26, 1); R("sheetTop", 666, 682, 444, 516, 7, 32, 1); for (const Y of [468, 482, 495]) R("sheet", 684, 717, Y - 4, Y + 4, 8, 20, 1); for (const [X, Y] of [[642, 446], [642, 511], [700, 446], [700, 512]]) b.cyl("steel", [xN(Y), 5, zN(X)], [xN(Y), 12, zN(X)], 4, 4, 14); R("white", 583, 594, 473, 507, 7, 17, 1); P("n-come", b);
  b = new Builder(); const f = (l) => l.map(([X, Y]) => [xN(Y), zN(X)]); b.polyXZ("nHose", f([[386, 430], [478, 430], [508, 446], [588, 446], [588, 462], [500, 462], [470, 445], [386, 445]]), 22, 24); b.tube("white", N3([[384, 462, 18], [430, 458, 24], [500, 462, 24], [545, 478, 20], [584, 486, 16]]), 1.8, { rad: 8, seg: 50 }); b.tube("nHose", N3([[372, 494, 20], [430, 478, 27], [500, 488, 24], [560, 494, 18], [584, 498, 15]]), 1.8, { rad: 8, seg: 50 }); P("n-cables", b);
  b = new Builder(); for (const x of [-145, -70, 70, 145]) { b.box("black", x - 29, x + 29, 10, 32, -666, -640); for (let k = 0; k < 10; k++) b.box("gold", x - 24 + k * 5, x - 21.6 + k * 5, 14, 28, -667, -666); } P("n-nvlink", b);
  b = new Builder(); b.rbox("sheet", -18, 18, 3, 40, -702, -652, 1.2); b.box("hole", -12, 12, 8, 36, -702.4, -702); for (const s of [-1, 1]) b.rbox("sheetTop", s * 5, s * 10, 8, 37, -731, -701, 1); P("n-power", b);
  return g;
}

/* ------------------------------ one chip, a teaching model ------------------------------ */
export const CPATH = { in: [[-150, 420, 0], [-150, 330, 0], [-150, 262, 0], [-150, 226, 0], [-128, 214, 0]], out: [[128, 214, 0], [150, 226, 0], [150, 262, 0], [150, 330, 0], [150, 420, 0]] };
function buildChip(root) {
  defAsm("asmPkg", 0xd9d3a2, 0x7f9a86, { roughness: 0.6 }); def("gDie", { color: 0x7d8488, roughness: 0.2, metalness: 0.85 }); def("gFin", { color: 0xf2b98c, roughness: 0.4, metalness: 0.25 }); def("gMem", { color: 0x2f3437, roughness: 0.45, metalness: 0.2 });
  const g = new THREE.Group(), P = (id, b) => { const p = addPart(id, b, g); p.ext = "chip"; return p; }; root.add(g); let b = new Builder();
  b.rbox("asmPkg", -220, 220, 0, 16, -170, 170, 3); for (let i = 0; i < 15; i++) for (const s of [-1, 1]) b.box("goldPcb", -202 + i * 28, -190 + i * 28, 16, 19, s * 154 - 5, s * 154 + 5); P("g-base", b);
  b = new Builder(); b.rbox("gDie", -92, 92, 16, 40, -120, 120, 2); P("g-die", b);
  b = new Builder(); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.rbox("gMem", s * 106, s * 172, 16, 40, -118 + k * 60, -64 + k * 60, 2); P("g-mem", b);
  b = new Builder(); b.rbox("copper", -188, 188, 42, 62, -146, 146, 3); for (let i = 0; i < 25; i++) { const z = -120 + i * 10; b.box("gFin", -122, 122, 62, 104, z - 1.6, z + 1.6); } b.box("copper", -188, 188, 62, 104, -146, -132).box("copper", -188, 188, 62, 104, 132, 146).box("copper", -188, -176, 62, 104, -132, 132).box("copper", 176, 188, 62, 104, -132, 132); P("g-plate", b);
  b = new Builder(); b.rbox("copper", -188, 188, 105, 122, -146, 146, 3); for (const s of [-1, 1]) { b.cyl("brass", [s * 150, 122, 0], [s * 150, 134, 0], 30, 30, 36); b.cyl("copperTube", [s * 150, 134, 0], [s * 150, 240, 0], 20, 20, 32); b.cyl("black", [s * 150, 240, 0], [s * 150, 262, 0], 27, 27, 32); } for (const x of [-172, 172]) for (const z of [-130, 130]) b.screw(x, 122, z, 6, [0, 1, 0]); P("g-cover", b);
  BENCH.chip.box = dashedBox(g, -245, 245, -6, 285, -195, 195, 16); return g;
}

const MAKE = { ps: buildPs, nvl: buildNvl, chip: buildChip, over: buildOver, icdu: buildInrow };
export function show(view, stage, name) {
  if (!G[name]) { G[name] = MAKE[name](view.scene); G[name].position.set(0, BENCH[name].y, BENCH[name].z ?? (name === "chip" ? 0 : 330)); G[name].updateMatrixWorld(true); view.focus(view.focusIds); }
  for (const k in G) G[k].visible = k === name;
}
export function hide() { for (const k in G) G[k].visible = false; }
/* where a label points, when the middle of the part is empty (axes of the device) */
const ANCHOR = { "n-man": [xN(300), 26, zN(441)], "n-qd": [xN(217), 38, zN(330)], "n-nvlink": [145, 32, -655], "n-cold": [xN(404), 30, zN(324)], "n-hoses": [xN(375), 30, zN(472)], "n-power": [0, 37, -715], "n-cables": [xN(446), 24, zN(540)], "g-cover": [0, 122, 0], "g-plate": [0, 104, 60], "g-mem": [140, 40, 90], "g-die": [0, 40, 60], "g-base": [-190, 16, 120], "p-body": [120, 44, -420],
  "o-raceway": [-900, 2950, 410], "o-fiber": [270, 2740, 610], "o-basket": [1500, 2640, 430], "o-copper": [-126, 2400, 455], "o-busway": [1500, 3300, -60], "o-tap": [190, 2860, -260], "o-whip": [312, 2400, -640], "o-ceil": [1400, 3628, 700], "o-slab": [900, 4060, -900], "o-wall": [2000, 3000, -700], "o-pipe": [1140, 2497, -330], "o-drip": [760, 2338, -500], "o-cdu": [-2345, 1700, 604], "o-fws": [-2750, 2640, -420], "o-rcop": [326, 1600, 440], "o-rib": [-338, 1500, 445], "o-reth": [338, 1500, 445], "o-rup": [-336, 2200, 458], "o-rods": [400, 3480, 290],
  "i-hx:1": [-170, 700, 530], "i-hx:2": [170, 700, 530], "i-pump:1": [-270, 1180, 560], "i-pump:2": [0, 1180, 560], "i-pump:3": [270, 1180, 560], "i-filter:1": [-270, 1640, 80], "i-filter:2": [0, 1640, 80], "i-filter:3": [270, 1640, 80], "i-drive:3": [104, 1700, 540], "i-meter:p": [340, 1250, -520], "i-vessel": [150, 2030, -60], "i-panel": [320, 1840, 450], "i-tank": [345, 1300, -276], "i-fill": [225, 1240, -540], "i-sec": [-330, 1300, -240], "i-pri": [120, 1100, -468], "i-meter": [-330, 1700, -520], "i-loop": [-1900, 2620, -420], "i-main": [120, 3090, -1700], "i-top": [250, 2122, 300], "i-back": [0, 1100, -606], "i-side:l": [-450, 1300, 300], "i-side:r": [450, 1300, 300], "i-door:l": [-240, 1690, 624], "i-door:r": [190, 1900, 622], "i-base": [0, 60, 600] };
export function anchorInside(id) { const a = ANCHOR[id] || ANCHOR[id.split(":")[0]], w = ownsInside(id); return a && w && G[w] ? new THREE.Vector3(...a).add(G[w].position) : null; }
export const groupOf = (name) => G[name];
export const KIND = { p: "ps", n: "nvl", g: "chip", o: "over", i: "icdu" };
export const ownsInside = (id) => (id[1] === "-" && KIND[id[0]]) || null;

/* flows, in the axes of each device */
const at = (name, list) => list.map(([x, y, z]) => [x, y + BENCH[name].y, z + (name === "chip" ? 0 : 330)]), nW = (k, c) => ({ pts: at("nvl", NPATH[k]), c });
export function flowsInside(leg) {
  const F = window.PAGE_TEXT.above.legend; overFlows(F); inrowFlows(F);
  Object.assign(FLOWX, {
    xpPower: () => ({ paths: [-168, -97, -25, 46, 118, 189].map((x) => [{ pts: at("ps", [[113, 22, -770], [113, 22, -735], [x * 0.7 + 34, 22, -700], [x, 22, -640], [x, 22, -120], [x + 14, 22, -90], [x + 14, 22, -600], [x * 0.35, 22, -690], [0, 22, -730], [0, 22, -830]]), c: "power" }]), legend: leg("power"), size: 16, speed: 200, gap: 150 }),
    xnLiquid: () => ({ paths: [[nW("inlet", "cool"), nW("toCold", "cool"), nW("cold", "cool"), nW("warm", "warm"), nW("toHot", "warm"), nW("outlet", "warm")], [nW("comeCold", "cool"), { pts: at("nvl", N3([[575, 516, 20], [648, 512, 20], [650, 478, 20], [648, 440, 20], [575, 435, 20]])), c: "warm" }, nW("comeWarm", "warm")]], legend: leg("cool", "warm"), size: 16, speed: 120, gap: 55 }),
    xnNvlink: () => ({ paths: [[325, 145], [404, -70], [325, 70], [404, -145]].map(([Y, x]) => [{ pts: at("nvl", [[xN(Y), 16, zN(324)], [xN(Y) * 0.5 + x * 0.5, 16, zN(290)], [x, 18, zN(262)], [x, 21, -665], [x, 21, -740]]), c: "nv" }]), legend: leg("nv"), size: 14, speed: 80, gap: 26 }),
    xgLiquid: () => ({ paths: [-90, -30, 30, 90].map((z) => [{ pts: at("chip", [[-150, 330, 0], [-150, 200, 0], [-150, 120, z * 0.4], [-140, 84, z], [-110, 82, z], [0, 82, z]]), c: "cool" }, { pts: at("chip", [[0, 82, z], [110, 82, z], [140, 84, z], [150, 120, z * 0.4], [150, 200, 0], [150, 330, 0]]), c: "warm" }]), legend: leg("cool", "warm"), size: 26, speed: 120, gap: 60 }),
  });
}
