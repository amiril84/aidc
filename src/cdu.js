/* Vertiv CoolChip CDU 121 (DC version). Positions measured from VC p26 Fig 6.2 (top view), p48 (front and rear), p46 (inside).
   Local axes, in mm: x to the right seen from the front, y up from the bottom plate, z = 0 at the front panel, -850 at the rear. */
import * as THREE from "three";
import { Builder, addPart, def, canvasTex, imgTex, M } from "./engine.js";

export const CW = 445, CH = 175, CD = 850;
/* the four pipe connections, seen from the front (x is mirrored when you stand behind) */
export const PORT = { ss: [76.5, 149], sr: [-151.5, 149], ps: [184.5, 34], pr: [-94.5, 34] };
const zp = (px) => -(px - 122) * 0.4953, xp = (py) => (py - 600) * 0.5115; // pixels of Fig 6.2 (2x) to mm
const R = 16.5; // pipe radius in Fig 6.2

/* centre lines of the liquid. pri = building water, sec = rack coolant. Used for pipes, flow dots and the fill animation */
export const PATH = {
  priIn: [[184.5, 34, -900], [184.5, 34, -850], [184.5, 34, -776], [184.5, 34, -690]],
  priHx: [[184.5, 34, -690], [184.5, 34, -655], [170, 34, -655], [170, 112, -655], [100, 112, -655], [100, 30, -655], [30, 30, -655], [30, 112, -655], [-40, 112, -655], [-40, 34, -655], [-94.5, 34, -655], [-94.5, 34, -690]],
  priOut: [[-94.5, 34, -690], [-94.5, 34, -776], [-94.5, 34, -850], [-94.5, 34, -900]],
  bypass: [[184.5, 34, -776], [60, 34, -776], [-60, 34, -776], [-94.5, 34, -776]],
  secRet: [[-151.5, 149, -900], [-151.5, 149, -850], [-151.5, 149, -760], [-146, 148, -738], [-128, 142, -724], [-102, 128, -720], [-95, 114, -712], [-95, 108, -690]],
  secHx: [[-95, 108, -690], [-95, 108, -520], [-60, 108, -520], [-60, 32, -520], [10, 32, -520], [10, 110, -520], [80, 110, -520], [80, 32, -520], [150, 32, -520], [188, 42, -520], [193, 42, -480]],
  secRes: [[193, 42, -480], [193, 42, -400], [190, 46, -345], [170, 60, -310], [120, 90, -284], [40, 96, -283], [10, 96, -283], [-20, 92, -281], [-70, 88, -279], [-112, 88, -279]],
  pump1: [[-112, 88, -279], [-122, 88, -262], [-122, 88, -205], [-122, 120, -196], [-104, 146, -205], [-60, 149, -209], [10, 149, -209], [52, 149, -212], [72, 149, -232], [76.5, 149, -262], [76.5, 149, -348]],
  pump2: [[-112, 88, -279], [-122, 88, -296], [-122, 88, -352], [-122, 120, -362], [-104, 146, -350], [-60, 149, -348], [20, 149, -348], [62, 149, -350], [76.5, 149, -372]],
  secOut: [[76.5, 149, -348], [76.5, 149, -500], [76.5, 149, -700], [76.5, 149, -850], [76.5, 149, -900]],
  fill: [[-194, 20, 0], [-194, 24, -60], [-200, 60, -120], [-202, 90, -300], [-196, 110, -440], [-160, 118, -480], [-90, 122, -468], [-36, 122, -440], [-34, 130, -400], [0, 134, -340], [90, 128, -330], [130, 122, -345], [140, 118, -360]],
  vent: [[-20, 140, -279], [-60, 160, -279], [-204, 160, -279], [-206, 149, -330], [-206, 149, -845]],
};

function clamp(b, x, y, z, ang = 0, r = 25, fx = 1, fy = 1) {
  // sanitary clamp: two half rings, one hinge, one wing nut (VC p48, photo on p27)
  b.ring("cPipe", [x, y, z], r, 5, [0, 0, 1], 34, 10);
  b.cyl("cPipe", [x, y, z + 6], [x, y, z - 6], r + 3, r + 3, 34, true);
  const c = Math.cos(ang), s = Math.sin(ang), P = (u, v, w) => [x + fx * (u * c - v * s), y + fy * (u * s + v * c), z + w];
  b.cyl("cPipe", P(r + 6, 0, -5), P(r + 6, 0, 5), 6, 6, 14);
  b.cyl("cPipe", P(-r - 8, 9, 0), P(-r - 8, -9, 0), 5.5, 5.5, 12);
  b.cyl("screw", P(-r - 8, 12, 0), P(-r - 8, -26, 0), 2.6, 2.6, 10);
  b.cyl("cPipe", P(-r - 8, -14, 0), P(-r - 8, -24, 0), 6, 7, 14);
  b.ring("cPipe", P(-r - 8, -30, 0), 7, 3, [0, 0, 1], 18, 8);
}

