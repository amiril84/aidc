/* The order of the course. This file runs last of the text files.
   Every chapter has a fixed id: the number it had up to version 6.3. The files text*.js and the comments in the code use these ids.
   Change the order here only: numbers, menu and all links in the texts follow. In a text, {c18} becomes the number that chapter 18 has now. */
{
  const T = window.PAGE_TEXT;
  const PARTS = [
    ['A. Rack', [['Meet the rack', [1, 2, 3, 4]], ['Data inside the rack', [7, 26, 29]], ['Around the rack', [31, 8]]]],
    ['B. Power', [['', [5, 18]]]],
    ['C. Cooling', [['A CDU in the rack', [6, 9, 10, 11, 12]], ['The hall and the in-row CDU', [19, 32, 33]]]],
    ['D. SuperPOD', [['The design', [13, 14, 15]], ['Racks and ports in the room', [16, 27]], ['See it live', [28, 17]]]],
    ['E. Campus and building', [['From the fence to the hall', [34, 35, 20]], ['Power and fibre that never stop', [30, 36]]]],
    ['F. Site readiness', [['Check and test', [37, 38, 39]], ['When may the racks come?', [40, 41]]]],
    ['G. Scale and delivery', [['Many racks', [21, 22]], ['Run and accept', [23, 24]], ['Look back', [25]]]],
  ];
  const old = T.chapters; old.forEach((c, i) => (c.id = i + 1));
  const ids = PARTS.flatMap(([, s]) => s.flatMap(([, l]) => l)), now = {}; ids.forEach((id, i) => (now[id] = i + 1));
  if (ids.length !== old.length || new Set(ids).size !== old.length || ids.some((id) => !old[id - 1])) throw new Error('order.js: every chapter must be named once');
  T.chapters = ids.map((id) => old[id - 1]);
  let a = 0; T.groups = PARTS.map(([name, subs]) => { const from = a, s = subs.map(([n, l]) => { const q = [n, a, a + l.length]; a += l.length; return q; }); return [name, from, a, s]; });
  /* the numbers in the texts */
  const seen = new Set(), walk = (o) => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); for (const k in o) { const v = o[k]; if (typeof v === 'string') { if (v.includes('{c')) o[k] = v.replace(/\{c(\d+)\}/g, (_, n) => now[n]); } else walk(v); } }; walk(T);
}
