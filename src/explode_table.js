/* ONE DATA TABLE for the exploded view and the X-ray view. Explore Mode, the lessons and the tests all read it.
   Measures in mm. Axes: x = width (right, seen from the front), y = up, z = towards the front.

   rows   parts in service order. ids: part ids or kinds.  name: key in PAGE_TEXT.parts.
          g: rows with the same number leave together. Groups 1..split leave in the first half of the slider ("Layers").
          go: moves, one axis at a time and in this order, so no part ever travels diagonally.
          src: where the direction or the order comes from. OUR = our reading, not stated in a document.
   xray   covers: parts that turn to glass first.  sys: what stays solid for each system.
          partial: materials of repeated units that stay solid (for example only the coolant connectors).
          inlay: solid parts of the one server that shows its real inside in the rack. */

const OUT = [["z", 750]];

export const DEVICES = {
  rack: {
    split: 4,
    rows: [
      { ids: ["side:l"], g: 1, go: [["x", -700]], src: "OUR" },
      { ids: ["side:r"], g: 1, go: [["x", 700]], src: "OUR" },
      { ids: ["whip"], g: 2, go: [["z", -1750]], src: "IR p43" },
      { ids: ["srb"], g: 3, go: [["z", -1550]], src: "IR p43, p53" },
      { ids: ["hoses"], g: 3, go: [["z", -800]], src: "IR p73, p74" },
      { ids: ["server"], g: 4, go: OUT, src: "IR p43, p65" },
      { ids: ["nvl"], g: 4, go: [["z", 1200]], src: "IR p65" },
      { ids: ["ps"], g: 4, go: [["z", 1000]], src: "IR p68" },
      { ids: ["cdu"], g: 4, go: [["z", 1200]], src: "IR p63" },
      { ids: ["sn"], g: 4, go: OUT, src: "IR p79" },
      { ids: ["rpdu"], g: 4, go: OUT, src: "IR p78" },
      { ids: ["irc"], g: 4, go: [["z", 950]], src: "IR p94" },
      { ids: ["filler"], g: 4, go: OUT, src: "OUR" },
      { ids: ["eject"], g: 5, go: [["z", 700]], src: "IR p87" }, // before the trim bars (IR p91)
      { ids: ["trim"], g: 6, go: [["z", 600]], src: "IR p91" },
      { ids: ["driptray"], g: 7, go: [["z", 600]], src: "IR p83" },
      { ids: ["bracket"], g: 5, go: [["z", -1300]], src: "IR p40" },
      { ids: ["cart"], g: 6, go: [["z", -950]], src: "IR p42" },
      { ids: ["shroud"], g: 7, go: [["z", -700]], src: "IR p43, p44" },
      { ids: ["satellite"], g: 7, go: [["z", 850]], src: "IR p95" }, // to the FRONT, once the IRC is out
      { ids: ["drippan"], g: 9, go: [["y", 46]], src: "IR p81, p82" },
      { ids: ["busbar"], g: 8, go: [["z", -520]], src: "IR p45, p46" },
      { ids: ["manifold"], g: 9, go: [["z", -350]], src: "IR p50" },
    ],
    stays: ["frame", "rails", "stab"],
    dir: { front: [0.6, 0.24, 1], rear: [0.8, 0.26, -1] },
    /* parts on the far side that the camera does not have to frame */
    cut: { front: ["whip", "srb", "bracket", "cart", "hoses"], rear: ["server", "nvl", "ps", "cdu", "sn", "rpdu", "irc", "filler", "eject", "trim", "driptray", "satellite"] },
    labels: { front: ["ps:42", "server:14", "nvl:5", "cdu", "sn:1", "frame"], rear: ["whip:42", "bracket", "cart:4", "busbar", "manifold:return", "hoses"] },
    xray: {
      covers: ["side", "frame"], edge: 240, dir: { front: [-0.62, 0.16, 1], rear: [0.62, 0.16, -1] },
      noEdge: ["rails", "eject", "driptray", "drippan", "srb", "shroud"], plain: { frame: ["paint"], side: [], server: ["sheetIn"], nvl: ["sheetIn"], ps: ["sheetIn"], sn: ["sheetIn"], cdu: ["sheetIn"], cart: ["cart"], manifold: ["cream"] },
      sys: {
        power: { ids: ["whip", "ps", "busbar", "satellite", "rpdu"], inlay: ["s-busconn", "s-power", "s-pdb"], flow: "xrPower", labels: ["whip:42", "ps:42@x", "busbar", "satellite", "rpdu:1"], face: "rear" },
        liquid: { ids: ["cdu", "hoses", "manifold"], partial: { nvl: ["steel"] }, inlay: ["s-qd", "s-innerman", "s-hoses", "s-coldplates"], flow: "xrLiquid", labels: ["cdu", "hoses", "manifold:supply", "manifold:return"], face: "rear" },
        air: { ids: ["filler"], partial: { ps: ["f_psF", "orange", "blue"], server: ["f_srvF"] }, inlay: ["s-fans", "s-e1s", "s-cx8", "s-bf3", "s-pdb"], flow: "xrAir", labels: ["ps:42", "filler:48", "server:14"], mark: "our", face: "front" },
        nvlink: { ids: ["cart", "nvl"], inlay: ["s-nvlink", "s-boards"], flow: "nvlink", labels: ["cart:4", "nvl:5@x"], face: "rear" },
        network: { ids: [], ports: 1, inlay: ["s-cx8", "s-bf3"], labels: [["server:14", "netPorts"]], face: "front" },
        mgmt: { ids: ["sn", "irc"], inlay: ["s-bmc", "s-bf3"], flow: "mgmt", labels: ["sn:1", "irc"], mark: "our", face: "front" },
      },
    },
  },

  server: {
    split: 4,
    rows: [
      { ids: ["s-lid"], g: 1, go: [["y", 480]], src: "OUR" },
      { ids: ["s-cables"], g: 2, go: [["y", 380]], src: "OUR" },
      { ids: ["s-power"], g: 3, go: [["y", 310]], src: "OUR" },
      { ids: ["s-hoses"], g: 4, go: [["y", 270]], src: "OUR" },
      { ids: ["s-coldplates:cpu1", "s-coldplates:cpu2"], g: 5, go: [["y", 222]], src: "XE p11; OUR" }, // Dell handles the plates of one board as one part
      { ids: ["s-coldplates:gpu1", "s-coldplates:gpu2", "s-coldplates:gpu3", "s-coldplates:gpu4"], g: 5, go: [["y", 190]], src: "XE p11; OUR" },
      { ids: ["s-innerman"], g: 5, go: [["y", 190]], src: "OUR" },
      { ids: ["s-qd"], g: 5, go: [["y", 190], ["z", -70]], src: "OUR" },
      { ids: ["s-fans"], g: 6, go: [["y", 150]], src: "OUR" },
      { ids: ["s-pdb"], g: 6, go: [["y", 150]], src: "OUR" },
      { ids: ["s-bmc"], g: 6, go: [["y", 150]], src: "OUR" },
      { ids: ["s-interposer"], g: 6, go: [["y", 150]], src: "OUR" },
      { ids: ["s-hmc"], g: 6, go: [["y", 150]], src: "OUR" },
      { ids: ["s-tpm"], g: 6, go: [["y", 150]], src: "OUR" },
      { ids: ["s-m2"], g: 6, go: [["y", 150]], src: "OUR" },
      { ids: ["s-cover"], g: 6, go: [["y", 260]], src: "OUR" },
      { ids: ["s-levers"], g: 7, go: [["z", 110]], src: "OUR" },
      { ids: ["s-tag"], g: 7, go: [["z", 150], ["y", 60]], src: "OUR" },
      { ids: ["s-e1s"], g: 7, go: [["z", 150], ["y", 60]], src: "OUR" },
      { ids: ["s-frontio"], g: 7, go: [["z", 110], ["y", 60]], src: "OUR" },
      { ids: ["s-cx8"], g: 8, go: [["y", 95], ["z", 40], ["x", -60]], src: "OUR" },
      { ids: ["s-bf3"], g: 8, go: [["y", 95], ["z", 40], ["x", 60]], src: "OUR" },
      { ids: ["s-backplane"], g: 8, go: [["y", 95], ["z", 60]], src: "OUR" },
      { ids: ["s-boards:cpu1", "s-boards:cpu2"], g: 9, go: [["z", 22], ["y", 122]], src: "OUR" }, // lifted only to show them: the chips are fixed to the board
      { ids: ["s-boards:gpu1", "s-boards:gpu2", "s-boards:gpu3", "s-boards:gpu4"], g: 9, go: [["z", 22], ["y", 122]], src: "OUR" },
      { ids: ["s-boards:1", "s-boards:2"], g: 9, go: [["z", 22], ["y", 95]], src: "OUR" }, // 22 mm forward first: clear of the rear lip
      { ids: ["s-nvlink"], g: 9, go: [["z", -90], ["y", 95]], src: "OUR" },
      { ids: ["s-busconn"], g: 9, go: [["y", 60], ["z", -120]], src: "OUR" },
    ],
    stays: ["s-chassis"],
    dir: { front: [0.75, 0.62, 1], rear: [0.75, 0.62, -1] },
    labels: { front: ["s-lid", "s-coldplates", "s-boards", "s-fans", "s-power", "s-e1s"], rear: ["s-lid", "s-coldplates", "s-qd", "s-busconn", "s-nvlink", "s-boards"] },
    xray: {
      covers: ["s-lid", "s-chassis", "s-cover"], edge: 24,
      sys: {
        power: { ids: ["s-busconn", "s-power", "s-pdb"], flow: "xsPower", labels: ["s-busconn", "s-power", "s-pdb"] },
        liquid: { ids: ["s-qd", "s-innerman", "s-hoses", "s-coldplates"], flow: "xsLiquid", labels: ["s-qd", "s-hoses", "s-innerman", "s-coldplates"] },
        air: { ids: ["s-fans", "s-e1s", "s-cx8", "s-bf3", "s-pdb"], flow: "xsAir", labels: ["s-fans", "s-e1s", "s-bf3", "s-cx8"], mark: "our" },
        nvlink: { ids: ["s-nvlink", "s-boards"], flow: "xsNvlink", labels: ["s-nvlink", "s-boards"] },
        network: { ids: ["s-cx8", "s-bf3"], flow: "net", labels: ["s-cx8", "s-bf3"] },
        mgmt: { ids: ["s-bmc", "s-bf3"], labels: ["s-bmc", "s-bf3"] },
      },
    },
  },

  cdu: {
    split: 4,
    rows: [
      { ids: ["c-lid"], g: 1, go: [["y", 420]], src: "OUR" },
      { ids: ["c-screen"], g: 2, go: [["z", 330]], src: "OUR" },
      { ids: ["c-fill"], g: 2, go: [["z", 330]], src: "OUR" },
      { ids: ["c-net"], g: 2, go: [["z", 330]], src: "OUR" },
      { ids: ["c-front"], g: 3, go: [["z", 260]], src: "OUR" },
      { ids: ["c-vents"], g: 3, go: [["y", 360]], src: "OUR" },
      { ids: ["c-pipes"], g: 4, go: [["y", 300]], src: "OUR" },
      { ids: ["c-flow"], g: 4, go: [["y", 300]], src: "OUR" },
      { ids: ["c-sensors"], g: 4, go: [["y", 290]], src: "OUR" },
      { ids: ["c-relief"], g: 4, go: [["y", 290]], src: "OUR" },
      { ids: ["c-boards"], g: 5, go: [["z", 130]], src: "OUR" },
      { ids: ["c-port"], g: 5, go: [["z", -190]], src: "OUR" },
      { ids: ["c-clip"], g: 5, go: [["z", -330]], src: "VC p14" },
      { ids: ["c-sk1"], g: 5, go: [["z", -120]], src: "OUR" },
      { ids: ["c-breaker"], g: 5, go: [["z", -120]], src: "OUR" },
      { ids: ["c-filter"], g: 5, go: [["x", 350], ["y", 180]], src: "VC p40" }, // leaves through the right side
      { ids: ["c-fillpump"], g: 6, go: [["y", 250], ["x", 230]], src: "OUR" },
      { ids: ["c-fan"], g: 6, go: [["y", 165], ["x", -300]], src: "OUR" },
      { ids: ["c-pump"], g: 7, go: [["y", 180], ["x", -150]], src: "OUR" },
      { ids: ["c-valve"], g: 7, go: [["y", 180], ["z", -80], ["x", -130]], src: "OUR" },
      { ids: ["c-tank"], g: 8, go: [["y", 180], ["x", 150]], src: "OUR" },
      { ids: ["c-exp"], g: 8, go: [["y", 180], ["x", 150], ["z", 60]], src: "OUR" },
      { ids: ["c-res"], g: 8, go: [["y", 180], ["x", 150]], src: "OUR" },
      { ids: ["c-hx"], g: 9, go: [["y", 180]], src: "OUR" },
      { ids: ["c-pipesb"], g: 9, go: [["y", 60]], src: "OUR" },
    ],
    stays: ["c-body"],
    dir: { front: [0.85, 0.52, 1], rear: [0.85, 0.52, -1] },
    labels: { front: ["c-lid", "c-screen", "c-hx", "c-pump:1", "c-exp", "c-filter"], rear: ["c-port:ss", "c-hx", "c-pump:2", "c-valve", "c-res", "c-filter"] },
    xray: {
      covers: ["c-lid", "c-body", "c-front"], edge: 36,
      sys: {
        power: { ids: ["c-clip", "c-breaker", "c-pump"], labels: ["c-clip", "c-breaker", "c-pump:1"] },
        liquid: { ids: ["c-port", "c-pipes", "c-pipesb", "c-hx", "c-pump", "c-filter", "c-res", "c-tank", "c-valve"], flow: "cBoth", labels: ["c-hx", "c-pump:1", "c-res", "c-valve", "c-port:ps", "c-filter"] },
        air: { ids: ["c-fan"], labels: ["c-fan"] },
        mgmt: { ids: ["c-net", "c-boards", "c-sensors", "c-screen"], labels: ["c-net", "c-boards", "c-sensors", "c-screen"] },
      },
    },
  },
};

