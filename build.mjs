// Build: npm install, then node build.mjs [output file]
import { build } from "esbuild"; import fs from "fs"; import path from "path";
const out = process.argv[2] || "public/learn/index.html";
const r = await build({ entryPoints: ["src/main.js"], bundle: true, write: false, format: "iife", target: "es2022", minifyWhitespace: false, legalComments: "none",
  loader: { ".jpg": "dataurl", ".webp": "dataurl", ".png": "dataurl", ".svg": "dataurl" }, logLevel: "warning" });
const app = r.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const text = ["text.js", "text_b.js", "text_c.js", "text_d.js", "text_e.js", "text_f.js", "text_g.js", "text_h.js", "text_i.js", "text_about.js", "order.js"].filter((f) => fs.existsSync("src/" + f)).map((f) => fs.readFileSync("src/" + f, "utf8")).join("\n");
let html = fs.readFileSync("src/page.html", "utf8");
html = html.replace("/*TEXT*/", () => text).replace("/*APP*/", () => app);
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html); console.log(out, (html.length / 1e6).toFixed(2) + " MB");
