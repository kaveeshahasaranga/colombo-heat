// =====================================================
// CARS - cars yana widiha (physics). Hadaya thiyenne carmodel.js eke.
// Heading 0 kiyanne +Z pathatai. Heading wadi wenakota wamata harenawa.
// =====================================================

const REVERSE_SPEED = 12;
const BRAKE_POWER = 34;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Kona dekak athara wenasa, hamawelema -PI idan PI athara
function angleDiff(to, from) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

// ---------- Car object eka ----------
function makeCar(scene, colour, isPolice, shape) {
  const model = makeCarModel(colour, isPolice, shape);
  scene.add(model.group);
  return {
    model, isPolice,
    x: 0, z: 0, heading: 0, vx: 0, vz: 0,
    steer: 0, grip: GRIP, speed: 0, slip: 0, lastSpeed: 0, spin: 0,
    topSpeed: CAR_TOP_SPEED, accel: CAR_ACCEL,
    gripPower: GRIP, turnPower: TURN_POWER, nitroTop: NITRO_TOP_SPEED,
  };
}

// Thiyena car ekakata aluth hadayak danawa (garage eke thorana car eka, boss ge car eka)
function dressCar(car, paint, shape, look) {
  const old = car.model;
  const scene = old.group.parent;
  for (const mesh of [...old.body.children, ...(old.flames?.children || [])]) mesh.geometry?.dispose();
  const own = new Set(old.body.children.map((mesh) => mesh.material).filter((material) => material?.map));
  for (const material of own) { material.map.dispose(); material.dispose(); }
  scene.remove(old.group);
  car.model = makeCarModel(paint, false, shape, look);
  scene.add(car.model.group);
}

function placeCar(car, x, z, heading) {
  Object.assign(car, { x, z, heading, vx: 0, vz: 0, steer: 0, speed: 0, slip: 0, lastSpeed: 0, grip: car.gripPower });
}

// ---------- Physics ----------
// input = { gas, brake: 0-1, steer: -1 dakunata / 1 wamata, drift, nitro: true/false }
function driveCar(car, input, dt) {
  car.steer += (input.steer - car.steer) * Math.min(1, dt * 9);

  // Harawana eka: nawathila innakota harenne na, wegen yanakota tikak adu
  const pace = Math.abs(car.speed);
  const turn = car.steer * car.turnPower * clamp(pace / 9, 0, 1) / (1 + pace / 70);
  car.heading += turn * Math.sign(car.speed) * (input.drift ? 1.4 : 1) * dt;

  // Wege kotas 2kata bedanawa: issarahata (forward) saha pathata (side)
  const sin = Math.sin(car.heading);
  const cos = Math.cos(car.heading);
  let forward = car.vx * sin + car.vz * cos;
  let side = car.vx * cos - car.vz * sin;

  const limit = input.nitro ? car.nitroTop : car.topSpeed;
  if (input.gas > 0) {
    if (forward < -0.5) forward += BRAKE_POWER * dt;
    else if (forward < limit) {
      const push = car.accel * (input.nitro ? 1.9 : 1) * (1 - 0.85 * (forward / limit) ** 2);
      forward = Math.min(limit, forward + push * input.gas * dt);
    }
  } else {
    forward -= forward * 0.35 * dt;
  }
  if (input.brake > 0) {
    if (forward > 0.5) forward = Math.max(0, forward - BRAKE_POWER * input.brake * dt);
    else forward = Math.max(-REVERSE_SPEED, forward - 12 * input.brake * dt);
  }
  if (input.drift) forward -= forward * 0.3 * dt;
  if (forward > limit) forward -= (forward - limit) * 0.9 * dt;

  // Grip: pathata lissana eka adu karanawa. Drift karaddi grip eka adui.
  const wantedGrip = input.drift && pace > 8 ? DRIFT_GRIP : car.gripPower;
  car.grip += (wantedGrip - car.grip) * Math.min(1, dt * (wantedGrip < car.grip ? 14 : 3));
  const keep = Math.exp(-car.grip * dt);
  forward += Math.abs(side) * (1 - keep) * 0.45 * Math.sign(forward);
  side *= keep;

  car.vx = sin * forward + cos * side;
  car.vz = cos * forward - sin * side;
  car.x += car.vx * dt;
  car.z += car.vz * dt;
  car.speed = forward;
  car.slip = side;
}

// Car ekak = rawum 2k (issaraha + passa). Bus wage diga wahana walata thamange
// offsets / radius / mass thiyenawa (trafficmodel.js).
const CIRCLE_RADIUS = 1.12;
const CIRCLE_OFFSETS = [1.25, -1.25];

