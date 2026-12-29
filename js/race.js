// =====================================================
// RACES - city eke races, rival cars, checkpoints
//
// Race ekaka para (route) kiyanne handi (junctions) list ekak. {i, j} = para anka.
// Hama handiyakma checkpoint ekak. Rival cars laa e list ekama balagena yanawa.
//
// race.state: null (race ekak na) -> "count" (3, 2, 1) -> "go" -> null
// =====================================================

const corners = (...list) => list.map(([i, j]) => ({ i, j }));

// top = rivals la ge wege, corner = wangu wala wege, police = GO wela police enna yana kale
const RACES = [
  {
    id: "kuluna", name: "Nelum Kuluna Circuit", note: "Lesi. Police na.", prizes: [4000, 2000, 1000],
    route: [...corners([3, 3], [3, 6], [6, 6], [6, 3]), ...corners([3, 3], [3, 6], [6, 6], [6, 3], [3, 3])],
    top: 41, corner: 18, police: Infinity,
  },
  {
    id: "pettah", name: "Pettah Zigzag", note: "Wangu godai. Police passe enawa.", prizes: [8000, 4000, 2000],
    route: corners([5, 0], [5, 2], [3, 2], [3, 4], [6, 4], [6, 6], [2, 6], [2, 3], [0, 3], [0, 7]),
    top: 46, corner: 20, police: 22,
  },
  {
    id: "grand", name: "Colombo Grand Prix", note: "Wegawath. Police ikmanata enawa.", prizes: [15000, 7500, 3500],
    route: corners([7, 1], [7, 6], [4, 6], [4, 7], [0, 7], [0, 3], [2, 3], [2, 0], [6, 0]),
    top: 51, corner: 22, police: 8,
  },
  {
    id: "islands", name: "Island Grand Tour", note: "Islands 4k, bridges 4k. Digama race eka.", prizes: [25000, 12000, 6000],
    route: corners([4, 1], [11, 1], [11, 11], [2, 11], [2, 5], [5, 5]),
    top: 53, corner: 22, police: 20,
  },
];
const RIVALS = [
  { name: "Nimal", shape: "hatch", colour: "#1e6fe0", skill: 1.0 },
  { name: "Shehan", shape: "muscle", colour: "#c4161c", skill: 0.97 },
  { name: "Dilki", shape: "super", colour: "#7b2fd0", skill: 0.94 },
];
const START_ALONG = 45;                         // Palaweni handiye idan start ekata dura
const MARKER_RADIUS = 7;
const CHECKPOINT_RADIUS = 17;

let racers = [];                                // Dan duwana rivals: RIVALS 3 dena, nathnam boss
let rivalCars = [];
let bossCar = null;
const race = { state: null, def: null, count: 0, time: 0, next: 1, cum: [], grace: 0, finished: 0, place: 4 };
const raceMarks = { starts: [], boss: null, gates: [], arrow: null };

const wayBetween = (a, b) => ({ x: Math.sign(b.i - a.i), z: Math.sign(b.j - a.j) });
const formatTime = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;

// ---------- Hadanna: rivals, eliya kanu, arrow eka ----------
function lightColumn(scene, radius, height, colour) {
  const fade = paint(4, 128, (g) => {
    const down = g.createLinearGradient(0, 0, 0, 128);
    down.addColorStop(0, "rgba(255,255,255,0)");
    down.addColorStop(1, "rgba(255,255,255,0.75)");
    g.fillStyle = down;
    g.fillRect(0, 0, 4, 128);
  });
  const look = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  const group = new THREE.Group();
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 40, 1, true).translate(0, height / 2, 0),
    new THREE.MeshBasicMaterial({ color: colour, map: fade, opacity: 0.5, ...look }),
  );
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.45, radius, 48).rotateX(-Math.PI / 2).translate(0, 0.06, 0),
    new THREE.MeshBasicMaterial({ color: colour, ...look }),
  );
  group.add(wall, ring);
  group.visible = false;
  scene.add(group);
  return { group, wall, ring };
}

