/* New pictures for existing lessons (chapters 3 to 7 and 9). Only the picture changes: text, order and quizzes stay in text*.js.
   Key: chapter-step.  dev: device.  out: rows of explode_table.js that have left (named by their first id).  xr: X-ray system.
   plus: extra parts that stay solid.  hide: parts that fade away (server, CDU).  gone: parts not drawn at all (rack).  fit: what the camera frames, from side "front" or "rear"; without it the lesson keeps its own camera.
   flow: false stops the flow.  then: "close" lets everything go back after a moment. */
const R1 = ["whip", "srb"], R2 = [...R1, "bracket"], R3 = [...R2, "cart", "shroud"], R4 = [...R3, "busbar"], RF = ["frame", ...R4, "manifold"];
const S1 = ["s-lid", "s-cables", "s-power"], COOL = ["s-hoses", "s-coldplates:cpu1", "s-coldplates:gpu1", "s-innerman", "s-qd"], FRONT = ["s-cover", "s-levers", "s-tag", "s-e1s", "s-frontio", "s-cx8", "s-bf3"];
const C1 = ["c-lid", "c-vents", "c-pipes", "c-flow", "c-sensors", "c-relief"], CF = { fit: ["c-body", "c-lid", "c-front"], side: "front" };
const px = (over) => ({ dev: "rack", xr: "power", ...over }), sx = (xr, over) => ({ dev: "server", xr, ...over }), lq = (over) => ({ dev: "rack", xr: "liquid", ...over });

export const PIC = {
  "3-2": { dev: "rack", out: R1, fit: RF, side: "rear" },
  "3-3": { dev: "rack", out: R2, fit: RF, side: "rear" },
  "3-4": { dev: "rack", out: R3, fit: RF, side: "rear" },
  "3-5": { dev: "rack", out: R4, fit: ["frame", "manifold"], dir: [-0.3, 0.3, -1], gone: R4, labels: [["manifold:supply", "Supply", 1], ["manifold:return", "Return", -1]] },
  "4-2": { dev: "server", out: ["s-lid"], fit: ["s-chassis", "s-lid"], side: "front" },
  "4-3": { dev: "server", out: [...S1, ...COOL], fit: ["s-chassis", "s-cables"], side: "front", hide: ["s-lid"] },
  "4-4": { dev: "server", out: [...S1, ...COOL, "s-boards:gpu1", "s-boards:cpu1"], fit: ["s-boards"], side: "front", hide: ["s-lid", "s-cables", "s-power", "s-hoses", "s-coldplates", "s-innerman", "s-qd"], labels: [["s-boards:gpu1", "GPU"], ["s-boards:cpu2", "CPU"]] },
  "4-5": { dev: "server", out: [...S1, "s-fans"], fit: ["s-chassis", "s-fans"], side: "front", hide: ["s-lid", "s-cables", "s-power"] },
  "4-6": { dev: "server", out: [...S1, "s-pdb", "s-bmc", "s-interposer"], fit: ["s-chassis", "s-pdb"], side: "front", hide: ["s-lid", "s-cables", "s-power"] },
  "4-7": { dev: "server", out: ["s-lid", ...FRONT], fit: ["s-chassis", ...FRONT], side: "front", hide: ["s-lid"], then: "close" },
  "5-1": px(), "5-2": px(), "5-3": px(), "5-4": sx("power"), "5-5": sx("power"), "5-6": sx("power", { plus: ["s-boards"] }),
  "6-1": lq(), "6-2": lq(), "6-3": sx("liquid"), "6-4": sx("liquid"), "6-5": lq(), "6-6": lq({ plus: ["nvl"] }),
  "6-7": { dev: "cdu", xr: "liquid", scene: { w: "cdu", pos: "out", alone: 1, lid: 0, hide: ["c-clip"], view: "cOpenBack", flow: "cBoth" }, labels: [["c-hx", "Heat exchanger"], ["c-port:ps", "Building water"], ["c-port:ss", "To the servers"]] },
  "7-2": { dev: "rack", xr: "nvlink", labels: [["nvl:5@x", "NVLink switches", -1], ["cart:1", "Cable cartridges", 1]] }, "7-3": sx("network"), "7-4": { dev: "rack", xr: "mgmt" },
  "9-5": { dev: "cdu", out: ["c-lid"], ...CF },
  "9-6": { dev: "cdu", out: [...C1, "c-pump"], ...CF },
  "9-7": { dev: "cdu", out: [...C1, "c-filter", "c-fillpump", "c-tank", "c-exp", "c-res"], fit: ["c-body", "c-lid", "c-front", "c-filter"], side: "front" },
  "9-8": { dev: "cdu", out: [...C1, "c-valve"], ...CF },
};
/* attach the pictures to the steps */
export function attach(chapters) { for (const k in PIC) { const [c, s] = k.split("-").map(Number); chapters.find((x) => x.id === c).steps[s - 1].pic = PIC[k]; } }
