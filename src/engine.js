import * as THREE from "three";
import { Box3, BoxGeometry, BufferAttribute, CanvasTexture, CatmullRomCurve3, CircleGeometry, CylinderGeometry, ExtrudeGeometry, InstancedMesh, LessEqualDepth, Matrix4, Mesh, MeshStandardMaterial, Path, PlaneGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, Shape, Texture, TorusGeometry, TubeGeometry, Vector2, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { TEX } from "./tex.js";

var M = {},
  ghostMats = [],
  maxAniso = 8,
  onTexture = { cb: () => {} };
function def(name, p, opt = {}) {
  let s = new MeshStandardMaterial({ roughness: 0.55, metalness: 0.2, ...p }),
    g = s.clone();
  return (
    (g.transparent = !0),
    (g.depthWrite = !1),
    (g.depthFunc = LessEqualDepth),
    p.alphaTest && (g.alphaTest = 0.02),
    (M[name] = { s, g, tile: opt.tile, proj: opt.proj }),
    ghostMats.push(g),
    M[name]
  );
}
function imgTex(key) {
  let t = new Texture();
  ((t.colorSpace = SRGBColorSpace), (t.anisotropy = maxAniso));
  let im = new Image();
  return (
    (im.onload = () => {
      ((t.image = im), (t.needsUpdate = !0), onTexture.cb());
    }),
    (im.src = TEX[key]),
    t
  );
}
function canvasTex(w, h, draw, { repeat = !1, srgb = !0 } = {}) {
  let c = document.createElement("canvas");
  ((c.width = w), (c.height = h), draw(c.getContext("2d"), w, h));
  let t = new CanvasTexture(c);
  return (srgb && (t.colorSpace = SRGBColorSpace), (t.anisotropy = maxAniso), repeat && (t.wrapS = t.wrapT = RepeatWrapping), t);
}
var V = (x, y, z) => new Vector3(x, y, z);
function norm(g) {
  if (!g.index) {
    let n = g.attributes.position.count,
      a = new Uint32Array(n);
    for (let i = 0; i < n; i++) a[i] = i;
    g.setIndex(new BufferAttribute(a, 1));
  }
  g.attributes.uv || g.setAttribute("uv", new BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  for (let k of Object.keys(g.attributes)) ["position", "normal", "uv"].includes(k) || g.deleteAttribute(k);
  return (g.clearGroups(), g);
}
function tri(g, tile) {
  let p = g.attributes.position,
    n = g.attributes.normal,
    u = g.attributes.uv,
    [tx, ty] = Array.isArray(tile) ? tile : [tile, tile];
  for (let i = 0; i < p.count; i++) {
    let ax = Math.abs(n.getX(i)),
      ay = Math.abs(n.getY(i)),
      az = Math.abs(n.getZ(i)),
      a,
      b;
    (az >= ax && az >= ay ? ((a = p.getX(i)), (b = p.getY(i))) : ax >= ay ? ((a = p.getZ(i)), (b = p.getY(i))) : ((a = p.getX(i)), (b = p.getZ(i))),
      u.setXY(i, a / tx, b / ty));
  }
}
var Builder = class {
  constructor() {
    this.g = {};
  }
  add(m, geo) {
    if (!M[m]) throw new Error("no material " + m);
    return ((this.g[m] ||= []).push(norm(geo)), this);
  }
  box(m, x0, x1, y0, y1, z0, z1) {
    (x0 > x1 && ([x0, x1] = [x1, x0]), y0 > y1 && ([y0, y1] = [y1, y0]), z0 > z1 && ([z0, z1] = [z1, z0]));
    let g = new BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    return (g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), this.add(m, g));
  }
  rbox(m, x0, x1, y0, y1, z0, z1, r = 2, seg = 2) {
    (x0 > x1 && ([x0, x1] = [x1, x0]),
      y0 > y1 && ([y0, y1] = [y1, y0]),
      z0 > z1 && ([z0, z1] = [z1, z0]),
      (r = Math.min(r, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01)));
    let g = new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, seg, r);
    return (g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), this.add(m, g));
  }
  cyl(m, a, b, r, r2 = r, seg = 18, open = !1) {
    let A = V(...a),
      B2 = V(...b),
      d = B2.clone().sub(A),
      L = d.length(),
      g = new CylinderGeometry(r2, r, L, seg, 1, open);
    return (
      g.translate(0, L / 2, 0),
      g.applyQuaternion(new Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())),
      g.translate(A.x, A.y, A.z),
      this.add(m, g)
    );
  }
  disc(m, c, r, dir = [0, 0, 1], seg = 14) {
    let g = new CircleGeometry(r, seg);
    return (g.applyQuaternion(new Quaternion().setFromUnitVectors(V(0, 0, 1), V(...dir).normalize())), g.translate(...c), this.add(m, g));
  }
  ring(m, c, R, r, dir = [0, 0, 1], seg = 28, rs = 8) {
    let g = new TorusGeometry(R, r, rs, seg);
    return (g.applyQuaternion(new Quaternion().setFromUnitVectors(V(0, 0, 1), V(...dir).normalize())), g.translate(...c), this.add(m, g));
  }
  tube(m, pts, r, { seg, rad = 10, caps = !0, tension = 0.5, curve } = {}) {
    let c = curve || curveOf(pts, tension),
      n = seg || Math.max(8, Math.round(c.getLength() / Math.max(6, r * 1.6)));
    if ((this.add(m, new TubeGeometry(c, Math.min(n, 220), r, rad, !1)), caps)) {
      let a = c.getPointAt(0),
        b = c.getPointAt(1),
        ta = c.getTangentAt(0).negate(),
        tb = c.getTangentAt(1);
      (this.disc(m, a.toArray(), r, ta.toArray(), rad), this.disc(m, b.toArray(), r, tb.toArray(), rad));
    }
    return this;
  }
  face(m, x0, x1, y0, y1, z, face = "+z", uv = [0, 0, 1, 1]) {
    let g = new PlaneGeometry(x1 - x0, y1 - y0);
    (face === "-z" && g.rotateY(Math.PI), g.translate((x0 + x1) / 2, (y0 + y1) / 2, z));
    let u = g.attributes.uv;
    for (let i = 0; i < 4; i++) u.setXY(i, uv[0] + u.getX(i) * (uv[2] - uv[0]), uv[1] + u.getY(i) * (uv[3] - uv[1]));
    return this.add(m, g);
  }
  side(m, z0, z1, y0, y1, x, dir, uv = [0, 0, 1, 1]) {
    let g = new PlaneGeometry(z1 - z0, y1 - y0);
    (g.rotateY(dir > 0 ? Math.PI / 2 : -Math.PI / 2), g.translate(x, (y0 + y1) / 2, (z0 + z1) / 2));
    let u = g.attributes.uv;
    for (let i = 0; i < 4; i++) u.setXY(i, uv[0] + u.getX(i) * (uv[2] - uv[0]), uv[1] + u.getY(i) * (uv[3] - uv[1]));
    return this.add(m, g);
  }
  top(m, x0, x1, z0, z1, y, uv = [0, 0, 1, 1]) {
    let g = new PlaneGeometry(x1 - x0, z1 - z0);
    (g.rotateX(-Math.PI / 2), g.translate((x0 + x1) / 2, y, (z0 + z1) / 2));
    let u = g.attributes.uv;
    for (let i = 0; i < 4; i++) u.setXY(i, uv[0] + u.getX(i) * (uv[2] - uv[0]), uv[1] + u.getY(i) * (uv[3] - uv[1]));
    return this.add(m, g);
  }
  polyXZ(m, pts, y0, y1, { bevel = 0, holes = [], round = 0 } = {}) {
    let s = round ? roundShape(pts, round) : new Shape(pts.map((p) => new Vector2(p[0], -p[1])));
    for (let h of holes) s.holes.push(new Path(h.map((p) => new Vector2(p[0], -p[1]))));
    let g = new ExtrudeGeometry(s, {
      depth: y1 - y0 - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 2,
      curveSegments: 6,
    });
    return (g.rotateX(-Math.PI / 2), g.translate(0, y0 + bevel, 0), this.add(m, g));
  }
  polyXY(m, pts, z0, z1, { bevel = 0 } = {}) {
    let g = new ExtrudeGeometry(new Shape(pts.map((p) => new Vector2(...p))), {
      depth: z1 - z0 - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 2,
    });
    return (g.translate(0, 0, z0 + bevel), this.add(m, g));
  }
  polyZY(m, pts, x0, x1) {
    let g = new ExtrudeGeometry(new Shape(pts.map((p) => new Vector2(...p))), { depth: x1 - x0, bevelEnabled: !1 });
    g.applyMatrix4(new Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
    let ix = g.index;
    if (ix)
      for (let i = 0; i < ix.count; i += 3) {
        let a = ix.getX(i);
        (ix.setX(i, ix.getX(i + 1)), ix.setX(i + 1, a));
      }
    else
      for (let k of ["position", "uv"]) {
        let at = g.attributes[k],
          n = at.itemSize;
        for (let i = 0; i < at.count; i += 3)
          for (let c = 0; c < n; c++) {
            let a = at.array[i * n + c];
            ((at.array[i * n + c] = at.array[(i + 1) * n + c]), (at.array[(i + 1) * n + c] = a));
          }
      }
    return (g.computeVertexNormals(), g.translate(x0, 0, 0), this.add(m, g));
  }
  screw(x, y, z, r = 4, dir = [0, 0, 1], m = "screw") {
    return this.cyl(m, [x, y, z], [x + dir[0] * 1.6, y + dir[1] * 1.6, z + dir[2] * 1.6], r, r * 0.85, 12).disc(
      "hole",
      [x + dir[0] * 1.75, y + dir[1] * 1.75, z + dir[2] * 1.75],
      r * 0.42,
      dir,
      6,
    );
  }
  geos() {
    let o = {};
    for (let m in this.g) {
      let g = mergeGeometries(this.g[m], !1),
        d = M[m];
      if ((d.tile && tri(g, d.tile), d.proj)) {
        let p = g.attributes.position,
          u = g.attributes.uv,
          [x0, x1, y0, y1] = d.proj;
        for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - x0) / (x1 - x0), (p.getY(i) - y0) / (y1 - y0));
      }
      (g.computeBoundingBox(), g.computeBoundingSphere(), (o[m] = g));
    }
    return o;
  }
};
function curveOf(pts, tension = 0.5) {
  return new CatmullRomCurve3(
    pts.map((p) => (p.isVector3 ? p : V(...p))),
    !1,
    "centripetal",
    tension,
  );
}
function roundShape(pts, r) {
  let s = new Shape(),
    n = pts.length,
    P = pts.map((p) => new Vector2(p[0], -p[1]));
  for (let i = 0; i < n; i++) {
    let a = P[(i + n - 1) % n],
      b = P[i],
      c = P[(i + 1) % n],
      ba = a.clone().sub(b),
      bc = c.clone().sub(b),
      q = Math.min(r, ba.length() / 2.1, bc.length() / 2.1),
      p1 = b.clone().add(ba.normalize().multiplyScalar(q)),
      p2 = b.clone().add(bc.normalize().multiplyScalar(q));
    (i ? s.lineTo(p1.x, p1.y) : s.moveTo(p1.x, p1.y), s.quadraticCurveTo(b.x, b.y, p2.x, p2.y));
  }
  return (s.closePath(), s);
}
var parts = new Map(),
  kindOf = (id) => id.split(":")[0];
