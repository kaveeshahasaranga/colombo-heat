// =====================================================
// TRAFFIC - para wala samanya wahana
//
// Hama wahanayakatama thathwa 3k:
//   "road" : para dige lane eke yanawa
//   "turn" : handiyen harenawa
//   loose  : hapuna! lane eka ammathaka karala lissagena nawathinawa
//
// Lankawe wage wam paththen yanawa. Handiyakata ekata ekak witharai (ekama
// para dige kelin yana aya herenna), e nisa ewa ekinekata hapenne na.
// =====================================================

const DIRECTIONS = [{ i: 0, j: 1 }, { i: 1, j: 0 }, { i: 0, j: -1 }, { i: -1, j: 0 }];
const JUNCTION = 15;                            // Handiye mada idan nawathina ireta dura
const SEGMENT = SPACING - JUNCTION * 2;         // Handi dekak athara para kotase diga
const LANE_OFFSETS = [3.4, 7.4];                // Pare mada idan wamata

let traffic = [];
const trafficMeshes = {};
const junctionUsers = new Map();

function buildTraffic(scene) {
  const random = makeRandom(26);
  for (const [name, type] of Object.entries(TRAFFIC_TYPES)) {
    const count = Math.round(TRAFFIC_COUNT * type.share);
    if (!count) continue;
    const colours = Array.from({ length: count }, () => type.colours[Math.floor(random() * type.colours.length)]);
    trafficMeshes[name] = trafficInstances(scene, name, count, colours);
    for (let slot = 0; slot < count; slot++) {
      traffic.push({
        type: name, slot, half: type.half, offsets: type.offsets, radius: type.radius,
        reach: type.offsets[0] + type.radius, mass: type.mass, inertia: type.inertia,
        cruise: type.speed[0] + random() * (type.speed[1] - type.speed[0]), horn: type.horn,
        active: false, loose: false, x: 0, z: 0, heading: 0, vx: 0, vz: 0, speed: 0, spin: 0,
      });
    }
  }
}

function neighbourAt({ i, j }, dir) {
  const next = { i: i + DIRECTIONS[dir].i, j: j + DIRECTIONS[dir].j };
  return next.i >= 0 && next.i <= BLOCKS && next.j >= 0 && next.j <= BLOCKS ? next : null;
}

function chooseTurn(v) {
  const options = [];
  for (let turn = 0; turn < 4; turn++) {
    if (turn === 2) continue;                   // Aapahu harenne na
    const dir = (v.dir + turn) % 4;
    if (neighbourAt(v.to, dir)) options.push({ dir, weight: turn === 0 ? 3 : v.type === "bus" ? 0.5 : 1 });
  }
  let pick = Math.random() * options.reduce((sum, option) => sum + option.weight, 0);
  for (const option of options) {
    pick -= option.weight;
    if (pick <= 0) return option.dir;
  }
  return options[0].dir;
}

// Lane eke thenaka thiyena thana. along: segment eke patan gena dura
function lanePoint(from, dir, lane, along) {
  const d = DIRECTIONS[dir];
  return {
    x: roadAt(from.i) + d.i * (JUNCTION + along) + d.j * lane,
    z: roadAt(from.j) + d.j * (JUNCTION + along) - d.i * lane,
  };
}

function placeOnPath(v, dt) {
  if (v.mode === "road") {
    const spot = lanePoint(v.from, v.dir, v.lane, v.along);
    const d = DIRECTIONS[v.dir];
    Object.assign(v, spot);
    v.heading = Math.atan2(d.i, d.j);
  } else {
    const [a, b, c] = v.curve;
    const t = clamp(v.along / v.curveLength, 0, 1);
    const at = (key) => (1 - t) ** 2 * a[key] + 2 * (1 - t) * t * b[key] + t * t * c[key];
    const slope = (key) => 2 * (1 - t) * (b[key] - a[key]) + 2 * t * (c[key] - b[key]);
    v.x = at("x");
    v.z = at("z");
    v.heading = Math.atan2(slope("x"), slope("z"));
  }
  v.vx = Math.sin(v.heading) * v.speed;
  v.vz = Math.cos(v.heading) * v.speed;
}

// ---------- Handiya use karanna awasara ganna ----------
const junctionKey = ({ i, j }) => i * 100 + j;

function askJunction(v) {
  const key = junctionKey(v.to);
  const users = junctionUsers.get(key) || [];
  const straight = v.next === v.dir;
  const fits = users.every((other) => {
    if (other.dir === v.dir && other.next === v.next) return true;
    return straight && other.straight && other.dir % 2 === v.dir % 2;
  });
  if (!fits) return false;
  users.push({ v, dir: v.dir, next: v.next, straight });
  junctionUsers.set(key, users);
  v.holds = key;
  return true;
}

