// =====================================================
// ROAD BLOCKS - police para wahana eka
//
// Heat BLOCK_HEAT idan player yana para issarahin police cars harahata danawa.
// Hamawelema ekama ida ekak (gap) thiyenawa. Eken panna!
// Sidewalk deke thiyena rathu/sudu bareeda (barriers) kadagena yannath puluwan.
// =====================================================

const BLOCK_SLOTS = [-8.1, -2.7, 2.7, 8.1];     // Pare harahata police cars thiyena than
const roadBlock = {
  active: false, passed: false, wait: 0, age: 0,
  x: 0, z: 0, dirX: 0, dirZ: 1, gap: 0, cars: [], props: [],
};

function barrierModel() {
  const kit = new Kit();
  const board = new THREE.MeshStandardMaterial({
    roughness: 0.6,
    map: paint(256, 64, (g) => {
      g.fillStyle = "#f1eee6";
      g.fillRect(0, 0, 256, 64);
      g.fillStyle = "#c9251c";
      for (let x = -64; x < 256; x += 64) {
        g.beginPath();
        g.moveTo(x, 64); g.lineTo(x + 32, 64); g.lineTo(x + 96, 0); g.lineTo(x + 64, 0);
        g.fill();
      }
    }),
  });
  const metal = new THREE.MeshStandardMaterial({ color: "#5a6068", roughness: 0.5, metalness: 0.5 });
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 3, 0.3) });
  kit.add(board, box(2.3, 0.34, 0.06), 0, 0.92, 0);
  kit.add(board, box(2.3, 0.22, 0.06), 0, 0.5, 0);
  for (const x of [-0.95, 0.95]) {
    kit.add(metal, box(0.07, 1.1, 0.07), x, 0.55, 0);
    kit.add(metal, box(0.09, 0.06, 0.8), x, 0.03, 0);
    kit.add(lamp, new THREE.SphereGeometry(0.09, 10, 8), x, 1.18, 0);
  }
  return kit;
}

function coneModel() {
  const kit = new Kit();
  const orange = new THREE.MeshStandardMaterial({ color: "#f0560f", roughness: 0.6 });
  const white = new THREE.MeshStandardMaterial({ color: "#f5f2ea", roughness: 0.5, emissive: "#fff", emissiveIntensity: 0.12 });
  kit.add(orange, box(0.44, 0.05, 0.44), 0, 0.025, 0);
  kit.add(orange, new THREE.CylinderGeometry(0.03, 0.17, 0.72, 14), 0, 0.4, 0);
  kit.add(white, new THREE.CylinderGeometry(0.088, 0.125, 0.17, 14), 0, 0.42, 0);
  return kit;
}

function buildRoadBlock(scene) {
  for (let i = 0; i < 3; i++) {
    const car = makeCar(scene, "#eef1f4", true);
    Object.assign(car, { mass: 1.5, wreckTime: 0, active: false, hit: false, spin: 0, input: { gas: 0, brake: 1, steer: 0, drift: false, nitro: false } });
    car.model.group.visible = false;
    roadBlock.cars.push(car);
  }
  for (const [kind, count, radius] of [["barrier", 4, 0.95], ["cone", 8, 0.25]]) {
    const kit = kind === "barrier" ? barrierModel() : coneModel();
    const template = new THREE.Group();
    kit.build(template);
    for (let i = 0; i < count; i++) {
      const mesh = template.clone();
      mesh.visible = false;
      scene.add(mesh);
      roadBlock.props.push({ kind, radius, mesh, active: false, flying: 0, vx: 0, vy: 0, vz: 0, turnX: 0, turnY: 0 });
    }
  }
}

function clearRoadBlock() {
  roadBlock.active = false;
  for (const item of [...roadBlock.cars, ...roadBlock.props]) {
    item.active = false;
    (item.model ? item.model.group : item.mesh).visible = false;
  }
}

function resetRoadBlock() {
  clearRoadBlock();
  roadBlock.wait = 4;
}

// Block eke mada idan balanakota: along = pare diga, across = harahata (wamata +)
function blockSpot(x, z) {
  const dx = x - roadBlock.x;
  const dz = z - roadBlock.z;
  return {
    along: dx * roadBlock.dirX + dz * roadBlock.dirZ,
    across: dx * roadBlock.dirZ - dz * roadBlock.dirX,
  };
}

function blockPoint(along, across) {
  return {
    x: roadBlock.x + roadBlock.dirX * along + roadBlock.dirZ * across,
    z: roadBlock.z + roadBlock.dirZ * along - roadBlock.dirX * across,
  };
}

