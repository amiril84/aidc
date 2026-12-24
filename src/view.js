import { BackSide, Box3, BoxGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, NeutralToneMapping, PCFShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry, Raycaster, SRGBColorSpace, Scene, ShadowMaterial, SphereGeometry, Spherical, Vector2, Vector3, WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { M, ghostMats, onTexture, parts } from "./engine.js";

var reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches || window.__reduced;
function studio() {
  let s = new Scene(),
    g = new SphereGeometry(10, 48, 24),
    c = [],
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let y = p.getY(i) / 10,
      v = y > 0 ? 0.62 + 0.5 * Math.pow(y, 0.8) : 0.62 + 0.34 * y;
    c.push(v, v * 1.004, v * 1.01);
  }
  (g.setAttribute("color", new Float32BufferAttribute(c, 3)), s.add(new Mesh(g, new MeshBasicMaterial({ vertexColors: !0, side: BackSide }))));
  let box = (x, y, z, w, h, d, i) => {
    let m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(i, i, i) }));
    (m.position.set(x, y, z), m.lookAt(0, 0, 0), s.add(m));
  };
  for (let z of [1, -1]) (box(-5, 4.5, z * 5, 2.6, 1.4, 0.1, 3.2), box(5, 4.5, z * 5, 2.6, 1.4, 0.1, 3.2), box(0, 1, z * 8.5, 0.5, 5, 0.1, 0.15));
  return (box(0, 8.5, 0, 5, 2.2, 0.1, 2.6), s);
}
var View = class {
  constructor(canvas) {
    this.canvas = canvas;
    let r = (this.r = new WebGLRenderer({ canvas, antialias: !0, alpha: !0, powerPreference: "high-performance", preserveDrawingBuffer: !!window.__keep }));
    (r.setPixelRatio(Math.min(devicePixelRatio, 2)),
      r.setClearColor(0, 0),
      (r.outputColorSpace = SRGBColorSpace),
      (r.toneMapping = NeutralToneMapping),
      (r.toneMappingExposure = 1),
      (r.shadowMap.enabled = !0),
      (r.shadowMap.type = PCFShadowMap),
      (r.shadowMap.autoUpdate = !1),
      (r.autoClear = !1),
      (this.scene = new Scene()));
    let pm = new PMREMGenerator(r);
    ((this.scene.environment = pm.fromScene(studio(), 0.03).texture),
      (this.scene.environmentIntensity = 0.6),
      pm.dispose(),
      (this.cam = new PerspectiveCamera(28, 1, 20, 24e3)),
      this.cam.position.set(-3e3, 2200, 5200));
    let sun = (this.sun = new DirectionalLight(16777215, 0.55));
    ((sun.castShadow = !0),
      sun.shadow.mapSize.set(2048, 2048),
      (sun.shadow.radius = 5),
      (sun.shadow.normalBias = 1.2),
      (sun.shadow.bias = -4e-4),
      this.scene.add(sun, sun.target));
    let fill2 = (this.fill = new DirectionalLight(16777215, 0.62));
    this.scene.add(fill2, fill2.target);
    let back = new DirectionalLight(16777215, 0.5);
    (back.position.set(1500, 1800, -3200), (this.back = back), this.scene.add(back));
    for (let l of [sun, fill2, back]) l.layers.enableAll();
    let ground = new Mesh(new PlaneGeometry(9e3, 9e3), new ShadowMaterial({ opacity: 0.16 }));
    (ground.rotateX(-Math.PI / 2),
      (ground.position.y = -0.5),
      (ground.receiveShadow = !0),
      (ground.visible = !1),
      (this.ground = ground),
      this.scene.add(ground));
    let c = document.createElement("canvas");
    c.width = c.height = 128;
    let x = c.getContext("2d"),
      g = x.createRadialGradient(64, 64, 8, 64, 64, 64);
    (g.addColorStop(0, "rgba(40,48,52,.42)"),
      g.addColorStop(0.55, "rgba(40,48,52,.2)"),
      g.addColorStop(1, "rgba(40,48,52,0)"),
      (x.fillStyle = g),
      x.fillRect(0, 0, 128, 128),
      (this.blob = new Mesh(new PlaneGeometry(1250, 1850), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: !0, depthWrite: !1 }))),
      this.blob.rotateX(-Math.PI / 2),
      (this.blob.position.y = 0.2),
      this.scene.add(this.blob),
      (this.depthOnly = new MeshBasicMaterial({ colorWrite: !1, side: DoubleSide })));
    let ctl = (this.ctl = new OrbitControls(this.cam, canvas));
    ((ctl.enableDamping = !reduced()),
      (ctl.dampingFactor = 0.12),
      (ctl.rotateSpeed = 0.7),
      (ctl.panSpeed = 0.7),
      (ctl.zoomSpeed = 0.9),
      (ctl.zoomToCursor = !1),
      (ctl.minPolarAngle = 0.12),
      (this.pr = Math.min(devicePixelRatio, 2)),
      (this.mode = "rack"),
      (this.dirty = 3),
      (this.shadowDirty = !0),
      (this.anims = new Set()),
      (this.onFrame = []),
      (this.inset = { l: 0, r: 0, t: 0, b: 0 }),
      (this.off = new Vector2()),
      (this.ghostOn = !1),
      (this.ghostLevel = 1),
      ctl.addEventListener("change", () => {
        (this.clamp(), this.invalidate());
      }),
      ctl.addEventListener("start", () => {
        (this.stopCam(), (this.userMoved = !0));
      }),
      (onTexture.cb = () => this.invalidate(2)),
      this.lights("rack"),
      this.resize(),
      addEventListener("resize", () => {
        (this.resize(), this.onResize?.());
      }));
    let loop = (t) => {
      (this.tick(t), window.__manual || requestAnimationFrame(loop));
    };
    ((this.loop = loop), requestAnimationFrame(loop));
  }
  lights(mode, c = new Vector3(0, 1150, 0)) {
    let s = this.sun,
      R = mode === "rack";
    ((s.intensity = R ? 0.85 : 1.15),
      (this.fill.intensity = R ? 1.2 : 0.4),
      (this.back.intensity = R ? 0.85 : 0.4),
      (this.scene.environmentIntensity = R ? 0.62 : 0.55),
      (s.shadow.radius = R ? 5 : 4),
      (s.shadow.normalBias = R ? 1.2 : 0.35));
    let off = mode === "rack" ? [-1900, 2600, 3e3] : [-900, 2100, 900];
    (s.position.set(c.x + off[0], c.y + off[1], c.z + off[2]), s.target.position.copy(c));
    let cam = s.shadow.camera,
      q = mode === "rack" ? 1900 : 620;
    (Object.assign(cam, { left: -q, right: q, top: q, bottom: -q, near: 100, far: 8e3 }),
      cam.updateProjectionMatrix(),
      (this.fillC = c.clone()),
      (this.shadowDirty = !0),
      this.invalidate());
  }
  resize() {
    let w = this.canvas.clientWidth || innerWidth,
      h = this.canvas.clientHeight || innerHeight;
    ((this.w = w), (this.h = h), this.r.setSize(w, h, !1), (this.cam.aspect = w / h), this.applyOffset(), this.invalidate(2));
  }
  setPR() {
    (this.r.setPixelRatio(this.pr), this.r.setSize(this.w, this.h, !1));
  }
  applyOffset() {
    let { w, h } = this;
    (this.cam.setViewOffset(w, h, this.off.x, this.off.y, w, h), this.cam.updateProjectionMatrix());
  }
  invalidate(n = 1) {
    this.dirty = Math.max(this.dirty, n);
  }
  animate(ms, fn, done, ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)) {
    let a = { t0: null, ms: reduced() ? 0 : ms, fn, done, ease };
    return (this.anims.add(a), this.invalidate(), a);
  }
  stop(a) {
    this.anims.delete(a);
  }
  stopCam() {
    this.camAnim && (this.stop(this.camAnim), (this.camAnim = null));
  }
  tick(t) {
    let busy = !1;
    for (let a of [...this.anims]) {
      a.t0 ??= t;
      let k = a.ms <= 0 ? 1 : Math.min(1, (t - a.t0) / a.ms);
      (a.fn(a.ease(k), k), (busy = !0), k >= 1 && (this.anims.delete(a), a.done?.()));
    }
    this.ctl.enableDamping && this.ctl.enabled && !this.camAnim && this.ctl.update();
    for (let f of this.onFrame) f(t) && (busy = !0);
    busy && (this.dirty = Math.max(this.dirty, 1));
    let full = Math.min(devicePixelRatio, 2),
      cont = this.dirty > 0 && this.lastT && t - this.lastT < 250;
    (this.dirty > 0
      ? (cont &&
          ((this.avg = (this.avg || 16) * 0.9 + (t - this.lastT) * 0.1),
          this.avg > 36 && this.pr > 1 && ((this.pr = Math.max(1, this.pr * 0.8)), (this.avg = 20), this.setPR())),
        (this.lastT = t))
      : this.pr < full && t - this.lastT > 300 && ((this.pr = full), (this.avg = 16), this.setPR(), (this.dirty = 1)),
      this.dirty > 0 && (this.dirty--, this.draw(), this.afterDraw?.()));
  }
  draw() {
    let { r, scene: scene2, cam } = this;
    this.shadowDirty && ((r.shadowMap.needsUpdate = !0), (this.shadowDirty = !1), cam.layers.enableAll());
    let f = this.fill,
      d = (this._d ||= new Vector3());
    if (
      (d.set(0.45, 0.35, 1).applyQuaternion(cam.quaternion),
      f.position.copy(this.fillC).addScaledVector(d, 3e3),
      f.target.position.copy(this.fillC),
      f.target.updateMatrixWorld(),
      r.clear(),
      cam.layers.set(0),
      r.render(scene2, cam),
      this.ghostOn)
    ) {
      let e = scene2.environment;
      this.edgesOn && (cam.layers.set(3), r.render(scene2, cam)); // thin outlines of the ghosted parts (X-ray)
      (cam.layers.set(1),
        (scene2.overrideMaterial = this.depthOnly),
        r.render(scene2, cam),
        (scene2.overrideMaterial = null),
        r.render(scene2, cam),
        (scene2.environment = e));
    }
    ((this.dots?.visible || this.top || this.film) && (cam.layers.set(2), r.render(scene2, cam)), cam.layers.set(0), (this.frames = (this.frames || 0) + 1));
  }
  focus(ids) {
    let set = ids && (typeof ids === "function" || ids.length) ? ids : null, // a list of parts, or a function (X-ray)
      match = typeof set === "function" ? set : (id) => !set || set.some((q) => id === q || (!q.includes(":") && id.split(":")[0] === q) || (q.endsWith("*") && id.startsWith(q.slice(0, -1))));
    this.focusMatch = match;
    let had = this.ghostOn,
      sets = new Set(),
      any = !1;
    for (let p of parts.values()) {
      let g = !match(p.id);
      if ((g && (any = !0), p.set)) {
        sets.add(p.set);
        continue;
      }
      for (let m of p.meshes) (m.layers.set(g ? 1 : 0), (m.material = g ? M[m.userData.m].g : M[m.userData.m].s), (m.castShadow = m.userData.shadow && !g));
    }
    ((this.focusIds = set), this.refreshSets(sets));
    let apply = (v) => {
      this.ghostLevel = v;
      for (let g of ghostMats) g.opacity = v;
    };
    if ((this.stop(this.gAnim), any)) {
      this.ghostOn = !0;
      let from = had ? this.ghostLevel : 1;
      (apply(from), (this.gAnim = this.animate(420, (k) => apply(from + ((this.ghostTarget || 0.17) - from) * k))));
    } else had && ((this.ghostOn = !1), apply(1));
    ((this.shadowDirty = !0), this.invalidate(2));
  }
  refreshSets(sets) {
    let s = sets || new Set([...parts.values()].filter((p) => p.set).map((p) => p.set));
    for (let q of s) q.update((id) => !this.focusMatch(id));
    ((this.shadowDirty = !0), this.invalidate());
  }
  boxOf(ids) {
    let b = new Box3();
    for (let p of parts.values())
      for (let q of ids)
        if (p.id === q || (!q.includes(":") && p.kind === q)) {
          let x = p.box.clone();
          (p.ex && x.translate(p.ex), p.group && !p.set && (p.group.updateWorldMatrix(!0, !1), x.applyMatrix4(p.group.matrixWorld)), b.union(x));
        }
    return b;
  }
  poseFor(box, dir, pad = 1.08, inset2 = this.inset) {
    let c = box.getCenter(new Vector3()),
      d = dir.clone().normalize(),
      rt = (Math.abs(d.y) > 0.995 ? new Vector3(0, 0, -1) : new Vector3(0, 1, 0)).clone().cross(d).normalize(),
      u = d.clone().cross(rt),
      fw = this.w - inset2.l - inset2.r,
      fh = this.h - inset2.t - inset2.b,
      tanV = Math.tan((this.cam.fov * Math.PI) / 360),
      hv = (tanV * fh) / this.h,
      hh = (tanV * fw) / this.h,
      D = 0,
      cx = 0,
      cy = 0,
      pts = [];
    for (let i = 0; i < 8; i++) pts.push(new Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(c));
    for (let p of pts) {
      let z = p.dot(d);
      D = Math.max(D, z + (Math.abs(p.dot(rt)) * pad) / hh, z + (Math.abs(p.dot(u)) * pad) / hv);
    }
    return {
      target: c,
      pos: c.clone().addScaledVector(d, Math.max(D, this.ctl.minDistance)),
      off: new Vector2((inset2.r - inset2.l) / 2, (inset2.b - inset2.t) / 2),
    };
  }
  go(pose, ms = 1500, done) {
    (this.stopCam(), (this.userMoved = !1));
    let { cam, ctl } = this,
      t0 = ctl.target.clone(),
      s0 = new Spherical().setFromVector3(cam.position.clone().sub(t0)),
      s1 = new Spherical().setFromVector3(pose.pos.clone().sub(pose.target)),
      o0 = this.off.clone(),
      dt = s1.theta - s0.theta;
    dt = Math.atan2(Math.sin(dt), Math.cos(dt));
    let sp = new Spherical(),
      v = new Vector3(),
      moved = Math.abs(dt) > 1.6;
    ((this.pose = pose),
      (this.camAnim = this.animate(
        ms,
        (k) => {
          ctl.target.lerpVectors(t0, pose.target, k);
          let bump = moved ? Math.sin(Math.PI * k) * 0.18 : 0;
          (sp.set(Math.exp(Math.log(s0.radius) * (1 - k) + Math.log(s1.radius) * k) * (1 + bump), s0.phi + (s1.phi - s0.phi) * k, s0.theta + dt * k),
            sp.makeSafe(),
            cam.position.copy(ctl.target).add(v.setFromSpherical(sp)),
            cam.lookAt(ctl.target),
            this.off.lerpVectors(o0, pose.off, k),
            this.applyOffset());
        },
        () => {
          ((this.camAnim = null), ctl.update(), done?.());
        },
      )));
  }
  clamp() {
    if (this.camAnim) return;
    let { cam, ctl } = this,
      b = this.bounds;
    if (!b) return;
    (ctl.target.clamp(b.min, b.max), cam.position.y < 30 && (cam.position.y = 30));
    let k = this.keepOut;
    if (k && k.containsPoint(cam.position)) {
      let c = k.getCenter(new Vector3()),
        s = k.getSize(new Vector3()),
        q = cam.position.clone().sub(c),
        fx = s.x / 2 - Math.abs(q.x),
        fz = s.z / 2 - Math.abs(q.z);
      (fx < fz ? (cam.position.x = c.x + (Math.sign(q.x || 1) * s.x) / 2) : (cam.position.z = c.z + (Math.sign(q.z || 1) * s.z) / 2), cam.lookAt(ctl.target));
    }
  }
  pick(x, y, all = !1) {
    let q = new Vector2((x / this.w) * 2 - 1, -(y / this.h) * 2 + 1),
      rc = (this.rc ||= new Raycaster());
    (rc.layers.enableAll(), rc.setFromCamera(q, this.cam));
    let list = [];
    this.scene.traverseVisible((o) => {
      o.isMesh && o.userData.pick && list.push(o);
    });
    let hits = rc.intersectObjects(list, !1),
      id = (h) => (h.object.userData.set ? h.object.userData.set.itemAt(h.object.userData.ghost, h.instanceId)?.id : h.object.userData.part),
      SHELL = new Set(["frame", "side", "rails", "s-chassis", "s-cover"]),
      shell = (h) => SHELL.has((id(h) || "").split(":")[0]);
    if (all) return hits.map(id);
    this.pickGhost = !1;
    if (!hits.length) return null;
    if (this.edgesOn) {
      // X-ray or exploded: solid parts first, then ghosts, covers last
      let s = hits.find((h) => h.object.layers.mask === 1) || ((this.pickGhost = !0), hits.find((h) => !shell(h)) || hits[0]);
      return id(s);
    }
    if (this.ghostOn) {
      let s = hits.find((h) => h.object.layers.mask === 1);
      if (s) return id(s);
      if (shell(hits[0])) return null;
    }
    return hits.length ? id(hits[0]) : null;
  }
  project(v) {
    let p = v.clone().project(this.cam);
    return { x: ((p.x + 1) / 2) * this.w, y: ((1 - p.y) / 2) * this.h, behind: p.z > 1 };
  }
};
export { reduced, studio, View };
