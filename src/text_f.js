/* =====================================================================================
   PART E, SCALE AND DELIVERY (chapters 21-25).
   CS = Cisco Nexus Hyperfabric reference architecture with GB300 NVL72.  NV = NVIDIA NVL72 AI Factory reference architecture.
   MC = NVIDIA Mission Control 2.5.0 validation checklist.  ML = NVIDIA blog on liquid-cooled AI factories.  CALC = our own multiplication.
   w: 'hall' with zone: field | tiers | gates | room (see scale.js).  beats: buttons that change the picture.
   ===================================================================================== */
(() => {
  const T = window.PAGE_TEXT, MC = 'Mission Control checklist 2.5.0', ML = 'NVIDIA leak response blog', CS = 'Cisco GB300 reference design', NV = 'NVIDIA NVL72 AI Factory design', H = (o) => ({ w: 'hall', open: 1, ...o }), Z = (zone, v, o = {}) => ({ w: 'hall', zone, v, note: '', ...o });
  T.scale = {
    rack: 'rack', racks: 'racks', gpus: 'GPUs', power: 'at most',
    stages: [[1, 'One rack', 'IR p14; TG p5'], [8, 'One SU in NVIDIA’s design', 'SP p20'], [16, 'The SuperPOD on this page', 'SP p21'], [48, 'One hall in the Schneider design', 'Schneider RD110'], [128, 'The largest size in NVIDIA’s document', 'SP p21'], [500, 'The scale of your project', 'Calculated'], [512, 'A large size in the Cisco design', CS]],
    table: [['', '1 rack', '500 racks'], ['Servers', '18', '9,000'], ['NVLink switches', '9', '4,500'], ['Power shelves', '8', '4,000'], ['InfiniBand links', '72', '36,000'], ['Ethernet links', '36', '18,000'], ['Weight, filled', '1,590 kg', '795 t'], ['Power, at most', '142 kW', '71 MW'], ['Halls of 48 racks', '', 'about 11']],
    tableNote: 'Calculated. Racks only: network, storage and cooling come on top. 142 kW is NVIDIA’s figure, because the Dell documents give no maximum for the full rack.',
    proof: 'Proof',
    gates: [['Site ready', 'Floor, power, water and network are finished.', 'signed readiness checklist'], ['Built and tested', 'The factory builds the rack and tests it as one unit.', 'test report and rack inventory file'], ['Delivered', 'Truck, lift, unpacking.', 'delivery inspection record'], ['In position', 'Placed, leveled, stabilizers fitted.', 'photo and position record'], ['Connected', 'Power, liquid and network.', 'torque, pressure and cable records'], ['Filled, no leaks', 'As in Chapter {c12}.', 'commissioning checklist'], ['Powered on', 'Shelves, switches and servers all report.', 'power-on record'], ['Right versions', 'Firmware and software as approved.', 'version report'], ['Tested', 'Each rack alone, then racks together.', 'results against agreed limits'], ['Handed over', 'Documents, spares, open points.', 'signed acceptance']],
    slow: 'Slow down one gate:', even: 'All gates work at the same speed. The racks flow.', wait: 'Slow gate: "@". Racks waiting in front of it: #.',
    beats: ['What happens', 'The system', 'People'],
    ready: [['18 servers', 'found and healthy', [['server'], 'front']], ['9 NVLink switches', 'found and healthy', [['nvl'], 'front']], ['8 power shelves', 'found and healthy', [['ps'], 'front']]],
    screen: ['Health', 'Power', 'Cooling', 'Leaks'], flyOn: 'Fly by itself', flyOff: 'Stop the flight',
    find: { hint: 'Show me', how: 'Turn the picture and click the part.', no: 'That is: @. Try again.', end: 'You found all ten. You can now take an AI data center apart in your head.', list: [
      { ids: ['ps'], clue: 'It turns building AC into DC for the whole rack.', why: 'The power shelf.', scene: { view: 'front' } },
      { ids: ['server'], clue: 'It holds four GPUs. A rack has 18 of them.', why: 'The server.', scene: { view: 'front' } },
      { ids: ['nvl'], clue: 'It links all 72 GPUs in the rack. There are nine.', why: 'The NVLink switch.', scene: { view: 'front' } },
      { ids: ['cdu'], clue: 'It pumps the coolant and passes the heat to the building’s water.', why: 'The CDU.', scene: { view: 'front' } },
      { ids: ['manifold'], clue: 'Two tall pipes. One brings cool liquid, one takes warm liquid away.', why: 'The manifolds.', scene: { view: 'isoRear', hide: ['whip', 'srb', 'bracket', 'side'] } },
      { ids: ['cart'], clue: 'Ready-made bundles of cables between servers and NVLink switches.', why: 'The cable cartridges.', scene: { view: 'isoRear', hide: ['whip', 'srb', 'bracket', 'side'] } },
      { ids: ['busbar'], clue: 'A metal strip that carries DC power to every server.', why: 'The busbar.', scene: { view: 'isoRear', hide: ['whip', 'srb', 'bracket', 'side', 'cart', 'shroud'] } },
      { ids: ['s-coldplates'], clue: 'Copper plates that take the heat from the chips.', why: 'The cold plates.', scene: { view: 'serverIso', server: {} } },
      { ids: ['h-ups', 'h-batt'], clue: 'It carries the load for minutes when the grid fails.', why: 'The UPS and its batteries.', scene: H({ v: 'ups' }) },
      { ids: ['h-fan'], clue: 'It cools the air of the hall and blows it back.', why: 'The fan wall.', scene: H({ v: 'hall' }) } ] },
  };

  const cdu = (o) => ({ w: 'cdu', pos: 'out', alone: 1, lid: 0, hide: ['c-clip'], view: 'cPumps', ...o }), Dg = { w: 'pod', mode: 'diagram' }, gate = (a, b, src) => ({ src, ...Z('gates', 'gates', { gates: [a, b], pass: a - 1 }), labels: [['@one', 'Our rack']] });
  T.groups.push(['E. Scale and delivery', 20, 25]);
  T.chapters.push(
    { title: 'From one rack to 500+', steps: [
      { t: 'One rack holds 72 GPUs. Press the buttons and watch a project grow.', src: 'IR p14; SP p20, p21; Schneider RD110; ' + CS + '; ' + NV + '; CALC', grow: 1, ...Z('field', 'field', { n: 1 }), labels: [['@rk', 'One rack']] },
      { t: 'What do 500 racks mean? Every small number of one rack becomes a large one.', src: 'IR p14, p26; TG p5, p7; SP p20, p22; ' + NV + '; CALC', table: 1, ...Z('field', 'field', { n: 500 }), labels: [] },
      { t: 'A bigger project needs a bigger network. You know the first two layers: servers plug into leaf switches, and spine switches connect the leaves.', src: 'SP p20; ' + CS, ...Z('tiers', 'tier2', { net: 'two' }), labels: [['@racks', 'Racks'], ['@leaf', 'Leaf'], ['@spine', 'Spine']] },
      { t: 'In Cisco’s design, more than 64 racks need a third layer: the super-spine. It joins the groups. For 512 racks: 2,048 leaf, 1,536 spine and 576 super-spine switches.', small: 'Drawn as bundles, not as single switches. NVIDIA’s InfiniBand design reaches 128 racks with two layers.', src: CS + '; SP p21; OUR', mark: 'our', ...Z('tiers', 'tier3', { net: 'three' }), labels: [['@super', 'Super-spine'], ['@spine', 'Spine'], ['@leaf', 'Leaf'], ['@racks', 'Racks']] },
      { t: 'InfiniBand or Ethernet? The shape is the same: leaf, spine, rail. The switches and the tools differ. NVIDIA publishes a design for each.', src: 'SP p12, p20; ' + NV, ...Z('tiers', 'pair', { net: 'pair' }), labels: [['@ib', 'InfiniBand'], ['@eth', 'Ethernet']] },
      { t: 'Careful with the words "scalable unit". In NVIDIA’s SuperPOD it is 8 racks. In Cisco’s design it is 2. Always ask which one is meant.', src: 'SP p18, p20; ' + CS, ...Z('field', 'field', { n: 10, lay: 'su' }), labels: [['@su8', 'NVIDIA SuperPOD'], ['@su2', 'Cisco design']] },
      { t: 'At this size, small delays add up: one extra hour per rack is 500 hours. So look for the slowest step first.', ask: 'the rollout plan by hall and by week, with the slowest step named.', src: 'CALC; BG', ...Z('field', 'field', { n: 500 }), labels: [] } ],
      quiz: [ { q: 'What does the super-spine connect?', a: ['Servers with leaf switches', 'Groups of racks', 'Power shelves'], ok: 1, why: 'It is the third layer. It joins groups that have their own leaf and spine switches.', s: Z('tiers', 'tier3', { net: 'three' }) }, { q: 'Someone says "we deliver ten scalable units". What do you ask?', a: ['How many racks is one unit?', 'Which colour are they?', 'Nothing, it is a standard size'], ok: 0, why: 'It is 8 racks in NVIDIA’s SuperPOD and 2 in Cisco’s design.', s: Z('field', 'field', { n: 10, lay: 'su' }) } ] },

    { title: 'The journey of a rack', steps: [
      { t: 'Every rack passes ten gates, from an empty floor to the signed handover. A gate opens only when its proof is there.', small: 'Typical order. Follow the plan of your vendor and your project.', src: 'BG; ' + MC, ...Z('gates', 'gates', { pass: 0 }), labels: [['@one', 'Our rack']] },
      { t: 'Two gates before the truck leaves. Gate 1 is the site: you know it from Chapters {c37} to {c41}. Press each proof to open its gate.', ...gate(1, 2, 'BG; ' + MC) },
      { t: 'The rack arrives. It is heavy and filled with fragile parts, so check it before you sign.', ...gate(3, 4, 'BG; IR p56, p57') },
      { t: 'Now it becomes part of the building. After this, moving it is hard.', ...gate(5, 6, 'BG; IR p77; VC p23, p24') },
      { t: 'The rack wakes up. Now software can count its parts and read their versions.', ...gate(7, 8, MC) },
      { t: 'The last two gates turn a working rack into an accepted one.', ...gate(9, 10, MC + '; BG') },
      { t: 'A large project is a flow. Here are 20 racks at different gates at the same time.', src: 'ASM', mark: 'asm', ...Z('gates', 'gates', { flow20: 1, note: 'Example, not real data.' }), labels: [] },
      { t: 'The slowest gate sets the speed of the whole project. More people at the other gates do not help.', ask: 'the list of proofs for each gate, and who signs them.', src: 'BG', ...Z('gates', 'gates', { pass: 10 }), labels: [['@one', 'Accepted']] } ],
      quiz: [ { q: 'When may a rack pass a gate?', a: ['When the date has come', 'When its proof is there', 'When the next rack arrives'], ok: 1, why: 'Dates are plans. Proof shows that the work is really done.', s: Z('gates', 'gates', { pass: 5 }) }, { q: 'Gate 6 is slow. What happens?', a: ['Racks wait in front of it', 'Gate 7 gets busier', 'Nothing'], ok: 0, why: 'They queue in front of the slow gate, and the gates after it run empty.', s: Z('gates', 'gates', { pass: 5 }) } ] },

    { title: 'Software and acceptance', steps: [
      { t: 'Nobody can watch 9,000 servers by hand. NVIDIA Mission Control is the control tower. It sees health, power, cooling and leaks.', src: 'SP p12; ' + ML + '; CALC; ASM', mark: 'asm', ...Z('room', 'room'), labels: [['@srv', 'Rack'], ['@mc', 'Management servers'], ['@scr', 'Control room']] },
      { t: 'It starts with a sensor in the server, for example at a cold plate. The BMC, a small computer, reads it.', src: 'TG p9, p10; BG', view: 'serverIso', server: {}, focus: ['s-bmc', 's-coldplates'], labels: [['s-coldplates', 'Leak sensors here'], ['s-bmc', 'BMC']] },
      { t: 'The reading leaves by the management network, separate from the AI traffic. Software collects it, and staff see it on a screen.', src: 'SP p12, p26; ASM', mark: 'asm', ...Z('room', 'room', { flow: 'hCtl' }), labels: [['@srv', 'Rack'], ['@mc', 'Management servers'], ['@scr', 'Control room']] },
      { t: 'What does "ready" mean for one rack? Everything is found, healthy and on the approved version. Press a line to see it.', src: MC, ready: 1, view: 'front', labels: [] },
      { t: 'Mission Control is NVIDIA’s software. Your project may use other tools as well. Dell’s OpenManage Enterprise works with the rack controller, the IRC.', src: 'IR p31; ' + MC, view: 'frontTop', focus: ['irc'], labels: [['irc', 'Rack controller']] },
      { t: 'Acceptance means: tested against limits that everybody agreed on before the test.', ask: 'the acceptance limits for one rack and for the full system, in writing.', src: MC + '; BG', ...Z('room', 'screen'), labels: [] } ],
      quiz: [ { q: 'The checklist finds 17 servers in a rack. Is the rack ready?', a: ['Yes, almost all are there', 'No, it must find 18', 'Only at night'], ok: 1, why: 'Ready means 18 servers, 9 NVLink switches and 8 power shelves, all found and healthy.', s: { view: 'front', focus: ['server'] } }, { q: 'Which network brings the sensor readings to the control room?', a: ['NVLink', 'The management network', 'InfiniBand'], ok: 1, why: 'It is separate, so staff can still see a server when the AI network is busy.', s: Z('room', 'room', { flow: 'hCtl' }) } ] },

    { title: 'When something goes wrong', steps: [
      { t: 'Case 1: a coolant leak in one server.', src: 'TG p9; IR p31; ' + ML + '; BG', view: 'serverIso', server: {}, focus: ['s-coldplates', 's-hoses'], labels: [['s-coldplates', 'Leak here']], beats: [
        { t: 'A few drops reach a leak sensor at a cold plate.', scene: { view: 'serverIso', server: {}, focus: ['s-coldplates', 's-hoses'] }, labels: [['s-coldplates', 'Leak here']] },
        { t: 'The software gets the alarm and switches this one server off. The rest of the rack keeps running.', scene: { view: 'iso', focus: ['server:14'] }, labels: [['server:14', 'Switched off']] },
        { t: 'Staff go to the server, find the cause and dry it. Nobody switches it on again without a check.', scene: Z('room', 'screen', { alarm: 1 }), labels: [] } ] },
      { t: 'The answer depends on the size of the leak.', src: ML + '; ASM', view: 'iso', focus: ['server:14'], labels: [['server:14', 'One server']], beats: [
        { n: 'One device', t: 'Only this device is switched off.', scene: { view: 'iso', focus: ['server:14'] }, labels: [['server:14', 'One server']] },
        { n: 'One rack', t: 'The rack is switched off. Its power and its liquid are cut off from the others.', scene: H({ v: 'pod', hide: ['h-hot'], focus: ['h-rack:21', 'h-floor', 'h-land'] }), labels: [['h-rack:21', 'One rack']] },
        { n: 'A row', t: 'In NVIDIA’s example, three or more racks of a row report a leak. The row is switched off, and the building closes the large valves.', scene: H({ v: 'pod', hide: ['h-hot'], focus: [...Array(8).keys()].flatMap((i) => ['h-rack:' + (17 + i), 'h-net:' + (17 + i)]).concat('h-floor', 'h-land', 'h-main') }), labels: [['h-rack:21', 'One row']] } ] },
      { t: 'Case 2: a pump in the CDU stops.', src: 'VC p30, p36; BG', ...cdu({ focus: ['c-pump:1'] }), labels: [['c-pump:1', 'Pump 1']], beats: [
        { t: 'Pump 1 stops. Without flow, the chips would get too hot very quickly.', scene: cdu({ focus: ['c-pump:1'] }), labels: [['c-pump:1', 'Pump 1']] },
        { t: 'Pump 2 keeps the loop running. The CDU sends an alarm.', scene: cdu({ focus: ['c-pump:2', 'c-pipes', 'c-hx', 'c-res'], flow: 'cSec2', view: 'cOpen' }), labels: [['c-pump:2', 'Pump 2']] },
        { t: 'Everything works, but there is no spare now. Staff plan the repair soon.', scene: cdu({ focus: ['c-pump'] }), labels: [['c-pump:1', 'To repair'], ['c-pump:2', 'Running']] } ] },
      { t: 'Case 3: one power supply fails.', src: 'IR p20, p70, p101; BG', w: 'ps', focus: ['p-psu:3'], look: ['p-psu'], labels: [['p-psu:3', 'Amber light']], beats: [
        { t: 'One of the six supplies in a shelf stops. Its light turns amber.', scene: { w: 'ps', focus: ['p-psu:3'], look: ['p-psu'] }, labels: [['p-psu:3', 'Amber light']] },
        { t: 'The other supplies in the shelf carry on.', scene: { w: 'ps', focus: ['p-psu:1', 'p-psu:2', 'p-psu:4', 'p-psu:5', 'p-psu:6'], look: ['p-psu'], flow: 'xpPower' }, labels: [] },
        { t: 'Staff put in a new supply. They wait 15 seconds, until the system knows it.', scene: { w: 'ps', focus: ['p-psu:3', 'p-pmc'], look: ['p-psu'] }, labels: [['p-psu:3', 'New supply']] } ] },
      { t: 'Case 4: a spine switch fails.', src: 'SP p12, p20, p21; BG', ...Dg, net: 'ib', show: ['racks', 'leaf', 'spine'], off: ['ibs:8'], labels: [['ibs:8', 'Stopped']], beats: [
        { t: 'One of eight spines stops. The data that used it must find another way.', scene: { ...Dg, net: 'ib', show: ['racks', 'leaf', 'spine'], off: ['ibs:8'] }, labels: [['ibs:8', 'Stopped']] },
        { t: 'The network sends the data through another spine. The job goes on, with a little less speed in reserve.', scene: { ...Dg, ex: 3, off: ['ibs:8'] }, labels: [] },
        { t: 'Staff replace the switch and check that all its links are back. Try it yourself in Chapter {c17}.', scene: { ...Dg, net: 'ib', show: ['racks', 'leaf', 'spine'] }, labels: [['ibs:8', 'Replaced']] } ] },
      { t: 'In all four cases the system acts first. People then decide, and they need a plan that was agreed before.', ask: 'the agreed leak response plan, before the first fill.', src: 'BG', ...Z('room', 'room', { alarm: 1 }), labels: [['@scr', 'One alarm']] } ],
      quiz: [ { q: 'One server reports a small leak. What is switched off first?', a: ['The whole row', 'Only that server', 'The building’s water'], ok: 1, why: 'The answer fits the size: one device, one rack or a whole row.', s: { view: 'iso', focus: ['server:14'] } }, { q: 'One pump of the CDU has failed and the racks still run. What now?', a: ['Nothing, all is fine', 'Repair it soon: there is no spare', 'Shut the hall down'], ok: 1, why: 'The second pump carries the loop, but a second failure would stop it.', s: cdu({ focus: ['c-pump'] }) } ] },

    { title: 'The full picture', steps: [
      { t: 'One last flight. It starts at the grid: power comes in, and batteries and generators stand behind it.', src: 'Schneider RD110; ASM', mark: 'asm', fly: 1, ...H({ v: 'site', flow: 'hPower' }), labels: [['h-grid', 'Grid'], ['h-ups:4', 'UPS'], ['@p1', 'Racks']] },
      { t: 'In the hall, busways bring the power to every rack. Air and liquid carry the heat away.', src: 'Schneider RD110; ASM', mark: 'asm', fly: 1, ...H({ v: 'hall' }), labels: [['@bus', 'Busways'], ['h-fan:4', 'Fan walls'], ['h-cdu:6', 'CDUs']] },
      { t: 'In the rack, power shelves turn AC into DC. The busbar brings it to 18 servers and 9 NVLink switches.', src: 'IR p14, p20, p24', fly: 1, view: 'isoRear', hide: ['whip', 'srb', 'bracket', 'cart', 'shroud', 'side'], focus: ['ps', 'busbar'], flow: 'powerBus', labels: [['busbar', 'Busbar']] },
      { t: 'In the server, the power reaches four GPUs and two CPUs. This is where the work is done.', src: 'TG p5, p9, p10', fly: 1, view: 'serverIso', server: {}, focus: ['s-pdb', 's-boards', 's-power'], flow: 'srvRed', labels: [['s-pdb', 'Power board'], ['s-boards', 'GB300 boards']] },
      { t: 'In the chip, almost all power turns into heat. A cold plate sits right on top of it.', src: 'BG; ASM', mark: 'asm', fly: 1, w: 'chip', focus: ['g-die', 'g-mem', 'g-base'], look: ['g-base'], labels: [['g-die', 'GPU chip']] },
      { t: 'Now the way back. The coolant takes the heat to the CDU. There it passes to the building’s water, and the two never mix.', src: 'VC p26, p42', fly: 1, ...cdu({ view: 'cOpenBack', flow: 'cBoth' }), labels: [['c-hx', 'Heat exchanger'], ['c-port:ps', 'Building water']] },
      { t: 'Outside, the heat goes into the air. That is the whole journey: power in, answers out, heat away.', src: 'Schneider RD110; BG; ASM', mark: 'asm', fly: 1, ...H({ v: 'yard', flow: 'hOut' }), labels: [['h-chillhot', 'Chillers'], ['h-tank', 'Cold water store']] },
      { h: 'Ten parts to remember', find: 1, src: 'IR p14, p15; TG p9; Schneider RD110', view: 'front', labels: [] } ],
      quiz: [] },
  );

  Object.assign(T.glossary, { 'Super-spine': 'A third layer of switches. It joins groups of racks.', 'Mission Control': 'NVIDIA’s software to run and watch an AI data center.', 'Acceptance': 'The moment when the customer signs that everything works as agreed.' });
  T.glossaryD.push('Super-spine', 'Mission Control', 'Acceptance');
})();
