/* SortSmart pure logic — no DOM, Node-testable. */
(function (root) {
  'use strict';
  var BINS = {
    recycle:   { label: 'Recycle',   color: '#1a7f4b', icon: '♻', desc: 'Clean, dry materials for curbside / drop-off recycling.' },
    compost:   { label: 'Compost',   color: '#7a4a1f', icon: '🌱', desc: 'Organic matter that breaks down into soil.' },
    landfill:  { label: 'Landfill',  color: '#5b6470', icon: '🗑', desc: 'No safe recovery route today — minimise these.' },
    hazardous: { label: 'Hazardous', color: '#c0392b', icon: '⚠', desc: 'Toxic / flammable — special collection only, never bin it.' },
    'e-waste': { label: 'E-Waste',   color: '#6c3fb5', icon: '🔌', desc: 'Electronics & batteries — recover metals, prevent leaching.' },
    donate:    { label: 'Donate',    color: '#0e7490', icon: '♥', desc: 'Still usable — keep it in use, longest life wins.' }
  };

  // id, name, material, bin, prep tip, co2e kg saved vs landfill (estimate), aliases
  var RAW = [
    ['plastic-bottle','Plastic drinks bottle','PET plastic','recycle','Empty, rinse, cap back on, squash flat.',0.08,'pet soda water bottle'],
    ['aluminium-can','Aluminium drinks can','Aluminium','recycle','Empty and rinse; do not crush if your scheme pays by count.',0.17,'soda can coke tin'],
    ['glass-jar','Glass jar','Glass','recycle','Rinse, remove lid (recycle metal lid separately).',0.12,'jam jar pickle'],
    ['cardboard-box','Cardboard box','Cardboard','recycle','Flatten, remove tape and plastic labels.',0.35,'carton shipping box'],
    ['newspaper','Newspaper','Paper','recycle','Keep dry and bundled; wet paper is rejected.',0.15,'newsprint paper'],
    ['tin-can','Steel food tin','Steel','recycle','Rinse, push lid inside to protect sorters.',0.14,'soup can tuna can'],
    ['milk-carton','Milk / juice carton','Coated carton','recycle','Rinse, flatten, cap on. Check local carton acceptance.',0.06,'tetra pak juice box'],
    ['plastic-tub','Plastic food tub','PP plastic','recycle','Rinse clean; greasy tubs contaminate the load.',0.05,'yoghurt pot margarine tub'],
    ['egg-carton','Cardboard egg carton','Moulded pulp','recycle','Dry and clean only — or compost if soiled.',0.04,'egg box'],
    ['shampoo-bottle','Shampoo bottle','HDPE plastic','recycle','Empty fully, rinse, pump top to landfill.',0.07,'soap bottle detergent'],
    ['banana-peel','Banana peel','Food scraps','compost','Chop small to speed breakdown.',0.09,'fruit peel skin'],
    ['coffee-grounds','Coffee grounds & filter','Food scraps','compost','Filter paper composts too; great nitrogen source.',0.05,'coffee filter'],
    ['eggshells','Eggshells','Food scraps','compost','Crush first; adds calcium to soil.',0.02,'egg shell'],
    ['apple-core','Apple core','Food scraps','compost','Whole is fine; seeds compost safely.',0.04,'fruit core'],
    ['vegetable-peelings','Vegetable peelings','Food scraps','compost','Avoid diseased plants in home compost.',0.06,'potato peel carrot'],
    ['tea-bag','Tea bag (paper)','Food scraps','compost','Check for plastic mesh — if plastic, landfill.',0.01,'tea'],
    ['leaves','Dry leaves','Garden waste','compost','Shred for faster compost; mulch beds directly.',0.10,'yard leaves'],
    ['grass-clippings','Grass clippings','Garden waste','compost','Mix with dry browns so it does not go slimy.',0.08,'lawn grass'],
    ['stale-bread','Stale bread','Food scraps','compost','Small amounts only; bury to deter pests.',0.05,'bread crust'],
    ['rice-leftovers','Cooked rice leftovers','Food scraps','compost','Municipal compost yes; home bin in moderation.',0.07,'rice food waste'],
    ['fish-bones','Fish bones','Food scraps','compost','Municipal / hot compost only, not cold home bins.',0.03,'bones seafood'],
    ['pizza-box','Greasy pizza box','Cardboard','compost','Tear off clean lid to recycle; grease-soiled base composts.',0.12,'pizza cardboard'],
    ['paper-towel','Used paper towel','Paper','compost','Only if soiled with food/water, not chemicals.',0.02,'kitchen towel napkin'],
    ['wood-ash','Wood ash (untreated)','Ash','compost','Thin layers only; never from treated/painted wood.',0.01,'fireplace ash'],
    ['chip-bag','Crisp / chip bag','Metallised film','landfill','Multi-layer film cannot be recycled curbside; check store take-back.',0,'crisps packet snack wrapper'],
    ['plastic-straw','Plastic straw','PP plastic','landfill','Too small for sorting machines — refuse reusables instead.',0,'straw'],
    ['styrofoam','Expanded polystyrene foam','EPS foam','landfill','Breaks into microplastic; some drop-offs accept clean blocks.',0,'styrofoam packaging foam'],
    ['broken-ceramic','Broken ceramic mug','Ceramic','landfill','Wrap sharp edges; ceramics melt at different temps than glass.',0,'mug plate china'],
    ['mirror','Broken mirror','Coated glass','landfill','Wrap and label; coating makes it non-recyclable glass.',0,'mirror glass'],
    ['disposable-nappy','Disposable nappy / diaper','Mixed materials','landfill','Bag it. Consider cloth nappies to cut this stream.',0,'diaper baby'],
    ['cigarette-butt','Cigarette butt','Cellulose acetate','landfill','Toxic litter — bin it, never drop it; filters are plastic.',0,'cigarette filter'],
    ['dental-floss','Dental floss','Nylon','landfill','Too small / tangles machinery.',0,'floss'],
    ['receipt','Thermal receipt','BPA-coated paper','landfill','BPA coating contaminates paper recycling — go digital.',0,'till receipt'],
    ['broken-toy','Broken plastic toy (mixed)','Mixed plastic','landfill','Remove batteries to e-waste first.',0,'toy'],
    ['chewing-gum','Chewing gum','Synthetic rubber','landfill','Wrap in paper so it does not stick to sorting kit.',0,'gum'],
    ['paint-tin','Leftover paint','Paint / solvent','hazardous','Never pour down drains; household hazardous waste drop-off.',0.45,'paint tin varnish'],
    ['bleach-bottle','Bleach / cleaner bottle (with residue)','Chemicals','hazardous','Keep labelled, upright, away from children; HHW collection.',0.20,'bleach cleaning chemical'],
    ['motor-oil','Used motor oil','Oil','hazardous','Sealed container to oil recycling point — 1L pollutes 1M L water.',1.20,'engine oil'],
    ['pesticide','Pesticide / weedkiller','Chemicals','hazardous','Original container only; never mix chemicals.',0.60,'insecticide herbicide spray'],
    ['aerosol-can','Aerosol can (not empty)','Pressurised metal','hazardous','Fully empty aerosols may recycle locally; part-full = hazardous.',0.10,'spray can deodorant'],
    ['fluorescent-tube','Fluorescent tube / CFL bulb','Mercury glass','hazardous','Contains mercury — do not break; lamp recycling point.',0.30,'cfl light bulb tube'],
    ['expired-medicine','Expired medicine','Pharmaceuticals','hazardous','Pharmacy take-back; never flush or bin loose.',0.15,'pills drugs tablets'],
    ['nail-polish','Nail polish & remover','Solvent','hazardous','Flammable solvent — HHW drop-off, not the sink.',0.08,'nail varnish acetone'],
    ['aa-battery','AA / AAA batteries','Battery','e-waste','Tape terminals; battery drop box at shops/schools.',0.25,'battery batteries aa'],
    ['phone-battery','Swollen phone battery','Lithium battery','e-waste','Fire risk: do not charge/puncture; specialist drop-off ASAP.',0.80,'lithium battery swollen'],
    ['old-phone','Old smartphone','Electronics','e-waste','Factory-reset, remove SIM; refurbish beats shredding.',8.50,'mobile phone cellphone'],
    ['laptop','Broken laptop','Electronics','e-waste','Wipe drive first; e-waste recycler recovers metals.',25.0,'computer notebook'],
    ['usb-cable','USB / charging cable','Copper + plastic','e-waste','Cables tangle recycling machinery — e-waste bin.',0.15,'cable charger cord'],
    ['headphones','Broken headphones','Electronics','e-waste','Small electronics still contain recoverable metals.',0.60,'earbuds earphones'],
    ['led-bulb','LED light bulb','Electronics','e-waste','No mercury, but driver electronics = e-waste, not glass.',0.20,'led bulb light'],
    ['printer-cartridge','Printer ink cartridge','Plastic + ink','e-waste','Manufacturer / shop take-back refills them.',0.40,'ink toner cartridge'],
    ['electric-kettle','Broken electric kettle','Appliance','e-waste','Cut cord only if recycler asks; metal + element recovered.',2.10,'kettle appliance'],
    ['remote-control','TV remote control','Electronics','e-waste','Remove batteries separately.',0.35,'remote'],
    ['clothes-good','Clothes in good condition','Textiles','donate','Wash, fold; charity / clothing bank / swap.',3.20,'shirt dress clothes clothing'],
    ['shoes-good','Wearable shoes','Textiles','donate','Tie pairs together; donate if soles intact.',1.80,'trainers sneakers shoes'],
    ['books','Books','Paper','donate','Donate / little free library; damaged books recycle.',0.90,'book novel'],
    ['working-toy','Working toy','Mixed','donate','Clean, complete sets donate best.',1.10,'toy game'],
    ['furniture','Usable chair / small furniture','Wood / mixed','donate','Charity furniture collection; reuse beats recycling.',12.0,'chair table furniture'],
    ['towels','Old towels (clean)','Textiles','donate','Animal shelters love towel donations.',0.70,'towel blanket'],
    ['bicycle','Bicycle needing repair','Metal','donate','Bike co-ops refurbish for community riders.',35.0,'bike bicycle'],
    ['spectacles','Old spectacles / glasses','Mixed','donate','Optician charity schemes reuse frames/lenses.',0.50,'glasses spectacles'],
    ['plastic-bag','Single-use plastic bag','LDPE film','recycle','Store film take-back only — never curbside (jams machines).',0.03,'carrier bag shopping bag'],
    ['bubble-wrap','Bubble wrap','LDPE film','recycle','Clean and dry to store film collection; reuse first.',0.04,'bubble packaging'],
    ['wine-bottle','Wine / drinks glass bottle','Glass','recycle','Rinse; colour-sort if your bank asks.',0.18,'wine bottle glass'],
    ['aluminium-foil','Clean aluminium foil','Aluminium','recycle','Scrunch into a ball fist-size so sorters catch it.',0.10,'tin foil aluminium'],
    ['yoghurt-pot-foil','Foil yoghurt lid','Aluminium','recycle','Rinse and scrunch with other foil.',0.01,'foil lid'],
    ['cork','Natural wine cork','Cork','compost','Chop up; synthetic corks go to landfill.',0.02,'wine cork'],
    ['sawdust','Untreated sawdust','Wood','compost','Great brown material; avoid treated timber dust.',0.05,'wood dust'],
    ['cotton-tshirt-worn','Worn-out cotton T-shirt','Textiles','donate','Textile bank even if worn — fibres get recycled.',1.40,'tshirt rag clothing']
  ];

  var ITEMS = RAW.map(function (r) {
    return { id: r[0], name: r[1], material: r[2], bin: r[3], tip: r[4], co2e: r[5], aliases: r[6] || '' };
  });

  function normalize(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  // Subsequence fuzzy score: 0 = no match. Higher is better.
  function fuzzyScore(query, text) {
    var q = normalize(query), t = normalize(text);
    if (!q) return 1;
    if (!t) return 0;
    if (t === q) return 1000;
    if (t.indexOf(q) === 0) return 800 - (t.length - q.length);
    var idx = t.indexOf(q);
    if (idx > 0) return 600 - idx;
    // all query words present?
    var words = q.split(' '), all = true, wordScore = 0;
    for (var w = 0; w < words.length; w++) {
      var wi = t.indexOf(words[w]);
      if (wi === -1) { all = false; break; }
      wordScore += 100 - Math.min(wi, 90);
    }
    if (all && words.length > 1) return 400 + wordScore;
    // subsequence match (typo-tolerant-ish, e.g. "btle" -> "bottle" is NOT subseq; "botle" is)
    var ti = 0, matched = 0, lastPos = -1, gaps = 0;
    for (var i = 0; i < q.length; i++) {
      var found = -1;
      for (var j = ti; j < t.length; j++) { if (t[j] === q[i]) { found = j; break; } }
      if (found === -1) return 0;
      if (lastPos !== -1) gaps += found - lastPos - 1;
      lastPos = found; ti = found + 1; matched++;
    }
    if (matched === q.replace(/ /g, '').length || matched === q.length) {
      return Math.max(1, 300 - gaps * 4 - (t.length - q.length));
    }
    return 0;
  }

  function itemScore(query, item) {
    return Math.max(
      fuzzyScore(query, item.name) * 3,
      fuzzyScore(query, item.aliases) * 2,
      fuzzyScore(query, item.material),
      fuzzyScore(query, BINS[item.bin] ? BINS[item.bin].label : item.bin)
    );
  }

  function searchItems(query, binFilter, items) {
    var pool = items || ITEMS;
    var out = [];
    for (var i = 0; i < pool.length; i++) {
      var it = pool[i];
      if (binFilter && binFilter !== 'all' && it.bin !== binFilter) continue;
      var s = normalize(query) ? itemScore(query, it) : 1;
      if (s > 0) out.push({ item: it, score: s });
    }
    out.sort(function (a, b) { return b.score - a.score || a.item.name.localeCompare(b.item.name); });
    return out.map(function (x) { return x.item; });
  }

  function getItemById(id, items) {
    var pool = items || ITEMS;
    for (var i = 0; i < pool.length; i++) if (pool[i].id === id) return pool[i];
    return null;
  }

  function countByBin(items) {
    var pool = items || ITEMS, counts = {};
    Object.keys(BINS).forEach(function (b) { counts[b] = 0; });
    pool.forEach(function (it) { if (counts[it.bin] != null) counts[it.bin]++; });
    return counts;
  }

  // Deterministic RNG (mulberry32) so quizzes are reproducible/testable.
  function makeRng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function buildQuiz(rounds, seed, items) {
    var pool = items || ITEMS;
    var n = Math.max(1, Math.min(rounds || 10, pool.length));
    var rng = makeRng(seed == null ? Math.floor(Math.random() * 1e9) : seed);
    var picked = shuffle(pool, rng).slice(0, n);
    var binKeys = Object.keys(BINS);
    return picked.map(function (item) {
      var distractors = shuffle(binKeys.filter(function (b) { return b !== item.bin; }), rng).slice(0, 3);
      var options = shuffle([item.bin].concat(distractors), rng);
      return { itemId: item.id, options: options, answer: item.bin };
    });
  }

  function gradeAnswer(question, chosenBin) {
    var correct = !!question && chosenBin === question.answer;
    var item = question ? getItemById(question.itemId) : null;
    return {
      correct: correct,
      answer: question ? question.answer : null,
      explanation: item
        ? item.name + ' → ' + BINS[item.bin].label + '. ' + item.tip
        : ''
    };
  }

  // Quiz state machine (pure): returns new state.
  function newQuizState(rounds, seed, items) {
    return { questions: buildQuiz(rounds, seed, items), index: 0, score: 0, streak: 0, bestStreak: 0, answered: 0, finished: false };
  }
  function answerQuiz(state, chosenBin) {
    if (!state || state.finished || state.index >= state.questions.length) {
      return { state: state, result: { correct: false, answer: null, explanation: 'Quiz already finished.' } };
    }
    var q = state.questions[state.index];
    var result = gradeAnswer(q, chosenBin);
    var streak = result.correct ? state.streak + 1 : 0;
    var next = {
      questions: state.questions,
      index: state.index + 1,
      score: state.score + (result.correct ? 1 : 0),
      streak: streak,
      bestStreak: Math.max(state.bestStreak, streak),
      answered: state.answered + 1,
      finished: state.index + 1 >= state.questions.length
    };
    return { state: next, result: result };
  }

  function impactFor(itemIds, items) {
    var co2e = 0, count = 0;
    (itemIds || []).forEach(function (id) {
      var it = getItemById(id, items);
      if (it) { co2e += it.co2e; count++; }
    });
    return { count: count, co2e: Math.round(co2e * 100) / 100 };
  }

  function weeklyGoal(doneThisWeek, goal) {
    var g = goal && goal > 0 ? goal : 20;
    var done = Math.max(0, doneThisWeek || 0);
    var pct = Math.min(100, Math.round((done / g) * 100));
    return { done: done, goal: g, pct: pct, remaining: Math.max(0, g - done), complete: done >= g };
  }

  // ISO week key e.g. 2026-W50 — used to reset the weekly counter.
  function weekKey(date) {
    var d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    var day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    var week = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return d.getUTCFullYear() + '-W' + (week < 10 ? '0' : '') + week;
  }

  function formatCo2e(kg) {
    if (kg == null || isNaN(kg)) return '0 kg';
    if (Math.abs(kg) < 1) return Math.round(kg * 1000) + ' g CO₂e';
    return (Math.round(kg * 100) / 100) + ' kg CO₂e';
  }

  var api = {
    BINS: BINS, ITEMS: ITEMS, normalize: normalize, fuzzyScore: fuzzyScore,
    searchItems: searchItems, getItemById: getItemById, countByBin: countByBin,
    makeRng: makeRng, shuffle: shuffle, buildQuiz: buildQuiz, gradeAnswer: gradeAnswer,
    newQuizState: newQuizState, answerQuiz: answerQuiz, impactFor: impactFor,
    weeklyGoal: weeklyGoal, weekKey: weekKey, formatCo2e: formatCo2e
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SortSmartLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
