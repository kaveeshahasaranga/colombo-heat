// =====================================================
// POLICE - passen elawana mole (AI) saha chase eke rules
//
// Eka police car ekak hithanne mehemai:
//   1. Player penawa nam     -> kelinma player langata yanawa
//   2. Penne nathnam         -> anthimata dakka thanata para dige yanawa
//   3. Ethanath nathnam      -> langa para wala hoyanawa
//   4. Hira wunoth           -> reverse karala ayeth try karanawa
// =====================================================

let police = [];
const chase = {
  active: false, heat: 1, heatTime: 0, seen: false, met: false,
  lostTime: 0, bustTime: 0, calmTime: 0, lastX: 0, lastZ: 0,
};

function buildPolice(scene) {
  police = Array.from({ length: Math.max(...POLICE_COUNT) }, () => {
    const cop = makeCar(scene, "#eef1f4", true);
    cop.input = { gas: 0, brake: 0, steer: 0, drift: false, nitro: false };
    removeCop(cop);
    return cop;
  });
}

function removeCop(cop) {
  cop.active = false;
  cop.model.group.visible = false;
}

// ---------- Para map eka: handi (junctions) ----------
// Inna thana idan yanna puluwan handi
function junctionChoices(x, z) {
  const at = nearestJunction(x, z);
  const onX = Math.abs(x - roadAt(at.i)) < ROAD_WIDTH / 2 + 2;   // Z dige yana paraka
  const onZ = Math.abs(z - roadAt(at.j)) < ROAD_WIDTH / 2 + 2;   // X dige yana paraka
  const i = cellOf(x);
  const j = cellOf(z);
  if (onX && onZ) return neighbours(at);
  let list = [{ i, j }, { i: i + 1, j }, { i, j: j + 1 }, { i: i + 1, j: j + 1 }];
  if (onX) list = [{ i: at.i, j }, { i: at.i, j: j + 1 }];
  else if (onZ) list = [{ i, j: at.j }, { i: i + 1, j: at.j }];
  list = list.filter((n) => junctions.has(junctionKey(n)));
  return list.length ? list : [at];
}

// Choices athurin hondama handiya thoranawa (ikmanata yanna puluwan + adu harawum)
function pickJunction(cop, choices, fromX, fromZ, heading) {
  let best = null;
  let bestCost = Infinity;
  const goal = nearestJunction(chase.lastX, chase.lastZ);
  for (const n of choices) {
    const x = roadAt(n.i);
    const z = roadAt(n.j);
    const turn = Math.abs(angleDiff(Math.atan2(x - fromX, z - fromZ), heading));
    const far = cop.searching
      ? cop.mood[(n.i * 3 + n.j * 5) % cop.mood.length] * 200
      : Math.abs(x - chase.lastX) + Math.abs(z - chase.lastZ) + detour(n, goal) * SPACING;   // Muhudak mada nam bridge eka hoyanawa
    const cost = Math.hypot(x - fromX, z - fromZ) + far + turn * 14;
    if (cost < bestCost) { best = n; bestCost = cost; }
  }
  return best;
}

// Player ta penenne nathi, hari durin thiyena handiyakin police car ekak enawa
function spawnCop(cop, target, hiddenOnly = false) {
  const spots = [];
  const near = nearestJunction(target.x, target.z);
  for (const at of junctionList) {
    const { x, z } = at;
    const distance = Math.hypot(x - target.x, z - target.z);
    if (distance < 85 || distance > 230 || detour(at, near) > 2) continue;
    if (police.some((other) => other.active && other !== cop && Math.hypot(other.x - x, other.z - z) < 14)) continue;
    // Bridge ekaka hangenna thanak na: ethakota puluwan tharam durin danawa
    const visible = canSee(x, z, target.x, target.z);
    if (visible && (hiddenOnly || distance < 170)) continue;
    spots.push({ x, z, cost: (visible ? 480 - distance : distance) + Math.random() * 60 });
  }
  if (!spots.length) return false;
  spots.sort((a, b) => a.cost - b.cost);
  const { x, z } = spots[0];
  const next = pickJunction(Object.assign(cop, { searching: false }), junctionChoices(x, z), x, z, 0);
  placeCar(cop, x, z, Math.atan2(roadAt(next.i) - x, roadAt(next.j) - z));
  Object.assign(cop, {
    active: true, health: 100, wreckTime: 0, sees: false, direct: false, look: Math.random() * 0.2,
    goal: next, stuck: 0, reverse: 0, farTime: 0, searching: false,
    mood: Array.from({ length: 11 }, Math.random), flank: (Math.random() - 0.5) * 7,
  });
  cop.model.group.visible = true;
  return true;
}