function addPart(id, builder, parent, { shadow = !0, pick = !0, home = !1 } = {}) {
  let p = parts.get(id) || { id, kind: kindOf(id), meshes: [], box: new Box3(), group: parent };
  parts.set(id, p);
  let geos = builder.geos();
  for (let m in geos) {
    let me = new Mesh(geos[m], M[m].s);
    ((me.userData = { part: id, m, shadow, pick }),
      (me.castShadow = shadow),
      (me.receiveShadow = !0),
      (me.matrixAutoUpdate = !1),
      parent.add(me),
      p.meshes.push(me),
      p.box.union(geos[m].boundingBox));
  }
  return p;
}
var dummy = new Matrix4(),
  InstSet = class {
    constructor(kind, builder, items, parent, { shadow = !0 } = {}) {
      ((this.items = items), (this.kind = kind), (this.pairs = []));
      let geos = builder.geos();
      this.lbox = new Box3();
      for (let m in geos) {
        this.lbox.union(geos[m].boundingBox);
        let pr = [];
        for (let gh of [0, 1]) {
          let im = new InstancedMesh(geos[m], gh ? M[m].g : M[m].s, items.length);
          (im.layers.set(gh),
            (im.castShadow = shadow && !gh),
            (im.receiveShadow = !0),
            (im.frustumCulled = !1),
            (im.userData = { set: this, ghost: gh, m, pick: !0 }),
            parent.add(im),
            pr.push(im));
        }
        this.pairs.push(pr);
      }
      for (let it of items) {
        ((it.offset = V(0, 0, 0)), (it.visible ??= !0), (it.alphaOut = 0));
        let p = { id: it.id, kind, set: this, item: it, meshes: [] };
        (Object.defineProperty(p, "box", { get: () => this.lbox.clone().translate(it.pos.clone().add(it.offset)) }), parts.set(it.id, p));
      }
      this.update(() => !1);
    }
    update(isGhost) {
      this.order = [[], []];
      for (let it of this.items) it.visible && this.order[isGhost(it.id) ? 1 : 0].push(it);
      let all = this.partial && [...this.order[0], ...this.order[1]];
      for (let pr of this.pairs)
        for (let gh of [0, 1]) {
          let im = pr[gh],
            o = all && this.partial.includes(im.userData.m) ? (gh ? [] : all) : this.order[gh]; // X-ray: some materials stay solid on every unit
          ((im.count = o.length),
            (im.visible = o.length > 0),
            o.forEach((it, i) => {
              (dummy.makeTranslation(it.pos.x + it.offset.x, it.pos.y + it.offset.y, it.pos.z + it.offset.z), im.setMatrixAt(i, dummy));
            }),
            (im.instanceMatrix.needsUpdate = !0),
            (im.boundingSphere = null));
        }
    }
    itemAt(ghost, i) {
      return this.order[ghost][i] || (ghost ? null : this.order[1][i - this.order[0].length]);
    }
  };