// Thallu wena than eka anuwa car eka tikak karakawanawa
function pushCar(car, offset, pushX, pushZ) {
  car.x += pushX;
  car.z += pushZ;
  const ox = Math.sin(car.heading) * offset;
  const oz = Math.cos(car.heading) * offset;
  car.heading += clamp((oz * pushX - ox * pushZ) * 0.3 * (car.inertia || 1), -0.12, 0.12);
}

// Building / gas / bittiya. Hapuna hayya (m/s) return karanawa.
function hitWalls(car) {
  let impact = 0;
  const bounce = (nx, nz, depth, offset) => {
    pushCar(car, offset, nx * depth, nz * depth);
    const into = car.vx * nx + car.vz * nz;
    if (into < 0) {
      impact = Math.max(impact, -into);
      car.vx -= into * nx * 1.25;
      car.vz -= into * nz * 1.25;
    }
  };
  const radius = car.radius || CIRCLE_RADIUS;
  for (const offset of car.offsets || CIRCLE_OFFSETS) {
    let x = car.x + Math.sin(car.heading) * offset;
    let z = car.z + Math.cos(car.heading) * offset;
    for (const s of solidsNear(x, z)) {
      x = car.x + Math.sin(car.heading) * offset;
      z = car.z + Math.cos(car.heading) * offset;
      const dx = x - clamp(x, s.minX, s.maxX);
      const dz = z - clamp(z, s.minZ, s.maxZ);
      const distance = Math.hypot(dx, dz);
      if (distance >= radius) continue;
      if (distance > 0.0001) {
        bounce(dx / distance, dz / distance, radius - distance, offset);
      } else {
        // Athulatama gihin nam langama paththen eliyata gannawa
        const ways = [[x - s.minX, -1, 0], [s.maxX - x, 1, 0], [z - s.minZ, 0, -1], [s.maxZ - z, 0, 1]];
        ways.sort((a, b) => a[0] - b[0]);
        bounce(ways[0][1], ways[0][2], ways[0][0] + radius, offset);
      }
    }
  }
  return impact;
}

// Cars 2k happena eka. Hapuna hayya return karanawa.
function hitCars(a, b) {
  const reach = (a.reach || 2.4) + (b.reach || 2.4);
  if (Math.abs(a.x - b.x) > reach || Math.abs(a.z - b.z) > reach) return 0;
  const touch = (a.radius || CIRCLE_RADIUS) + (b.radius || CIRCLE_RADIUS);
  let deepest = null;
  for (const oa of a.offsets || CIRCLE_OFFSETS) {
    for (const ob of b.offsets || CIRCLE_OFFSETS) {
      const dx = a.x + Math.sin(a.heading) * oa - b.x - Math.sin(b.heading) * ob;
      const dz = a.z + Math.cos(a.heading) * oa - b.z - Math.cos(b.heading) * ob;
      const distance = Math.hypot(dx, dz) || 0.001;
      const depth = touch - distance;
      if (depth > 0 && (!deepest || depth > deepest.depth)) {
        deepest = { depth, nx: dx / distance, nz: dz / distance, oa, ob };
      }
    }
  }
  if (!deepest) return 0;
  const { depth, nx, nz, oa, ob } = deepest;
  // Bara (mass) wadi wahanaya adui thallu wenne
  const massA = a.mass || 1;
  const massB = b.mass || 1;
  const shareA = massB / (massA + massB);
  const shareB = 1 - shareA;
  pushCar(a, oa, nx * depth * shareA, nz * depth * shareA);
  pushCar(b, ob, -nx * depth * shareB, -nz * depth * shareB);
  const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
  if (closing >= 0) return 0;
  const kick = -closing * 1.24;
  a.vx += nx * kick * shareA; a.vz += nz * kick * shareA;
  b.vx -= nx * kick * shareB; b.vz -= nz * kick * shareB;
  return -closing;
}

// Physics eken ena thana model eka thiyanawa + roda, elaweema, brake light
function showCar(car, input, dt) {
  const { group, body, wheels, tailLight } = car.model;
  group.position.set(car.x, 0, car.z);
  group.rotation.y = car.heading;
  const accel = dt > 0 ? clamp((car.speed - car.lastSpeed) / dt, -40, 40) : 0;
  car.lastSpeed = car.speed;
  const ease = Math.min(1, dt * 7);
  body.rotation.x += (-accel * 0.0014 - body.rotation.x) * ease;
  body.rotation.z += (clamp(car.steer * car.speed * 0.0016, -0.07, 0.07) - body.rotation.z) * ease;
  car.spin += (car.speed / 0.37) * dt;
  for (const wheel of wheels) {
    wheel.spin.rotation.x = car.spin;
    if (wheel.front) wheel.holder.rotation.y = car.steer * 0.42;
  }
  tailLight.emissiveIntensity = input.brake > 0 || input.drift ? 7 : 1.6;
}
