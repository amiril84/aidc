/* =====================================================================================
   NETWORK DATA TABLE. The diagram, the real layout and the traffic lab all read this file.
   Size: 2-SU SuperPOD (16 compute racks, 288 servers, 1152 GPUs). Sources: SP = SuperPOD
   reference architecture (PDF pages), TG = XE9712 technical guide, IR = IR9048 manual.
   level: doc = documented, our = our reading, asm = assumed.

   Device ids
     srv:SU:RACK:N     server           nvl:SU:RACK:N   NVLink switch (inside the rack)
     sn:SU:RACK:N      SN2201 in rack   rack:SU:RACK    compute rack
     ibl:SU:RAIL:G     InfiniBand leaf (G 1 = racks 1-4, G 2 = racks 5-8)      ibs:N  InfiniBand spine
     ecl:SU:N          Ethernet compute leaf        es:N   Ethernet spine
     sl:N storage leaf    ml:N management leaf      os:N out-of-band spine     so:N shared SN2201
     hps high-performance storage   nfs NFS storage   ms:N management server   ufm:N UFM
     cust customer network          coob customer's out-of-band network
   ===================================================================================== */
export const SUS = 2, RACKS = 8, SERVERS = 18, RAILS = 4, GPUS = 4;
export const range = (n) => Array.from({ length: n }, (_, i) => i + 1);

/* colour and line pattern of each network (dash = [drawn, gap] in diagram units; [] = solid) */
export const NETS = {
  nv: { color: 0x3f9b2f, dash: [], sym: "●" },
  ib: { color: 0x7b3fc4, dash: [], sym: "■" },
  sto: { color: 0xe07b10, dash: [150, 60], sym: "▲" },
  inb: { color: 0x0f9a94, dash: [60, 50], sym: "◆" },
  oob: { color: 0x6b757b, dash: [18, 46], sym: "○" },
};

/* number of shared devices */
export const COUNT = { iblPerSU: 8, ibs: 8, eclPerSU: 4, es: 4, sl: 2, ml: 2, os: 2, so: 4, ufm: 2, ms: 4 };

/* height in rack units. est = estimated from the proportions of a picture */
export const HEIGHT = { ib: { ru: 4, est: 1 }, eth: { ru: 2, est: 1 }, sn: { ru: 1 }, ufm: { ru: 1, est: 1 }, ms: { ru: 2, est: 1 } };

export const group = (rack) => (rack <= 4 ? 1 : 2);
export const parse = (id) => { const [t, ...n] = id.split(":"); return { t, n: n.map(Number), id }; };
export const suOf = (id) => { const p = parse(id); return ["srv", "nvl", "sn", "rack", "ibl", "ecl"].includes(p.t) ? p.n[0] : 0; };
export const rackOf = (id) => { const p = parse(id); return ["srv", "nvl", "sn", "rack"].includes(p.t) ? p.n[1] : 0; };

/* ---------------- devices ---------------- */
export const DEVICES = [];
for (const s of range(SUS)) {
  for (const r of range(RACKS)) {
    DEVICES.push({ id: `rack:${s}:${r}`, type: "rack", src: "SP p5, p20", level: "doc" });
    for (const n of range(SERVERS)) DEVICES.push({ id: `srv:${s}:${r}:${n}`, type: "srv", src: "SP p8; TG p5", level: "doc" });
    for (const n of range(9)) DEVICES.push({ id: `nvl:${s}:${r}:${n}`, type: "nvl", src: "SP p19; IR p14", level: "doc" });
    for (const n of [1, 2]) DEVICES.push({ id: `sn:${s}:${r}:${n}`, type: "sn", src: "IR p14", level: "doc" });
  }
  for (const rail of range(RAILS)) for (const g of [1, 2]) DEVICES.push({ id: `ibl:${s}:${rail}:${g}`, type: "ibl", src: "SP p20, p21", level: "doc" });
  for (const n of range(COUNT.eclPerSU)) DEVICES.push({ id: `ecl:${s}:${n}`, type: "ecl", src: "SP p22, p23", level: "doc" });
}
for (const [t, src] of [["ibs", "SP p21"], ["es", "SP p23"], ["sl", "SP p23"], ["ml", "SP p23"], ["os", "SP p23, p26"], ["so", "SP p26, p27"], ["ufm", "SP p20, p23"], ["ms", "SP p23"]])
  for (const n of range(COUNT[t])) DEVICES.push({ id: `${t}:${n}`, type: t, src, level: t === "so" || t === "ms" ? "asm" : "doc" });
