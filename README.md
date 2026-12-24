# AI data center in 3D

A free, interactive course that explains how an AI data center works, from one chip to the whole campus. Take a rack apart, follow the power and the coolant, send data through the network, and check if a site is ready for the racks.

**Open the course: [aidc.masaril.dev](https://aidc.masaril.dev)**

[![Home page: a rack taken apart in 3D](landing/img/share.jpg)](https://aidc.masaril.dev)

41 short chapters, 279 steps and 80 quiz questions, in simple English. Nothing to install and no account.

- [What you can do](#what-you-can-do)
- [Chapters](#chapters)
- [Use it](#use-it)
- [Sources and accuracy](#sources-and-accuracy)
- [Build it yourself](#build-it-yourself)
- [How the code is organised](#how-the-code-is-organised)
- [Change the course](#change-the-course)
- [Deploy](#deploy)
- [Known limits](#known-limits)
- [Disclaimer](#disclaimer)

## Who it is for

People who plan, sell, build, deliver or run AI infrastructure and want to see how the parts fit together: project managers, engineers who are new to liquid cooling or GPU networks, facility teams and students. You do not need to know anything about data centers before you start.

The example rack is a Dell IR9048 with 18 XE9712 servers (NVIDIA GB300 NVL72, 72 GPUs). The example cluster is an NVIDIA DGX SuperPOD.

## What you can do

| | |
|---|---|
| ![X-ray view of the rack with only the liquid parts](landing/img/s_xray.webp) | **Look inside.** Take the rack, a server or a cooling unit apart, or turn on X-ray to see one system at a time: power, liquid, air, NVLink, network or management. Click a part to read what it does and why it matters. |
| ![The power path from the grid to the racks](landing/img/s_film.webp) | **Watch it happen.** Short animations show the way of the power, the tests before start, and what goes wrong when a step is missed. Switch off a power train or the grid and see what still runs. |
| ![The traffic lab with one path between two racks](landing/img/s_traffic.webp) | **Try it.** Send data between two servers, let a switch fail, run a cooling unit, cut a fibre route, plan several halls, and decide go or no-go. |

There is also a search, a glossary with 90 terms, and a short quiz at the end of almost every chapter.

## Chapters

| Part | What it covers | Chapters |
|---|---|---|
| **A. Rack** | What is in the rack, and how the servers work as one computer. | 1. [The big picture](https://aidc.masaril.dev/learn/#lesson-1-1)<br>2. [The front of the rack](https://aidc.masaril.dev/learn/#lesson-2-1)<br>3. [The back of the rack](https://aidc.masaril.dev/learn/#lesson-3-1)<br>4. [Inside one server](https://aidc.masaril.dev/learn/#lesson-4-1)<br>5. [Follow the data](https://aidc.masaril.dev/learn/#lesson-5-1)<br>6. [The server as a live map](https://aidc.masaril.dev/learn/#lesson-6-1)<br>7. [Inside an NVLink switch chip](https://aidc.masaril.dev/learn/#lesson-7-1)<br>8. [What hangs above the rack](https://aidc.masaril.dev/learn/#lesson-8-1)<br>9. [What a deployment PM should watch](https://aidc.masaril.dev/learn/#lesson-9-1) |
| **B. Power** | From the power grid to the busbar behind the servers. | 10. [Follow the power](https://aidc.masaril.dev/learn/#lesson-10-1)<br>11. [Power, from grid to rack](https://aidc.masaril.dev/learn/#lesson-11-1) |
| **C. Cooling** | From the cold plate on the chip to the chillers outside. | 12. [Follow the coolant](https://aidc.masaril.dev/learn/#lesson-12-1)<br>13. [Meet the CDU](https://aidc.masaril.dev/learn/#lesson-13-1)<br>14. [The CDU and the building’s water](https://aidc.masaril.dev/learn/#lesson-14-1)<br>15. [Install the CDU](https://aidc.masaril.dev/learn/#lesson-15-1)<br>16. [Commission the CDU](https://aidc.masaril.dev/learn/#lesson-16-1)<br>17. [Cooling the whole hall](https://aidc.masaril.dev/learn/#lesson-17-1)<br>18. [Inside the in-row CDU](https://aidc.masaril.dev/learn/#lesson-18-1)<br>19. [Install and start the in-row CDU](https://aidc.masaril.dev/learn/#lesson-19-1) |
| **D. SuperPOD** | Eight racks and more, joined by fast networks. | 20. [From one rack to a SuperPOD](https://aidc.masaril.dev/learn/#lesson-20-1)<br>21. [GPU to GPU, inside and between racks](https://aidc.masaril.dev/learn/#lesson-21-1)<br>22. [Storage and management](https://aidc.masaril.dev/learn/#lesson-22-1)<br>23. [The real room](https://aidc.masaril.dev/learn/#lesson-23-1)<br>24. [Six ports, two jobs](https://aidc.masaril.dev/learn/#lesson-24-1)<br>25. [The whole network, live](https://aidc.masaril.dev/learn/#lesson-25-1)<br>26. [Traffic lab](https://aidc.masaril.dev/learn/#lesson-26-1) |
| **E. Campus and building** | The site, the rooms, and the two ways in for power and fibre. | 27. [The campus from above](https://aidc.masaril.dev/learn/#lesson-27-1)<br>28. [Inside the building](https://aidc.masaril.dev/learn/#lesson-28-1)<br>29. [Walk through the data hall](https://aidc.masaril.dev/learn/#lesson-29-1)<br>30. [What the UPS protects](https://aidc.masaril.dev/learn/#lesson-30-1)<br>31. [From the carrier to the rack](https://aidc.masaril.dev/learn/#lesson-31-1) |
| **F. Site readiness** | What must be ready before a truck may leave the factory. | 32. [Is the site ready? Ten checks](https://aidc.masaril.dev/learn/#lesson-32-1)<br>33. [One rack place and its floor](https://aidc.masaril.dev/learn/#lesson-33-1)<br>34. [The whole test, level by level](https://aidc.masaril.dev/learn/#lesson-34-1)<br>35. [Hall by hall](https://aidc.masaril.dev/learn/#lesson-35-1)<br>36. [Go or no-go](https://aidc.masaril.dev/learn/#lesson-36-1) |
| **G. Scale and delivery** | Many racks at once, and what happens after they arrive. | 37. [From one rack to 500+](https://aidc.masaril.dev/learn/#lesson-37-1)<br>38. [The journey of a rack](https://aidc.masaril.dev/learn/#lesson-38-1)<br>39. [Software and acceptance](https://aidc.masaril.dev/learn/#lesson-39-1)<br>40. [When something goes wrong](https://aidc.masaril.dev/learn/#lesson-40-1)<br>41. [The full picture](https://aidc.masaril.dev/learn/#lesson-41-1) |

You can start anywhere. The browser remembers which chapters you finished.

## Use it

**Online:** open [aidc.masaril.dev](https://aidc.masaril.dev).

**Offline:** download this repository (Code, Download ZIP) and open `public/index.html`. The course is one file, `public/learn/index.html` (3.6 MB), and loads nothing from the internet.

**You need** a current browser with WebGL 2. A laptop or desktop gives the best view; there is also a layout for phones.

| Action | Mouse or touch | Keyboard |
|---|---|---|
| Turn the model | Drag | Arrow keys (in Explore) |
| Zoom | Scroll or pinch | `+` and `-` |
| Next or previous step | Next, Back | Right and left arrow (in a lesson) |
| Search | Search | `/` |
| Close a card, or leave a lesson | × | `Esc` |

**Direct links.** The address follows what is on the screen, so you can copy and share it:

| Address | Opens |
|---|---|
| [`#lesson-11-1`](https://aidc.masaril.dev/learn/#lesson-11-1) | Chapter 11, step 1 |
| [`#lesson-11-q1`](https://aidc.masaril.dev/learn/#lesson-11-q1) | Chapter 11, first question |
| [`#explore-rack-busbar`](https://aidc.masaril.dev/learn/#explore-rack-busbar) | The busbar in the rack |
| [`#explore-server-explode`](https://aidc.masaril.dev/learn/#explore-server-explode) | The server, taken apart |
| [`#explore-cdu-xray-liquid`](https://aidc.masaril.dev/learn/#explore-cdu-xray-liquid) | The liquid parts of the cooling unit |

Places for `#explore-…`: `chip`, `server`, `nvl` (NVLink switch), `ps` (power shelf), `rack`, `cdu`, `icdu` (in-row CDU), `water`, `over` (above the racks), `pod`, `hall` and `live` (live maps).

**Your data.** The finished chapters are saved only in your own browser. The code in this repository contains no analytics. The website is hosted at Cloudflare, which counts visits with Cloudflare Web Analytics.

## Sources and accuracy

Press **Source** in a step to see where a statement comes from. The marks mean:

| Mark | Meaning |
|---|---|
| Document and page | Stated in that document |
| Calculated | Worked out from numbers in the documents |
| Our reading | Our interpretation of a document |
| General background | Common knowledge in the field, not from one document |
| Assumed | No source found. Shapes, places or example values we chose |

Main documents, all public:

- Dell PowerEdge IR9048 Installation and Service Manual; PowerEdge XE9712 Technical Guide and Installation and Service Manual
- NVIDIA DGX SuperPOD Reference Architecture (DGX GB300) and NVL72 AI Factory design
- Vertiv CoolChip CDU 121 and XDU1350 guides
- Schneider Electric Reference Design 110 for GB300 NVL72
- Cisco Nexus Hyperfabric reference design with GB300 NVL72
- TIA-942-B, ASHRAE and Open Compute publications

The full list with links is in the course: Menu, About and sources.

The campus, the building and the shapes outside the racks are examples, not a real site. All models, and the faces of the devices, are drawn for this course. No picture from a manual and no logo is used.

## Build it yourself

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/amiril84/aidc.git
cd aidc
npm install
npm run build
npm test
```

- `npm run build` writes the course and the home page to `public/`. Then open `public/index.html`.
- `npm test` checks the network model: 46 checks on links, routes and failures.
- The faces of the devices are already in `assets/`. To draw them again, run `python3 tools/draw_faces.py`. It needs Pillow and the DejaVu Sans Bold font; the path of the font is set for Linux.

The course uses [three.js](https://threejs.org) and plain JavaScript, without a framework. [esbuild](https://esbuild.github.io) bundles the code, and `build.mjs` puts code, words and pictures into one HTML file.

## How the code is organised

```
public/              the finished site, ready to host
  index.html         home page
  learn/index.html   the course, one file
src/                 the course: words, models, animations, page
assets/              faces of the devices
landing/             home page: words, design, pictures, font
tools/               script that draws the faces
build.mjs            builds the course
build-landing.mjs    builds the home page
test_network.mjs     checks the network model
wrangler.jsonc       settings for Cloudflare
```

| Topic | Files in `src/` |
|---|---|
| Words | `text.js` and `text_b.js` to `text_i.js`; `text_about.js` (About and sources) |
| Order and numbers of the chapters | `order.js` |
| Page, cards, menu, quiz, search | `page.html`, `ui.js`, `links.js` |
| 3D engine, camera, scenes | `engine.js`, `view.js`, `stage.js`, `ext.js` |
| Rack, server, power shelf, NVLink switch, chip | `rack.js`, `server.js`, `inside.js`, `tex.js` |
| Exploded view and X-ray | `explode_table.js` (all distances and systems), `look.js`, `lesson_looks.js` |
| Cooling unit in the rack, water of the building | `cdu.js`, `water.js` |
| Above the racks, in-row CDU | `above.js` |
| SuperPOD, traffic lab | `network.js` (devices, links, routes), `pod.js` |
| Live maps | `live_data.js`, `live.js` |
| Building, campus, fibre routes | `hall.js`, `campus.js` |
| Power path | `power.js`, `powerfilms.js` |
| Animations for areas, fibre and site readiness | `act.js` (tools), `areas.js`, `fibre.js`, `ready.js`, `place.js`, `halls.js`, `board.js` |
| Many racks, delivery, control room | `scale.js` |

## Change the course

**Words.** Edit the text between the quotes in `src/text*.js` and run `npm run build`. One step looks like this:

```js
{ t: 'Data moves on three separate networks: between GPUs, to the outside world, and for management. We follow them one at a time.',
  src: 'TG p7; IR p28; BG',                  // shown under Source
  view: 'iso',                               // camera
  focus: ['nvl', 'sn', 'server'],            // parts that stay solid
  labels: [['sn:2', 'Management'], ['nvl:5', 'Between GPUs']] }
```

Codes in `src`: `IR`, `TG`, `XE`, `SP` and `VC` are the main documents (names in `text_about.js`), `BG` is general background, `OUR` our reading, `ASM` assumed, `CALC` calculated.

**Order.** Every chapter has a fixed id, and `src/order.js` gives each id its place. In a text, write `Chapter {c18}`: the page fills in the number that the chapter with id 18 has now. File comments use these ids, so their numbers can differ from the numbers on the page.

**Home page.** Words are in `landing/site.json`, the design is in `landing/template.html`. The chapter list is made from the course texts.

**Style of the texts.** Simple English and short sentences. At most 35 words in a step and 60 in a part card. Every number has a source or is marked as assumed.

### Report a mistake

Please [open an issue](https://github.com/amiril84/aidc/issues) with the chapter and step, what is wrong and, if you can, a public document that shows the right value.

## Deploy

`public/` is a folder of static files. Any web host can serve it, without a build step.

The website runs as a Cloudflare Worker with static assets:

```bash
npx wrangler deploy
```

For your own copy, first change `name` and `routes` in `wrangler.jsonc`, and the address `aidc.masaril.dev` in `landing/site.json` and `src/page.html`.

## Known limits

- Tested in Chromium with software rendering, at laptop, desktop and phone sizes. Not yet tested on many real phones or in other browsers.
- Models are simplified. Sizes come from the documents where they state them; other sizes are estimated.
- Documents change. The course shows what they said when it was written, in December 2026.
- The course is in English only.

## Third-party software

| | Licence |
|---|---|
| [three.js](https://github.com/mrdoob/three.js) | MIT |
| [Archivo](https://github.com/Omnibus-Type/Archivo) typeface | SIL Open Font License 1.1, see `public/fonts/OFL.txt` |
| [esbuild](https://github.com/evanw/esbuild) (build only) | MIT |

This repository has no licence of its own yet. If you want to reuse the code or the texts, please ask in an issue.

## Disclaimer

This is an independent learning project. It is not made, checked or sponsored by Dell, NVIDIA, Vertiv, Schneider Electric, Cisco or any other company named here. Product names and trademarks belong to their owners.

For real work, use the current manuals and the plan of your vendor. This course does not replace them, and it is no basis for electrical, liquid cooling or structural work.
