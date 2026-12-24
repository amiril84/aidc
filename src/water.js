/* The building's water system: hoses at the rack, documented fittings near the CDU, and the assumed route to the outside.
   World axes: the rack stands at x = 0 with its rear at z = -600. The route runs towards -x (to the right when seen from behind).
   Everything marked asm is not in the documents: it gets the pale yellow material and a dashed outline. */
import * as THREE from "three";
import { Builder, addPart, def, canvasTex } from "./engine.js";

export const ASM = []; // assumed materials: { mat, on, off }
export const outlines = []; // dashed outlines of assumed objects
export function defAsm(name, on, off, p = {}) {
  const d = def(name, { color: on, roughness: 0.62, metalness: 0.05, ...p });
  for (const m of [d.s, d.g]) ASM.push({ mat: m, on: new THREE.Color(on), off: new THREE.Color(off) });
}
export function dashedBox(parent, x0, x1, y0, y1, z0, z1, dash = 60) {
  const g = new THREE.EdgesGeometry(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0));
  const l = new THREE.LineSegments(g, new THREE.LineDashedMaterial({ color: 0x9a7b10, dashSize: dash, gapSize: dash * 0.7, toneMapped: false }));
  l.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); l.computeLineDistances(); l.userData.pick = false; parent.add(l); outlines.push(l); return l;
}
export function waterMaterials() {
  defAsm("asm", 0xf8f0cc, 0xdfe2e3); defAsm("asmDk", 0xe3d187, 0xa9b0b3); defAsm("asmWall", 0xfaf4dc, 0xe6e8e9, { roughness: 0.85 });
  def("fIns", { color: 0x5d666b, roughness: 0.8, metalness: 0 }); def("fMetal", { color: 0xc3c9cc, roughness: 0.35, metalness: 0.55 });
  def("fCool", { color: 0x2f7fd6, roughness: 0.5, metalness: 0 }); def("fWarm", { color: 0xd8433b, roughness: 0.5, metalness: 0 }); def("fHandle", { color: 0x2a5fa8, roughness: 0.45, metalness: 0.05 });
  def("fHose", { color: 0x26292b, roughness: 0.55, metalness: 0.02 }); def("fWood", { color: 0xc9a877, roughness: 0.8, metalness: 0 }); def("fFoam", { color: 0xeceef0, roughness: 0.95, metalness: 0 });
  def("fRope", { color: 0xe6b400, roughness: 0.6, metalness: 0 }); def("fEth", { color: 0x3b6fb5, roughness: 0.5, metalness: 0 });
  def("fJug", { color: 0xe8eef2, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.45, depthWrite: false }); def("fLiquid", { color: 0x3f8fe0, roughness: 0.3, metalness: 0 });
  def("tile", { map: canvasTex(128, 128, (c) => { c.fillStyle = "#dcdfe0"; c.fillRect(0, 0, 128, 128); c.strokeStyle = "#b4babd"; c.lineWidth = 2; c.strokeRect(0, 0, 128, 128); }, { repeat: true }), roughness: 0.8, metalness: 0 }, { tile: 600 });
}

/* centre lines, world coordinates */
export const ROUTE = {
  hoseS: [[76.5, 246, -431], [76.5, 246, -505], [68, 247, -580], [38, 252, -625], [-10, 262, -638], [-60, 274, -628], [-92, 280, -598], [-98, 281, -552]],
  hoseR: [[98, 281, -552], [95, 280, -604], [64, 273, -662], [4, 260, -692], [-66, 250, -684], [-128, 247, -630], [-151.5, 246, -550], [-151.5, 246, -431]],
  dropS: [[184.5, 131, -431], [184.5, 131, -540], [184.5, 129, -650], [184.5, 112, -722], [184.5, 62, -757], [184.5, 0, -760], [184.5, -60, -760]],
  dropR: [[-94.5, 131, -431], [-94.5, 131, -540], [-94.5, 129, -650], [-94.5, 112, -722], [-94.5, 62, -757], [-94.5, 0, -760], [-94.5, -60, -760]],
  mainS: [[184.5, -60, -760], [184.5, -150, -760], [184.5, -185, -775], [176, -190, -820], [140, -190, -862], [80, -190, -870], [-400, -190, -870], [-1300, -190, -870], [-2200, -190, -870], [-3000, -190, -870], [-3900, -190, -870], [-4700, -190, -870], [-5000, -190, -870]],
  mainR: [[-94.5, -60, -760], [-94.5, -290, -760], [-112, -330, -760], [-160, -340, -760], [-500, -340, -760], [-1300, -340, -760], [-2200, -340, -760], [-3000, -340, -760], [-3900, -340, -760], [-4700, -340, -760], [-5000, -340, -760]],
  coil: [[-5000, -340, -760], [-5200, -330, -760], [-5260, -100, -700], [-5260, 420, -600], [-5400, 520, -500], [-6300, 520, -500], [-6380, 440, -500], [-6300, 360, -500], [-5450, 360, -500], [-5380, 280, -500], [-5450, 200, -500], [-6300, 200, -500], [-6400, 120, -560], [-6380, -120, -760], [-6200, -190, -870], [-5000, -190, -870]],
  link: [[-1250, -190, -870], [-1250, -215, -850], [-1250, -315, -780], [-1250, -340, -760]],
};