/* the three interiors of inside.js */
DEVICES.ps = {
  split: 4,
  rows: [
    ...[1, 2, 3, 4, 5, 6].map((n) => ({ ids: ["p-psu:" + n], g: n, go: [["z", 690]], src: "IR p67, p69" })),
    { ids: ["p-pmc"], g: 7, go: [["z", 300]], src: "IR p67, p71" },
  ],
  stays: ["p-body", "p-clip", "p-input"],
  dir: { front: [0.8, 0.62, 1], rear: [0.8, 0.62, -1] },
  labels: { front: ["p-psu:3", "p-pmc", "p-body", "p-clip"], rear: ["p-clip", "p-input", "p-body", "p-psu:5"] },
  xray: { covers: ["p-body"], edge: 40, sys: {
    power: { ids: ["p-input", "p-psu", "p-clip"], flow: "xpPower", labels: ["p-input", "p-psu:3", "p-clip"], mark: "our" },
    mgmt: { ids: ["p-pmc"], labels: ["p-pmc"] },
  } },
};
DEVICES.nvl = {
  split: 4, note: "own",
  rows: [
    { ids: ["n-lid"], g: 1, go: [["y", 420]], src: "OUR" },
    { ids: ["n-cables"], g: 2, go: [["y", 350]], src: "OUR" },
    { ids: ["n-hoses"], g: 3, go: [["y", 300]], src: "OUR" },
    { ids: ["n-cold"], g: 4, go: [["y", 235]], src: "OUR" },
    { ids: ["n-man"], g: 5, go: [["y", 180]], src: "OUR" },
    { ids: ["n-qd"], g: 6, go: [["y", 180], ["z", -80]], src: "OUR" },
    { ids: ["n-come"], g: 6, go: [["y", 180]], src: "OUR" },
    { ids: ["n-chip:1", "n-chip:2"], g: 7, go: [["y", 150]], src: "OUR" },
    { ids: ["n-board"], g: 8, go: [["y", 95]], src: "OUR" },
    { ids: ["n-nvlink"], g: 9, go: [["z", -110]], src: "OUR" },
    { ids: ["n-power"], g: 9, go: [["z", -130]], src: "OUR" },
  ],
  stays: ["n-body"],
  dir: { front: [0.75, 0.62, 1], rear: [0.75, 0.62, -1] },
  labels: { front: ["n-lid", "n-cold", "n-chip:2", "n-man", "n-come", "n-qd"], rear: ["n-nvlink", "n-power", "n-qd", "n-cold", "n-chip:1", "n-man"] },
  xray: { covers: ["n-lid", "n-body"], edge: 30, sys: {
    power: { ids: ["n-power"], labels: ["n-power"] },
    liquid: { ids: ["n-qd", "n-man", "n-hoses", "n-cold"], flow: "xnLiquid", labels: ["n-qd", "n-man", "n-cold"], mark: "our" },
    nvlink: { ids: ["n-nvlink", "n-chip", "n-board"], flow: "xnNvlink", labels: ["n-nvlink", "n-chip:1"], mark: "our" },
    mgmt: { ids: ["n-come"], labels: ["n-come"] },
  } },
};
DEVICES.chip = {
  split: 1, note: "asm",
  rows: [
    { ids: ["g-cover"], g: 1, go: [["y", 330]], src: "ASM" },
    { ids: ["g-plate"], g: 2, go: [["y", 190]], src: "ASM" },
    { ids: ["g-mem"], g: 3, go: [["y", 70]], src: "ASM" },
    { ids: ["g-die"], g: 3, go: [["y", 110]], src: "ASM" },
  ],
  stays: ["g-base"],
  dir: { front: [0.6, 0.72, 1], rear: [-0.6, 0.72, -1] },
  labels: { front: ["g-cover", "g-plate", "g-die", "g-mem", "g-base"], rear: ["g-cover", "g-plate", "g-die", "g-mem", "g-base"] },
  xray: { covers: ["g-cover", "g-plate"], edge: 60, noEdge: [], sys: { liquid: { ids: ["g-die", "g-mem"], flow: "xgLiquid", labels: ["g-die"] } } },
};