function startChase(target) {
  Object.assign(chase, {
    active: true, seen: true, met: false, lostTime: 0, bustTime: 0, lastX: target.x, lastZ: target.z,
  });
}

// ---------- Eka police car ekaka mole ----------
function thinkCop(cop, target, dt) {
  const input = cop.input;
  Object.assign(input, { gas: 0, brake: 0, steer: 0, drift: false });
  if (cop.wreckTime > 0) { input.brake = Math.abs(cop.speed) > 1 ? 1 : 0; return; }

  const distance = Math.hypot(target.x - cop.x, target.z - cop.z);
  cop.look -= dt;
  if (cop.look <= 0) {
    cop.look = 0.15 + Math.random() * 0.1;
    cop.sees = distance < POLICE_SIGHT && canSee(cop.x, cop.z, target.x, target.z);
    cop.direct = cop.sees && dryLine(cop.x, cop.z, target.x, target.z);   // Pena eka madi, mada muhudath nathi wenna ona
  }

  let aimX;
  let aimZ;
  let wanted = cop.topSpeed;
  if (cop.direct) {
    // Player inna thanata nemei, yanna yana thanata yanawa
    const lead = clamp(distance / 45, 0, 0.9);
    const beside = distance > 14 ? cop.flank : 0;
    aimX = target.x + target.vx * lead + Math.cos(target.heading) * beside;
    aimZ = target.z + target.vz * lead - Math.sin(target.heading) * beside;
    if (!canSee(cop.x, cop.z, aimX, aimZ) || !dryLine(cop.x, cop.z, aimX, aimZ)) { aimX = target.x; aimZ = target.z; }
    cop.goal = null;
    cop.searching = false;
    // Player hemin nam pahu karan yanne nathuwa, e wegema langin inna wata karanawa
    const pace = Math.abs(target.speed);
    if (pace < 24 && distance < 22) {
      // Langatama awama tikak hemin wenawa, nathnam player wa thallagena yanawa
      wanted = Math.min(wanted, Math.max(distance > 8 ? 5 : 0, pace + distance * 0.5 - 3.5));
    }
  } else {
    if (!cop.goal) cop.goal = pickJunction(cop, junctionChoices(cop.x, cop.z), cop.x, cop.z, cop.heading);
    aimX = roadAt(cop.goal.i);
    aimZ = roadAt(cop.goal.j);
    const toGoal = Math.hypot(aimX - cop.x, aimZ - cop.z);
    if (Math.hypot(chase.lastX - cop.x, chase.lastZ - cop.z) < 30 && !chase.seen) cop.searching = true;
    if (chase.seen) cop.searching = false;
    const way = Math.atan2(aimX - cop.x, aimZ - cop.z);
    const next = pickJunction(cop, neighbours(cop.goal), aimX, aimZ, way);
    const corner = Math.abs(angleDiff(Math.atan2(roadAt(next.i) - aimX, roadAt(next.j) - aimZ), way));
    if (corner > 0.5) wanted = Math.min(wanted, 17 + Math.max(0, toGoal - 14) * 0.6);
    if (toGoal < (corner > 0.5 ? 11 : 16)) cop.goal = next;
  }

  // Apema road block ekak nam gap eken yanawa
  const guide = guideThroughBlock(cop, aimX, aimZ);
  if (guide) {
    aimX = guide.x;
    aimZ = guide.z;
    if (guide.near) wanted = Math.min(wanted, 24);
  }

  let turn = angleDiff(Math.atan2(aimX - cop.x, aimZ - cop.z), cop.heading);
  // Traffic eka: issarahin wahanayak innawa nam pahu karan yanawa
  const watch = 9 + Math.abs(cop.speed) * 0.55;
  for (const v of traffic) {
    if (!v.active) continue;
    const dx = v.x - cop.x;
    const dz = v.z - cop.z;
    const gap = Math.hypot(dx, dz) - v.half;
    if (gap > watch || (cop.sees && gap > distance)) continue;
    const bearing = angleDiff(Math.atan2(dx, dz), cop.heading);
    const room = Math.abs(Math.sin(bearing)) * (gap + v.half);
    if (Math.abs(bearing) > 1 || room > v.radius + 2.2) continue;
    turn -= Math.sign(bearing || 1) * 0.4 * (1 - Math.max(0, gap) / watch);
  }
  // Anith police cars wala happenne nathi wenna podi wenaskamak
  for (const other of police) {
    if (other === cop || !other.active) continue;
    const dx = other.x - cop.x;
    const dz = other.z - cop.z;
    const gap = Math.hypot(dx, dz);
    if (gap > 7 || gap < 0.01) continue;
    const bearing = angleDiff(Math.atan2(dx, dz), cop.heading);
    if (Math.abs(bearing) < 1.2) turn -= Math.sign(bearing || 1) * 0.12;
  }

  if (cop.reverse > 0) {
    cop.reverse -= dt;
    input.brake = 1;
    input.steer = -Math.sign(turn);
    return;
  }

  input.steer = clamp(turn * 2.4, -1, 1);
  if (Math.abs(turn) > 0.9) wanted = Math.min(wanted, 15);
  if (Math.abs(turn) > 1.1 && cop.speed > 14) input.drift = true;
  if (cop.speed < wanted) input.gas = 1;
  else if (cop.speed > wanted + 3) input.brake = 0.8;

  const boxingIn = cop.sees && distance < 9 && Math.abs(target.speed) < 7;
  cop.stuck = Math.abs(cop.speed) < 1.5 && !boxingIn ? cop.stuck + dt : 0;
  if (cop.stuck > 0.9) { cop.stuck = 0; cop.reverse = 1.1; }
}