function leaveJunction(v) {
  if (v.holds === null || v.holds === undefined) return;
  junctionUsers.set(v.holds, junctionUsers.get(v.holds).filter((user) => user.v !== v));
  v.holds = null;
}

// ---------- Aluth thanakata danna ----------
function spawnVehicle(v, target, minDistance, hideFromPlayer) {
  leaveJunction(v);
  v.active = false;
  for (let attempt = 0; attempt < 14; attempt++) {
    const from = { i: Math.floor(Math.random() * (BLOCKS + 1)), j: Math.floor(Math.random() * (BLOCKS + 1)) };
    const dir = Math.floor(Math.random() * 4);
    const to = neighbourAt(from, dir);
    if (!to) continue;
    const lane = LANE_OFFSETS[Math.floor(Math.random() * LANE_OFFSETS.length)];
    const along = v.half + 1 + Math.random() * (SEGMENT - v.half * 2 - 12);
    const { x, z } = lanePoint(from, dir, lane, along);
    const distance = Math.hypot(x - target.x, z - target.z);
    if (distance < minDistance || distance > 260) continue;
    if (hideFromPlayer && distance < 180 && canSee(x, z, target.x, target.z)) continue;
    if (nearRoadBlock(x, z, 40)) continue;
    const crowded = [...traffic, ...police, ...racers].some((other) => other !== v && other.active
      && Math.hypot(other.x - x, other.z - z) < v.half + (other.half || 2.3) + 5);
    if (crowded) continue;
    Object.assign(v, {
      active: true, loose: false, mode: "road", from, to, dir, lane, along, speed: v.cruise * 0.8,
      wait: 0, honk: 0, spin: 0, gap: Infinity, blockedByPlayer: false, holds: null,
    });
    v.next = chooseTurn(v);
    placeOnPath(v);
    return true;
  }
  return false;
}

function resetTraffic(target) {
  junctionUsers.clear();
  for (const v of traffic) { v.holds = null; v.active = false; }
  for (const v of traffic) spawnVehicle(v, target, 40, false);
}

// Issarahin mokak hari innawada? Ekata thiyena dura
function lookAhead(v, others, target) {
  const sin = Math.sin(v.heading);
  const cos = Math.cos(v.heading);
  let gap = Infinity;
  v.blockedByPlayer = false;
  for (const other of others) {
    if (other === v || !other.active) continue;
    const dx = other.x - v.x;
    const dz = other.z - v.z;
    if (Math.abs(dx) > 34 || Math.abs(dz) > 34) continue;
    // Harenakota, handiye wena paththaka nawathila inna aya ganan ganne na
    if (v.mode === "turn" && other.mode && !other.loose) {
      const samePath = other.mode === "turn" ? other.dir === v.dir && other.next === v.next : other.dir === v.next;
      if (!samePath) continue;
    }
    for (const offset of other.offsets || CIRCLE_OFFSETS) {
      const ox = dx + Math.sin(other.heading) * offset;
      const oz = dz + Math.cos(other.heading) * offset;
      const ahead = ox * sin + oz * cos;
      const beside = Math.abs(ox * cos - oz * sin);
      const radius = other.radius || CIRCLE_RADIUS;
      if (ahead <= 0 || beside > v.radius + radius + 0.35) continue;
      const free = ahead - v.half - radius;
      if (free < gap) { gap = free; v.blockedByPlayer = other === target; }
    }
  }
  return gap;
}

// Hapuna wahanayak: kadiyata yanne na, lissala nawathinawa
function knockLoose(v, twist) {
  if (!v.loose) leaveJunction(v);
  v.loose = true;
  v.spin = clamp(v.spin + twist, -3.5, 3.5);
}

function slideVehicle(v, dt) {
  const sin = Math.sin(v.heading);
  const cos = Math.cos(v.heading);
  let forward = v.vx * sin + v.vz * cos;
  let side = v.vx * cos - v.vz * sin;
  const slow = (speed, grip) => Math.sign(speed) * Math.max(0, Math.abs(speed) - grip * dt);
  forward = slow(forward, 5);
  side = slow(side, 13);
  v.vx = sin * forward + cos * side;
  v.vz = cos * forward - sin * side;
  v.x += v.vx * dt;
  v.z += v.vz * dt;
  v.heading += v.spin * dt;
  v.spin *= Math.exp(-2.4 * dt);
  v.speed = forward;
  hitWalls(v);
}