function buildRaces(scene) {
  const makeRacer = (rival) => {
    const car = makeCar(scene, rival.colour, false, rival.shape);
    car.model.group.visible = false;
    return Object.assign(car, { ...rival, active: false, input: { gas: 0, brake: 0, steer: 0, drift: false, nitro: false } });
  };
  rivalCars = RIVALS.map(makeRacer);
  bossCar = makeRacer({ name: "", shape: "gt", colour: "#ffffff", skill: 1 });
  racers = rivalCars;
  raceMarks.starts = RACES.map((def) => {
    const spot = startPoint(def, START_ALONG, 0);
    const mark = lightColumn(scene, MARKER_RADIUS, 16, new THREE.Color(0.1, 1.2, 0.6));
    mark.group.position.set(spot.x, 0, spot.z);
    return { ...mark, def, x: spot.x, z: spot.z };
  });
  // Boss ta challenge karanna puluwan unama witharak pena rathu eliya
  raceMarks.boss = { ...lightColumn(scene, MARKER_RADIUS, 26, new THREE.Color(1.6, 0.12, 0.1)), def: null, x: 0, z: 0 };
  raceMarks.starts.push(raceMarks.boss);
  raceMarks.gates = [
    lightColumn(scene, 10, 18, new THREE.Color(1.5, 0.62, 0.05)),
    lightColumn(scene, 10, 10, new THREE.Color(0.5, 0.2, 0.02)),
  ];
  // Wanguwe board eka: kalu board ekaka ">>>"
  const chevron = new THREE.Shape();
  [[-1.5, 0], [0, 1.6], [1.5, 0], [1.5, -0.9], [0, 0.7], [-1.5, -0.9]].forEach(([x, y], k) => (k ? chevron.lineTo(x, y) : chevron.moveTo(x, y)));
  const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.3, 0.4), side: THREE.DoubleSide });
  raceMarks.arrow = new THREE.Group();
  for (const step of [-2.6, 0, 2.6]) {
    raceMarks.arrow.add(new THREE.Mesh(new THREE.ShapeGeometry(chevron).translate(0, step - 0.35, 0.12).rotateZ(-Math.PI / 2), material));
  }
  raceMarks.arrow.add(new THREE.Mesh(box(9.4, 4.2, 0.2), new THREE.MeshBasicMaterial({ color: "#07090c" })));
  raceMarks.arrow.visible = false;
  scene.add(raceMarks.arrow);
}

// Race eke palaweni para kotase thanak. across: wamata +
function startPoint(def, along, across) {
  const way = wayBetween(def.route[0], def.route[1]);
  return {
    x: roadAt(def.route[0].i) + way.x * along + way.z * across,
    z: roadAt(def.route[0].j) + way.z * along - way.x * across,
    heading: Math.atan2(way.x, way.z),
  };
}

function placeBossMark() {
  const mark = raceMarks.boss;
  mark.def = readyBoss();
  if (!mark.def) return;
  Object.assign(mark, startPoint(mark.def, START_ALONG, 0));
  mark.group.position.set(mark.x, 0, mark.z);
}

// Boss ge car eka, eyage hakiyawan ekka
function dressBoss(def) {
  const car = GARAGE_CARS.find((one) => one.id === def.id);
  dressCar(bossCar, car.paint, car.shape, car.look);
  Object.assign(bossCar, { name: def.name, colour: def.car.glow }, carStats(car, newCarState(car)));
}

// ---------- Patan ganna, nawaththanna ----------
function setUpRace(def, target) {
  let total = 0;
  const cum = def.route.map((at, k) => {
    if (k) total += (Math.abs(at.i - def.route[k - 1].i) + Math.abs(at.j - def.route[k - 1].j)) * SPACING;
    return total;
  });
  Object.assign(race, { state: "count", def, count: 3.6, time: 0, next: 1, cum, grace: 0, finished: 0 });
  stopRacers();
  racers = def.rank ? [bossCar] : rivalCars;
  if (def.rank) dressBoss(def);
  race.place = racers.length + 1;
  const grid = [[44, 3], [44, -3], [36, 3], [36, -3]];
  racers.forEach((car, k) => {
    const spot = startPoint(def, ...grid[k]);
    placeCar(car, spot.x, spot.z, spot.heading);
    Object.assign(car, {
      active: true, path: [...def.route], next: 1, done: 0, lane: grid[k][1], look: 0, slowTo: Infinity,
      stuck: 0, reverse: 0, lost: 0, topSpeed: def.top * car.skill, nitroTop: def.top * car.skill + 9, accel: def.rank ? car.accel : CAR_ACCEL + 1,
    });
    car.model.group.visible = true;
  });
  const own = startPoint(def, ...grid[racers.length]);
  placeCar(target, own.x, own.z, own.heading);
}