/* what hangs above the racks: the layers lift apart, the highest one the most */
DEVICES.over = {
  split: 2, note: "asm",
  rows: [
    { ids: ["o-slab"], g: 1, go: [["y", 1900]], src: "ASM" },
    { ids: ["o-ceil", "o-rods"], g: 1, go: [["y", 1900]], src: "ASM" },
    { ids: ["o-wall"], g: 2, go: [["y", 1900]], src: "ASM" },
    { ids: ["o-busway", "o-tap", "o-whip"], g: 3, go: [["y", 1150]], src: "ASM" },
    { ids: ["o-raceway", "o-fiber"], g: 4, go: [["y", 760]], src: "ASM" },
    { ids: ["o-basket", "o-copper"], g: 5, go: [["y", 420]], src: "ASM" },
    { ids: ["o-pipe", "o-drip", "o-fws"], g: 6, go: [["y", 190]], src: "ASM" },
  ],
  stays: ["o-cdu"],
  dir: { front: [0.95, 0.12, 1], rear: [0.9, 0.12, -1] },
  labels: { front: ["o-ceil", "o-busway", "o-raceway", "o-basket", "o-slab", "o-pipe"], rear: ["o-ceil", "o-busway", "o-raceway", "o-pipe", "o-whip"] },
  xray: { covers: ["o-ceil", "o-slab", "o-wall", "o-rods"], edge: 400, sys: {
    power: { ids: ["o-busway", "o-tap", "o-whip"], flow: "oPower", labels: ["o-busway", "o-tap", "o-whip"], mark: "our" },
    liquid: { ids: ["o-pipe", "o-drip", "o-fws", "o-cdu"], flow: "oLiquid", labels: ["o-pipe", "o-drip", "o-cdu"], mark: "our" },
    air: { ids: ["o-wall", "o-ceil", "o-slab"], flow: "oAir", labels: ["o-wall", "o-ceil"], mark: "our" },
    network: { ids: ["o-raceway", "o-fiber"], flow: "oFib", labels: ["o-raceway", "o-fiber"], mark: "our" },
    mgmt: { ids: ["o-basket", "o-copper"], flow: "oCop", labels: ["o-basket", "o-copper"], mark: "our" },
  } },
};
/* the in-row CDU. The guide shows the parts without panels but gives no order for taking it apart */
DEVICES.icdu = {
  split: 4,
  rows: [
    { ids: ["i-ats"], g: 1, go: [["y", 760]], src: "OUR" },
    { ids: ["i-door:l"], g: 1, go: [["z", 1900]], src: "OUR" },
    { ids: ["i-door:r"], g: 1, go: [["z", 1900]], src: "OUR" },
    { ids: ["i-lower"], g: 1, go: [["z", 1900]], src: "OUR" },
    { ids: ["i-side:l"], g: 2, go: [["x", -1000]], src: "OUR" },
    { ids: ["i-side:r"], g: 2, go: [["x", 1000]], src: "OUR" },
    { ids: ["i-top"], g: 3, go: [["y", 1150]], src: "OUR" },
    { ids: ["i-back"], g: 3, go: [["z", -2400]], src: "OUR" },
    { ids: ["i-panel"], g: 4, go: [["z", 900]], src: "OUR" },
    { ids: ["i-drive"], g: 4, go: [["z", 1250]], src: "OUR" },
    { ids: ["i-vessel"], g: 5, go: [["y", 720]], src: "OUR" },
    { ids: ["i-filter"], g: 6, go: [["y", 420]], src: "OUR" },
    { ids: ["i-pump"], g: 7, go: [["z", 760]], src: "OUR" },
    { ids: ["i-tank"], g: 8, go: [["x", 620]], src: "OUR" },
    { ids: ["i-fill"], g: 8, go: [["x", 620]], src: "OUR" },
    { ids: ["i-sec", "i-port:ss", "i-port:sr", "i-meter:s", "i-relief"], g: 9, go: [["z", -760]], src: "OUR" },
    { ids: ["i-pri", "i-port:ps", "i-port:pr", "i-meter:p"], g: 10, go: [["z", -1500]], src: "OUR" },
    { ids: ["i-valve"], g: 10, go: [["z", -1500]], src: "OUR" },
    { ids: ["i-hx"], g: 11, go: [["z", 700]], src: "OUR" },
  ],
  stays: ["i-base", "i-frame"],
  dir: { front: [0.85, 0.32, 1], rear: [0.85, 0.32, -1] },
  labels: { front: ["i-panel", "i-pump:1", "i-hx:2", "i-vessel", "i-filter:3", "i-tank"], rear: ["i-sec", "i-pri", "i-tank", "i-valve:2", "i-filter:1", "i-hx:1"] },
  xray: { covers: ["i-door", "i-lower", "i-side", "i-top", "i-back", "i-ats"], edge: 150, sys: {
    power: { ids: ["i-ats", "i-panel", "i-drive", "i-pump"], labels: ["i-ats", "i-drive:3", "i-pump:3"] },
    liquid: { ids: ["i-hx", "i-pump", "i-filter", "i-sec", "i-pri", "i-port", "i-valve", "i-meter", "i-tank", "i-vessel"], flow: "iBoth", labels: ["i-hx:2", "i-sec", "i-pri"], mark: "our" },
    mgmt: { ids: ["i-panel", "i-meter"], labels: ["i-panel", "i-meter:s"] },
  } },
};