export function buildRackHoses(root) {
  const G = new THREE.Group(); root.add(G); let b = new Builder(); const P = (id, bb) => { const p = addPart(id, bb, G); p.ext = "hose"; return p; };
  // the two bent pieces at the foot of the manifolds, as in chapters 1-8
  for (const s of [-1, 1]) { b.cyl("steel", [s * 186, 281, -519], [s * 160, 281, -519], 24, 24, 26); b.cyl("steel", [s * 160, 281, -519], [s * 146, 281, -519], 27, 27, 6); b.cyl("steel", [s * 146, 281, -519], [s * 110, 281, -519], 18, 18, 22); b.cyl("steel", [s * 98, 281, -505], [s * 98, 281, -552], 20, 20, 24); b.ring("steel", [s * 98, 281, -546], 27, 5.5, [0, 0, 1], 30, 8); }
  P("c-stub", b);
  for (const [id, k] of [["c-hose:s", "hoseS"], ["c-hose:r", "hoseR"]]) { b = new Builder(); b.tube("fHose", ROUTE[k], 19, { rad: 16, seg: 80 }); for (const e of [0, ROUTE[k].length - 1]) { const [x, y, z] = ROUTE[k][e]; b.cyl("steel", [x, y, z], [x, y, z - 34], 22.5, 22.5, 26); } P(id, b); }
  for (const [id, k] of [["c-hose:bs", "dropS"], ["c-hose:br", "dropR"]]) { b = new Builder(); b.tube("fIns", ROUTE[k], 25, { rad: 16, seg: 70 }); const [x, y, z] = ROUTE[k][0]; b.cyl("steel", [x, y, z], [x, y, z - 30], 22.5, 22.5, 26); b.ring(k === "dropS" ? "fCool" : "fWarm", [x, 100, -731], 25.5, 4, [0, -0.6, -0.8], 26, 8); P(id, b); }
  return G;
}

