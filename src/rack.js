import * as THREE from "three";
import { Builder, addPart, InstSet } from "./engine.js";

var RU = 44.45,
  Y0 = 96,
  ZF = 365,
  ruY = (n) => Y0 + (n - 1) * RU,
  W2 = 375,
  H = 2294,
  D2 = 600,
  U = 43.6,
  SRV_LEN = 771,
  SRV_Z = ZF - SRV_LEN,
  LAYOUTS = {
    rec: { ps: { 8: 43, 7: 42, 6: 41, 5: 40, 4: 9, 3: 8, 2: 7, 1: 6 }, filler: [48, 5] },
    cost: { ps: { 6: 42, 5: 41, 4: 40, 3: 9, 2: 8, 1: 7 }, filler: [48, 43, 6, 5] },
  },
  srvRU = (n) => (n >= 9 ? n + 19 : n + 10),
  nvlRU = (n) => n + 18,
  curves = {},
  BARS = [
    [1737, "A"],
    [1590, "B"],
    [1443, "C"],
    [1296, "B"],
    [1199, "A"],
    [1101, "C"],
    [1003, "B"],
    [856, "A"],
    [710, "B"],
    [563, "C"],
  ],
  SCR = { A: [-203, -174, -99, 0, 42, 117, 203], B: [-203, 0, 203], C: [-203, -115, -41, 0, 100, 175, 203] };