function clearStartLine(def) {
  const line = startPoint(def, START_ALONG, 0);
  for (const v of traffic) {
    if (v.active && Math.hypot(v.x - line.x, v.z - line.z) < 75) { leaveJunction(v); v.active = false; }
  }
}

function stopRace() {
  race.state = null;
  stopRacers();
}

function stopRacers() {
  for (const car of racers) { car.active = false; car.model.group.visible = false; }
}

// Issarahata innawada balanna: giya dura (meters)
function progressOf(car, next) {
  const goal = race.def.route[next];
  if (!goal) return Infinity;
  return race.cum[next] - Math.abs(roadAt(goal.i) - car.x) - Math.abs(roadAt(goal.j) - car.z);
}

function markerNear(target) {
  return race.state ? null : raceMarks.starts.find((mark) => mark.def && Math.hypot(mark.x - target.x, mark.z - target.z) < MARKER_RADIUS) || null;
}

// ---------- Rival kenekge mole ----------
// Lane 5n hondama eka thoranawa: issarahin wahana nathi, langama thiyena eka
function pickLane(car, others, way, across) {
  const speed = Math.max(8, car.speed);
  let best = null;
  for (const lane of [-8, -5.4, 0, 5.4, 8]) {
    let cost = Math.abs(lane - across) * 0.28 + Math.abs(lane - car.lane) * 0.12 + Math.abs(lane) * 0.05;
    let slowTo = Infinity;
    for (const other of others) {
      if (other === car || !other.active) continue;
      const dx = other.x - car.x;
      const dz = other.z - car.z;
      const ahead = dx * way.x + dz * way.z - (other.half || 2.3) - 2.3;
      if (ahead < -5 || ahead > 75) continue;
      const theirs = other.vx * way.x + other.vz * way.z;
      const closing = speed - theirs;
      if (closing < 1 && ahead > 5) continue;
      const time = Math.max(0, ahead) / Math.max(1, closing);
      const sideways = other.vx * way.z - other.vz * way.x;
      const side = across + dx * way.z - dz * way.x + sideways * Math.min(time, 1.3);
      if (Math.abs(side - lane) > (other.radius || CIRCLE_RADIUS) + CIRCLE_RADIUS + 0.55 || time > 2.4) continue;
      cost += (2.4 - time) * 12 + 2;
      if (ahead > 0) slowTo = Math.min(slowTo, Math.max(4, theirs + ahead * 0.9));
    }
    if (!best || cost < best.cost) best = { lane, cost, slowTo };
  }
  car.lane = best.lane;
  car.slowTo = best.slowTo;
}