function updateTraffic(target, dt) {
  const others = [target, ...police, ...racers, ...roadBlock.cars, ...traffic];
  for (const v of traffic) {
    const distance = Math.hypot(v.x - target.x, v.z - target.z);
    if (!v.active) {
      if (Math.random() < dt * 2) spawnVehicle(v, target, 110, true);
      continue;
    }
    const dead = v.loose || v.wait > 12;
    if (distance > 285 || (dead && (distance > 200 || (distance > 60 && !canSee(v.x, v.z, target.x, target.z))))) {
      spawnVehicle(v, target, 110, true);
      continue;
    }
    if (v.loose) { slideVehicle(v, dt); continue; }

    let wanted = v.cruise;
    if (v.mode === "turn" && v.next !== v.dir) wanted = v.type === "bus" ? 5 : 7;
    const gap = lookAhead(v, others, target);
    wanted = Math.min(wanted, Math.max(0, (gap - 1.6) * 1.1));

    if (v.mode === "road") {
      const toLine = SEGMENT - v.along - v.half;
      if (v.holds !== null && v.along > v.half + 1 && v.holds !== junctionKey(v.to)) leaveJunction(v);
      if (toLine < 16 && v.holds === null && gap > toLine) askJunction(v);
      if (v.holds !== junctionKey(v.to)) wanted = Math.min(wanted, Math.max(0, toLine * 1.1));
      else if (v.next !== v.dir) wanted = Math.min(wanted, 7 + Math.max(0, toLine) * 0.6);
    }

    const change = wanted < v.speed ? -14 : 4.5;
    v.speed = change < 0 ? Math.max(wanted, v.speed + change * dt) : Math.min(wanted, v.speed + change * dt);
    if (v.speed < 0.05) v.speed = 0;
    v.wait = v.speed < 0.4 ? v.wait + dt : 0;
    v.along += v.speed * dt;

    v.honk -= dt;
    if (v.blockedByPlayer && gap < 7 && v.wait > 1.2 && v.honk <= 0) {
      v.honk = 3 + Math.random() * 4;
      playHorn(v.horn, distance);
    }

    if (v.mode === "road" && v.along >= SEGMENT) startTurn(v);
    else if (v.mode === "turn" && v.along >= v.curveLength) finishTurn(v);
    placeOnPath(v);
  }
}

function startTurn(v) {
  if (v.holds !== junctionKey(v.to)) { v.along = SEGMENT; v.speed = 0; return; }
  const a = lanePoint(v.from, v.dir, v.lane, SEGMENT);
  const c = lanePoint(v.to, v.next, v.lane, 0);
  const d = DIRECTIONS[v.dir];
  const e = DIRECTIONS[v.next];
  const b = v.next === v.dir
    ? { x: (a.x + c.x) / 2, z: (a.z + c.z) / 2 }
    : { x: roadAt(v.to.i) + (d.j + e.j) * v.lane, z: roadAt(v.to.j) - (d.i + e.i) * v.lane };
  let length = 0;
  let last = a;
  for (let k = 1; k <= 10; k++) {
    const t = k / 10;
    const at = (key) => (1 - t) ** 2 * a[key] + 2 * (1 - t) * t * b[key] + t * t * c[key];
    const point = { x: at("x"), z: at("z") };
    length += Math.hypot(point.x - last.x, point.z - last.z);
    last = point;
  }
  Object.assign(v, { mode: "turn", curve: [a, b, c], curveLength: length, along: v.along - SEGMENT });
}

function finishTurn(v) {
  const from = v.to;
  Object.assign(v, { mode: "road", from, to: neighbourAt(from, v.next), dir: v.next, along: v.along - v.curveLength });
  v.next = chooseTurn(v);
}

// Player / police wahanayak traffic ekaka happenawada? Hapuna hayya return karanawa.
function hitTraffic(car) {
  let worst = 0;
  for (const v of traffic) {
    if (!v.active) continue;
    const before = v.heading;
    const impact = hitCars(car, v);
    if (impact > 1.2) knockLoose(v, clamp((v.heading - before) * 14, -3, 3) + (Math.random() - 0.5) * impact * 0.05 * v.inertia);
    worst = Math.max(worst, impact * Math.min(1, 0.45 + v.mass * 0.4));
  }
  return worst;
}

function hitTrafficTogether() {
  for (const a of traffic) {
    if (!a.active || !a.loose) continue;
    for (const b of traffic) {
      if (b === a || !b.active) continue;
      if (hitCars(a, b) > 1.2) knockLoose(b, (Math.random() - 0.5) * b.inertia);
    }
  }
}

const trafficHelper = new THREE.Object3D();

function showTraffic() {
  for (const v of traffic) {
    trafficHelper.position.set(v.x, 0, v.z);
    trafficHelper.rotation.set(0, v.heading, 0);
    trafficHelper.scale.setScalar(v.active ? 1 : 0);
    trafficHelper.updateMatrix();
    for (const mesh of trafficMeshes[v.type]) mesh.setMatrixAt(v.slot, trafficHelper.matrix);
  }
  for (const meshes of Object.values(trafficMeshes)) for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
}