for (const [t, src] of [["hps", "SP p23"], ["nfs", "SP p23"], ["cust", "SP p23, p27"], ["coob", "SP p23, p27"]]) DEVICES.push({ id: t, type: t, src, level: "doc" });

/* ---------------- links: { a, b, net, n (parallel cables), gb (Gb/s per cable), src, level } ---------------- */
export const LINKS = [];
const link = (a, b, net, n, gb, src, level = "doc") => LINKS.push({ a, b, net, n, gb, src, level });
export const leafIB = (su, rack, rail) => `ibl:${su}:${rail}:${group(rack)}`;
export const leafEth = (su, rack, net) => `ecl:${su}:${(group(rack) - 1) * 2 + (net === "inb" ? 2 : 1)}`;
for (const s of range(SUS)) {
  for (const r of range(RACKS))
    for (const n of range(SERVERS)) {
      const v = `srv:${s}:${r}:${n}`;
      for (const rail of range(RAILS)) link(v, leafIB(s, r, rail), "ib", 1, 800, "SP p9, p20", "our");
      link(v, leafEth(s, r, "sto"), "sto", 1, 400, "SP p22-24", "our");
      link(v, leafEth(s, r, "inb"), "inb", 1, 400, "SP p22-24", "our");
      link(v, `sn:${s}:${r}:1`, "oob", 1, 1, "SP p13, p26", "our"); // BMC port
      link(v, `sn:${s}:${r}:2`, "oob", 1, 1, "SP p13, p26", "our"); // BlueField-3 management port
    }
  // SP p26 draws one "2 x 100 Gbps" line from each rack to each out-of-band spine: one cable per SN2201 per spine.
  for (const r of range(RACKS)) for (const k of [1, 2]) for (const o of range(COUNT.os)) link(`sn:${s}:${r}:${k}`, `os:${o}`, "oob", 1, 100, "SP p26", "our");
  for (const rail of range(RAILS)) for (const g of [1, 2]) for (const k of range(COUNT.ibs)) link(`ibl:${s}:${rail}:${g}`, `ibs:${k}`, "ib", 9, 800, "SP p20, p21", "our");
  for (const n of range(COUNT.eclPerSU)) for (const k of range(COUNT.es)) link(`ecl:${s}:${n}`, `es:${k}`, "eth", 6, 400, "SP p22", "our");
}
for (const k of range(COUNT.es)) {
  for (const n of range(COUNT.sl)) link(`sl:${n}`, `es:${k}`, "eth", 18, 400, "SP p22", "our");
  for (const n of range(COUNT.ml)) link(`ml:${n}`, `es:${k}`, "eth", 6, 400, "SP p22", "our");
}
for (const n of range(COUNT.sl)) link(`sl:${n}`, "hps", "sto", 1, 0, "SP p23");
for (const n of range(COUNT.ml)) {
  link(`ml:${n}`, "nfs", "inb", 1, 0, "SP p23"); link(`ml:${n}`, "cust", "inb", 1, 0, "SP p23, p27");
  for (const k of range(COUNT.ms)) link(`ml:${n}`, `ms:${k}`, "inb", 1, 0, "SP p23");
}
for (const k of range(COUNT.os)) for (const n of range(COUNT.so)) link(`os:${k}`, `so:${n}`, "oob", 1, 100, "SP p26");
for (const n of [3, 4]) link(`so:${n}`, "coob", "oob", 1, 0, "SP p26, p27");
// control ports of the shared devices (SP p26): first pair storage and management servers, last pair InfiniBand switches and UFM
for (const n of [1, 2]) for (const d of ["hps", "nfs", ...range(COUNT.ms).map((k) => `ms:${k}`)]) link(d, `so:${n}`, "oob", 1, 1, "SP p26");
for (const n of [3, 4]) for (const d of [...range(COUNT.ufm).map((k) => `ufm:${k}`), ...range(COUNT.ibs).map((k) => `ibs:${k}`)]) link(d, `so:${n}`, "oob", 1, 1, "SP p26");