function damageCop(cop, impact) {
  if (cop.wreckTime > 0 || impact < 9) return false;
  cop.health -= (impact - 6) * 4;
  if (cop.health > 0) return false;
  cop.wreckTime = 6;
  return true;
}

// ---------- Chase eke rules. Wena de (event) ekaka nama return karanawa ----------
function updateChase(target, dt) {
  if (!chase.active) {
    chase.calmTime -= dt;
    if (chase.calmTime > 0) return null;
    startChase(target);
    return "start";
  }

  let event = null;
  chase.heatTime += dt;
  const heat = Math.min(POLICE_COUNT.length, 1 + Math.floor(chase.heatTime / HEAT_SECONDS));
  if (heat > chase.heat) event = "heat";
  chase.heat = heat;

  // Ona gana police cars ewanawa. Hangila innakota aluth aya enne na.
  const onDuty = police.filter((cop) => cop.active).length;
  if (onDuty < POLICE_COUNT[heat - 1] && (chase.seen || onDuty === 0)) {
    const spare = police.find((cop) => !cop.active);
    if (spare) spawnCop(spare, target);
  }

  chase.seen = false;
  let closeCops = 0;
  for (const cop of police) {
    if (!cop.active) continue;
    cop.topSpeed = POLICE_SPEED[heat - 1];
    cop.accel = CAR_ACCEL + heat;
    if (cop.wreckTime > 0) {
      cop.wreckTime -= dt;
      if (cop.wreckTime <= 0) removeCop(cop);
      continue;
    }
    if (cop.sees) chase.seen = true;
    if (Math.hypot(cop.x - target.x, cop.z - target.z) < 8) closeCops++;
  }

  // Palaweni parata dakinakan police player inna thana dannawa, e nisa hangenna ba
  const blockade = blockWatch(target);
  if (blockade.sees) chase.seen = true;
  closeCops += blockade.near;
  if (chase.seen) chase.met = true;
  if (chase.seen || !chase.met) {
    chase.lastX = target.x;
    chase.lastZ = target.z;
    chase.lostTime = 0;
    // Godak passe wetunu cars issarahin ayeth enawa
    for (const cop of police) {
      if (!cop.active || cop.wreckTime > 0) continue;
      const far = !cop.sees && Math.hypot(cop.x - target.x, cop.z - target.z) > 170;
      cop.farTime = far ? cop.farTime + dt : 0;
      if (cop.farTime > 3) spawnCop(cop, target, true);
    }
  } else {
    chase.lostTime += dt;
    if (chase.lostTime >= ESCAPE_SECONDS) {
      chase.active = false;
      chase.calmTime = CALM_SECONDS;
      chase.bustTime = 0;
      police.forEach(removeCop);
      return "escape";
    }
  }

  // Police cars godak wata karoth, hemin yanakotath ahu wenawa
  const slow = Math.min(17, 5 + 4 * (closeCops - 1));
  if (closeCops > 0 && Math.abs(target.speed) < slow) {
    chase.bustTime += dt * (1 + 0.25 * (closeCops - 1));
    if (chase.bustTime >= BUST_SECONDS) return "busted";
  } else {
    chase.bustTime = Math.max(0, chase.bustTime - dt * 1.5);
  }
  return event;
}