function thinkRacer(car, others, gap, dt) {
  const input = car.input;
  Object.assign(input, { gas: 0, brake: 0, steer: 0, drift: false, nitro: false });
  let from = car.path[car.next - 1];
  let to = car.path[car.next];
  let way = wayBetween(from, to);
  const restOf = () => (roadAt(to.i) - car.x) * way.x + (roadAt(to.j) - car.z) * way.z;
  let rest = restOf();

  // Race eka iwara unath rival digatama yanawa, e nisa para eka digu karanawa
  if (car.next + 1 >= car.path.length) {
    const options = neighbours(to).filter((n) => n.i !== from.i || n.j !== from.j).filter((n) => {
      const out = wayBetween(to, n);
      return out.x !== -way.x || out.z !== -way.z;
    });
    car.path.push(options.find((n) => wayBetween(to, n).x === way.x && wayBetween(to, n).z === way.z) || options[0]);
  }
  const after = wayBetween(to, car.path[car.next + 1]);
  const bends = after.x !== way.x || after.z !== way.z;
  if (rest < (bends ? 12 : 3)) {
    car.next++;
    if (!car.done && car.next >= race.def.route.length) car.done = ++race.finished;
    [from, to, way] = [to, car.path[car.next], after];
    rest = restOf();
  }

  const across = (car.x - roadAt(from.i)) * way.z - (car.z - roadAt(from.j)) * way.x;
  car.look -= dt;
  if (car.look <= 0) {
    car.look = 0.12;
    pickLane(car, others, way, across);
  }
  let lane = car.lane;

  // Player passe nam tikak hemin, issarahin nam tikak wegen (race eka lan wenna)
  const band = clamp(1 + gap / 550, 0.88, 1.1);
  let wanted = Math.min(car.topSpeed * band, car.slowTo);
  if (bends || car.path.length <= car.next + 1) {
    wanted = Math.min(wanted, Math.sqrt((race.def.corner * band) ** 2 + 44 * Math.max(0, rest - 13)));
  }
  if (roadBlock.active) {
    const block = blockPoint(0, roadBlock.gap);
    const ahead = (block.x - car.x) * way.x + (block.z - car.z) * way.z;
    const side = (block.x - roadAt(from.i)) * way.z - (block.z - roadAt(from.j)) * way.x;
    if (Math.abs(side) < 11 && ahead > -4 && ahead < 80) {
      lane = side;
      if (Math.abs(across - side) > 1) wanted = Math.min(wanted, 16 + Math.max(0, ahead - 8) * 0.6);
    }
  }

  const look = 9 + Math.abs(car.speed) * 0.42;
  const shift = clamp(lane - across, -look, look);
  const turn = angleDiff(Math.atan2(way.x * look + way.z * shift, way.z * look - way.x * shift), car.heading);
  if (car.reverse > 0) {
    car.reverse -= dt;
    input.brake = 1;
    input.steer = -Math.sign(turn);
    return;
  }
  input.steer = clamp(turn * 2.6, -1, 1);
  if (Math.abs(turn) > 1.15) wanted = Math.min(wanted, 14);
  if (car.speed < wanted) input.gas = 1;
  else if (car.speed > wanted + 2) input.brake = 0.8;
  input.nitro = race.def.rank
    ? gap > race.def.nitroGap && rest > 80 && car.slowTo > car.topSpeed && input.gas > 0 && Math.abs(input.steer) < 0.25
    : gap > 45 && rest > 90 && wanted >= car.topSpeed && Math.abs(turn) < 0.1;

  car.stuck = Math.abs(car.speed) < 1.5 ? car.stuck + dt : 0;
  car.lost = Math.abs(car.speed) < 4 ? car.lost + dt : Math.max(0, car.lost - dt * 2);
  if (car.stuck > 0.9) { car.stuck = 0; car.reverse = 1; }
  if (car.lost > 5) {                             // Godak hira unoth para madata
    car.lost = 0;
    placeCar(car, way.x ? car.x : roadAt(from.i), way.z ? car.z : roadAt(from.j), Math.atan2(way.x, way.z));
  }
}

// ---------- Hama piyawarakama. "checkpoint", "finish" wage event ekak return karanawa ----------
function updateRace(target, dt) {
  if (!race.state) return null;
  if (race.state === "count") {
    const before = Math.ceil(race.count);
    race.count -= dt;
    const now = Math.ceil(race.count);
    if (race.count <= 0) { race.state = "go"; return "go"; }
    return now !== before && now <= 3 ? "beep" : null;
  }

  race.time += dt;
  const own = progressOf(target, race.next);
  const others = [target, ...racers, ...traffic, ...police, ...roadBlock.cars];
  target.active = true;
  for (const car of racers) {
    thinkRacer(car, others, car.done ? 0 : own - progressOf(car, car.next), dt);
    driveCar(car, car.input, dt);
    hitWalls(car);
    hitTraffic(car);
    hitRoadBlock(car);
  }
  for (let a = 0; a < racers.length; a++) {
    for (let b = a + 1; b < racers.length; b++) hitCars(racers[a], racers[b]);
    for (const cop of police) if (cop.active) hitCars(racers[a], cop);
  }
  race.place = 1 + racers.filter((car) => car.done || progressOf(car, car.next) > own).length;

  const goal = race.def.route[race.next];
  if (Math.hypot(roadAt(goal.i) - target.x, roadAt(goal.j) - target.z) < CHECKPOINT_RADIUS) {
    race.next++;
    if (race.next < race.def.route.length) return "checkpoint";
    race.place = 1 + race.finished;
    return "finish";
  }
  if (race.finished === racers.length) {
    if (race.def.rank) { race.place = 2; return "finish"; }          // Boss mulin giya, paradai
    if (race.grace === 0) { race.grace = 20; return "hurry"; }
    race.grace -= dt;
    if (race.grace <= 0) { race.place = racers.length + 1; return "finish"; }
  }
  return null;
}

