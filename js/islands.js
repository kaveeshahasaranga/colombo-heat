// =====================================================
// ISLANDS - islands, bridges, saha para okkoma eka map ekaka
//
// Handi (junctions) okkoma {i, j} kotu ekaka. Eka kotuwak = SPACING meters.
// Islands kiyanne kotu kattalayak, bridges kiyanne ewa yaa karana kelin para.
// Police, traffic, races okkoma me map eken thamai para hoyanne.
//
// Aluth island ekak danna: ISLANDS ekata peliyak, BRIDGES ekata peliyak danna.
// Bridge ekak kelinma yanna ona: from.i === to.i, nathnam from.j === to.j
// =====================================================

const CITY_HALF = (BLOCKS * SPACING) / 2;       // Main city eke mada idan digata
const SHORE = ROAD_WIDTH / 2;                   // Wate pare mada idan wella wenakan

// floors: [aduma, wadi wena gana, city eka mada wadiyen] building ekaka thattu
// looks: textures.js eke FACADES anka. landmark: island eke wisesha thana
const ISLANDS = [
  {
    name: "Colombo", i: [0, BLOCKS], j: [0, BLOCKS], shore: "#d9bd86", floors: [2, 5, 14], looks: [0, 1, 2, 3, 4], neon: 0.6,
    parks: ["1,5", "5,1", "1,1", "5,4"], landmark: { kind: "tower", i: 3, j: 3 },
  },
  {
    name: "Port City", i: [-6, -3], j: [2, 6], shore: "#b9b4a8", floors: [9, 13, 6], looks: [2, 3, 4, 2], neon: 0.8,
    parks: ["-6,5"], landmark: { kind: "wheel", i: -5, j: 3 },
  },
  {
    name: "Galle Fort", i: [10, 13], j: [0, 4], shore: "#8f8778", floors: [1, 2, 0], looks: [0, 1, 0], neon: 0.15,
    parks: ["10,2"], landmark: { kind: "lighthouse", i: 12, j: 0 },
  },
  {
    name: "Mirissa", i: [1, 6], j: [10, 13], shore: "#ecd29a", floors: [0.6, 1.6, 0], looks: [3, 0, 3], neon: 0.45,
    parks: ["1,12", "3,11", "5,12", "3,10"], landmark: null,
  },
  {
    name: "Sigiriya", i: [10, 12], j: [9, 12], shore: "#5b8245", floors: [1, 2, 0], looks: [1, 0], neon: 0.1,
    parks: ["10,9", "11,9", "10,11", "11,11"], landmark: { kind: "rock", i: 11, j: 10 },
  },
];

const BRIDGES = [
  { from: { i: 0, j: 3 }, to: { i: -3, j: 3 }, light: "#ffb347" },
  { from: { i: 0, j: 6 }, to: { i: -3, j: 6 }, light: "#4fd8ff" },
  { from: { i: 7, j: 1 }, to: { i: 10, j: 1 }, light: "#ff5f7a" },
  { from: { i: 7, j: 4 }, to: { i: 10, j: 4 }, light: "#ffd84f" },
  { from: { i: 2, j: 7 }, to: { i: 2, j: 10 }, light: "#7dff9a" },
  { from: { i: 5, j: 7 }, to: { i: 5, j: 10 }, light: "#ff8ad8" },
  { from: { i: 6, j: 11 }, to: { i: 10, j: 11 }, light: "#a88bff" },
  { from: { i: 11, j: 4 }, to: { i: 11, j: 9 }, light: "#ffb347" },
];

// i weni para thiyena thana (main city eke 0 idan BLOCKS wenakan, eken eliyata islands)
function roadAt(i) {
  return -CITY_HALF + i * SPACING;
}

const cellOf = (v) => Math.floor((v + CITY_HALF) / SPACING);

