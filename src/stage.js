import * as THREE from "three";
import { M, curveOf, parts } from "./engine.js";
import { ruY, SRV_Z, LAYOUTS, srvRU, nvlRU, curves } from "./rack.js";
import { srvCurves, buildServer } from "./server.js";

/* flows of Parts B and C are added to this table by ext.js */
var FLOWX = {};
var SLIDE = 1090,
  V2 = (x, y, z) => new THREE.Vector3(x, y, z),
  LIFTS = {
    cool: { "s-coldplates": 170, "s-hoses": 170, "s-innerman": 170, "s-qd": 170 },
    fans: { "s-fans": 120 },
    mid: { "s-pdb": 120, "s-bmc": 120, "s-interposer": 120, "s-power": 120 },
  },
  Stage = class {
    constructor(view2, rack2) {
      ((this.v = view2),
        (this.rack = rack2),
        (this.mode = "rack"),
        (this.layout = "rec"),
        (this.hidden = new Set()),
        (this.n = 14),
        (this.srv = null),
        (this.st = { slide: 0, lid: 0, lift: null, away: null }),
        (this.fades = new Map()),
        (this.flow = null),
        this.initDots(),
        view2.onFrame.push((t) => this.stepFlow(t)),
        (view2.bounds = new THREE.Box3(V2(-420, 60, -640), V2(420, 2300, 640))),
        (view2.keepOut = new THREE.Box3(V2(-430, -10, -680), V2(430, 2360, 680))),
        view2.focus(null));
    }
    fade(id, to, ms = 380) {
      let p = parts.get(id);
      if (!p) for (let q of parts.values()) q.kind === id && this.fade(q.id, to, ms); // "s-boards" means all its pieces
      if (!p || !p.meshes) return;
      let cur = this.fades.get(id) ?? (p.optional || p.hid ? 0 : 1);
      if (cur === to) return;
      this.fades.set(id, to);
      let v = this.v;
      v.stop(p.fadeAnim);
      let from = p.op ?? cur;
      p.fadeAnim = v.animate(
        ms,
        (k) => {
          let o = from + (to - from) * k;
          p.op = o;
          for (let m of p.meshes)
            ((m.visible = o > 0.02),
              o < 0.98 && o > 0.02
                ? ((m.userData.fm ||= Object.assign(M[m.userData.m].g.clone(), {})),
                  (m.userData.fm.opacity = o * (m.layers.mask === 2 ? v.ghostLevel : 1)),
                  (m.userData.fm.depthWrite = !0),
                  (m.material = m.userData.fm))
                : m.visible && (m.material = m.layers.mask === 2 ? M[m.userData.m].g : M[m.userData.m].s));
        },
        () => {
          ((v.shadowDirty = !0), v.invalidate());
        },
      );
    }
    setHidden(kinds) {
      let want = new Set(kinds || []);
      for (let p of parts.values()) {
        if (p.set || p.ext || p.id.startsWith("s-") || p.optional) continue;
        let hide = want.has(p.kind);
        (p.kind === "whip" && this.layout === "cost" && (p.id === "whip:43" || p.id === "whip:6") && (hide = !0), this.fade(p.id, hide ? 0 : 1));
      }
      this.hidden = want;
    }
    focus(ids) {
      for (let p of parts.values()) p.optional && this.fade(p.id, ids && ids.includes(p.id) ? 1 : 0);
      this.want = ids; // look.js adds the X-ray and the exploded view here
      this.look ? this.look.focus(ids) : this.v.focus(ids);
    }
    ensureServer() {
      if (this.srv) return;
      let g = (this.srvRoot = new THREE.Group());
      (this.v.scene.add(g), (this.srv = buildServer(g)), (g.visible = !1), (this.off = {}), this.v.focus(this.v.focusIds));
    }
    item(n = this.n) {
      return parts.get("server:" + n).item;
    }
    place() {
      let it = this.item();
      (this.srvRoot.position.set(0, it.pos.y, this.st.slide * SLIDE + it.offset.z), this.srvRoot.updateMatrixWorld(!0));
    }
    serverCentre() {
      return V2(0, this.item().pos.y + 20, SRV_Z + 385 + SLIDE);
    }
    openServer({ n, slideOnly = !1 } = {}) {
      let v = this.v;
      (this.ensureServer(), n && n !== this.n && (this.mode !== "rack" && (this.item().visible = !0), (this.n = n)));
      let it = this.item();
      (it.visible && ((it.visible = !1), v.refreshSets(new Set([this.rack.sets.server]))),
        (this.srvRoot.visible = !0),
        this.place(),
        (this.mode = slideOnly ? "slide" : "server"),
        slideOnly && this.showRack(!0),
        v.stop(this.slA));
      let from = this.st.slide,
        need = from < 1,
        ms = need ? 1100 : 0;
      ((this.slA = v.animate(
        ms,
        (k) => {
          ((this.st.slide = from + (1 - from) * k), this.place());
        },
        () => {
          this.mode === "server" && this.showRack(!1);
        },
      )),
        !slideOnly && !need && this.showRack(!1),
        (v.bounds = new THREE.Box3(V2(-330, it.pos.y - 60, SRV_Z + SLIDE - 140), V2(330, it.pos.y + 330, SRV_Z + SLIDE + 900))),
        (v.keepOut = null),
        (v.ctl.minDistance = 190),
        (v.ctl.maxDistance = 3200),
        slideOnly && this.rackBounds());
    }
    rackBounds() {
      let v = this.v;
      ((v.bounds = new THREE.Box3(V2(-420, 60, -640), V2(420, 2300, 700))),
        (v.keepOut = new THREE.Box3(V2(-430, -10, -680), V2(430, 2360, 680))),
        (v.ctl.minDistance = 260),
        (v.ctl.maxDistance = 9e3));
    }
    showRack(on) {
      let v = this.v;
      (this.rack.group.visible === on && this.lit === on) ||
        ((this.lit = on),
        (this.rack.group.visible = on),
        (v.blob.visible = on),
        v.lights(on ? "rack" : "server", on ? void 0 : this.serverCentre()),
        (v.shadowDirty = !0));
    }
    closeServer() {
      let v = this.v;
      if ((this.rackBounds(), this.mode === "rack")) return;
      ((this.mode = "rack"), this.showRack(!0), this.serverState({}), v.stop(this.slA));
      let from = this.st.slide;
      this.slA = v.animate(
        800,
        (k) => {
          ((this.st.slide = from * (1 - k)), this.place());
        },
        () => {
          this.mode === "rack" && !this.inlay && ((this.srvRoot.visible = !1), (this.item().visible = !0), v.refreshSets(new Set([this.rack.sets.server])));
        },
      );
    }
    /* one server shows its real inside while it is still in the rack (X-ray) */
    setInlay(on) {
      if (!!this.inlay === on) return;
      if (on) (this.ensureServer(), this.serverState({}), (this.item().visible = !1), (this.srvRoot.visible = !0), this.place());
      else if (this.mode === "rack") ((this.srvRoot.visible = !1), (this.item().visible = !0));
      this.inlay = on;
      this.v.refreshSets(new Set([this.rack.sets.server]));
    }
    serverState({ lid = 0, lift = null, away = null, open = !1 } = {}) {
      if (!this.srv) return;
      let off = open || lid || lift || away,
        tgt = {};
      if ((lift && Object.assign(tgt, LIFTS[lift]), away)) for (let k in LIFTS[away]) tgt[k] = 330;
      this.st.lid = off ? 1 : 0;
      for (let name in this.srv.groups) {
        let id = "s-" + name,
          g = this.srv.groups[name],
          y = tgt[id] || 0,
          op = 1;
        if ((away && tgt[id] && (op = 0), name === "lid" && !this.keepLid && ((y = off ? 300 : 0), (op = off ? 0 : 1)), y !== (this.off[id] || 0))) {
          let from = g.position.y;
          ((this.off[id] = y),
            this.v.stop(g.userData.a),
            (g.userData.a = this.v.animate(
              1e3,
              (k) => {
                ((g.position.y = from + (y - from) * k), g.updateMatrixWorld(!0));
              },
              () => {
                ((this.v.shadowDirty = !0), this.v.invalidate());
              },
            )));
        }
        this.fade(id, op, op ? 500 : 900);
      }
    }
    psName(ru) {
      let m = LAYOUTS[this.layout].ps;
      for (let k in m) if (m[k] === ru) return +k;
      return null;
    }
    setLayout(L) {
      if (L === this.layout) return;
      this.layout = L;
      let v = this.v,
        { ps, filler } = this.rack.sets,
        cost = L === "cost",
        ch = [43, 6],
        move = (set, id, show2) => {
          let it = parts.get(id).item;
          (show2 && ((it.visible = !0), (it.offset.z = 620)), set.update((q) => !v.focusMatch(q)));
          let a = it.offset.z,
            b = show2 ? 0 : 620;
          v.animate(
            1e3,
            (k) => {
              ((it.offset.z = a + (b - a) * k), set.update((q) => !v.focusMatch(q)));
            },
            () => {
              (show2 || ((it.visible = !1), (it.offset.z = 0), set.update((q) => !v.focusMatch(q))), (v.shadowDirty = !0), v.invalidate(2));
            },
          );
        };
      for (let ru of ch) (move(ps, "ps:" + ru, !cost), setTimeout(() => move(filler, "filler:" + ru, cost), 250));
      this.setHidden([...this.hidden]);
    }
    initDots() {
      let g = new THREE.BufferGeometry();
      (g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(144), 3)),
        g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(144), 3)));
      let c = document.createElement("canvas");
      c.width = c.height = 64;
      let x = c.getContext("2d"),
        r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      (r.addColorStop(0, "rgba(255,255,255,1)"),
        r.addColorStop(0.3, "rgba(255,255,255,1)"),
        r.addColorStop(0.42, "rgba(255,255,255,.42)"),
        r.addColorStop(1, "rgba(255,255,255,0)"),
        (x.fillStyle = r),
        x.fillRect(0, 0, 64, 64));
      let m = new THREE.PointsMaterial({
          size: 46,
          map: new THREE.CanvasTexture(c),
          vertexColors: !0,
          transparent: !0,
          depthTest: !1,
          depthWrite: !1,
          toneMapped: !1,
          sizeAttenuation: !0,
        }),
        p = (this.dots = new THREE.Points(g, m));
      ((p.frustumCulled = !1), (p.visible = !1), p.layers.set(2), this.v.scene.add(p), (this.v.dots = p));
    }
    setFlow(name) {
      if (((this.flow = null), (this.dots.visible = !1), this.v.invalidate(), !name)) return null;
      let f = (FLOWX[name] || flows(this)[name])(),
        paths = f.paths.map((segs) => {
          let pts = [],
            col = [];
          for (let s of segs) {
            let c = curveOf(s.pts.map((p) => (s.local ? this.srvPt(p) : p.isVector3 ? p : V2(...p)))),
              n = Math.max(6, Math.round(c.getLength() / 14));
            for (let i = 0; i <= n; i++) (pts.push(c.getPointAt(i / n)), col.push(s.c.isColor ? s.c : new THREE.Color(COL[s.c])));
          }
          let L = [0];
          for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + pts[i].distanceTo(pts[i - 1]));
          return { pts, col, L, len: L[L.length - 1], w: segs.w };
        }),
        total = paths.reduce((a, p) => a + p.len, 0),
        N = Math.min(40, Math.max(22, Math.round(total / (f.gap || 90)))),
        used = 0;
      return (
        paths.forEach((p, i) => {
          ((p.n = i === paths.length - 1 ? Math.max(4, N - used) : Math.max(p.w === 0 ? 0 : p.w < 1 ? 1 : 4, Math.round(((N * p.len) / total) * (p.w ?? 1)))), (used += p.n));
        }),
        (this.flow = { paths, speed: f.speed || 230, N: used }),
        (this.dots.material.size = (f.size || 46) * 3.4),
        this.dots.geometry.setDrawRange(0, Math.min(48, used)),
        (this.dots.visible = !0),
        (f.keep && this.t0 != null) || (this.t0 = null),
        f.legend
      );
    }
    srvPt(p) {
      let q = p.isVector3 ? p.clone() : V2(...p);
      return ((q.z += SRV_Z + SLIDE), (q.y += this.item().pos.y), q);
    }
    stepFlow(t) {
      let f = this.flow;
      if (!f) return !1;
      let still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.t0 ??= t;
      let s = still ? 0 : ((t - this.t0) / 1e3) * f.speed,
        P = this.dots.geometry.attributes.position,
        C = this.dots.geometry.attributes.color,
        k = 0;
      for (let p of f.paths)
        for (let i = 0; i < p.n; i++) {
          let d = (s + (i * p.len) / p.n) % p.len,
            a = 0,
            b = p.L.length - 1;
          for (; b - a > 1;) {
            let m = (a + b) >> 1;
            p.L[m] <= d ? (a = m) : (b = m);
          }
          let u = (d - p.L[a]) / Math.max(1e-6, p.L[b] - p.L[a]),
            A = p.pts[a],
            B2 = p.pts[b];
          P.setXYZ(k, A.x + (B2.x - A.x) * u, A.y + (B2.y - A.y) * u, A.z + (B2.z - A.z) * u);
          let c = p.col[a];
          (C.setXYZ(k, c.r, c.g, c.b), k++);
        }
      return ((P.needsUpdate = C.needsUpdate = !0), !still);
    }
  },
  COL = { power: 15768064, cool: 1340640, warm: 14693151, nv: 4168459, net: 9060348, mgmt: 5858155, ib: 0x7b3fc4, sto: 0xe07b10, inb: 0x0f9a94, oob: 0x6b757b, air: 0x3fa9c4 },
  cssCol = (c) => "#" + COL[c].toString(16).padStart(6, "0");