function nearRoadBlock(x, z, distance) {
  return roadBlock.active && Math.hypot(x - roadBlock.x, z - roadBlock.z) < distance;
}

// Player yana paraka issarahin hari thanak hoyala block eka danawa
function placeRoadBlock(target, heat) {
  const alongZ = Math.abs(target.vz) > Math.abs(target.vx);
  const velocity = alongZ ? target.vz : target.vx;
  const direction = Math.sign(velocity);
  const beside = alongZ ? target.x : target.z;
  const position = alongZ ? target.z : target.x;
  const line = Math.round((beside + CITY_HALF) / SPACING);
  if (Math.abs(beside - roadAt(line)) > ROAD_WIDTH / 2 || Math.abs(velocity) < 14) return false;

  // Block eka danne handi dekak mada
  let spot = null;
  const here = cellOf(position);
  for (let k = here - 3; k <= here + 3; k++) {
    if (!neighbourAt(alongZ ? { i: line, j: k } : { i: k, j: line }, alongZ ? 0 : 1)) continue;   // Ethana parak na
    const middle = roadAt(k) + SPACING / 2;
    const ahead = (middle - position) * direction;
    if (ahead > 135 && ahead < 235 && (!spot || ahead < spot.ahead)) spot = { middle, ahead };
  }
  if (!spot) return false;
  const x = alongZ ? roadAt(line) : spot.middle;
  const z = alongZ ? spot.middle : roadAt(line);
  if ([...traffic, ...police, ...racers].some((v) => v.active && Math.hypot(v.x - x, v.z - z) < 13)) return false;

  Object.assign(roadBlock, {
    active: true, passed: false, age: 0, x, z, dirX: alongZ ? 0 : direction, dirZ: alongZ ? direction : 0,
  });
  const slots = [...BLOCK_SLOTS].sort(() => Math.random() - 0.5);
  roadBlock.gap = slots.pop();
  const carCount = heat >= 4 ? 3 : 2;
  const sideways = Math.atan2(roadBlock.dirX, roadBlock.dirZ) + Math.PI / 2;

  slots.slice(0, carCount).forEach((across, i) => {
    const car = roadBlock.cars[i];
    const point = blockPoint((Math.random() - 0.5) * 1.2, across);
    placeCar(car, point.x, point.z, sideways + (Math.random() < 0.5 ? Math.PI : 0) + (Math.random() - 0.5) * 0.24);
    Object.assign(car, { active: true, hit: false, spin: 0 });
    car.model.group.visible = true;
  });

  // Barriers: sidewalk deka + (heat 3 nam) hiss slot eka
  const barrierSpots = bridgeAt(x, z) ? [] : [[0, 13.1], [0, -13.1]];   // Bridges wala sidewalk na
  for (const across of slots.slice(carCount)) barrierSpots.push([0, across - 1.25], [0, across + 1.25]);
  // Cones: gap ekata yana para pennanawa
  const coneSpots = [];
  for (const along of [-4, -7.5, -11, -14.5]) {
    for (const side of [-1, 1]) coneSpots.push([along, roadBlock.gap + side * (2.9 + (-along - 4) * 0.16)]);
  }
  const place = (kind, spots) => {
    const free = roadBlock.props.filter((prop) => prop.kind === kind);
    spots.forEach(([along, across], i) => {
      const prop = free[i];
      const point = blockPoint(along, across);
      const floor = Math.abs(across) > ROAD_WIDTH / 2 ? 0.14 : 0;
      Object.assign(prop, { active: true, flying: 0, x: point.x, z: point.z, floor });
      prop.mesh.visible = true;
      prop.mesh.position.set(point.x, floor, point.z);
      prop.mesh.rotation.set(0, sideways - Math.PI / 2, 0);
    });
  };
  place("barrier", barrierSpots);
  place("cone", coneSpots);
  return true;
}

// Passen ena police cars gap eken yanawa (nathnam ewath block ekema happenawa)
function guideThroughBlock(car, aimX, aimZ) {
  if (!roadBlock.active) return null;
  const at = blockSpot(car.x, car.z);
  const goal = blockSpot(aimX, aimZ);
  if (Math.abs(at.along) > 60 || Math.abs(at.across) > 16 || Math.abs(goal.across) > 30) return null;
  if (Math.sign(at.along) === Math.sign(goal.along) || Math.abs(goal.along) < 3) return null;
  // Mulin gap eka idiripitata enawa, eeta passe kelinma athulata
  const side = Math.sign(at.along);
  const linedUp = Math.abs(at.across - roadBlock.gap) < 1.3;
  const depth = Math.abs(at.along) > 13 && !linedUp ? side * 9 : -side * 6;
  const point = blockPoint(depth, roadBlock.gap);
  return { ...point, near: Math.abs(at.along) < 30 };
}