const KEY = new Map(); for (const l of LINKS) { KEY.set(l.a + "|" + l.b + "|" + l.net, l); KEY.set(l.b + "|" + l.a + "|" + l.net, l); }
export const linkBetween = (a, b, net) => KEY.get(`${a}|${b}|${net}`) || KEY.get(`${a}|${b}|eth`) || null;

/* devices that exist in the small starter layout */
export const STARTER = new Set(["rack:1:1", "rack:1:2", "sn:1:1:1", "sn:1:1:2", "sn:1:2:1", "sn:1:2:2", "ibl:1:1:1", "ibl:1:2:1", "ibs:1", "ecl:1:1", "ecl:1:2", "es:1", "sl:1", "ml:1", "os:1", "so:3", "so:4", "ufm:1", "ms:1", "ms:2", "hps", "nfs", "coob"]);
export const inStarter = (id) => { const p = parse(id); return p.t === "srv" || p.t === "nvl" ? p.n[0] === 1 && p.n[1] <= 2 : STARTER.has(id); };

/* ---------------- routing: the rules of the reference design ----------------
   from, to: device ids. opt: { net, rail, railTo, pick (which parallel switch), off (Set of ids that are down), starter }
   returns { net, stops: [ids], switches } or null when there is no path                                         */
export function route(from, to, opt = {}) {
  const off = opt.off || new Set(), ok = (id) => !off.has(id) && (!opt.starter || inStarter(id));
  const A = parse(from), B = parse(to), [su, rack, n] = A.n;
  if (A.t !== "srv" || from === to) return null;
  const seed = opt.pick ?? n + rack * 3 + (B.n[2] || B.n[0] || 0), choose = (t, cnt) => { const c = range(cnt).map((k) => `${t}:${k}`).filter(ok); return c.length ? c[seed % c.length] : null; };
  const done = (net, stops) => (stops.every(Boolean) ? { net, stops, switches: stops.length - 2 } : null);
  const net = opt.net || { srv: B.n[0] === su && B.n[1] === rack ? "nv" : "ib", hps: "sto", nfs: "inb", ms: "inb", cust: "inb", coob: "oob" }[B.t];
  if (net === "nv") return done("nv", [from, `nvl:${su}:${rack}:${(seed % 9) + 1}`, to]);
  if (net === "ib") {
    const r1 = opt.rail || 1, r2 = opt.railTo || r1, l1 = leafIB(su, rack, r1), l2 = leafIB(B.n[0], B.n[1], r2);
    if (!ok(l1) || !ok(l2)) return null;
    return l1 === l2 ? done("ib", [from, l1, to]) : done("ib", [from, l1, choose("ibs", COUNT.ibs), l2, to]);
  }
  if (net === "sto") return done("sto", [from, leafEth(su, rack, "sto"), choose("es", COUNT.es), choose("sl", COUNT.sl), to]);
  if (net === "inb") return done("inb", [from, leafEth(su, rack, "inb"), choose("es", COUNT.es), choose("ml", COUNT.ml), to]);
  if (net === "oob") { const os = choose("os", COUNT.os); return os && done("oob", [from, `sn:${su}:${rack}:1`, os, `so:${3 + (seed % 2)}`, to]); }
  return null;
}

/* the eight ready-made examples. sw = number of switches the path must pass */
export const EXAMPLES = [
  { from: "srv:1:1:14", to: "srv:1:1:4", opt: {}, sw: 1, starter: 1 },
  { from: "srv:1:1:14", to: "srv:1:2:14", opt: { rail: 1 }, sw: 1, starter: 1 },
  { from: "srv:1:1:14", to: "srv:1:2:14", opt: { rail: 1, railTo: 2 }, sw: 3, starter: 1 },
  { from: "srv:1:1:14", to: "srv:1:8:14", opt: { rail: 1 }, sw: 3 },
  { from: "srv:1:1:14", to: "srv:2:3:14", opt: { rail: 1 }, sw: 3 },
  { from: "srv:1:1:14", to: "hps", opt: {}, sw: 3, starter: 1 },
  { from: "srv:1:1:14", to: "ms:1", opt: {}, sw: 3, starter: 1 },
  { from: "srv:1:1:14", to: "coob", opt: {}, sw: 3, starter: 1 },
];