function pump(b, zc, dir) {
  // dir: +1 = motor towards the front. Volute, finned motor, electronics box
  const x = -122, y = 88, cyl = (m, a, c, r, r2) => b.cyl(m, [x, y, zc + a * dir], [x, y, zc + c * dir], r, r2 ?? r, 40);
  cyl("cCast", -31, -20, 26, 34); cyl("cCast", -20, 8, 64); cyl("cCast", 8, 26, 67, 63); cyl("cCast", 26, 60, 52);
  for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI * 2; b.cyl("cCast", [x + 60 * Math.cos(a), y + 60 * Math.sin(a), zc + 26 * dir], [x + 60 * Math.cos(a), y + 60 * Math.sin(a), zc + 31 * dir], 3.4, 3.4, 8); }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, g = new THREE.BoxGeometry(11, 2.4, 30); g.translate(56, 0, 0); g.rotateZ(a); g.translate(x, y, zc + 45 * dir); b.add("cCast", g); }
  cyl("cCast", 60, 68, 56); for (let i = 0; i < 5; i++) cyl("darker", 69 + i * 5, 71.6 + i * 5, 55); cyl("darker", 68, 94, 47); cyl("cCast", 94, 98, 52);
  b.rbox("cCast", x + 26, x + 82, y + 10, y + 62, zc + 58 * dir, zc + 98 * dir, 5);
  for (const [dx, dy] of [[34, 18], [74, 18], [34, 54], [74, 54]]) b.cyl("screw", [x + dx, y + dy, zc + 98 * dir], [x + dx, y + dy, zc + 100 * dir], 2.4, 2.4, 8);
  b.box("cCast", x - 40, x + 40, 4, 26, zc - 12, zc + 12);
}

export function cduMaterials() {
  def("cBlack", { color: 0x45494c, roughness: 0.52, metalness: 0.2 });
  def("cPanel", { color: 0xd9dcdd, roughness: 0.48, metalness: 0.15 });
  def("cPipe", { color: 0xd2d6d9, roughness: 0.3, metalness: 0.42 });
  def("cCast", { color: 0xb9bec1, roughness: 0.5, metalness: 0.22 });
  def("cTank", { color: 0xc6cbce, roughness: 0.34, metalness: 0.32 });
  def("cBand", { color: 0x7d868b, roughness: 0.4, metalness: 0.5 });
  def("cPlate", { map: canvasTex(64, 64, (c) => { c.fillStyle = "#aeb4b7"; c.fillRect(0, 0, 64, 64); c.strokeStyle = "#7f878b"; c.lineWidth = 5; for (let i = -64; i < 128; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 32, 32); c.lineTo(i, 64); c.stroke(); } }, { repeat: true }), roughness: 0.46, metalness: 0.28 }, { tile: 14 });
  def("cPcb", { color: 0x2c6b4a, roughness: 0.6, metalness: 0.1 });
  def("cRed", { color: 0xc21f2f, roughness: 0.4, metalness: 0.05 });
  def("cYellow", { color: 0xd9b514, roughness: 0.45, metalness: 0.4 });
  def("cScreen", { map: canvasTex(640, 360, homeScreen), roughness: 0.2, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0.0 });
  def("cPrint", { map: canvasTex(1024, 384, printFront), roughness: 0.48, metalness: 0.15 });
}
/* front panel print, 465 x 175 mm */
function printFront(c, w, h) {
  c.fillStyle = "#eef0f1"; c.fillRect(0, 0, w, h); c.fillStyle = "#2a2e31"; c.textAlign = "center"; c.font = "600 13px Arial";
  const X = (x) => ((x + 222.5) / 445) * w, Y = (y) => h - (y / 175) * h;
  c.fillText("FILL PORT", X(-194), Y(37)); c.fillText("FS2", X(184), Y(126)); c.fillText("FS3", X(184), Y(93.5)); c.fillText("A", X(184), Y(54)); c.fillText("B", X(184), Y(13));
}
/* the home screen of the unit, drawn after VC p28 Fig 6.4, without numbers */
function homeScreen(c, w, h) {
  c.fillStyle = "#050607"; c.fillRect(0, 0, w, h); const g = c.createLinearGradient(0, 0, 0, 30); g.addColorStop(0, "#5b9bd8"); g.addColorStop(1, "#2465a8"); c.fillStyle = g; c.fillRect(0, 0, w, 30);
  const line = (col, y) => { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(60, y); c.lineTo(w - 90, y); c.stroke(); };
  line("#2f86d6", 150); line("#a52330", 270);
  const hx = c.createLinearGradient(0, 130, 0, 290); hx.addColorStop(0, "#ff5a6a"); hx.addColorStop(1, "#7f86ff"); c.fillStyle = hx; c.fillRect(230, 128, 40, 164);
  c.fillStyle = "#a9d8f5"; c.beginPath(); c.arc(390, 150, 22, 0, 7); c.fill(); c.fillStyle = "#123"; c.beginPath(); c.moveTo(382, 138); c.lineTo(404, 150); c.lineTo(382, 162); c.fill();
  c.strokeStyle = "#b9b04a"; c.lineWidth = 2; for (const [x, y] of [[290, 80], [480, 80], [360, 190], [480, 190], [290, 300], [410, 300], [70, 80], [70, 190]]) c.strokeRect(x, y, 86, 40);
  c.fillStyle = "#2f7fd0"; c.fillRect(w - 78, h - 56, 60, 42); c.fillStyle = "#fff"; for (let i = 0; i < 3; i++) c.fillRect(w - 66, h - 48 + i * 11, 36, 5);
}