export function buildWater(root) {
  const G = new THREE.Group(); root.add(G); let b; const P = (id, bb) => { const p = addPart(id, bb, G, { shadow: !["f-walls", "f-slab", "f-floor", "f-source", "f-pumps"].includes(id) }); p.ext = "water"; return p; }, T = (bb, m, p, r, o = {}) => bb.tube(m, p, r, { rad: 16, ...o });
  // raised floor, cut open behind the rack
  b = new Builder(); b.box("tile", -2060, 780, -34, -1, -640, 900); for (let x = -1900; x <= 700; x += 600) for (const z of [-560, 40, 640]) { b.cyl("fMetal", [x, -420, z], [x, -34, z], 16, 16, 10); b.box("fMetal", x - 60, x + 60, -424, -414, z - 60, z + 60); } P("f-floor", b);
  b = new Builder(); b.box("asmWall", -6900, 780, -460, -424, -1100, 900); P("f-slab", b);
  // isolation valves (VC p16)
  b = new Builder(); for (const x of [184.5, -94.5]) { b.cyl("fMetal", [x, -58, -760], [x, -72, -760], 40, 40, 26); b.cyl("fMetal", [x, -72, -760], [x, -128, -760], 34, 34, 26); b.cyl("fMetal", [x, -128, -760], [x, -142, -760], 40, 40, 26); b.cyl("fMetal", [x, -100, -790], [x, -100, -822], 9, 9, 14); b.rbox("fHandle", x - 10, x + 10, -108, 12, -832, -822, 4); } P("f-iso", b);
  // supply and return, first part close to the CDU: insulated (VC p16)
  b = new Builder(); const cut = (p, x) => p.filter((q) => q[0] >= x);
  T(b, "fIns", [[184.5, -140, -760], ...ROUTE.mainS.slice(2, 6), [-420, -190, -870], [-520, -190, -870]], 42, { seg: 90 }); T(b, "fIns", [[-94.5, -140, -760], ...ROUTE.mainR.slice(1, 4), [-400, -340, -760], [-520, -340, -760]], 42, { seg: 80 });
  for (const [m, y, z] of [["fCool", -190, -870], ["fWarm", -340, -760]]) for (const x of [-80, -110]) b.ring(m, [x - 120, y, z], 43, 5, [1, 0, 0], 30, 8); P("f-pipes", b);
  // 500 micron filter in the supply (VC p20, p42)
  b = new Builder(); b.cyl("fMetal", [-520, -190, -870], [-536, -190, -870], 62, 62, 28); b.cyl("fMetal", [-536, -190, -870], [-784, -190, -870], 54, 54, 28); b.cyl("fMetal", [-784, -190, -870], [-800, -190, -870], 62, 62, 28); b.cyl("fMetal", [-620, -190, -880], [-730, -300, -925], 44, 44, 26); b.cyl("fMetal", [-724, -294, -922], [-738, -308, -929], 56, 56, 26); b.cyl("fCool", [-560, -190, -870], [-576, -190, -870], 55.5, 55.5, 28); P("f-filter", b);
  // valve that limits the flow, in the return (VC p24)
  b = new Builder(); b.cyl("fMetal", [-520, -340, -760], [-536, -340, -760], 60, 60, 28); b.cyl("fMetal", [-536, -340, -760], [-684, -340, -760], 48, 48, 28); b.cyl("fMetal", [-684, -340, -760], [-700, -340, -760], 60, 60, 28); b.cyl("fMetal", [-610, -340, -800], [-610, -340, -880], 14, 14, 14); b.ring("fWarm", [-610, -340, -884], 52, 7, [0, 0, 1], 36, 10); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; b.cyl("fWarm", [-610 - 50 * Math.cos(a), -340 - 50 * Math.sin(a), -884], [-610 + 50 * Math.cos(a), -340 + 50 * Math.sin(a), -884], 5, 5, 8); } P("f-limit", b);
  // bypass link pipe (VC p23)
  b = new Builder(); T(b, "fIns", ROUTE.link, 26, { seg: 24 }); b.cyl("fMetal", [-1250, -245, -829], [-1250, -285, -801], 36, 36, 24); b.rbox("fHandle", -1300, -1200, -272, -258, -866, -852, 4); P("f-link", b);
  // assumed: main pipes from here to the outside
  b = new Builder(); T(b, "asm", [[-800, -190, -870], [-1300, -190, -870], [-3000, -190, -870], [-5060, -190, -870]], 42, { seg: 60 }); T(b, "asm", [[-700, -340, -760], [-1300, -340, -760], [-3000, -340, -760], [-5060, -340, -760]], 42, { seg: 60 });
  for (const [m, y, z] of [["fCool", -190, -870], ["fWarm", -340, -760]]) for (const x of [-1000, -1700, -2500, -4000, -4560]) b.ring(m, [x, y, z], 43, 5, [1, 0, 0], 30, 8);
  for (const x of [-1500, -2700, -3950]) for (const [y, z] of [[-190, -870], [-340, -760]]) b.box("asmDk", x - 14, x + 14, -424, y - 38, z - 14, z + 14); P("f-main", b);
  // assumed: walls
  b = new Builder(); for (const x of [-2130, -4440]) { b.box("asmWall", x - 60, x + 60, -424, 1700, -700, 900); b.box("asmWall", x - 60, x + 60, -424, -400, -1100, -700); } b.box("asmWall", -4380, -2190, -424, 1700, 860, 900); P("f-walls", b);
  // air vent and automatic refill: function documented (VC p15, p23), place and shape assumed
  b = new Builder(); b.cyl("asmDk", [-2620, -340, -760], [-2620, 420, -760], 20, 20, 16); b.cyl("asm", [-2620, 420, -760], [-2620, 560, -760], 58, 58, 26); b.cyl("fMetal", [-2620, 560, -760], [-2620, 610, -760], 16, 12, 12); P("f-vent", b);
  b = new Builder(); b.cyl("asm", [-2950, -340, -420], [-2950, 480, -420], 190, 190, 36); b.cyl("asm", [-2950, 480, -420], [-2950, 540, -420], 190, 110, 36); T(b, "asmDk", [[-2950, -300, -600], [-2950, -320, -680], [-2950, -340, -740]], 18, { seg: 16 }); P("f-refill", b);
  // assumed: building pumps
  b = new Builder(); for (const z of [-870, -560]) { b.cyl("asmDk", [-3420, -190, z], [-3420, -190, z - 1], 90, 90, 30); b.rbox("asm", -3540, -3300, -285, -95, z - 95, z + 95, 24); b.cyl("asm", [-3420, -95, z], [-3420, 190, z], 82, 82, 30); for (let i = 0; i < 7; i++) b.cyl("asmDk", [-3420, -60 + i * 34, z], [-3420, -48 + i * 34, z], 88, 88, 30); b.cyl("asmDk", [-3420, 190, z], [-3420, 214, z], 88, 74, 30); b.box("asmDk", -3560, -3280, -424, -285, z - 70, z + 70); }
  T(b, "asm", [[-3140, -190, -870], [-3150, -190, -760], [-3170, -190, -600], [-3230, -190, -560], [-3320, -190, -560]], 34, { seg: 30 }); T(b, "asm", [[-3520, -190, -560], [-3610, -190, -560], [-3670, -190, -600], [-3690, -190, -760], [-3700, -190, -870]], 34, { seg: 30 }); P("f-pumps", b);
  // assumed: the unit outside that gives the heat to the air
  b = new Builder(); b.box("asm", -6640, -5060, -300, -240, -980, 300); for (const [x, z] of [[-6600, -940], [-5100, -940], [-6600, 260], [-5100, 260]]) b.box("asmDk", x - 40, x + 40, -424, 760, z - 40, z + 40); b.box("asm", -6640, -5060, 700, 780, -980, 300); b.box("asm", -6640, -5060, 60, 700, 220, 260);
  for (const x of [-6240, -5460]) for (const z of [-650, -30]) { b.cyl("asmDk", [x, 780, z], [x, 880, z], 270, 270, 36, true); b.cyl("asmDk", [x, 800, z], [x, 830, z], 40, 40, 18); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, g = new THREE.BoxGeometry(210, 6, 70); g.rotateX(0.4); g.translate(140, 0, 0); g.rotateY(a); g.translate(x, 820, z); b.add("asmDk", g); } }
  T(b, "fMetal", ROUTE.coil, 24, { seg: 200 }); P("f-source", b);
  dashedBox(G, -4380, -2190, -424, 1000, -1050, 850); dashedBox(G, -6700, -5000, -424, 950, -1050, 340); dashedBox(G, -2060, -860, -420, -110, -960, -690, 40);
  return G;
}