// ---------- Handi saha para ----------
const DIRECTIONS = [{ i: 0, j: 1 }, { i: 1, j: 0 }, { i: 0, j: -1 }, { i: -1, j: 0 }];
const junctionKey = ({ i, j }) => i * 100 + j;
const junctions = new Map();                    // key -> { i, j, x, z, ways: [paththa 4ta para thiyenawada] }
const roads = [];                               // Eka kotuwak diga para kotas: { a, b, bridge }

function linkRoad(a, b, bridge) {
  const junction = ({ i, j }) => {
    const key = junctionKey({ i, j });
    if (!junctions.has(key)) junctions.set(key, { i, j, x: roadAt(i), z: roadAt(j), ways: [false, false, false, false] });
    return junctions.get(key);
  };
  const step = { i: Math.sign(b.i - a.i), j: Math.sign(b.j - a.j) };
  const dir = DIRECTIONS.findIndex((d) => d.i === step.i && d.j === step.j);
  for (let at = a; at.i !== b.i || at.j !== b.j;) {
    const next = { i: at.i + step.i, j: at.j + step.j };
    junction(at).ways[dir] = true;
    junction(next).ways[(dir + 2) % 4] = true;
    roads.push({ a: at, b: next, bridge });
    at = next;
  }
}

for (const { i: [i0, i1], j: [j0, j1] } of ISLANDS) {
  for (let i = i0; i <= i1; i++) linkRoad({ i, j: j0 }, { i, j: j1 }, false);
  for (let j = j0; j <= j1; j++) linkRoad({ i: i0, j }, { i: i1, j }, false);
}
for (const { from, to } of BRIDGES) linkRoad(from, to, true);
const junctionList = [...junctions.values()];

function neighbourAt({ i, j }, dir) {
  if (!junctions.get(junctionKey({ i, j }))?.ways[dir]) return null;
  return { i: i + DIRECTIONS[dir].i, j: j + DIRECTIONS[dir].j };
}

function neighbours(at) {
  return DIRECTIONS.map((_, dir) => neighbourAt(at, dir)).filter(Boolean);
}

function nearestJunction(x, z) {
  const at = { i: Math.round((x + CITY_HALF) / SPACING), j: Math.round((z + CITY_HALF) / SPACING) };
  if (junctions.has(junctionKey(at))) return at;
  let best = junctionList[0];
  for (const one of junctionList) {
    if (Math.hypot(one.x - x, one.z - z) < Math.hypot(best.x - x, best.z - z)) best = one;
  }
  return { i: best.i, j: best.j };
}

// Handi dekak athara kotu keeyak pare yanna onada (bridges haraha)
const stepsFrom = new Map(junctionList.map((start) => {
  const steps = new Map([[junctionKey(start), 0]]);
  const queue = [start];
  for (const at of queue) {
    for (const next of neighbours(at)) {
      if (steps.has(junctionKey(next))) continue;
      steps.set(junctionKey(next), steps.get(junctionKey(at)) + 1);
      queue.push(next);
    }
  }
  return [junctionKey(start), steps];
}));

// Kelin dura wada wadiyen yanna wena kotu gana. Ekama island eke nam 0.
function detour(a, b) {
  return stepsFrom.get(junctionKey(a)).get(junctionKey(b)) - Math.abs(a.i - b.i) - Math.abs(a.j - b.j);
}

// ---------- Goda bima: car ekakata yanna puluwan kotu ----------
for (const island of ISLANDS) {
  island.rect = { x0: roadAt(island.i[0]) - SHORE, x1: roadAt(island.i[1]) + SHORE, z0: roadAt(island.j[0]) - SHORE, z1: roadAt(island.j[1]) + SHORE };
}
for (const bridge of BRIDGES) {
  const [a, b] = [bridge.from, bridge.to].sort((p, q) => p.i - q.i || p.j - q.j);
  bridge.alongX = a.j === b.j;
  bridge.rect = bridge.alongX
    ? { x0: roadAt(a.i) + SHORE, x1: roadAt(b.i) - SHORE, z0: roadAt(a.j) - SHORE, z1: roadAt(a.j) + SHORE }
    : { x0: roadAt(a.i) - SHORE, x1: roadAt(a.i) + SHORE, z0: roadAt(a.j) + SHORE, z1: roadAt(b.j) - SHORE };
}
const inRect = (rect, x, z) => x >= rect.x0 && x <= rect.x1 && z >= rect.z0 && z <= rect.z1;
const farFrom = (rect, x, z) => Math.hypot(Math.max(rect.x0 - x, 0, x - rect.x1), Math.max(rect.z0 - z, 0, z - rect.z1));
const islandAt = (x, z) => ISLANDS.find((island) => inRect(island.rect, x, z)) || null;
const bridgeAt = (x, z) => BRIDGES.find((bridge) => inRect(bridge.rect, x, z)) || null;

