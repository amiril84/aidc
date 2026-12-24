// Builds the home page: node build-landing.mjs. The chapter list comes from the texts of the course, so it is always the same as in the menu.
import fs from "fs"; import vm from "vm";
const site = JSON.parse(fs.readFileSync("landing/site.json", "utf8")), w = {}, ctx = vm.createContext({ window: w });
const files = fs.readFileSync("build.mjs", "utf8").match(/\[("text\.js"[^\]]*)\]/)[1].match(/[\w.]+\.js/g);
for (const f of files) if (fs.existsSync("src/" + f)) vm.runInContext(fs.readFileSync("src/" + f, "utf8"), ctx);
const T = w.PAGE_TEXT, esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"), url = "learn/index.html";
const parts = T.groups.map(([name, a, b]) => {
  const [, letter, title] = name.match(/^(\w)\. (.*)$/);
  const li = T.chapters.slice(a, b).map((c, i) => `<li><a href="${url}#lesson-${a + i + 1}-1" data-id="${c.id}"><span class="n">${a + i + 1}</span><span>${esc(c.title)}</span></a></li>`).join("");
  return `<section class="part"><div class="ph"><h3><span class="let">${letter}</span>${esc(title)}</h3><p>${esc(site.parts[letter])}</p></div><ol start="${a + 1}">${li}</ol></section>`;
}).join("\n");
const steps = T.chapters.reduce((n, c) => n + c.steps.length, 0), quiz = T.chapters.reduce((n, c) => n + c.quiz.length, 0);
const fill = (s) => s.replaceAll("{chapters}", T.chapters.length).replaceAll("{steps}", steps).replaceAll("{quiz}", quiz);
const scales = site.scales.map((s, i) => `<label><input type="radio" name="scale" value="${i}"${i === site.first ? " checked" : ""}><span class="tick"></span><span class="nm">${esc(s.name)}</span></label>`).join("");
const pics = site.scales.map((s, i) => `<img src="img/${s.img}.webp" width="${s.w || 1600}" height="${s.h || 1000}" alt="${esc(s.alt)}" class="${s.wide ? "wide " : ""}${i === site.first ? "on" : i < site.first ? "near" : "far"}"${i === site.first ? ' fetchpriority="high"' : ' loading="lazy"'}>`).join("");
const caps = site.scales.map((s, i) => `<p${i === site.first ? "" : " hidden"}><b>${esc(s.title)}</b> ${esc(s.text)} <a href="${url}#${s.link}">${esc(s.open)}</a></p>`).join("");
const shots = site.shots.map((s) => `<figure><a href="${url}#${s.link}"><img src="img/${s.img}.webp" width="1366" height="768" loading="lazy" alt="${esc(s.alt)}"></a><figcaption><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></figcaption></figure>`).join("\n");
const V = { head: site.head, title: esc(site.title), desc: esc(fill(site.desc)), brand: esc(site.brand), nav: site.nav, h1: esc(site.h1), lead: esc(fill(site.lead)), scales, pics, caps, parts, shots, chaptersTitle: esc(site.chaptersTitle), chaptersText: esc(fill(site.chaptersText)), insideTitle: esc(site.insideTitle), about: site.about, foot: site.foot, last: T.chapters.length };
const html = fs.readFileSync("landing/template.html", "utf8").replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in V)) throw new Error("missing " + k); return V[k]; });
fs.mkdirSync("public/img", { recursive: true }); fs.mkdirSync("public/fonts", { recursive: true });
for (const d of ["img", "fonts"]) for (const f of fs.readdirSync("landing/" + d)) fs.copyFileSync(`landing/${d}/${f}`, `public/${d}/${f}`);
for (const f of fs.existsSync("landing/root") ? fs.readdirSync("landing/root") : []) fs.copyFileSync("landing/root/" + f, "public/" + f);
fs.writeFileSync("public/index.html", html); console.log("public/index.html", (html.length / 1e3).toFixed(0) + " kB");