export function buildCdu(root) {
  const G = new THREE.Group(); root.add(G); let b;
  const P = (id, bb) => { const p = addPart(id, bb, G); p.ext = "cdu"; return p; }, W = CW / 2;
  /* ---- body: bottom, sides, rear plate, inner front plate ---- */
  b = new Builder();
  b.box("cBlack", -W, W, 0, 1.6, -CD, 0); b.box("sheetTop", -W + 2, W - 2, 1.6, 2.4, -CD + 2, -2);
  b.box("cBlack", -W, -W + 1.6, 0, CH - 2, -CD, 0); b.box("cBlack", W - 1.6, W, 0, CH - 2, -CD, 0);
  // rear plate with the slots of VC p48
  b.box("cBlack", -W, W, 0, CH - 2, -CD, -CD + 1.6);
  const slot = (rx, y, w = 26) => b.rbox("hole", -rx - w / 2, -rx + w / 2, y - 2.7, y + 2.7, -CD - 0.5, -CD + 0.4, 2.5), RX = (px) => (px - 657) * 0.471, RY = (py) => (638 - py) * 0.471;
  for (const px of [595, 663, 730, 798, 866, 934]) for (let i = 0; i < 9; i++) { const y = RY(343 + i * 21.5); if ((px >= 866 && y < 60) || (px < 740 && y < 78) || (Math.abs(RX(px) - 151) < 36 && y > 118)) continue; slot(RX(px), y); }
  for (const px of [424, 492]) for (let i = 2; i < 7; i++) slot(RX(px), RY(343 + i * 21.5));
  for (const [px, py] of [[350, 297], [705, 297], [845, 297], [208, 372], [208, 532], [345, 546], [541, 546], [754, 575], [1001, 393], [1001, 532]]) b.screw(-RX(px), RY(py), -CD, 3, [0, 0, -1]);
  // slots near the front on both sides, screws
  for (const s of [-1, 1]) { for (let i = 0; i < 11; i++) for (const z of [-34, -52]) b.box("hole", s * W - 0.4, s * W + 0.4, 34 + i * 10, 38 + i * 10, z - 7, z + 7); for (const z of [-90, -330, -560, -790]) for (const y of [14, 160]) b.screw(s * W, y, z, 2.6, [s, 0, 0]); }
  // side handles (VC p37: 435 mm on the right, 470 mm on the left)
  for (const [s, z] of [[1, -435], [-1, -470]]) {
    b.rbox("steel", s * W, s * (W + 6), 62, 132, z - 26, z + 26, 2); b.box("darker", s * (W + 6), s * (W + 6.6), 70, 124, z - 20, z + 20);
    b.tube("steel", [[s * (W + 9), 116, z - 22], [s * (W + 13), 96, z - 25], [s * (W + 15), 60, z - 20], [s * (W + 15), 54, z], [s * (W + 15), 60, z + 20], [s * (W + 13), 96, z + 25], [s * (W + 9), 116, z + 22]], 4, { rad: 8, seg: 34 });
    b.box("steel", s * (W + 5), s * (W + 11), 104, 124, z - 24, z + 24);
  }
  b.disc("hole", [W + 0.3, 96, -283], 45, [1, 0, 0], 40); // round opening for the filter, hidden behind its cover (VC p40)
  P("c-body", b);
  /* ---- lid ---- */
  b = new Builder(); b.box("cBlack", -W, W, CH - 2, CH, -CD, 0); for (const x of [-190, 0, 190]) for (const z of [-40, -420, -815]) b.screw(x, CH, z, 3, [0, 1, 0]); P("c-lid", b);
  /* ---- front panel ---- */
  b = new Builder();
  b.rbox("cPanel", -W, W, 0, CH, 0, 3.2, 1); b.face("cPrint", -W + 1, W - 1, 1, CH - 1, 3.4);
  for (const s of [-1, 1]) {
    b.rbox("cPanel", s * 222, s * 246, 0, CH, -2, 3, 1); b.box("cPanel", s * 221, s * 224.5, 0, CH, -40, 0);
    b.tube("cPipe", [[s * 233, 24, 3], [s * 233, 24, 34], [s * 233, 30, 41], [s * 233, 88, 42], [s * 233, 146, 41], [s * 233, 152, 34], [s * 233, 152, 3]], 5, { rad: 10, seg: 40, tension: 0.2 });
    for (const y of [14, 162]) b.rbox("hole", s * 233 - 4, s * 233 + 4, y - 6, y + 6, 2.6, 3.2, 3.5);
    for (const y of [24, 152]) b.cyl("cPipe", [s * 233, y, 3], [s * 233, y, 6], 8, 8, 14);
  }
  for (const [x, y] of [[-147, 166], [146, 166], [0, 11], [211, 11], [-212, 11]]) b.screw(x, y, 3.2, 3.4);
  for (const x of [-101, 79]) for (const y of [48, 129]) b.cyl("screw", [x, y, 3], [x, y, 5.5], 3.4, 3.4, 6);
  P("c-front", b);
  b = new Builder(); b.rbox("cBlack", -95, 73, 35, 140, 3, 6.4, 2); b.face("cScreen", -87, 65, 43, 133, 6.6); P("c-screen", b);
  b = new Builder(); b.disc("white", [-194, 20, 3.7], 12.5, [0, 0, 1], 30); b.cyl("cPipe", [-194, 20, 3], [-194, 20, 16], 7.2, 6.4, 6); b.cyl("cPipe", [-194, 20, 16], [-194, 20, 24], 4.6, 4.2, 18); b.box("darker", -201, -187, 18.6, 21.4, 14, 19); b.disc("hole", [-194, 20, 24.2], 2.4); P("c-fill", b);
  b = new Builder();
  for (const y of [112, 147]) { b.cyl("cPipe", [184, y, 3], [184, y, 6.5], 11, 11, 30); b.cyl("cBand", [184, y, 6.5], [184, y, 9.5], 8.6, 8, 24); b.box("hole", 178, 190, y - 1.1, y + 1.1, 9.3, 9.8); }
  for (const [x, y, k] of [[184, 76, 1], [184, 36, 1], [139.5, 36, 0]]) { b.rbox("darker", x - 13, x + 13, y - 14.5, y + 14.5, 3, 7.5, 2); b.ring("dark", [x, y, 7.5], 10.4, 1.2, [0, 0, 1], 28, 6); k ? (b.box("hole", x - 6.6, x + 6.6, y - 5, y + 4, 7.3, 7.9), b.box("hole", x - 3.4, x + 3.4, y + 4, y + 6.6, 7.3, 7.9)) : b.box("hole", x - 6.4, x + 6.4, y - 2.6, y + 2.6, 7.3, 7.9); b.screw(x - 10, y + 12.5, 7.4, 1.8); b.screw(x + 10, y - 12.5, 7.4, 1.8); }
  P("c-net", b);
  /* ---- electronics behind the front ---- */
  b = new Builder();
  b.box("cPanel", -W + 4, W - 4, 3, 166, -68, -66); b.box("cPcb", -110, 164, 12, 158, -62, -60); b.rbox("dark", -174, -116, 30, 150, -74, -48, 2);
  for (const [x, y, w, h, d, m] of [[-80, 40, 40, 26, 26, "black"], [-20, 120, 34, 22, 18, "dark"], [40, 60, 46, 50, 12, "darker"], [70, 128, 24, 16, 14, "black"], [130, 110, 18, 40, 16, "black"], [140, 40, 26, 30, 20, "white"], [0, 30, 60, 10, 14, "black"]]) b.rbox(m, x - w / 2, x + w / 2, y - h / 2, y + h / 2, -60, -60 + d, 1.5);
  for (let i = 0; i < 9; i++) b.box("cPcb", -100 + i * 13, -91 + i * 13, 150, 160, -72, -60);
  P("c-boards", b);
  /* ---- pumps ---- */
  for (const [n, z, d] of [[1, -205, 1], [2, -352, -1]]) { b = new Builder(); pump(b, z, d); P("c-pump:" + n, b); }
  /* ---- heat exchanger: plates stacked front to rear ---- */
  b = new Builder();
  const hx = (m, z0, z1, g = 0) => b.add(m, (() => { const s = new THREE.Shape(), x0 = -142 - g, x1 = 214 + g, y0 = 12 - g, y1 = 129 + g, r = 26; s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); const e = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 8 }); e.translate(0, 0, z0); return e; })());
  hx("cPipe", -676, -669, 1.5); hx("cPipe", -497, -490, 1.5); for (let i = 0; i < 28; i++) hx(i % 2 ? "cPlate" : "cTank", -669 + i * 6.143, -669 + i * 6.143 + 6.143, i % 2 ? -0.7 : 0);
  b.rbox("cPipe", -102, 61, 129, 131.6, -672, -494, 1); b.rbox("cPipe", 97, 172, 129, 131.6, -672, -494, 1); b.box("cPipe", -20, 16, 10, 12, -676, -490);
  for (const [x, y] of [[-95, 108], [-94.5, 34], [184.5, 34]]) b.cyl("cPipe", [x, y, -676], [x, y, -692], 22, 22, 26); b.cyl("cPipe", [193, 42, -490], [193, 42, -474], 22, 22, 26); clamp(b, 193, 42, -470, 0, 21);
  for (const z of [-478, -688]) for (const x of [-150, -150]) b.box("steel", x - 8, x + 14, 3, 40, z - 6, z + 6);
  P("c-hx", b);
  /* ---- reservoir with the filter inside; round cover on the right side ---- */
  b = new Builder(); b.cyl("cTank", [-4, 96, -283], [208, 96, -283], 55, 55, 44); b.cyl("cTank", [-4, 96, -283], [-12, 96, -283], 55, 46, 44); b.cyl("cPipe", [204, 96, -283], [212, 96, -283], 58, 58, 44); b.box("steel", 20, 40, 2, 46, -320, -246); b.box("steel", 160, 180, 2, 46, -320, -246);
  P("c-res", b);
  b = new Builder(); b.cyl("cPipe", [W - 1, 96, -283], [W + 2.4, 96, -283], 48, 48, 48); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.3; b.screw(W + 2.4, 96 + 41 * Math.sin(a), -283 + 41 * Math.cos(a), 3.4, [1, 0, 0]); } b.screw(W + 2.4, 96, -283, 4.5, [1, 0, 0]);
  b.cyl("white", [30, 96, -283], [W - 2, 96, -283], 34, 34, 30); for (let i = 0; i < 12; i++) b.ring("cBand", [38 + i * 15, 96, -283], 34, 1.6, [1, 0, 0], 28, 6); P("c-filter", b);
  /* ---- expansion vessel (tilted) ---- */
  b = new Builder(); { const s = new THREE.SphereGeometry(64, 40, 26); s.scale(1, 0.98, 0.98); s.translate(76, 80, -145); b.add("cTank", s); const q = [Math.sin(0.16), 0, Math.cos(0.16)], ax = [Math.cos(0.16), 0, Math.sin(0.16)]; for (const o of [-3, 3]) b.ring("cBand", [76 + ax[0] * o, 80, -145 + ax[2] * o], 64.6, 2.2, ax, 50, 6); b.rbox("cPipe", 66, 88, 143, 150, -153, -137, 2); b.cyl("cPipe", [10, 80, -138], [-4, 80, -136], 9, 7, 6); b.cyl("darker", [-4, 80, -136], [-20, 80, -134], 5, 5, 14); b.cyl("steel", [128, 80, -154], [137, 80, -155], 40, 40, 30); b.cyl("cPipe", [137, 80, -155], [164, 78, -166], 13, 13, 16); b.rbox("cPipe", 158, 186, 62, 92, -182, -152, 3); b.cyl("brass", [172, 76, -152], [176, 76, -112], 8, 8, 12); b.cyl("cPipe", [176, 76, -120], [196, 76, -110], 7, 7, 12); }
  b.box("steel", 20, 120, 2, 20, -190, -100); P("c-exp", b);
  /* ---- built-in tank and fill pump ---- */
  b = new Builder(); b.rbox("cTank", -10, 206, 6, 112, -455, -378, 4); b.cyl("cPipe", [21, 112, -403], [21, 122, -403], 24, 24, 6); b.cyl("cBand", [21, 122, -403], [21, 136, -403], 11, 10, 6); b.cyl("cPipe", [21, 136, -403], [21, 141, -403], 5, 5, 14); b.cyl("cPipe", [-10, 100, -426], [-28, 118, -426], 6, 6, 12); b.rbox("cPipe", -44, -26, 114, 128, -448, -414, 3); b.cyl("darker", [4, 112, -444], [4, 128, -444], 6, 6, 10); P("c-tank", b);
  b = new Builder(); b.cyl("cPipe", [150, 127, -366], [150, 127, -426], 14, 14, 26); b.cyl("cPipe", [150, 127, -400], [150, 127, -420], 15.5, 15.5, 26); b.rbox("darker", 126, 172, 112, 146, -459, -430, 2); for (let i = 0; i < 6; i++) b.box("cBand", 125, 173, 111, 147, -432 - i * 5, -430 - i * 5); b.rbox("cPipe", 126, 136, 118, 140, -426, -432, 2); b.cyl("cPipe", [130, 127, -340], [150, 127, -366], 8, 12, 14); b.rbox("darker", 124, 136, 122, 134, -350, -318, 2); b.cyl("white", [130, 128, -318], [130, 128, -232], 3.4, 3.4, 10); P("c-fillpump", b);
  /* ---- 3-way valve with its motor ---- */
  b = new Builder(); b.cyl("cPipe", [-94.5, 34, -742], [-94.5, 34, -812], 24, 24, 26); b.cyl("cPipe", [-94.5, 34, -776], [-62, 34, -776], 24, 24, 22); b.cyl("cPipe", [-94.5, 34, -776], [-94.5, 66, -776], 15, 12, 18);
  b.rbox("dark", -122, -4, 66, 150, -816, -742, 5); b.rbox("cBand", -118, -8, 150, 157, -812, -746, 4); b.box("darker", -68, -14, 157, 158, -804, -756); b.cyl("darker", [-98, 157, -776], [-98, 164, -776], 14, 12, 24); b.polyXZ("black", [[-108, -786], [-90, -790], [-46, -735], [-54, -728]], 163, 169, { bevel: 1 }); P("c-valve", b);
  /* ---- sensors: temperature on the reservoir, pressure and relief valve ---- */
  b = new Builder(); for (const py of [665, 840, 910]) { const x = xp(py), z = -262; b.cyl("cPipe", [x, 144, z], [x, 157, z], 10, 9, 6); b.cyl("darker", [x, 157, z], [x, 163, z], 7, 6, 12); b.tube("white", [[x - 2, 162, z], [x - 3, 168, z + 8], [x - 2, 166, z + 22]], 1.1, { rad: 6, seg: 10 }); }
  b.cyl("darker", [xp(960), 140, -240], [xp(960), 160, -236], 9, 9, 8);
  for (const [x, z, y] of [[10, -508, 131], [-92, -278, 104], [-152, -590, 131]]) { b.cyl("cPipe", [x, y, z], [x, y + 9, z], 8, 8, 6); b.cyl("darker", [x, y + 9, z], [x, y + 30, z], 9, 9, 16); b.cyl("black", [x, y + 30, z], [x, y + 36, z], 6, 5, 12); }
  P("c-sensors", b);
  b = new Builder(); b.cyl("darker", [-54, 146, -545], [-24, 146, -545], 10.5, 10.5, 20); b.cyl("cPipe", [-60, 146, -545], [-54, 146, -545], 8, 9, 14); b.rbox("cPipe", -24, 16, 136, 157, -556, -534, 2); b.cyl("cPipe", [2, 147, -556], [2, 147, -590], 8, 6, 6); b.cyl("cBand", [16, 146, -545], [36, 146, -545], 11, 11, 6); b.cyl("cPipe", [36, 146, -545], [56, 146, -545], 4, 4, 10); P("c-relief", b);
  /* ---- pipes of the rack side ---- */
  b = new Builder(); const T = (m, p, r = R, o = {}) => b.tube(m, p, r, { rad: 18, ...o });
  T("cPipe", PATH.secRet.slice(1), R); b.cyl("cPipe", [-151.5, 149, -846], [-151.5, 149, -820], 19, 19, 26); b.cyl("darker", [-78, 116, -719], [-60, 112, -719], 9, 9, 12);
  T("cPipe", PATH.secRes.slice(0, 5), R); T("cPipe", [[-12, 94, -281], [-60, 89, -279], [-122, 88, -279]], R); b.cyl("cPipe", [-122, 88, -236], [-122, 88, -322], R, R, 24);
  for (const z of [-247, -311]) b.ring("cPipe", [-122, 88, z], 21, 5, [0, 0, 1], 26, 8); b.ring("cPipe", [-54, 89, -279], 21, 5, [1, 0, 0], 26, 8);
  T("cPipe", PATH.pump1.slice(4), R); T("cPipe", PATH.pump2.slice(4), R); for (const z of [-209, -348]) { b.ring("cPipe", [-32, 149, z], 21, 5, [1, 0, 0], 26, 8); b.cyl("cPipe", [-82, 147, z], [-40, 149, z], 25, 17, 24); b.rbox("cPipe", -40, -24, 125, 134, z - 22, z + 26, 2); }
  T("cPipe", PATH.secOut.slice(0, 4), R); b.cyl("darker", [76.5, 149, zp(1310)], [76.5, 149, zp(1385)], 20, 20, 8); b.cyl("cPipe", [76.5, 149, zp(1385)], [76.5, 149, zp(1435)], 21, 21, 8); b.cyl("darker", [76.5, 149, zp(1555)], [76.5, 149, zp(1615)], 20, 20, 8);
  P("c-pipes", b);
  b = new Builder(); b.cyl("cPipe", [76.5, 149, zp(1435)], [76.5, 149, zp(1555)], 18.5, 18.5, 22); b.cyl("cPipe", [62, 149, zp(1488)], [36, 149, zp(1488)], 17, 19, 22); b.rbox("cPipe", 30, 38, 130, 168, zp(1525), zp(1450), 3); P("c-flow", b);
  /* ---- pipes of the building side ---- */
  b = new Builder(); T("cPipe", [[184.5, 34, -850], [184.5, 34, -770], [184.5, 34, -686]], R); T("cPipe", [[-94.5, 34, -686], [-94.5, 34, -745]], R, { seg: 8 }); T("cPipe", [[-94.5, 34, -808], [-94.5, 34, -850]], R, { seg: 8 }); T("cPipe", [[184.5, 34, -776], [60, 34, -776], [-64, 34, -776]], R - 1.5);
  b.cyl("cBand", [184.5, 34, -716], [184.5, 34, -742], 20, 20, 26); b.cyl("cPipe", [184.5, 50, -729], [184.5, 72, -729], 10, 10, 8); b.cyl("darker", [184.5, 72, -729], [184.5, 84, -729], 9, 9, 16); P("c-pipesb", b);
  /* ---- fan in the left wall ---- */
  b = new Builder(); b.box("cBlack", -W + 2, -W + 25, 26, 34, -343, -224); b.box("cBlack", -W + 2, -W + 25, 137, 145, -343, -224); b.box("cBlack", -W + 2, -W + 25, 34, 137, -343, -335); b.box("cBlack", -W + 2, -W + 25, 34, 137, -232, -224); b.cyl("fan", [-W + 5, 85.5, -283.5], [-W + 24, 85.5, -283.5], 19, 19, 24); b.ring("cBlack", [-W + 22, 85.5, -283.5], 55, 4, [1, 0, 0], 40, 6);
  for (let i = 0; i < 7; i++) { const g = new THREE.BoxGeometry(2, 34, 26); g.rotateY(0.6); g.translate(0, 34, 0); g.rotateX((i / 7) * Math.PI * 2); g.translate(-W + 14, 85.5, -283.5); b.add("fan", g); }
  for (let r = 0; r < 9; r++) for (let q = 0; q < 9; q++) { const y = 85.5 + (r - 4) * 11.5, z = -283.5 + (q - 4) * 11.5; if (Math.hypot(y - 85.5, z + 283.5) < 54) b.box("hole", -W - 0.4, -W + 0.4, y - 3.4, y + 3.4, z - 4, z + 4); } P("c-fan", b);
  /* ---- the four pipe connections at the rear ---- */
  for (const [k, [x, y]] of Object.entries(PORT)) { b = new Builder(); b.cyl("cPipe", [x, y, -CD], [x, y, -CD - 34], R + 1, R + 1, 30); b.cyl("cPipe", [x, y, -CD - 24], [x, y, -CD - 31], 25, 25, 34); clamp(b, x, y, -CD - 28, ...{ ss: [0, 25, -1, 1], sr: [0, 25, -1, 1], ps: [0.75, 25, 1, -1], pr: [0, 25, 1, -1] }[k]); P("c-port:" + k, b); }
  b = new Builder(); for (const [x, y] of Object.values(PORT)) { b.cyl("steel", [x, y, -CD - 31.2], [x, y, -CD - 38], 24.6, 24.6, 34); b.disc("cPipe", [x, y, -CD - 38.2], 17, [0, 0, -1], 30); } { const p = P("c-caps", b); p.optional2 = true; }
  /* ---- vents, drain, terminal strip, breaker ---- */
  b = new Builder();
  for (const [rx, y] of [[157, 20], [181, 20], [207, 20], [206, 149]]) { b.cyl("cPipe", [-rx, y, -CD], [-rx, y, -CD - 11], 7.2, 7.2, 6); b.cyl(y > 100 ? "brass" : "darker", [-rx, y, -CD - 11], [-rx, y, -CD - 25], 4.8, 4.4, 14); }
  b.cyl("cPipe", [-206, 149, -845], [-206, 149, -300], 3.2, 3.2, 10); b.cyl("cPipe", [-206, 149, -300], [-206, 158, -280], 3.2, 3.2, 10); b.cyl("cPipe", [-206, 158, -280], [-60, 158, -280], 3.2, 3.2, 10); b.cyl("cPipe", [-60, 158, -280], [-20, 145, -280], 3.2, 3.2, 10); P("c-vents", b);
  b = new Builder(); b.rbox("cBlack", 129, 188, 109, 125, -CD - 7, -CD, 1.5); b.box("dark", 131, 186, 111, 123, -CD - 8, -CD - 6); for (let i = 0; i < 12; i++) { b.box("hole", 133 + i * 4.4, 135.6 + i * 4.4, 113, 117, -CD - 8.6, -CD - 7.6); b.box("screw", 133 + i * 4.4, 135.6 + i * 4.4, 118.5, 121.5, -CD - 8.6, -CD - 7.6); } b.box("black", 132, 185, 104, 130, -CD + 2, -CD + 40); P("c-sk1", b);
  b = new Builder(); b.rbox("cBlack", 139, 178, 78, 97, -CD - 4, -CD, 1.5); b.rbox("dark", 146, 171, 81, 94, -CD - 10, -CD - 3, 2); b.box("white", 158, 159.4, 81.5, 93.5, -CD - 10.4, -CD - 9.6); P("c-breaker", b);
  /* ---- busbar clip of the DC version ---- */
  b = new Builder(); b.box("cBlack", -48, 46, 34, 76, -CD - 3, -CD); b.rbox("cPanel", -33, 33, 37, 75, -CD - 176, -CD - 2, 1.5); b.box("perfLt", -30, 30, 35, 37, -CD - 150, -CD - 3); for (const x of [-20, 20]) b.cyl("steel", [x, 56, -CD - 176], [x, 56, -CD - 181], 9, 9, 24); for (const x of [-9, 9]) { b.rbox("cPipe", x - 3.4, x + 3.4, 40, 72, -CD - 207, -CD - 174, 1); for (let i = 0; i < 6; i++) b.box("copper", x - 3.6 * Math.sign(x) - 0.7, x - 3.6 * Math.sign(x) + 0.7, 42 + i * 5, 45 + i * 5, -CD - 203, -CD - 184); } for (const [x, y] of [[-41, 66], [-41, 44], [41, 60]]) b.screw(x, y, -CD - 3, 3.4, [0, 0, -1]); for (const z of [-30, -120]) for (const s of [-1, 1]) b.screw(s * 33, 56, -CD + z, 3, [s, 0, 0]); P("c-clip", b);
  G.userData.home = new THREE.Vector3(0, 97, 457);
  return G;
}
