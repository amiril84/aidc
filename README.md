# AI data center in 3D

A free course about AI data centers, in interactive 3D: rack, power, cooling, network, building and delivery. 41 short chapters, 279 steps and 80 questions. It runs in the browser, on one page. The repository itself has no analytics; the host of the site may count visits.

**Open it: https://aidc.masaril.dev**

You can also download this repository and open `public/index.html` from your disk.

## Disclaimer

This is an independent learning project. It is not made, checked or sponsored by Dell, NVIDIA, Vertiv or any other company named in it. Product names and trademarks belong to their owners.

The facts come from public documents. The steps name their source, and statements that are assumed or are our own reading are marked. The list with links is in the course, under Menu, About and sources. Models and pictures are drawn for this course and are simplified. For real work, use the current manuals and the plan of your vendor.

Found a mistake? Open an issue.

## Build

You need Node.js 20 or newer.

```
npm install
npm run build
npm test
```

`npm run build` writes the whole site to `public/`. The built site is in this repository, so a host only has to serve that folder.

| I want to change | File |
|---|---|
| Words of the course | `src/text*.js` |
| Order of the chapters | `src/order.js` |
| About and sources | `src/text_about.js` |
| 3D models | `src/rack.js`, `src/server.js`, `src/cdu.js`, `src/pod.js`, `src/hall.js`, `src/campus.js` and others |
| Animations | `src/ready.js`, `src/areas.js`, `src/fibre.js`, `src/powerfilms.js`, `src/place.js`, `src/halls.js` |
| Faces of the devices | `tools/draw_faces.py` draws them to `assets/` |
| Home page | `landing/site.json` (words), `landing/template.html` (design) |

In the source, chapters have fixed ids. `src/order.js` gives each id its number on the page, and `{c18}` in a text becomes the number of the chapter with id 18.

## Deploy

The site is a folder of static files. `wrangler.jsonc` serves it as a Cloudflare Worker with static assets: `npx wrangler deploy`.

## Third-party software

[three.js](https://threejs.org) (MIT licence) and the [Archivo](https://github.com/Omnibus-Type/Archivo) typeface (SIL Open Font License, see `public/fonts/OFL.txt`).