var rnd = (
  (s) => () =>
    (s = (s * 16807) % 2147483647) / 2147483647
)(4242);
function makeMaterials() {
  (def("paint", { color: 13883352, roughness: 0.5, metalness: 0.15 }),
    def("paint2", { color: 12830921, roughness: 0.55, metalness: 0.15 }),
    def("paintIn", { color: 11120561, roughness: 0.7, metalness: 0.1, envMapIntensity: 0.8 }),
    def("steel", { color: 13225423, roughness: 0.34, metalness: 0.75 }),
    def("sheet", { color: 14277853, roughness: 0.42, metalness: 0.35 }),
    def("sheetTop", { color: 12896715, roughness: 0.4, metalness: 0.5 }),
    def("sheetIn", { color: 9278357, roughness: 0.7, metalness: 0.25, envMapIntensity: 0.45 }),
    def("gap", { color: 2106148, roughness: 0.9, metalness: 0, envMapIntensity: 0.3 }),
    def("open", { color: 5659999, roughness: 0.75, metalness: 0.1, envMapIntensity: 0.7 }),
    def("dark", { color: 6712687, roughness: 0.6, metalness: 0.3 }),
    def("darker", { color: 3817024, roughness: 0.6, metalness: 0.3 }),
    def("cart", { color: 4869969, roughness: 0.55, metalness: 0.35 }),
    def("black", { color: 1776669, roughness: 0.55, metalness: 0.1 }),
    def("hole", { color: 1316118, roughness: 0.9, metalness: 0 }),
    def("fan", { color: 3619130, roughness: 0.55, metalness: 0.05 }),
    def("floorIn", { color: 11844027, roughness: 0.55, metalness: 0.25, envMapIntensity: 0.8 }),
    def("blueLt", { color: 4165586, roughness: 0.5, metalness: 0.05 }),
    def("rubber", { color: 2829356, roughness: 0.48, metalness: 0.02 }),
    def("cable", { color: 2960942, roughness: 0.55, metalness: 0.02 }),
    def("screw", { color: 12172735, roughness: 0.35, metalness: 0.8 }),
    def("cream", { color: 14537665, roughness: 0.5, metalness: 0.05 }),
    def("creamDk", { color: 12825492, roughness: 0.5, metalness: 0.15 }),
    def("tan", { color: 9930359, roughness: 0.5, metalness: 0.3 }),
    def("tanLt", { color: 13812917, roughness: 0.5, metalness: 0.15 }),
    def("gold", { color: 11043887, roughness: 0.35, metalness: 0.8 }),
    def("goldPcb", { color: 14725962, roughness: 0.4, metalness: 0.6 }),
    def("orange", { color: 14248223, roughness: 0.45, metalness: 0.05 }),
    def("blue", { color: 2381992, roughness: 0.45, metalness: 0.1 }),
    def("red", { color: 13701135, roughness: 0.38, metalness: 0.02 }),
    def("redDk", { color: 10816781, roughness: 0.4, metalness: 0.02 }),
    def("copper", { color: 15116403, roughness: 0.42, metalness: 0.35 }),
    def("copperTube", { color: 14451536, roughness: 0.22, metalness: 0.7 }),
    def("brass", { color: 12364620, roughness: 0.45, metalness: 0.4 }),
    def("white", { color: 15987954, roughness: 0.5, metalness: 0 }),
    def("ivory", { color: 15328200, roughness: 0.5, metalness: 0 }),
    def("screen", { color: 328965, roughness: 0.15, metalness: 0.1 }),
    def("chip", { color: 10133667, roughness: 0.22, metalness: 0.85 }),
    def("chipSub", { color: 2047276, roughness: 0.6, metalness: 0.1 }),
    def("caster", { color: 4145732, roughness: 0.7, metalness: 0.05 }));
  let face = (n, k, o = {}) => def(n, { map: imgTex(k), roughness: 0.55, metalness: 0.1, ...o });
  (face("f_srvF", "srvF"),
    face("f_srvR", "srvR"),
    face("f_psF", "psF"),
    face("f_psR", "psR"),
    face("f_pduF", "pduF"),
    face("f_pduR", "pduR"),
    face("f_irc", "ircF", { color: new THREE.Color(1.35, 1.38, 1.42) }),
    face("f_trimT", "trimT"),
    face("f_trimB", "trimB"),
    face("f_side", "sideP"),
    face("f_bf3", "bf3Top"),
    face("f_osfp", "osfpTop"),
    face("f_pdb", "pdbTop"),
    face("f_pcb", "pcbTop"),
    face("f_lbl", "lidLabel"),
    def("f_cdu", { map: imgTex("cduF"), roughness: 0.5, metalness: 0.1 }, { proj: [-219, 219, 97, 273.5] }));
  let perf = (bg, dot, n = 8) =>
    canvasTex(
      128,
      128,
      (c, w, h) => {
        ((c.fillStyle = bg), c.fillRect(0, 0, w, h));
        let s = w / n;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) ((c.fillStyle = dot), c.fillRect(i * s + s * 0.2, j * s + s * 0.2, s * 0.62, s * 0.62));
      },
      { repeat: !0 },
    );
  (def("perf", { map: perf("#d9dcdc", "#4c5254"), roughness: 0.5, metalness: 0.25 }, { tile: 32 }),
    def("perfDk", { map: perf("#5c6264", "#1c1e1f"), roughness: 0.5, metalness: 0.25 }, { tile: 32 }),
    def("perfLt", { map: perf("#e3e6e6", "#7d8486"), roughness: 0.5, metalness: 0.25 }, { tile: 32 }),
    def(
      "rail",
      {
        map: canvasTex(
          64,
          192,
          (c, w, h) => {
            ((c.fillStyle = "#585e60"), c.fillRect(0, 0, w, h));
            for (let i = 0; i < 3; i++) ((c.fillStyle = "#0e0f10"), c.fillRect(17, i * 64 + 17, 30, 30));
          },
          { repeat: !0 },
        ),
        roughness: 0.6,
        metalness: 0.3,
      },
      { tile: [18, 44.45] },
    ),
    def(
      "railIn",
      {
        map: canvasTex(
          128,
          512,
          (c, w, h) => {
            ((c.fillStyle = "#575d5f"), c.fillRect(0, 0, w, h), (c.fillStyle = "#121314"));
            for (let i = 0; i < 16; i++) c.fillRect(100, i * 32 + 7, 20, 18);
            c.fillStyle = "#35393b";
            for (let i = 0; i < 9; i++) c.fillRect(28 + (i % 2) * 14, i * 57 + 10, 12, 22);
            c.fillStyle = "#c9cdce";
            for (let y of [120, 330, 470]) (c.beginPath(), c.arc(60, y, 5, 0, 7), c.fill());
          },
          { repeat: !0 },
        ),
        roughness: 0.6,
        metalness: 0.3,
      },
      { tile: [44, 237] },
    ),
    def("slots", {
      map: canvasTex(
        256,
        64,
        (c, w, h) => {
          (c.clearRect(0, 0, w, h), (c.fillStyle = "#cfd3d4"), c.fillRect(0, 0, w, h), (c.globalCompositeOperation = "destination-out"));
          let r = (x, y, a, b) => c.fillRect(x, y, a, b);
          (r(78, 18, 66, 9), r(78, 38, 66, 9), r(178, 6, 10, 52), r(198, 6, 10, 52), r(228, 18, 24, 9), r(228, 38, 24, 9), r(24, 6, 9, 52), r(44, 6, 9, 52));
        },
        { repeat: !0 },
      ),
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.55,
      metalness: 0.15,
    }),
    def(
      "srb",
      {
        map: canvasTex(
          256,
          64,
          (c, w, h) => {
            ((c.fillStyle = "#d6dadb"), c.fillRect(0, 0, w, h), (c.fillStyle = "#4a5052"));
            for (let y of [16, 38]) (c.beginPath(), c.roundRect(24, y, 208, 11, 5), c.fill());
          },
          { repeat: !0 },
        ),
        roughness: 0.5,
        metalness: 0.25,
      },
      { tile: [50, 28] },
    ),
    def("f_sn", {
      map: canvasTex(2048, 210, (c, w, h) => {
        ((c.fillStyle = "#c4c9cb"), c.fillRect(0, 0, w, h), (c.fillStyle = "#25282a"), c.fillRect(0, h - 10, w, 10), (c.fillStyle = "#4c5254"));
        for (let x = 20; x < 1960; x += 13) c.fillRect(x, 16, 8, 12);
        let rj = (x, y, W, H2, up) => {
          ((c.fillStyle = "#6e7577"),
            c.fillRect(x, y, W, H2),
            (c.fillStyle = "#0c0d0e"),
            c.fillRect(x + 4, y + 4, W - 8, H2 - 8),
            (c.fillStyle = "#1f2325"),
            c.fillRect(x + W * 0.3, up ? y + H2 - 14 : y + 4, W * 0.4, 10),
            (c.fillStyle = "#5d5236"));
          for (let i = 0; i < 6; i++) c.fillRect(x + W * 0.26 + i * 4.2, up ? y + 8 : y + H2 - 14, 2, 6);
        };
        for (let g = 0; g < 3; g++) for (let i = 0; i < 8; i++) for (let r = 0; r < 2; r++) rj(48 + g * 548 + i * 66, 42 + r * 72, 62, 66, r);
        for (let i = 0; i < 2; i++)
          for (let r = 0; r < 2; r++) {
            let x = 1700 + i * 86,
              y = 42 + r * 72;
            ((c.fillStyle = "#7e8587"),
              c.fillRect(x, y, 82, 66),
              (c.fillStyle = "#101112"),
              c.fillRect(x + 6, y + 12, 70, 42),
              (c.fillStyle = "#3a3e40"),
              c.fillRect(x + 6, y + 44, 70, 6));
          }
        for (let i = 0; i < 4; i++) ((c.fillStyle = "#33383a"), c.beginPath(), c.arc(1905, 60 + i * 28, 6, 0, 7), c.fill());
        (rj(1948, 40, 64, 52, 0), (c.fillStyle = "#15181a"), c.fillRect(1950, 100, 60, 26), rj(1948, 134, 64, 52, 1));
      }),
      roughness: 0.55,
      metalness: 0.15,
    }),
    def("f_snR", {
      map: canvasTex(1024, 104, (c, w, h) => {
        ((c.fillStyle = "#d3d7d8"), c.fillRect(0, 0, w, h));
        let fan = (x, W) => {
          ((c.fillStyle = "#e2e5e5"), c.fillRect(x, 6, W, h - 12), (c.fillStyle = "#26292b"));
          for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) c.fillRect(x + 5 + (i * (W - 8)) / 7, 10 + j * 12.5, (W - 8) / 7 - 4, 7);
          ((c.fillStyle = "#d9571a"), c.fillRect(x + 6, 40, W - 12, 26));
        };
        for (let x of [92, 182, 272, 672]) fan(x, 84);
        c.fillStyle = "#6a7072";
        for (let x of [470, 560]) c.strokeRect(x, 30, 24, 40);
      }),
      roughness: 0.55,
      metalness: 0.15,
    }),
    def(
      "fins",
      {
        map: canvasTex(
          64,
          8,
          (c, w, h) => {
            let g = c.createLinearGradient(0, 0, w, 0);
            (g.addColorStop(0, "#0f1011"),
              g.addColorStop(0.35, "#0f1011"),
              g.addColorStop(0.42, "#55595b"),
              g.addColorStop(0.9, "#3b3e40"),
              g.addColorStop(1, "#0f1011"),
              (c.fillStyle = g),
              c.fillRect(0, 0, w, h));
          },
          { repeat: !0 },
        ),
        roughness: 0.5,
        metalness: 0.4,
      },
      { tile: [3.1, 3.1] },
    ),
    def(
      "pcb",
      {
        map: canvasTex(
          512,
          512,
          (c, w, h) => {
            ((c.fillStyle = "#0f3523"), c.fillRect(0, 0, w, h), (c.strokeStyle = "rgba(60,120,82,.3)"), (c.lineWidth = 1));
            for (let i = 0; i < 130; i++) {
              let x = rnd() * w,
                y = rnd() * h;
              (c.beginPath(), c.moveTo(x, y));
              for (let k = 0; k < 4; k++) (rnd() > 0.5 ? (x += (rnd() - 0.5) * 90) : (y += (rnd() - 0.5) * 90), c.lineTo(x, y));
              c.stroke();
            }
            for (let i = 0; i < 420; i++) {
              c.fillStyle = ["#c08a45", "#d8b06a", "#8c9a92", "#0f1a14"][i % 4];
              let s = 1.5 + rnd() * 3;
              c.fillRect(rnd() * w, rnd() * h, s, s * (rnd() > 0.5 ? 1 : 2));
            }
            for (let i = 0; i < 46; i++)
              ((c.fillStyle = ["#0f1210", "#1b1f1d", "#2b2f2d"][i % 3]), c.fillRect(rnd() * w, rnd() * h, 8 + rnd() * 18, 6 + rnd() * 12));
          },
          { repeat: !0 },
        ),
        roughness: 0.55,
        metalness: 0.1,
      },
      { tile: 95 },
    ),
    def("floor", { color: 16777215 }));
}
export { M, ghostMats, maxAniso, onTexture, def, imgTex, canvasTex, V, norm, tri, Builder, curveOf, roundShape, parts, kindOf, addPart, dummy, InstSet, rnd, makeMaterials };