export const SYSTEMS = ["power", "liquid", "air", "nvlink", "network", "mgmt"];

/* time window of a row on the slider (0..1): groups overlap a little, and the first half is always finished at 50% */
export function windowOf(dev, row) {
  const D = DEVICES[dev], last = Math.max(...D.rows.map((r) => r.g)), first = row.g <= D.split, n = first ? D.split : last - D.split, i = first ? row.g - 1 : row.g - D.split - 1, step = 0.5 / (n + 0.6);
  return [(first ? 0 : 0.5) + i * step, 1.6 * step];
}
const ease = (t) => t * t * (3 - 2 * t);
/* how far a row has moved at slider position k: 0 = home, 1 = out */
export function shareAt(dev, row, k) { const [a, d] = windowOf(dev, row), t = Math.min(1, Math.max(0, (k - a) / d)); return t > 0.999999 ? 1 : t; }
/* offset of a row at slider position k, as [x, y, z] */
export const offsetAt = (dev, row, k, out) => moveAt(row, shareAt(dev, row, k), out);
export function moveAt(row, t, out = [0, 0, 0]) {
  out[0] = out[1] = out[2] = 0; if (t <= 0) return out;
  const sum = row.go.reduce((s, [, v]) => s + Math.abs(v), 0); let at = 0;
  for (const [ax, v] of row.go) { const w = Math.abs(v) / sum, u = Math.min(1, Math.max(0, (t - at) / w)); out["xyz".indexOf(ax)] = u >= 0.999999 ? v : v * ease(u); at += w; }
  return out;
}