/* things used only during installation and commissioning */
export function buildKit(root) {
  const G = new THREE.Group(); root.add(G); let b; const P = (id, bb) => { const p = addPart(id, bb, G); p.ext = "kit"; return p; };
  // crate (VC p13 Fig 5.1; outside 666 x 441 x 1096 mm, VC p11). Local axes = CDU axes
  b = new Builder(); for (const x of [-300, -100, 100, 300]) b.box("fWood", x - 45, x + 45, -118, -98, -980, 110); for (const x of [-290, 0, 290]) for (const z of [-930, -435, 60]) b.box("fWood", x - 45, x + 45, -198, -118, z - 45, z + 45); for (const x of [-290, 0, 290]) b.box("fWood", x - 45, x + 45, -214, -198, -980, 110); P("k-pallet", b);
  b = new Builder(); b.rbox("fFoam", -315, 315, -98, -2, -965, 95, 6); b.box("fFoam", -315, -235, -4, 60, -965, 95); b.box("fFoam", 255, 315, -4, 60, -965, 95); P("k-foamb", b);
  b = new Builder(); b.rbox("fFoam", -315, 315, 180, 232, -965, 95, 6); b.box("fFoam", -315, -262, 60, 184, -965, 95); b.box("fFoam", 262, 315, 60, 184, -965, 95); P("k-foamt", b);
  b = new Builder(); b.rbox("fWood", -333, 333, -98, 243, -983, 113, 3); for (const x of [-250, 250]) b.box("fWood", x - 40, x + 40, -100, 246, -987, 117); for (const z of [-800, -70]) b.box("fWood", -337, 337, -100, 246, z - 40, z + 40); P("k-box", b);
  // clear space in front of the rack: 900 mm (VC p14)
  b = new Builder(); b.box("fCool", -340, 340, -96, -92, 150, 158); b.box("fCool", -340, 340, -96, -92, 1050, 1058); for (const s of [-1, 1]) b.box("fCool", s * 340, s * 332, -96, -92, 150, 1058); b.cyl("fCool", [0, -92, 190], [0, -92, 1020], 5, 5, 8); b.cyl("fCool", [0, -92, 190], [0, -92, 160], 18, 1, 14); b.cyl("fCool", [0, -92, 1020], [0, -92, 1050], 18, 1, 14); P("k-clear", b);
  // leak rope under the CDU (VC p45), network cable, room sensor
  b = new Builder(); b.tube("fRope", [[160, 100, -862], [190, 60, -880], [205, 0, -885], [206, -6, -870], [206, -6, -400], [206, -6, -30], [190, -6, -12], [0, -6, -10], [-190, -6, -12], [-206, -6, -30], [-206, -6, -400], [-206, -6, -850], [-190, -6, -872], [0, -6, -875], [150, -6, -875]], 3.4, { rad: 8, seg: 200 }); P("k-rope", b);
  b = new Builder(); b.rbox("fEth", 178, 190, 72, 81, 6, 30, 2); b.tube("fEth", [[184, 76, 26], [184, 72, 60], [200, 60, 90], [250, 60, 100], [300, 90, 70], [318, 200, 30], [318, 420, 20]], 3.2, { rad: 8, seg: 60 }); P("k-eth", b);
  b = new Builder(); b.rbox("white", 250, 300, 250, 330, -905, -885, 4); b.tube("cable", [[150, 118, -862], [150, 120, -900], [190, 170, -915], [260, 230, -905], [275, 252, -898]], 2.4, { rad: 6, seg: 40 }); P("k-room", b);
  // outside tank with fill hose, drain hose with the blue tool valve (VC p27 Fig 6.3)
  b = new Builder(); b.rbox("fJug", -330, -190, -90, 110, 150, 300, 14); P("k-jug", b); b = new Builder(); b.rbox("fLiquid", -324, -196, -84, 60, 156, 294, 12); P("k-juice", b);
  b = new Builder(); b.tube("white", [[-194, 20, 22], [-194, 18, 60], [-200, 40, 110], [-230, 110, 160], [-258, 130, 200], [-262, 100, 220], [-262, -60, 224]], 4.5, { rad: 10, seg: 60 }); P("k-hose", b);
  b = new Builder(); b.tube("white", [[-194, 20, 22], [-194, 18, 60], [-198, 40, 110], [-215, 200, 165], [-245, 420, 205], [-260, 448, 222], [-262, 400, 224], [-262, 262, 224]], 4.5, { rad: 10, seg: 70 }); P("k-hoseup", b);
  b = new Builder(); b.cyl("brass", [-206, 149, -874], [-206, 149, -900], 6, 6, 14); b.rbox("fHandle", -216, -196, 128, 146, -912, -896, 4); b.cyl("brass", [-206, 128, -904], [-206, 112, -904], 5, 5, 12); b.tube("cRed", [[-206, 114, -904], [-206, 40, -906], [-214, -20, -912], [-240, -60, -930], [-260, -70, -960]], 6, { rad: 10, seg: 50 }); P("k-drain", b);
  b = new Builder(); b.rbox("fJug", -330, -210, -96, 10, -1050, -930, 10); P("k-bucket", b);
  return G;
}