/* ---------------- automatic test ---------------- */
export function check() {
  const out = [], t = (name, got, want) => out.push({ name, got, want, ok: got === want });
  const sum = (id, f) => LINKS.filter((l) => (l.a === id || l.b === id) && f(l, l.a === id ? l.b : l.a)).reduce((a, l) => a + l.n, 0);
  const cnt = (type) => DEVICES.filter((d) => d.type === type).length, all = (type, f) => [...new Set(DEVICES.filter((d) => d.type === type).map((d) => f(d.id)))].join("/");
  t("compute racks", cnt("rack"), 16); t("servers", cnt("srv"), 288); t("GPUs", cnt("srv") * GPUS, 1152);
  t("InfiniBand leaves (SP p21)", cnt("ibl"), 16); t("InfiniBand spines (SP p21)", cnt("ibs"), 8);
  t("Ethernet compute leaves (SP p23)", cnt("ecl"), 8); t("Ethernet spines (SP p23)", cnt("es"), 4); t("storage leaves (SP p23)", cnt("sl"), 2); t("management leaves (SP p23)", cnt("ml"), 2); t("out-of-band spines (SP p23)", cnt("os"), 2);
  t("InfiniBand leaf, links down", all("ibl", (i) => sum(i, (l, o) => o.startsWith("srv"))), "72"); t("InfiniBand leaf, links up", all("ibl", (i) => sum(i, (l, o) => o.startsWith("ibs"))), "72");
  t("InfiniBand spine, ports used", all("ibs", (i) => sum(i, (l) => l.net === "ib")), "144");
  t("Ethernet compute leaf, links down", all("ecl", (i) => sum(i, (l, o) => o.startsWith("srv"))), "72"); t("Ethernet compute leaf, links up", all("ecl", (i) => sum(i, (l, o) => o.startsWith("es"))), "24");
  t("storage leaf, links up", all("sl", (i) => sum(i, (l, o) => o.startsWith("es"))), "72"); t("management leaf, links up", all("ml", (i) => sum(i, (l, o) => o.startsWith("es"))), "24");
  for (const s of range(SUS)) t(`GPU links in SU ${s}`, LINKS.filter((l) => l.net === "ib" && l.a.startsWith(`srv:${s}:`)).length, 576);
  t("InfiniBand links per rack", LINKS.filter((l) => l.net === "ib" && l.a.startsWith("srv:1:1:")).length, 72);
  t("Ethernet links per rack", LINKS.filter((l) => (l.net === "sto" || l.net === "inb") && l.a.startsWith("srv:1:1:")).length, 36);
  const real = (r) => r.stops.every((s, i) => !i || r.net === "nv" || linkBetween(r.stops[i - 1], s, r.net));
  t("out-of-band links, rack to each spine", LINKS.filter((l) => l.a.startsWith("sn:1:1:") && l.b === "os:1").length, 2);
  EXAMPLES.forEach((e, i) => {
    const r = route(e.from, e.to, e.opt); t(`example ${i + 1}, switches passed`, r && r.switches, e.sw); t(`example ${i + 1}, every hop is a real link`, !!r && real(r), true);
    if (e.starter) { const q = route(e.from, e.to, { ...e.opt, starter: 1 }); t(`example ${i + 1} in starter layout`, !!q && q.switches === e.sw && q.stops.every(inStarter) && real(q), true); }
  });
  let bad = 0, n = 0;
  for (const r1 of range(8)) for (const s2 of range(2)) for (const r2 of range(8)) for (const a of range(4)) for (const b of range(4)) {
    if (s2 === 1 && r1 === r2) continue; n++;
    const r = route(`srv:1:${r1}:3`, `srv:${s2}:${r2}:9`, { rail: a, railTo: b }), want = s2 === 1 && a === b && group(r1) === group(r2) ? 1 : 3; if (!r || r.switches !== want || !real(r)) bad++;
  }
  t(`all ${n} rack and rail pairs follow the rule`, bad, 0);
  const off = new Set(["ibs:3"]); let hit = 0; for (const k of range(40)) if (route("srv:1:1:1", "srv:1:8:1", { rail: 1, pick: k, off }).stops.includes("ibs:3")) hit++;
  t("a failed spine is never used", hit, 0);
  return out;
}