// A idan B ta kelin yanna puluwanda? (Mada muhuda nathnam true)
function dryLine(ax, az, bx, bz) {
  const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 6);
  for (let k = 1; k < steps; k++) {
    const x = ax + ((bx - ax) * k) / steps;
    const z = az + ((bz - az) * k) / steps;
    if (!islandAt(x, z) && !bridgeAt(x, z)) return false;
  }
  return true;
}

// ---------- Happenna puluwan dewal (kotu widihata) ----------
const solids = new Map();                       // Kotuwa -> eke thiyena dewal
const bigSolids = [];                           // Police ekata pena nokarana dewal (buildings)
const NOTHING = [];

function addSolid(minX, maxX, minZ, maxZ, big) {
  const solid = { minX, maxX, minZ, maxZ };
  for (let i = cellOf(minX - 2); i <= cellOf(maxX + 2); i++) {
    for (let j = cellOf(minZ - 2); j <= cellOf(maxZ + 2); j++) {
      const key = junctionKey({ i, j });
      if (!solids.has(key)) solids.set(key, []);
      solids.get(key).push(solid);
    }
  }
  if (big) bigSolids.push(solid);
}

function solidsNear(x, z) {
  return solids.get(junctionKey({ i: cellOf(x), j: cellOf(z) })) || NOTHING;
}

// Wella wate bittiya: island eke paththak = kotas. Bridge ekak patan ganna thana hiss.
// Return: [{ along: "x" | "z", at, out: -1 | 1, from, to }]
function shoreWalls({ i: [i0, i1], j: [j0, j1] }) {
  const walls = [];
  const sides = [["z", i0, -1, 3, j0, j1], ["z", i1, 1, 1, j0, j1], ["x", j0, -1, 2, i0, i1], ["x", j1, 1, 0, i0, i1]];
  for (const [along, line, out, dir, first, last] of sides) {
    let from = roadAt(first) - SHORE;
    for (let k = first; k <= last; k++) {
      const at = along === "z" ? { i: line, j: k } : { i: k, j: line };
      if (!neighbourAt(at, dir)) continue;
      if (roadAt(k) - SHORE > from) walls.push({ along, at: roadAt(line) + out * SHORE, out, from, to: roadAt(k) - SHORE });
      from = roadAt(k) + SHORE;
    }
    if (roadAt(last) + SHORE > from) walls.push({ along, at: roadAt(line) + out * SHORE, out, from, to: roadAt(last) + SHORE });
  }
  return walls;
}

// Bitti muhuda paththata 8m gana kamak thiyenawa, e nisa wegen gihinwath paninna ba
function solidWall({ along, at, out, from, to }) {
  const [a, b] = out > 0 ? [at, at + 8] : [at - 8, at];
  if (along === "z") addSolid(a, b, from, to, false);
  else addSolid(from, to, a, b, false);
}
for (const island of ISLANDS) shoreWalls(island).forEach(solidWall);
for (const { rect, alongX } of BRIDGES) {
  for (const out of [-1, 1]) {
    solidWall(alongX
      ? { along: "x", at: out > 0 ? rect.z1 : rect.z0, out, from: rect.x0, to: rect.x1 }
      : { along: "z", at: out > 0 ? rect.x1 : rect.x0, out, from: rect.z0, to: rect.z1 });
  }
}