function flows(st) {
  let ys = (n) => ruY(srvRU(n)) + 24,
    yn = (n) => ruY(nvlRU(n)) + 26,
    c = srvCurves,
    L = (pts, col) => ({ pts, c: col, local: !0 }),
    W = (pts, col) => ({ pts, c: col }),
    y42 = ruY(42) + 22,
    power = [["power", "Power"]],
    cool = [["cool", "Cool liquid"]],
    warm = [["warm", "Warm liquid"]],
    both = [
      ["cool", "Cool liquid"],
      ["warm", "Warm liquid"],
    ],
    nvPath = (a, b, x) => [
      W(
        [
          [x, a, -250],
          [x, a, -380],
          [x, a, -470],
          [x, (a + b) / 2, -480],
          [x, b, -470],
          [x, b, -380],
          [x * 0.6, b, -150],
        ],
        "nv",
      ),
    ],
    nvlCool = (n) => {
      let y = yn(n);
      return [
        W(
          [
            [-202, y - 260, -519],
            [-202, y - 60, -519],
            [-202, y, -500],
            [-202, y, -400],
            [-190, y, -200],
            [-90, y, -80],
            [0, y, -50],
          ],
          "cool",
        ),
        W(
          [
            [0, y, -50],
            [90, y, -80],
            [190, y, -200],
            [202, y, -400],
            [202, y, -500],
            [202, y - 60, -519],
            [202, y - 260, -519],
          ],
          "warm",
        ),
      ];
    },
    mg = (n, x, p) => {
      let y = ruY(srvRU(n)) + 26,
        z = 470,
        t = ruY(46) + 22;
      return [
        W(
          [
            [57, y, 372],
            [70, y, 430],
            [120, y - 6, z],
            [x - 20, y, z],
            [x, y + 60, z],
            [x, (y + t) / 2, z],
            [x, t - 60, z],
            [x - 26, t, z],
            [p + 30, t, 440],
            [p, t, 372],
          ],
          "mgmt",
        ),
      ];
    };
  return {
    powerWhip: () => ({ paths: [[W(curves.whip42, "power")]], legend: power, size: 44 }),
    powerShelf: () => ({
      paths: [
        [
          W(
            [
              [113, y42, -420],
              [113, y42, -300],
              [90, y42, -60],
              [0, y42, 60],
              [-90, y42, -60],
              [-60, y42, -300],
              [0, y42, -380],
              [0, y42, -470],
            ],
            "power",
          ),
          W(
            [
              [0, y42, -470],
              [0, y42 - 200, -470],
              [0, y42 - 420, -470],
            ],
            "power",
          ),
        ],
      ],
      legend: power,
      size: 30,
      gap: 60,
    }),
    powerBus: () => ({
      paths: [
        [
          W(
            [
              [0, 2e3, -470],
              [0, 1500, -470],
              [0, 1150, -470],
            ],
            "power",
          ),
        ],
        [
          W(
            [
              [0, 380, -470],
              [0, 800, -470],
              [0, 1120, -470],
            ],
            "power",
          ),
        ],
      ],
      legend: power,
      size: 58,
    }),
    srvClip: () => ({
      paths: [
        [
          L(
            [
              [0, 22, -230],
              [0, 22, -120],
              [0, 22, -60],
              [0, 24, 0],
              [4, 30, 40],
            ],
            "power",
          ),
        ],
      ],
      legend: power,
      size: 14,
      speed: 60,
      gap: 12,
    }),
    srvRed: () => ({ paths: [[L(c.busIn, "power"), L(c.red, "power")]], legend: power, size: 20, speed: 90, gap: 26 }),
    srvBoards: () => ({ paths: [[L(c.pdbA, "power")], [L(c.pdbB, "power")]], legend: power, size: 20, speed: 90, gap: 26 }),
    coolHose: () => ({
      paths: [
        [
          W(
            [
              [-78, 150, -330],
              [-78, 150, -480],
              ...curves.hoseSupply.slice(1, -1),
              [-98, 281, -552],
              [-104, 281, -522],
              [-150, 281, -519],
              [-196, 284, -519],
              [-202, 320, -519],
              [-202, 480, -519],
            ],
            "cool",
          ),
        ],
      ],
      legend: cool,
      size: 26,
      speed: 130,
      gap: 34,
    }),
    coolUp: () => ({
      paths: [
        [
          W(
            [
              [-150, 281, -519],
              [-196, 284, -519],
              [-202, 330, -519],
              [-202, 1100, -519],
              [-202, 2060, -519],
            ],
            "cool",
          ),
        ],
      ],
      legend: cool,
      size: 56,
    }),
    srvIn: () => ({
      paths: [
        [
          L(
            [
              [-203, 26, -190],
              [-203, 26, -60],
              [-203, 26, 20],
            ],
            "cool",
          ),
          L(c.hoseIn, "cool"),
          L(
            [
              [-206, 22, 328],
              [-205, 22, 336],
              [-190, 23, 339],
              [-119, 23, 339],
            ],
            "cool",
          ),
          L(c.inA, "cool"),
        ],
        [
          L(
            [
              [-206, 22, 330],
              [-205, 22, 352],
              [-190, 23, 361],
              [-119, 22, 361],
            ],
            "cool",
          ),
          L(c.inB, "cool"),
        ],
      ],
      legend: cool,
      size: 20,
      speed: 80,
      gap: 40,
    }),
    srvPlates: () => ({
      paths: [
        [L(c.inA.slice(-6), "cool"), L(c.plateA.slice(0, 6), "cool"), L(c.plateA.slice(5), "warm"), L(c.outA.slice(0, 5), "warm")],
        [L(c.inB.slice(-5), "cool"), L(c.plateB.slice(0, 6), "cool"), L(c.plateB.slice(5), "warm"), L(c.outB.slice(0, 5), "warm")],
      ],
      legend: both,
      size: 16,
      speed: 70,
      gap: 28,
    }),
    warmDown: () => ({
      paths: [
        [
          W(
            [
              [202, 2060, -519],
              [202, 1100, -519],
              [202, 330, -519],
              [196, 284, -519],
              [150, 281, -519],
            ],
            "warm",
          ),
        ],
      ],
      legend: warm,
      size: 56,
    }),
    warmHose: () => ({
      paths: [
        [
          W(
            [
              [202, 480, -519],
              [202, 320, -519],
              [196, 284, -519],
              [150, 281, -519],
              [104, 281, -522],
              ...curves.hoseReturn,
              [-108, 206, -480],
              [-108, 206, -330],
            ],
            "warm",
          ),
        ],
      ],
      legend: warm,
      size: 26,
      speed: 130,
      gap: 34,
    }),
    coolNvl: () => ({ paths: [nvlCool(8), nvlCool(5), nvlCool(2)], legend: both, size: 44, speed: 170 }),
    nvlink: () => ({ paths: [nvPath(ys(14), yn(5), 70), nvPath(yn(5), ys(4), -145)], legend: [["nv", "NVLink data"]], size: 46, speed: 230 }),
    net: () => ({ paths: [[L(c.netA, "net")], [L(c.netB, "net")]], legend: [["net", "External network"]], size: 22, speed: 110, gap: 40 }),
    mgmt: () => ({ paths: [mg(14, 262, 90), mg(4, 284, -60)], legend: [["mgmt", "Management"]], size: 50, speed: 260 }),
  };
}
export { FLOWX, SLIDE, V2, LIFTS, Stage, COL, cssCol, flows };