function buildRack(root) {
  let G = new THREE.Group();
  root.add(G);
  let sets = {},
    P = (id, b2, o) => addPart(id, b2, G, o),
    S3 = [-1, 1],
    b;
  b = new Builder();
  for (let s of S3) {
    for (let z of [1, -1]) {
      b.rbox("paint", s * 347, s * W2, 48, H, z * (D2 - 40), z * D2, 2);
      for (let y of [168, 330, 640, 1e3, 1160, 1190, 1520, 1840, 2040, 2150, 2230])
        b.cyl("paint2", [s * 361, y, z * D2], [s * 361, y, z * (D2 + 2.5)], 5, 5, 6);
    }
    (b.box("paint2", s * 347, s * 343, 97, 2247, 560, 600), b.box("paint", s * 269, s * 299, 97, 2247, 366, 370));
    for (let [a, c] of [
      [140, 172],
      [318, 348],
      [553, 581],
      [787, 817],
      [1020, 1050],
      [1255, 1283],
      [1489, 1517],
      [1663, 1692],
    ]) {
      let y0 = (1858 - c) * 1.265,
        y1 = (1858 - a) * 1.265;
      b.box("paint", s * 299, s * 350, y0, y1, 366, 370);
      for (let [dx, dy] of [
        [312, 0.3],
        [330, 0.3],
        [321, 0.7],
        [312, 0.8],
      ])
        b.disc("hole", [s * dx, y0 + (y1 - y0) * dy, 370.4], 2.2);
    }
    (b.box("paint", s * 299, s * 304, 97, 2247, 340, 370), b.box("open", s * 344, s * 349, 97, 2247, 340, 560));
    for (let y = 150; y < 2230; y += 59) b.disc("hole", [s * 281, y, 370.4], 2.4);
    for (let y = 175; y < 2230; y += 296) for (let d of [0, 46]) b.screw(s * 290, y + d, 370, 5);
    (b.box("dark", s * 236, s * 269, 97, 2243, 340, 352), b.box("rail", s * 222, s * 240, 97, 2243, 344, 353));
    for (let y = 210; y < 2200; y += 196) b.disc("paint", [s * 257, y, 352.4], 2.4);
    (b.box("paintIn", s * 299, s * 347, 97, 2243, -470, -466),
      b.box("paintIn", s * 344, s * 347, 97, 2243, -560, -466),
      b.box("paint", s * 269, s * 299, 97, 2243, -580, -574),
      b.box("paint2", s * 269, s * 273, 97, 2243, -574, -470),
      b.box("paint2", s * 296, s * 299, 97, 2243, -574, -470));
    for (let y = 150; y < 2230; y += 48) b.disc("hole", [s * 284, y, -580.5], 1.9, [0, 0, -1]);
    for (let y of [2165, 2115, 1765, 1717, 1330, 1282, 760, 712, 210]) b.screw(s * 284, y, -580, 6, [0, 0, -1]);
    (b.box("railIn", s * 225, s * 269, 97, 2243, -440, -432),
      b.box("rail", s * 222, s * 230, 97, 2243, -446, -436),
      b.polyXY(
        "paint",
        [
          [s * 347, 2243],
          [s * 300, 2243],
          [s * 288, 2228],
          [s * 300, 2214],
          [s * 347, 2214],
        ],
        584,
        600,
      ),
      b.polyXY(
        "paint",
        [
          [s * 347, 97],
          [s * 300, 97],
          [s * 288, 108],
          [s * 300, 124],
          [s * 347, 124],
        ],
        584,
        600,
      ),
      b.box("paint2", s * 348, s * 374, 2080, 2230, 600, 602),
      b.box("paint2", s * 348, s * 374, 97, 225, 600, 602));
    for (let y of [2212, 2160, 195, 145]) b.screw(s * 361, y, 602, 6);
    (b.cyl("black", [s * 330, 97, 540], [s * 330, 150, 540], 6), b.cyl("black", [s * 330, 97, -540], [s * 330, 150, -540], 6));
  }
  (b.rbox("paint", -347, 347, 2246, 2292, 566, 600, 2),
    b.box("dark", -270, 270, 2222, 2246, 340, 566),
    b.box("gap", -266, 266, 2232, 2244, -430, 340),
    b.box("paint2", -347, 347, 2240, 2246, 380, 600),
    b.box("paint", -W2, W2, H - 7, H, -D2, D2),
    b.rbox("paint", -347, 347, 2243, 2292, -600, -570, 2),
    b.box("paint", -286, 286, 2246, 2290, -602, -600));
  for (let x of [-248, -30, 30, 248]) b.screw(x, 2267, -602, 6, [0, 0, -1]);
  (b.rbox("paint", -W2, W2, 49, 95, 566, 600, 2), b.rbox("paint", -W2, W2, 49, 95, -600, -566, 2));
  for (let x of [-100, 100]) b.cyl("darker", [x, 74, 600], [x, 74, 602], 8, 8, 6);
  for (let x of [-260, 0, 260]) b.cyl("darker", [x, 74, -600], [x, 74, -604], 10, 10, 18).cyl("steel", [x, 74, -604], [x, 74, -605.5], 6, 6, 14);
  b.box("paintIn", -W2, W2, 88, 95, -566, 566);
  for (let s of S3) (b.box("paint", s * 345, s * W2, 2243, H - 6, -566, 566), b.box("paint", s * 345, s * W2, 49, 97, -566, 566));
  for (let [x, z, w, d] of [
    [-230, 480, 150, 110],
    [230, 480, 150, 110],
    [-230, -480, 150, 110],
    [230, -480, 150, 110],
  ])
    b.box("paint2", x - w / 2, x + w / 2, H, H + 1.5, z - d / 2, z + d / 2);
  for (let s of S3) b.rbox("black", s * 110, s * 235, H + 1, H + 4, -515, -425, 1);
  for (let n of [10, 38]) {
    let y = ruY(n);
    (b.box("paint2", -268, 268, y + 4, y + 40, 325, 340), b.box("paint", -268, 268, y + 2, y + 42, -432, -424));
    for (let s of S3) (b.box("paint2", s * 225, s * 269, y - 2, y + 44, -452, -440), b.disc("hole", [s * 252, y + 24, -452.6], 6, [0, 0, -1], 14));
    for (let x = -210; x <= 210; x += 30) b.disc("hole", [x, y + 12 + (Math.abs(x) % 4) * 6, -432.6], 2.2, [0, 0, -1]);
  }
  for (let s of S3) {
    (b.box("darker", s * 285, s * 345, 42, 49, 455, 515),
      b.polyXY(
        "caster",
        [
          [s * 292, 44],
          [s * 340, 44],
          [s * 330, 22],
          [s * 302, 22],
        ],
        470,
        500,
      ),
      b.cyl("caster", [s * 316, 29, 472], [s * 316, 29, 498], 29, 29, 26),
      b.cyl("steel", [s * 316, 29, 498], [s * 316, 29, 500], 14, 14, 18),
      b.cyl("blue", [s * 340, 34, 520], [s * 340, 42, 520], 7),
      b.box("darker", s * 250, s * 335, 42, 49, -560, -490));
    for (let x of [262, 288]) b.cyl("caster", [s * x, 29, -525], [s * (x + 23), 29, -525], 29, 29, 26);
    b.cyl("steel", [s * 340, 36, -530], [s * 340, 49, -530], 5).cyl("blue", [s * 340, 30, -530], [s * 340, 37, -530], 7);
  }
  (P("frame", b), (b = new Builder()));
  let uz = (z) => (988 - (600 - z) / 1.29 - 125) / 672,
    zs = [
      [-513, -286],
      [-286, 174],
      [174, 354],
    ];
  for (let s of S3) {
    b = new Builder(); // one part per side, so that each panel can leave on its own
    for (let [z0, z1] of zs) {
      let u0 = uz(z0),
        u1 = uz(z1);
      (s > 0 && z0 !== -286 && ([u0, u1] = [u1, u0]),
        b.side("f_side", z0, z1, 97, 2243, s * 374, s, [u0, 0, u1, 1]),
        b.side("open", z0, z1, 97, 2243, s * 372, -s));
    }
    (b.side("slots", 354, 520, 97, 2243, s * 373, s, [0, 0, 1, 48]),
      b.side("slots", 354, 520, 97, 2243, s * 372.5, -s, [0, 0, 1, 48]),
      b.box("paint", s * 371, s * 374, 97, 2243, 520, 562),
      b.box("paint", s * 371, s * 374, 97, 2243, -562, -513));
    (b.box("dark", s * 266, s * 269, 97, 2243, -440, 340), b.box("open", s * 299, s * 345, 97, 2243, 60, 64));
    P(s < 0 ? "side:l" : "side:r", b);
  }
  ((b = new Builder()),
    b.box("sheetIn", -219, 219, 0, U, -SRV_LEN, 0),
    b.face("f_srvF", -219, 219, 0.2, U - 0.2, 1),
    b.face("f_srvR", -219, 219, 0, U, -SRV_LEN - 0.6, "-z"));
  for (let s of S3) {
    (b.rbox("tan", s * 224, s * 241, 1.5, U - 1.5, 14, 58, 2),
      b.rbox("tan", s * 219, s * 226, 6, U - 6, 10, 40, 2),
      b.box("tan", s * 219, s * 222, 4, U - 4, -58, 16),
      b.rbox("tan", s * 206, s * 221, 3, U - 3, 6, 30, 2),
      b.polyXZ("tanLt", lever(s), 1.5, 4.5),
      b.cyl("steel", [s * 203, 26, -SRV_LEN - 75], [s * 203, 26, -SRV_LEN], 7, 11));
    for (let x of [70, 144]) b.box("black", s * (x - 31), s * (x + 31), 6, 22, -SRV_LEN - 5, -SRV_LEN);
  }
  b.box("sheet", -18, 18, 3, 41, -SRV_LEN - 42, -SRV_LEN);
  for (let s of S3) b.box("black", s * 4, s * 9, 8, 37, -SRV_LEN - 73, -SRV_LEN - 42);
  let srvItems = [];
  for (let n = 18; n >= 1; n--) srvItems.push({ id: "server:" + n, n, pos: new THREE.Vector3(0, ruY(srvRU(n)) + 0.4, ZF) });
  ((sets.server = new InstSet("server", b, srvItems, G)),
    (b = new Builder()),
    b.box("sheetIn", -219, 219, 0, U, -660, -20),
    b.box("gap", -221, 221, -0.4, U + 0.4, -20, -3),
    b.rbox("paint", -219, 219, 1.4, U - 1, -4, 1, 1.6),
    b.box("paint2", -219, 219, 1.6, 7, 0, 1.3));
  for (let s of S3) b.cyl("steel", [s * 203, 26, -SRV_LEN - 75], [s * 203, 26, -660], 7, 9);
  b.box("sheet", -18, 18, 3, 41, -SRV_LEN - 42, -660);
  for (let s of S3) for (let x of [70, 144]) b.box("black", s * (x - 31), s * (x + 31), 6, 22, -SRV_LEN - 5, -660);
  let nvlItems = [];
  for (let n = 9; n >= 1; n--) nvlItems.push({ id: "nvl:" + n, n, pos: new THREE.Vector3(0, ruY(nvlRU(n)) + 0.4, ZF) });
  ((sets.nvl = new InstSet("nvl", b, nvlItems, G)),
    (b = new Builder()),
    b.box("sheetIn", -224, 224, 0, U, -726.5, 0),
    b.face("f_psF", -224, 224, 0, U, 0.8),
    b.face("f_psR", -224, 224, 0, U, -727.2, "-z"));
  let px2 = (p) => -224 + ((p - 71) * 448) / 1408;
  for (let h of [175, 403, 627, 855, 1077, 1305]) {
    let x = px2(h);
    b.tube(
      "orange",
      [
        [x, 4, 1],
        [x, 5, 20],
        [x, 9, 26],
        [x, 21.8, 27],
        [x, 34.6, 26],
        [x, 38.6, 20],
        [x, 39.6, 1],
      ],
      3.6,
      { rad: 8, seg: 18, caps: !1 },
    );
  }
  for (let h of [329, 557, 782, 1010, 1232, 1461]) {
    let x = px2(h);
    b.rbox("orange", x - 2.4, x + 2.4, 11, 29, 0, 9, 1.8);
  }
  b.rbox("blue", px2(77), px2(125), 34, 41, 0, 12, 1.5);
  for (let s of S3)
    (b.polyXY(
      "paint",
      [
        [s * 224, 5],
        [s * 224, 38],
        [s * 236, 31],
        [s * 246, 30],
        [s * 248, 27],
        [s * 248, 16],
        [s * 246, 13],
        [s * 236, 12],
      ],
      -2,
      0,
    ),
      b.screw(s * 238, 21.5, 0, 5));
  (b.box("sheet", -45, 43, 0.5, U + 0.5, -787, -726),
    b.face("f_psR", -45, 43, 0.5, U + 0.5, -787.4, "-z", [585 / 1463, 0, 875 / 1463, 1]),
    b.box("black", -14, -5, 2, 42, -839.5, -787),
    b.box("black", 5, 14, 2, 42, -839.5, -787));
  let psItems = [43, 42, 41, 40, 9, 8, 7, 6].map((ru) => ({ id: "ps:" + ru, ru, pos: new THREE.Vector3(0, ruY(ru) + 0.4, ZF) }));
  ((sets.ps = new InstSet("ps", b, psItems, G)),
    (b = new Builder()),
    b.box("sheetIn", -214, 214, 0, 43.9, -432, 0),
    b.face("f_sn", -214, 214, 0.6, 43.4, 0.8),
    b.face("f_snR", -214, 214, 0, 43.9, -432.6, "-z"));
  for (let s of S3) (b.box("paint", s * 214, s * 243, 6, 38, -2, 0), b.cyl("steel", [s * 230, 22, 0], [s * 230, 22, 12], 7));
  ((sets.sn = new InstSet(
    "sn",
    b,
    [2, 1].map((n) => ({ id: "sn:" + n, n, pos: new THREE.Vector3(0, ruY(45 + n) + 0.2, ZF) })),
    G,
  )),
    (b = new Builder()),
    b.box("black", -216, 216, 0, 44, -229, 0),
    b.face("f_pduF", -216, 216, 0, 44, 0.8),
    b.face("f_pduR", -216, 216, 0, 44, -229.6, "-z"));
  for (let s of S3) (b.box("paint", s * 216, s * 243, 4, 40, -2, 1), b.cyl("steel", [s * 232, 22, 0], [s * 232, 22, 12], 7));
  ((sets.rpdu = new InstSet(
    "rpdu",
    b,
    [2, 1].map((n) => ({ id: "rpdu:" + n, n, pos: new THREE.Vector3(0, ruY(43 + n) + 0.1, ZF) })),
    G,
  )),
    (b = new Builder()),
    b.rbox("paint", -219, 219, 0.8, U, -4, 1, 1.4),
    b.box("paint2", -219, 219, 0.8, 10, 0.6, 1.5));
  for (let s of S3) b.box("paint2", s * 200, s * 222, 4, 40, -22, -3);
  sets.filler = new InstSet(
    "filler",
    b,
    [48, 43, 6, 5].map((n) => ({
      id: "filler:" + n,
      n,
      visible: LAYOUTS.rec.filler.includes(n),
      pos: new THREE.Vector3(0, ruY(n) + 0.4, ZF),
    })),
    G,
  );
  let y39 = ruY(39);
  ((b = new Builder()), b.box("sheetIn", -219, 219, y39 + 1, y39 + 43, ZF - 250, ZF), b.face("f_irc", -241, 241, y39 + 0.6, y39 + 43.6, ZF + 1));
  for (let s of S3)
    (b.box("paint", s * 219, s * 241, y39 + 1, y39 + 43, ZF - 2, ZF + 0.6), b.cyl("steel", [s * 225, y39 + 21, ZF], [s * 225, y39 + 21, ZF + 13], 6.5));
  (P("irc", b), (b = new Builder()), b.box("darker", -205, 205, y39 + 4, y39 + 38, -395, -190));
  for (let x of [-150, -110, -40, -10, 60, 95]) b.cyl("black", [x, y39 + 20, -395], [x, y39 + 20, -418], 9, 11);
  (b.box("perfDk", 150, 200, y39 + 6, y39 + 36, -397, -395),
    b.box("black", -14, -5, y39 + 4, y39 + 40, -470, -395),
    b.box("black", 5, 14, y39 + 4, y39 + 40, -470, -395),
    b.box("gap", -205, 205, y39 + 2, y39 + 5, -190, ZF - 250),
    P("satellite", b),
    (curves.ircPower = [
      [0, y39 + 20, -450],
      [0, y39 + 20, -390],
      [60, y39 + 20, -190],
      [120, y39 + 16, 60],
      [140, y39 + 20, 160],
    ]));
  for (let [id, n, tx] of [
    ["trim:38", 38, "f_trimT"],
    ["trim:10", 10, "f_trimB"],
  ]) {
    let y = ruY(n);
    b = new Builder();
    let up = n === 38;
    (b.box("paint", -219, 219, y + 1, y + 43, ZF - 8, ZF + 60), b.face(tx, -250, 250, y - 1, y + 45, ZF + 66.5));
    for (let s of S3) b.box("paint2", s * 219, s * 250, up ? y + 20 : y - 1, up ? y + 45 : y + 24, ZF + 14, ZF + 66);
    (b.box("paint", -250, 250, y - 1, y + 45, ZF + 60, ZF + 66), P(id, b));
  }
  b = new Builder();
  for (let s of S3) {
    b.box("cream", s * 223, s * 246, ruY(11) - 6, ruY(38) + 2, 353, 364);
    for (let n = 11; n <= 37; n++) {
      let y = ruY(n);
      (b.rbox("cream", s * 240, s * 253, y + 14, y + 33, 353, 376, 2.5),
        b.box("creamDk", s * 223, s * 236, y - 3, y + 3, 364, 367),
        b.cyl("hole", [s * 232, y + 24, 364], [s * 232, y + 24, 366], 4.5, 4.5, 10),
        b.cyl("screw", [s * 247, y + 3, 364], [s * 247, y + 3, 366], 3, 3, 8));
    }
  }
  (P("eject", b), (b = new Builder()));
  for (let s of S3) {
    for (let n = 11; n <= 37; n++) {
      let y = ruY(n);
      b.box("darker", s * 221, s * 226, y + 3, y + 26, -430, 345);
    }
    for (let n of [6, 7, 8, 9, 40, 41, 42, 43, 44, 45, 46, 47]) b.box("dark", s * 226, s * 230, ruY(n) + 2, ruY(n) + 30, -430, 340);
    b.box("dark", s * 222, s * 226, 100, 262, -430, 340);
  }
  (P("rails", b, { shadow: !1 }), (b = new Builder()), b.box("dark", -17, 17, 98, 2243, -505, -497));
  for (let x of [-17, -3.5, 10]) b.box("black", x, x + 7, 98, 2243, -497, -455);
  for (let x of [-9.8, 3.6]) b.box("gold", x, x + 6.2, 98, 2243, -497, -462);
  b.box("paint2", -40, 40, 95, 99, -530, -440);
  for (let s of S3) (b.box("paint", s * 14, s * 30, 2236, 2262, -520, -480), b.cyl("steel", [s * 18, 2246, -520], [s * 18, 2246, -526], 6));
  (b.box("perfDk", -17, 17, 98, 116, -506.5, -505), P("busbar", b), (b = new Builder()));
  let yb2 = ruY(10) + 6,
    yt = ruY(38) + 36;
  (b.box("sheet", -31, -27, yb2 + 40, yt - 40, -553, -414),
    b.box("sheet", 27, 31, yb2 + 40, yt - 40, -553, -414),
    b.box("perfLt", -31, 31, yb2 + 40, yt - 40, -555, -551));
  for (let [a, c] of [
    [yt - 46, yt],
    [yb2, yb2 + 46],
  ]) {
    b.box("paint", -31, 31, a, c, -556, -508);
    for (let s of S3) (b.box("paint", s * 31, s * 52, a + 12, a + 30, -530, -500), b.cyl("steel", [s * 42, a + 21, -530], [s * 42, a + 21, -537], 5));
  }
  P("shroud", b);
  let cx = [-145, -70, 70, 145],
    yb22 = 548,
    yt2 = 1752;
  (cx.forEach((x, i) => {
    b = new Builder();
    let w = 34;
    (b.box("cart", x - w, x + w, yb22, yt2, -548, -414), b.box("perf", x - w + 3, x + w - 3, yb22 + 6, yt2 - 6, -550.5, -548));
    for (let s of S3) b.box("sheet", x + s * w, x + s * (w - 3), yb22, yt2, -552, -546);
    for (let n = 11; n <= 37; n++) {
      let y = ruY(n);
      (b.box("black", x - 28, x + 28, y + 5, y + 24, -414, -SRV_LEN + ZF - 6),
        b.box("goldPcb", x - 24, x + 24, y + 13, y + 15, -SRV_LEN + ZF - 6.4, -SRV_LEN + ZF - 6));
    }
    (b.tube(
      "rubber",
      [
        [x, 1570, -550],
        [x, 1569, -566],
        [x, 1560, -573],
        [x, 1515, -574],
        [x, 1470, -573],
        [x, 1461, -566],
        [x, 1460, -550],
      ],
      4.5,
      { rad: 8, seg: 24 },
    ),
      b.tube(
        "rubber",
        [
          [x + 22, 810, -550],
          [x + 21, 808, -566],
          [x + 17, 803, -573],
          [x, 785, -574],
          [x - 17, 766, -573],
          [x - 21, 761, -566],
          [x - 22, 760, -550],
        ],
        4.5,
        { rad: 8, seg: 24 },
      ),
      P("cart:" + (i + 1), b));
  }),
    (b = new Builder()));
  for (let s of S3) {
    b.box("paint", s * 217, s * 229, 545, 1757, -566, -553);
    for (let y of [1520, 800]) b.box("paint", s * 209, s * 222, y - 30, y + 26, -567, -556);
  }
  for (let [y, t] of BARS) {
    b.rbox("paint", -222, 222, y - 14, y + 14, -569, -558, 1.5);
    for (let xr of SCR[t])
      (b.cyl("blue", [-xr, y, -569], [-xr, y, -575], 9.5, 9.5, 18),
        b.cyl("steel", [-xr, y, -575], [-xr, y, -577], 6, 5, 14),
        b.disc("hole", [-xr, y, -577.3], 2.4, [0, 0, -1], 6));
  }
  P("bracket", b);
  for (let [id, s] of [
    ["manifold:supply", -1],
    ["manifold:return", 1],
  ]) {
    b = new Builder();
    let x = s * 202;
    b.rbox("cream", x - 16.5, x + 16.5, 112, 2200, -548, -490, 3);
    for (let n = 2; n <= 45; n++) {
      let y = ruY(n) + 26;
      (b.cyl("black", [x, y, -490], [x, y, -452], 13, 12.5, 16),
        b.ring("rubber", [x, y, -453], 11, 2.4, [0, 0, 1], 16, 6),
        b.cyl("paintIn", [x, y, -456], [x, y, -451.5], 6.5, 6.5, 12));
    }
    for (let y of [1717, 1660, 1540, 1410, 1330, 1240, 1050, 960, 880, 740, 640])
      b.cyl("screw", [x, y + (s > 0 ? 0 : 22), -548], [x, y + (s > 0 ? 0 : 22), -551], 8, 8, 16).disc(
        "hole",
        [x, y + (s > 0 ? 0 : 22), -551.4],
        4,
        [0, 0, -1],
        10,
      );
    for (let y of [2078, 1988, 184])
      (b.cyl("steel", [x - s * 16, y, -519], [x - s * 40, y, -519], 26, 26, 28), b.cyl("steel", [x - s * 40, y, -519], [x - s * 41, y, -519], 23, 23, 28));
    (b.cyl("hole", [x, 104, -548], [x, 112, -548], 0.1),
      b.cyl("steel", [x, 104, -549], [x, 104, -560], 11, 11, 6),
      b.cyl("steel", [x, 104, -560], [x, 104, -568], 7),
      b.box("darker", x - 17, x + 17, 96, 114, -548, -492),
      b.box("paint", x - 24, x + 24, 2125, 2243, -556, -551),
      b.box("paint2", x - s * 24, x - s * 76, 2120, 2243, -540, -500),
      b.box("paint", x - s * 27, x - s * 62, 2128, 2172, -546, -540),
      b.screw(x, 2150, -556, 8, [0, 0, -1]),
      b.screw(x - s * 48, 2148, -546, 6, [0, 0, -1]));
    for (let q of S3) b.box("steel", x + q * 17, x + q * 38, 96, 104, -560, -500);
    P(id, b);
  }
  b = new Builder();
  let hz = -519;
  for (let s of S3) {
    let x = s * 186;
    (b.cyl("steel", [x, 281, hz], [s * 160, 281, hz], 24, 24, 26),
      b.cyl("steel", [s * 160, 281, hz], [s * 146, 281, hz], 27, 27, 6),
      b.cyl("steel", [s * 146, 281, hz], [s * 110, 281, hz], 18, 18, 22),
      clamp2(b, s * 98, 281, -546, 27),
      b.cyl("steel", [s * 98, 281, hz + 14], [s * 98, 281, -546], 20, 20, 24));
  }
  let ret = [
      [98, 281, -552],
      [94, 279, -590],
      [72, 270, -622],
      [30, 251, -650],
      [-20, 232, -655],
      [-66, 216, -640],
      [-98, 208, -606],
      [-108, 206, -560],
    ],
    sup = [
      [-78, 150, -552],
      [-74, 148, -585],
      [-50, 144, -606],
      [-10, 142, -616],
      [28, 148, -618],
      [46, 170, -616],
      [34, 196, -612],
      [6, 218, -607],
      [-34, 242, -604],
      [-72, 266, -596],
      [-94, 279, -580],
      [-98, 281, -552],
    ];
  (b.tube("rubber", ret, 17, { rad: 16, seg: 70 }),
    b.tube("rubber", sup, 17, { rad: 16, seg: 100 }),
    clamp2(b, -108, 206, -548, 24, "dark"),
    clamp2(b, -78, 150, -548, 24, "dark"),
    (curves.hoseSupply = sup),
    (curves.hoseReturn = ret),
    P("hoses", b),
    (b = new Builder()));
  let c0 = ruY(1) + 1,
    c1 = ruY(5) - 1;
  b.box("sheetIn", -219, 219, c0, c1, -470, ZF - 2);
  let fx = (p) => (p - 437.5) * 1.262,
    xa = -219,
    xb = fx(375.5),
    xc = fx(483),
    xd = fx(597),
    prof = (z, ys, yt3, zt) => [
      [ZF - 2, c0 + 1],
      [z, c0 + 1],
      [z, ys],
      [zt, yt3],
      [ZF - 2, yt3],
    ];
  (b.polyZY("f_cdu", prof(ZF + 92, 246, 268, ZF + 62), xa, xb - 0.6),
    b.polyZY("f_cdu", prof(ZF + 92, 246, 268, ZF + 62), xb + 0.6, xc),
    b.polyZY("f_cdu", prof(ZF + 92, 180, 272, ZF + 40), xc, xd),
    b.box("paint2", xd, 219, c0 + 1, c1 - 4, ZF - 2, ZF + 20),
    b.rbox("blue", xd, 212, c0 + 18, c0 + 44, ZF + 14, ZF + 34, 2));
  for (let x of [390, 429, 468.5])
    (b.rbox("black", fx(x) - 9, fx(x) + 9, 109 * 1.265 - 1, (1858 - 1720.5) * 1.265 - 1, ZF + 90, ZF + 95, 1.5),
      b.box("hole", fx(x) - 5, fx(x) + 5, 147, 156, ZF + 94, ZF + 95.6));
  for (let s of S3)
    (b.box("dark", s * 220, s * 250, c0 + 24, c0 + 172, ZF - 3, ZF),
      b.tube(
        "dark",
        [
          [s * 236, 142, ZF],
          [s * 236, 144, ZF + 26],
          [s * 236, 152, ZF + 32],
          [s * 236, 196, ZF + 33],
          [s * 236, 240, ZF + 32],
          [s * 236, 248, ZF + 26],
          [s * 236, 250, ZF],
        ],
        5.5,
        { rad: 10, seg: 24 },
      ),
      b.screw(s * 235, 262, ZF, 7),
      b.screw(s * 235, 128, ZF, 7));
  (b.box("paint2", -219, 219, c0 + 44, c1 - 6, -474, -470),
    b.box("paint", -219, 219, c0, c0 + 42, -478, -470),
    b.box("paint", 36, 58, c0, c1, -484, -470),
    b.box("perfDk", 128, 205, 250, 262, -475, -474),
    b.box("perfDk", -205, -128, 250, 262, -475, -474));
  for (let x of [141, 78])
    (b.cyl("steel", [x, 214, -470], [x, 214, -506], 18, 18, 24),
      clamp2(b, x, 214, -506, 21, "dark"),
      b.cyl("steel", [x, 214, -506], [x, 214, -512], 17, 17, 24));
  for (let [x, y] of [
    [-108, 206],
    [-78, 150],
  ])
    b.cyl("steel", [x, y, -470], [x, y, -548], 19, 19, 24);
  (b.cyl("red", [72, 144, -478], [72, 144, -492], 9, 9, 20),
    b.cyl("black", [98, 137, -478], [98, 137, -486], 5),
    b.box("black", -14, -5, 200, 240, -494, -470),
    b.box("black", 5, 14, 200, 240, -494, -470),
    P("cdu", b));
  for (let [id, y] of [
    ["srb:2", 2080],
    ["srb:1", 495],
  ]) {
    ((b = new Builder()), b.box("srb", -250, 250, y - 14, y + 14, -600, -594), b.box("paint2", -250, 250, y + 12, y + 14, -600, -580));
    for (let s of S3) {
      (b.box("paint2", s * 250, s * 288, y - 14, y + 14, -597, -583), b.box("paint", s * 274, s * 304, y - 34, y + 34, -584, -580));
      for (let d of [-26, 26]) b.screw(s * 284, y + d, -584, 5, [0, 0, -1]);
    }
    P(id, b);
  }
  ([
    [43, -1],
    [42, 1],
    [41, -1],
    [40, 1],
    [9, -1],
    [8, 1],
    [7, -1],
    [6, 1],
  ].forEach(([n, s], i) => {
    b = new Builder();
    let y = ruY(n) + 22,
      k = i >> 1,
      X2 = s * (k % 2 ? 334 : 312),
      Z2 = -548 - (k >> 1) * 30,
      zh = -574;
    b.rbox("black", 78, 148, y - 17, y + 19, -424, -361, 3);
    let start = [
        [113, y, -420],
        [112, y, -470],
        [s > 0 ? 116 : 108, y, -520],
        [s > 0 ? 134 : 88, y, -558],
        [s > 0 ? 170 : 50, y, zh],
      ],
      topY = (n > 20, 2150 + k * 12),
      pts = [
        ...start,
        [s * 262, y, zh],
        [s * 296, y + 4, (zh + Z2) / 2],
        [X2, y + 46, Z2],
        [X2, y + 110, Z2],
        [X2, (y + topY) / 2, Z2],
        [X2, topY - 110, Z2],
        [X2 * 0.97, topY - 20, Z2],
        [X2 * 0.78, topY + 60, Z2 + 30],
        [s * 190, 2262, Z2 + 70],
        [s * 170, 2330, Z2 + 80],
      ];
    (b.tube("rubber", pts, 13.5, { rad: 12, seg: 130 }),
      b.tube("rubber", start, 17, { rad: 12, seg: 24 }),
      b.tube(
        "rubber",
        [
          [s * 246, y, zh],
          [s * 262, y, zh],
          [s * 296, y + 4, (zh + Z2) / 2],
          [X2, y + 46, Z2],
          [X2, y + 66, Z2],
        ],
        16.5,
        { rad: 12, seg: 24 },
      ));
    for (let x of s > 0 ? [205] : [-10, -190]) b.box("black", x - 15, x + 15, y - 17, y + 17, zh - 17, zh + 17);
    ((curves["whip" + n] = pts.slice().reverse()), P("whip:" + n, b));
  }),
    (b = new Builder()),
    b.box("sheet", -216, 216, ruY(10) + 4, ruY(10) + 6, -410, 320));
  for (let s of S3) b.box("sheet", s * 213, s * 216, ruY(10) + 4, ruY(10) + 14, -410, 320);
  (P("driptray", b), (b = new Builder()), b.box("black", -210, 210, ruY(38) + 6, ruY(38) + 9, -420, -355));
  for (let z of [-420, -357]) b.box("black", -210, 210, ruY(38) + 6, ruY(38) + 24, z, z + 2);
  (b.box("black", 150, 195, ruY(38) + 9, ruY(38) + 26, -410, -370), P("drippan", b), (b = new Builder()));
  for (let z of S3) {
    (b.box("paint", -375, 375, 12, 60, z * 602, z * 608), b.box("paint", -385, 385, 6, 12, z * 602, z * 667));
    for (let s of S3)
      b.polyZY(
        "paint2",
        [
          [z * 604, 10],
          [z * 667, 10],
          [z * 612, 62],
          [z * 604, 62],
        ],
        s * 380 - 3,
        s * 380 + 3,
      );
    for (let x of [-250, 0, 250]) b.cyl("steel", [x, 38, z * 608], [x, 38, z * 612], 9, 9, 6);
  }
  let st = P("stab", b);
  return (
    (st.optional = !0),
    st.meshes.forEach((m) => (m.visible = !1)),
    (curves.busbar = (ya, yb3) => [
      [0, ya, -470],
      [0, (ya + yb3) / 2, -470],
      [0, yb3, -470],
    ]),
    { group: G, sets }
  );
}
function lever(s, open = 0) {
  return [
    [222, 1563],
    [372, 1563],
    [386, 1567],
    [420, 1590],
    [432, 1594],
    [456, 1594],
    [461, 1599],
    [461, 1655],
    [455, 1660],
    [410, 1660],
    [396, 1655],
    [365, 1631],
    [350, 1625],
    [236, 1625],
    [222, 1634],
  ].map(([x, y]) => [-s * (x - 611) * 0.5587, (y - 1525) * 0.5587]);
}
function clamp2(b, x, y, z, R, m = "steel") {
  (b.ring(m, [x, y, z], R, 5.5, [0, 0, 1], 30, 8),
    b.cyl(m, [x, y, z + 5], [x, y, z - 5], R + 2, R + 2, 28),
    b.rbox(m, x - 12, x + 22, y + R - 2, y + R + 9, z - 6, z + 6, 2),
    b.cyl(m, [x + 22, y + R + 3, z], [x + 40, y + R + 3, z], 4));
}
export { RU, Y0, ZF, ruY, W2, H, D2, U, SRV_LEN, SRV_Z, LAYOUTS, srvRU, nvlRU, curves, BARS, SCR, buildRack, lever, clamp2 };