function throwProp(prop, car, scale) {
  Object.assign(prop, {
    flying: 3.5, vx: car.vx * scale + (Math.random() - 0.5) * 5, vz: car.vz * scale + (Math.random() - 0.5) * 5,
    vy: 3 + Math.random() * 3 + Math.hypot(car.vx, car.vz) * 0.06,
    turnX: (Math.random() - 0.5) * 14, turnY: (Math.random() - 0.5) * 10,
  });
}

// Car ekak block eke dewal wala happenawada? Hapuna hayya return karanawa.
function hitRoadBlock(car) {
  if (!roadBlock.active) return 0;
  let worst = 0;
  for (const parked of roadBlock.cars) {
    if (!parked.active) continue;
    const before = parked.heading;
    const impact = hitCars(car, parked);
    if (impact > 2) {
      parked.hit = true;
      parked.spin = clamp((parked.heading - before) * 12, -2.5, 2.5);
    }
    worst = Math.max(worst, impact);
  }
  const speed = Math.hypot(car.vx, car.vz);
  for (const prop of roadBlock.props) {
    if (!prop.active || prop.flying > 0) continue;
    const touching = CIRCLE_OFFSETS.some((offset) => Math.hypot(
      car.x + Math.sin(car.heading) * offset - prop.x,
      car.z + Math.cos(car.heading) * offset - prop.z,
    ) < CIRCLE_RADIUS + prop.radius);
    if (!touching) continue;
    throwProp(prop, car, 0.75);
    if (prop.kind === "barrier") {
      car.vx *= 0.93;
      car.vz *= 0.93;
      worst = Math.max(worst, Math.min(11, speed * 0.4));
    }
  }
  return worst;
}

// Hama frame ekakama. "block" = aluthen damma, "through" = player pannata
function updateRoadBlock(target, dt) {
  for (const car of roadBlock.cars) if (car.active && car.hit) slideVehicle(car, dt);
  for (const prop of roadBlock.props) {
    if (!prop.active || prop.flying <= 0) continue;
    prop.flying -= dt;
    prop.vy -= 16 * dt;
    prop.x += prop.vx * dt;
    prop.z += prop.vz * dt;
    prop.mesh.position.set(prop.x, prop.mesh.position.y + prop.vy * dt, prop.z);
    prop.mesh.rotation.x += prop.turnX * dt;
    prop.mesh.rotation.y += prop.turnY * dt;
    if (prop.mesh.position.y < 0.12 && prop.vy < 0) {
      prop.mesh.position.y = 0.12;
      prop.vy *= -0.35;
      prop.vx *= 0.6;
      prop.vz *= 0.6;
      prop.turnX *= 0.5;
      prop.turnY *= 0.5;
    }
    if (prop.flying <= 0) { prop.active = false; prop.mesh.visible = false; }
  }

  if (!roadBlock.active) {
    if (!chase.active || !chase.seen || chase.heat < BLOCK_HEAT) return null;
    roadBlock.wait -= dt;
    if (roadBlock.wait > 0) return null;
    if (placeRoadBlock(target, chase.heat)) return "block";
    roadBlock.wait = 0.5;                       // Hari thanak hambune na, tikakin ayeth balanawa
    return null;
  }

  roadBlock.age += dt;
  const at = blockSpot(target.x, target.z);
  const distance = Math.hypot(target.x - roadBlock.x, target.z - roadBlock.z);
  let event = null;
  if (!roadBlock.passed && at.along > 5 && at.along < 25 && Math.abs(at.across) < 16) {
    roadBlock.passed = true;
    event = "through";
  }
  const finished = roadBlock.passed || !chase.active || roadBlock.age > 25;
  if ((finished && distance > 95) || distance > 330) {
    clearRoadBlock();
    roadBlock.wait = BLOCK_SECONDS;
  }
  return event;
}

// Block eke inna police ekata player penawada, saha langa gana keeyada
function blockWatch(target) {
  let near = 0;
  let sees = false;
  for (const car of roadBlock.cars) {
    if (!car.active || car.hit) continue;
    const distance = Math.hypot(car.x - target.x, car.z - target.z);
    if (distance < 7) near++;
    if (distance < 80 && !sees) sees = canSee(car.x, car.z, target.x, target.z);
  }
  return { near, sees };
}