// Player ekka rivals happena eka. Hapuna hayya return karanawa.
function hitRacers(car) {
  let worst = 0;
  for (const other of racers) if (other.active) worst = Math.max(worst, hitCars(car, other));
  return worst;
}

// ---------- Penwana kotasa ----------
function showRace(target, time, dt) {
  const running = race.state !== null;
  const pulse = 0.3 + Math.sin(time * 4) * 0.08;
  for (const mark of raceMarks.starts) {
    mark.group.visible = !running && Boolean(mark.def);
    // Athule innakota para penna eliya adu karanawa
    const away = Math.hypot(mark.x - target.x, mark.z - target.z);
    mark.wall.material.opacity = pulse * clamp((away - 6) / 22, 0.06, 1);
  }
  raceMarks.gates.forEach((gate, k) => {
    const at = running ? race.def.route[race.next + k] : null;
    gate.group.visible = Boolean(at);
    if (at) gate.group.position.set(roadAt(at.i), 0, roadAt(at.j));
    gate.wall.material.opacity = pulse;
  });
  const { arrow } = raceMarks;
  const at = running ? race.def.route[race.next] : null;
  const after = running ? race.def.route[race.next + 1] : null;
  arrow.visible = Boolean(at && after);
  if (arrow.visible) {
    const came = wayBetween(race.def.route[race.next - 1], at);
    const way = wayBetween(at, after);
    const left = way.x * came.z - way.z * came.x;         // Wamata harenawa nam 1
    arrow.position.set(roadAt(at.i), 7.5 + Math.sin(time * 3) * 0.3, roadAt(at.j));
    arrow.rotation.y = Math.atan2(-came.x, -came.z);
    arrow.scale.x = left > 0 ? -1 : 1;
  }
  for (const car of racers) {
    if (!car.active) continue;
    showCar(car, car.input, dt);
    car.model.flames.visible = car.input.nitro;
  }
}

function drawRaceMap(g, size, point, dot) {
  const pinned = (x, z, radius, colour) => {     // Map eken eliye nam wate edge eke pennanawa
    const [px, py] = point(x, z);
    const far = Math.hypot(px - size / 2, py - size / 2);
    const fit = Math.min(1, (size / 2 - 16) / (far || 1));
    g.fillStyle = colour;
    g.beginPath();
    g.arc(size / 2 + (px - size / 2) * fit, size / 2 + (py - size / 2) * fit, radius, 0, Math.PI * 2);
    g.fill();
  };
  if (!race.state) {
    for (const mark of raceMarks.starts) if (mark.def) pinned(mark.x, mark.z, mark.def.rank ? 15 : 11, mark.def.rank ? "#ff4a3d" : "#35e29a");
    return;
  }
  g.strokeStyle = "#ffb52e";
  g.lineWidth = 8;
  g.beginPath();
  race.def.route.slice(race.next - 1).forEach((at, k) => g[k ? "lineTo" : "moveTo"](...point(roadAt(at.i), roadAt(at.j))));
  g.stroke();
  const goal = race.def.route[race.next];
  if (goal) pinned(roadAt(goal.i), roadAt(goal.j), 13, "#ffb52e");
  for (const car of racers) {
    if (!car.active) continue;
    if (race.def.rank) dot(car.x, car.z, 14, "#ffffff");       // Boss wate sudu rawumak
    dot(car.x, car.z, 9, car.colour);
  }
}

function updateRaceHud(target) {
  const running = race.state !== null;
  ui.raceBox.hidden = !running;
  ui.count.hidden = race.state !== "count";
  if (!running) return;
  ui.count.textContent = race.count > 3 ? "" : Math.ceil(race.count);
  ui.racePlace.textContent = `${race.place}/${racers.length + 1}`;
  ui.raceInfo.textContent = race.grace > 0
    ? `Thathpara ${Math.ceil(race.grace)}k thiyenawa!`
    : `Checkpoint ${race.next}/${race.def.route.length - 1}`;
  ui.raceTime.textContent = formatTime(race.time);
  ui.raceGap.hidden = !race.def.rank;
  if (race.def.rank) {
    const gap = Math.round(progressOf(bossCar, bossCar.next) - progressOf(target, race.next));
    ui.raceGap.textContent = `${bossCar.name}: ${Math.abs(gap)} m ${gap > 0 ? "issarahin" : "passen"}`;
  }
}
