// =====================================================
// GAME - okkoma ekata ekathu karana thana: controls, camera, loop
// =====================================================

const view = document.getElementById("view");
const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1400);
const { sky, sun } = buildSky(scene, renderer);
const { road, sea, under, parts, wheel } = buildCity(scene);
const graphics = makeGraphics(renderer, scene, camera, road);
graphics.high = GRAPHICS === "high";
buildPolice(scene);
buildTraffic(scene);
buildRoadBlock(scene);
buildRaces(scene);
const player = makeCar(scene, CAR_COLOR, false);
player.active = true;
const START = { x: roadAt(CENTRE), z: roadAt(CENTRE - 1) + 20, heading: 0 };

// Langama police car eke rathu/nil eliya
const sirenLight = new THREE.PointLight("#ff2020", 0, 45, 1.6);
scene.add(sirenLight);

// Ube car eke headlights
const beam = new THREE.SpotLight("#ffe9c4", 260, 60, 0.5, 0.7, 1.5);
beam.position.set(0, 0.75, 2.1);
beam.target.position.set(0, -0.5, 16);

// Garage eke thorapu car eka player ta danawa: hadaya, paata, hakiyawan
function dressPlayer({ car, state } = garageChoice()) {
  dressCar(player, state.paint, car.shape, car.look);
  player.model.group.add(beam, beam.target);
  Object.assign(player, carStats(car, state));
}

let mode = "menu";                    // menu, play, pause, over
let clock = 0;
let bounty = 0;
let banked = 0;                       // Danatamath salli karapu bounty eka
let panel = null;                     // null, "garage", "races", "blacklist"
let nitro = 1;
let nitroLocked = false;
let escapes = 0;
let shake = 0;
let resetWait = 0;
let camHeading = 0;
let lastIsland = null;                // Aluth island ekakata giyama nama pennanna
let menuTurn = 2.5;                   // Menu eke camera eka car eka wate patan ganna kona
let best = loadBest();

function loadBest() {
  try { return Number(localStorage.getItem("colombo-heat-best")) || 0; } catch { return 0; }
}
function saveBest() {
  try { localStorage.setItem("colombo-heat-best", best); } catch { /* save karanna bari unath game eka wada */ }
}

// =====================================================
// CONTROLS
// =====================================================
const KEYS = {
  KeyW: "gas", ArrowUp: "gas", KeyS: "brake", ArrowDown: "brake",
  KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
  Space: "drift", ShiftLeft: "nitro", ShiftRight: "nitro",
};
const held = new Set();
const input = { gas: 0, brake: 0, steer: 0, drift: false, nitro: false };
const isTouch = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
document.body.classList.toggle("touch", isTouch);

window.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (KEYS[event.code] && mode === "play") {
    held.add(KEYS[event.code]);
    event.preventDefault();
  }
  if (event.repeat) return;
  if (event.code === "KeyP" || event.code === "Escape") togglePause();
  if (event.code === "KeyM") {
    const muted = toggleMute();
    if (mode === "play") showAlert(muted ? "Sound off" : "Sound on", 1);
  }
  if (event.code === "KeyG") {
    graphics.high = !graphics.high;
    if (mode === "play") showAlert(graphics.high ? "Graphics: high" : "Graphics: low", 1);
  }
  if (event.code === "KeyR" && mode === "play" && race.state !== "count") putBackOnRoad();
  if (event.code === "KeyE" && mode === "play") raceFromMarker();
  if (panel && event.code === "Escape") closePanel();
  if (panel === "garage" && event.code === "ArrowLeft") browseCar(-1);
  if (panel === "garage" && event.code === "ArrowRight") browseCar(1);
  if (panel === "blacklist" && event.code === "ArrowLeft") browseBoss(-1);
  if (panel === "blacklist" && event.code === "ArrowRight") browseBoss(1);
});
window.addEventListener("keyup", (event) => held.delete(KEYS[event.code]));
window.addEventListener("blur", () => { held.clear(); if (mode === "play") togglePause(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && mode === "play") togglePause(); });

for (const button of ui.touch.querySelectorAll("button")) {
  const key = button.dataset.key;
  const release = () => { held.delete(key); button.classList.remove("down"); };
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    held.add(key);
    button.classList.add("down");
  });
  for (const name of ["pointerup", "pointercancel", "pointerleave"]) button.addEventListener(name, release);
}

function readInput(dt) {
  input.brake = held.has("brake") ? 1 : 0;
  input.gas = held.has("gas") || (isTouch && !input.brake) ? 1 : 0;   // Phone eke gas eka auto
  input.steer = Number(held.has("left")) - Number(held.has("right"));
  input.drift = held.has("drift");

  // Nitro: iwara unoth tikak pirenakan ayeth danna ba
  if (nitro <= 0) nitroLocked = true;
  if (nitro > 0.15) nitroLocked = false;
  input.nitro = held.has("nitro") && !nitroLocked && input.gas > 0;
  if (input.nitro) nitro -= (NITRO_USE / player.tank) * dt;
  else if (Math.abs(player.speed) > 12) nitro += (NITRO_REFILL + (Math.abs(player.slip) > 5 ? 0.16 : 0)) * dt;
  nitro = clamp(nitro, 0, 1);
}

function putBackOnRoad() {
  if (resetWait > 0) return;
  resetWait = 4;
  const { i, j } = nearestJunction(player.x, player.z);
  const heading = Math.round(player.heading / (Math.PI / 2)) * (Math.PI / 2);
  placeCar(player, roadAt(i), roadAt(j), heading);
}

// =====================================================
// START, PAUSE, BUSTED
// =====================================================
function newGame() {
  placeCar(player, START.x, START.z, START.heading);
  camHeading = START.heading;
  stopRace();
  bounty = 0;
  banked = 0;
  nitro = 1;
  nitroLocked = false;
  escapes = 0;
  shake = 0;
  resetWait = 0;
  held.clear();
  police.forEach(removeCop);
  resetRoadBlock();
  resetTraffic(player);
  lastIsland = islandAt(player.x, player.z);
  placeBossMark();
  Object.assign(chase, { active: false, heat: 1, heatTime: 0, seen: false, lostTime: 0, bustTime: 0, calmTime: 8 });
  effects.clear();
  clearAlert();
}

// Bounty eken kotasak salli karanawa. Ekama bounty eka depara ganan ganne na.
function cashIn(share) {
  const cash = Math.round(((bounty - banked) * share) / 10) * 10;
  wallet.bounty += bounty - banked;             // Blacklist ekata mulu bounty eka ganan gannawa
  banked = bounty;
  earn(Math.max(0, cash));
  return cash;
}

function keepBest() {
  const final = Math.floor(bounty);
  if (final <= best) return false;
  best = final;
  saveBest();
  return true;
}

function startRace(def) {
  police.forEach(removeCop);
  resetRoadBlock();
  setUpRace(def, player);
  resetTraffic(player);
  clearStartLine(def);
  effects.clear();
  clearAlert();
  Object.assign(chase, { active: false, seen: false, lostTime: 0, bustTime: 0, calmTime: def.police });
  camHeading = player.heading;
  lastIsland = islandAt(player.x, player.z);
  nitro = 1;
  nitroLocked = false;
}

function raceFromMarker() {
  const mark = markerNear(player);
  if (mark && !chase.active) startRace(mark.def);
}
ui.prompt.addEventListener("click", raceFromMarker);

// Boss race eka iwarai
function finishBoss() {
  const { def, place, time } = race;
  const { first, prize } = recordBoss(def, place, time);
  stopRace();
  updateRaceHud();
  if (!chase.active) chase.calmTime = CALM_SECONDS;
  placeBossMark();
  mode = "pause";
  if (!prize) {
    openMenu("Paraddai!", `${def.name} dinuwa.\n"${def.quote}"\nCar eka upgrade karala ayeth try karapan!`, "Digatama yamu",
      chase.active ? null : { text: "Ayeth race", run: () => { startRace(def); play(); } });
    return;
  }
  playBeep(1175, 0.6);
  const money = `Welawa: ${formatTime(time)}\nLabuna salli: ${rupees(prize)}`;
  if (!first) {
    openMenu("Dinuwa!", `${def.name} ayeth paradai.\n${money}`, "Digatama yamu");
    return;
  }
  openMenu(
    def.rank === 1 ? "Colombo raja!" : `#${def.rank} iwarai!`,
    `${def.name} parada kala. ${def.car.name} car eka dan ube!\n${money}\n${bossLine()}`,
    "Digatama yamu",
    {
      text: `${def.car.name} balanna`,
      run: () => {
        shownCar = GARAGE_CARS.findIndex((car) => car.id === def.id);
        wallet.car = def.id;
        openPanel("garage");
        dressPlayer();
      },
    },
  );
}

function finishRace() {
  if (race.def.rank) { finishBoss(); return; }
  const { def, place, time } = race;
  const prize = recordRace(def, place, time);
  placeBossMark();
  stopRace();
  updateRaceHud();
  if (!chase.active) chase.calmTime = CALM_SECONDS;
  mode = "pause";
  openMenu(
    place <= 3 ? `${ordinal(place)}!` : "Paraddai!",
    `${def.name}\nWelawa: ${formatTime(time)}\n${prize ? `Labuna salli: ${rupees(prize)}` : "Me sare salli na. Ayeth try karapan!"}\nOkkoma salli: ${rupees(wallet.money)}\n${bossLine()}`,
    "Digatama yamu",
    // Police passen innakota ayeth race eka patan gaththoth nikan berenawa, e nisa ba
    chase.active ? null : { text: "Ayeth race", run: () => { startRace(def); play(); } },
  );
}

// ---------- Garage saha race list ----------
function openPanel(name) {
  if (mode === "pause") {                       // Duwana gaman garage ekata giyoth duwana eka iwarai
    cashIn(CASH_BUSTED);
    keepBest();
  }
  mode = "menu";
  newGame();
  panel = name;
  ui.menu.hidden = true;
  ui.hud.hidden = true;
  ui.garage.hidden = name !== "garage";
  ui.races.hidden = name !== "races";
  ui.blacklist.hidden = name !== "blacklist";
  if (name === "garage") {
    startAudio();
    showGarage();
  } else if (name === "blacklist") {
    showBlacklist();
    menuTurn = 0.35 - clock * 0.16;             // Boss car eka issarahin penenna
  } else {
    buildRaceList(raceFromPanel);
  }
  resize();
}

function raceFromPanel(def) {
  closePanel();
  newGame();
  startRace(def);
  mode = "pause";
  play();
}

function closePanel() {
  const wasBlacklist = panel === "blacklist";   // Ethakota pennanne boss ge car eka
  panel = null;
  ui.garage.hidden = true;
  ui.races.hidden = true;
  ui.blacklist.hidden = true;
  const looking = !wallet.cars[GARAGE_CARS[shownCar].id];   // Ganne nathuwa baluwa witharai nam ube car ekata yanawa
  if (looking || wasBlacklist) {
    shownCar = GARAGE_CARS.findIndex((car) => car.id === wallet.car);
    dressPlayer();
  }
  openStart();
}

function openStart() {
  mode = "menu";
  openMenu("Colombo Heat", `Races dinala, police walin berila salli hoyapan.\n${bossLine()}`, "Patan gamu", RACE_LIST);
  resize();
}
const RACE_LIST = { text: "Races", run: () => openPanel("races") };
let raceAction = RACE_LIST;
ui.raceButton.addEventListener("click", () => raceAction.run());
ui.garageButton.addEventListener("click", () => openPanel("garage"));
ui.garageBack.addEventListener("click", closePanel);
ui.racesBack.addEventListener("click", closePanel);
ui.blacklistButton.addEventListener("click", () => openPanel("blacklist"));
ui.blacklistBack.addEventListener("click", closePanel);
ui.garagePlay.addEventListener("click", () => { closePanel(); play(); });

function play() {
  if (mode !== "pause") newGame();
  startAudio();
  sound.ctx?.resume();
  mode = "play";
  ui.menu.hidden = true;
  ui.hud.hidden = false;
  ui.touch.hidden = !isTouch;
  ui.playButton.blur();
  resize();
}

function openMenu(title, message, button, second) {
  held.clear();
  clearAlert();
  quietAudio();
  ui.title.textContent = title;
  ui.message.textContent = message;
  ui.playButton.textContent = button;
  ui.playButton.hidden = false;
  ui.garageButton.hidden = false;
  ui.blacklistButton.hidden = false;
  ui.raceButton.hidden = !second;
  if (second) {
    raceAction = second;
    ui.raceButton.textContent = second.text;
  }
  ui.menu.hidden = false;
  ui.touch.hidden = true;
  ui.prompt.hidden = true;
  ui.worldMap.hidden = true;
  ui.playButton.focus();
}

function togglePause() {
  if (mode === "play") {
    mode = "pause";
    openMenu("Pause", `Bounty: ${Math.floor(bounty).toLocaleString("en-US")}\nSalli: ${rupees(wallet.money)}\nGarage, Blacklist walata giyoth me duwana eka iwarai.`, "Digatama yamu");
    drawWorldMap(player);
    ui.worldMap.hidden = false;
  } else if (mode === "pause") {
    play();
  }
}

function busted() {
  mode = "over";
  const final = Math.floor(bounty);
  const isBest = keepBest();
  const cash = cashIn(CASH_BUSTED);
  const lostRace = race.state !== null;
  stopRace();
  const number = (n) => n.toLocaleString("en-US");
  openMenu(
    "Busted!",
    `${lostRace ? "Race eka nathi una.\n" : ""}Bounty: ${number(final)}\nLabuna salli: ${rupees(cash)}\nPolice walin berunu gana: ${escapes}\n${isBest ? "Aluth best ekak!" : `Best: ${number(best)}`}\n${bossLine()}`,
    "Ayeth yamu",
    RACE_LIST,
  );
  ui.hud.hidden = true;
  resize();
}
ui.playButton.addEventListener("click", play);

// =====================================================
// EFFECTS - duma saha tyre salakunu
// =====================================================
const effects = (() => {
  const smokeTexture = paint(64, 64, (g) => {
    const blur = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    blur.addColorStop(0, "rgba(255,255,255,0.8)");
    blur.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = blur;
    g.fillRect(0, 0, 64, 64);
  });
  const puffs = Array.from({ length: 48 }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTexture, transparent: true, depthWrite: false, opacity: 0 }));
    sprite.visible = false;
    scene.add(sprite);
    return { sprite, life: 0 };
  });
  const MARKS = 600;
  const markMaterial = new THREE.MeshBasicMaterial({ color: "#121215", transparent: true, opacity: 0.5, depthWrite: false });
  const marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.26, 1).rotateX(-Math.PI / 2), markMaterial, MARKS);
  marks.frustumCulled = false;
  scene.add(marks);
  const helper = new THREE.Object3D();
  let nextPuff = 0;
  let nextMark = 0;
  let puffWait = 0;

  return {
    puff(x, y, z, colour, size) {
      const puff = puffs[nextPuff++ % puffs.length];
      puff.life = 1;
      puff.size = size;
      puff.sprite.material.color.set(colour);
      puff.sprite.position.set(x, y, z);
      puff.sprite.visible = true;
    },
    drift(car, dt) {
      if (Math.abs(car.slip) < 5) return;
      const speed = Math.hypot(car.vx, car.vz);
      puffWait -= dt;
      for (const side of [-0.86, 0.86]) {
        const x = car.x + Math.cos(car.heading) * side - Math.sin(car.heading) * 1.35;
        const z = car.z - Math.sin(car.heading) * side - Math.cos(car.heading) * 1.35;
        helper.position.set(x, 0.03, z);
        helper.rotation.set(0, Math.atan2(car.vx, car.vz), 0);
        helper.scale.set(1, 1, Math.max(0.3, speed * dt * 1.06));
        helper.updateMatrix();
        marks.setMatrixAt(nextMark++ % MARKS, helper.matrix);
        if (puffWait <= 0) this.puff(x, 0.5, z, "#d8d2ca", 1.6);
      }
      if (puffWait <= 0) puffWait = 0.05;
      marks.instanceMatrix.needsUpdate = true;
    },
    update(dt) {
      for (const puff of puffs) {
        if (puff.life <= 0) continue;
        puff.life -= dt * 1.3;
        puff.sprite.visible = puff.life > 0;
        puff.sprite.material.opacity = Math.max(0, puff.life) * 0.4;
        puff.sprite.scale.setScalar(puff.size * (2.4 - puff.life * 1.6));
        puff.sprite.position.y += dt * 1.1;
      }
    },
    clear() {
      helper.scale.set(0, 0, 0);
      helper.updateMatrix();
      for (let i = 0; i < MARKS; i++) marks.setMatrixAt(i, helper.matrix);
      marks.instanceMatrix.needsUpdate = true;
      for (const puff of puffs) { puff.life = 0; puff.sprite.visible = false; }
    },
  };
})();

// =====================================================
// UPDATE - game eke eka podi piyawarak
// =====================================================
function crash(impact) {
  if (impact < 5) return;
  shake = Math.max(shake, Math.min(1, impact / 28));
  playCrash(impact);
}

function copOut() {
  bounty += 1000;
  showAlert("Police car ekak out! +1,000", 1.6);
}

function step(dt) {
  resetWait -= dt;
  readInput(dt);
  if (race.state === "count") Object.assign(input, { gas: 0, brake: 0, steer: 0, drift: false, nitro: false });
  driveCar(player, input, dt);
  const raceEvent = updateRace(player, dt);
  if (raceEvent === "beep") playBeep(520, 0.22);
  if (raceEvent === "go") { playBeep(1040, 0.5); race.def.rank ? showAlert(`${race.def.name}: "${race.def.quote}"`, 3) : showAlert("Yamu!", 1); }
  if (raceEvent === "checkpoint") playBeep(780, 0.14);
  if (raceEvent === "hurry") showAlert("Okkoma iwarai! Ikman karapan!", 2);
  if (raceEvent === "finish") { finishRace(); return; }
  crash(hitRacers(player));
  crash(hitWalls(player));
  updateTraffic(player, dt);
  crash(hitTraffic(player));
  crash(hitRoadBlock(player));
  hitTrafficTogether();

  for (const cop of police) {
    if (!cop.active) continue;
    thinkCop(cop, player, dt);
    driveCar(cop, cop.input, dt);
    damageCop(cop, hitWalls(cop) * 0.6);
    const smash = Math.max(hitTraffic(cop), hitRoadBlock(cop));
    if (smash > 8 && Math.hypot(cop.x - player.x, cop.z - player.z) < 60) playCrash(smash * 0.5);
    if (damageCop(cop, smash * 0.7)) copOut();
  }
  for (let i = 0; i < police.length; i++) {
    const cop = police[i];
    if (!cop.active) continue;
    const impact = hitCars(player, cop);
    crash(impact);
    if (damageCop(cop, impact)) copOut();
    for (let k = i + 1; k < police.length; k++) {
      if (police[k].active) hitCars(cop, police[k]);
    }
  }

  // Wegen yanakota bounty eka wadiyen labenawa
  if (chase.active) bounty += 60 * chase.heat * clamp(Math.abs(player.speed) / 25, 0, 1.6) * dt;
  // 3-2-1 wela saha kola eliya athule inna wela police ewanne na
  const waiting = race.state === "count" || markerNear(player);
  const event = waiting && !chase.active ? null : updateChase(player, dt);
  const blockEvent = updateRoadBlock(player, dt);
  if (blockEvent === "block") showAlert("Road block ekak issaraha! Ida hoyapan!", 2.6);
  if (blockEvent === "through") {
    bounty += BLOCK_BONUS;
    showAlert(`Road block eken panna! +${BLOCK_BONUS}`, 2);
  }
  if (event === "start") {
    showAlert("Police awa! Duwapan!");
    // Loku bosses ge races wala police mulin idanma sarai
    if (race.state) chase.heatTime = Math.max(chase.heatTime, ((race.def.heat || 1) - 1) * HEAT_SECONDS);
  }
  if (event === "heat") showAlert(`Heat ${chase.heat}! Thawa police enawa`);
  if (event === "escape") {
    const bonus = 1500 * chase.heat;
    bounty += bonus;
    escapes++;
    const waited = !readyBoss();
    const cash = rupees(cashIn(CASH_ESCAPE));
    placeBossMark();
    const boss = readyBoss();
    showAlert(waited && boss ? `Berila giya! +${cash}. ${boss.name} balan innawa, rathu eliyata yamu!` : `Berila giya! Salli +${cash}`, 3);
  }
  if (event === "busted") busted();
}

// =====================================================
// CAMERA
// =====================================================
const camSpot = new THREE.Vector3();
const lookSpot = new THREE.Vector3();

function moveCamera(dt) {
  if (mode === "menu" || mode === "over") {
    const angle = clock * 0.16 + menuTurn;
    const away = camera.aspect < 1 ? (panel ? 13 : 9.5) : 7.2;
    camera.position.set(player.x + Math.sin(angle) * away, 1.9, player.z + Math.cos(angle) * away);
    camera.lookAt(player.x, 0.8, player.z);
    return;
  }
  // Drift karaddi camera eka yana paththata tikak harenawa
  const pace = Math.hypot(player.vx, player.vz);
  let want = player.heading;
  if (pace > 6 && player.speed > 0) want += angleDiff(Math.atan2(player.vx, player.vz), player.heading) * 0.45;
  camHeading += angleDiff(want, camHeading) * Math.min(1, dt * 5.5);

  const sin = Math.sin(camHeading);
  const cos = Math.cos(camHeading);
  const fast = clamp(pace / player.nitroTop, 0, 1);
  const tall = camera.aspect < 1;               // Phone eka kelin allan innakota
  let back = (tall ? 10.5 : 7.4) + fast * 1.6;
  // Building ekak athulata camera eka yanna denne na
  while (back > 2.5 && !canSee(player.x, player.z, player.x - sin * (back + 0.6), player.z - cos * (back + 0.6))) back -= 0.4;
  camSpot.set(player.x - sin * back, tall ? 4 : 3.1, player.z - cos * back);
  lookSpot.set(player.x + sin * 5, 1.25, player.z + cos * 5);

  shake = Math.max(0, shake - dt * 2.4);
  const jolt = calmMotion ? 0 : shake * 0.35;
  camera.position.copy(camSpot);
  camera.position.x += (Math.random() - 0.5) * jolt;
  camera.position.y += (Math.random() - 0.5) * jolt;
  camera.lookAt(lookSpot);
  const fov = 62 + (calmMotion ? 0 : fast * 13 + (input.nitro ? 7 : 0));
  camera.fov += (fov - camera.fov) * Math.min(1, dt * 4);
  camera.updateProjectionMatrix();
}
const calmMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// =====================================================
// DRAW + LOOP
// =====================================================
// Loku screen ekaka pixels godak wadi wenne nathi wenna: anthima gana 1.9 million witharai
let quality = 1;

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  if (!width || !height) return;
  const most = Math.sqrt(1.9e6 / (width * height));
  graphics.resize(width, height, Math.min(window.devicePixelRatio || 1, 1.5, most) * quality);
  camera.aspect = width / height;
  // Menu eke akuru wam paththe nisa car eka dakunata (phone eke pahalata) karanawa
  if (mode === "menu" || mode === "over") {
    camera.fov = 45;
    if (panel && width <= 800) camera.setViewOffset(width, height, 0, height * 0.3, width, height);
    else if (width > 800) camera.setViewOffset(width, height, -width * 0.2, 0, width, height);
    else camera.setViewOffset(width, height, 0, -height * 0.3, width, height);
  } else {
    camera.clearViewOffset();
  }
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);

function showWorld(dt) {
  showCar(player, input, dt);
  player.model.flames.visible = mode === "play" && input.nitro;
  player.model.flames.scale.setScalar(0.8 + Math.random() * 0.4);

  const flash = Math.floor(clock * 5) % 2 === 0;
  let nearest = null;
  let nearestDistance = Infinity;
  showTraffic();
  showRace(player, clock, dt);
  for (const cop of [...police, ...roadBlock.cars]) {
    if (!cop.active) continue;
    showCar(cop, cop.input, dt);
    const works = cop.wreckTime <= 0;
    cop.model.siren.red.color.setRGB(...(works && flash ? [9, 0.5, 0.5] : [0.12, 0.01, 0.01]));
    cop.model.siren.blue.color.setRGB(...(works && !flash ? [0.6, 1.8, 10] : [0.01, 0.02, 0.14]));
    if (!works) {
      if (Math.random() < dt * 14) effects.puff(cop.x + Math.sin(cop.heading) * 1.5, 1.1, cop.z + Math.cos(cop.heading) * 1.5, "#3a3a3e", 2);
      continue;
    }
    const distance = Math.hypot(cop.x - player.x, cop.z - player.z);
    if (distance < nearestDistance) { nearest = cop; nearestDistance = distance; }
  }
  sirenLight.intensity = nearest ? 60 : 0;
  if (nearest) {
    sirenLight.position.set(nearest.x, 2.6, nearest.z);
    sirenLight.color.set(flash ? "#ff2525" : "#2f6bff");
  }

  // Meedumen ehata islands andinna ona na
  for (const { group, rect } of parts) group.visible = farFrom(rect, player.x, player.z) < 880;
  wheel.rotation.z = clock * 0.12;
  sky.position.set(player.x, 0, player.z);
  // Shadow eka gassenne nathi wenna ira eliya 4m piyawara walin yawanawa
  const sunX = Math.round(player.x / 4) * 4;
  const sunZ = Math.round(player.z / 4) * 4;
  sun.target.position.set(sunX, 0, sunZ);
  sun.position.set(sunX + SUN_FLAT.x * 210, 125, sunZ + SUN_FLAT.y * 210);
  return nearestDistance;
}

let lastTime = 0;
let slowFrames = 0;
let rushNow = 0;

function frame(time) {
  requestAnimationFrame(frame);
  const dt = clamp((time - lastTime) / 1000, 0, 0.05);
  lastTime = time;
  if (dt === 0) return;

  if (mode !== "pause") {
    clock += dt;
    if (mode === "play") {
      const steps = Math.ceil(dt / 0.017);
      for (let i = 0; i < steps && mode === "play"; i++) step(dt / steps);
      effects.drift(player, dt);
    }
    const sirenDistance = showWorld(dt);
    effects.update(dt);
    moveCamera(dt);
    if (mode === "play") {
      updateAudio(player, input, sirenDistance, clock);
      updateHud(player, nitro, bounty, dt);
      drawMap(player, clock);
      updateRaceHud(player);
      const island = islandAt(player.x, player.z);
      if (island && island !== lastIsland) {
        lastIsland = island;
        if (alertTimer <= 0) showAlert(island.name, 2.2);
      }
      const mark = markerNear(player);
      ui.prompt.hidden = !mark;
      if (mark) {
        ui.prompt.textContent = chase.active
          ? "Mulin police walin berenna, eeta passe race eka"
          : `${isTouch ? "Methana obanna" : "E obanna"}: ${mark.def.rank ? `Blacklist #${mark.def.rank} ` : ""}${mark.def.name} (${rupees(mark.def.prizes[0])})`;
      }
    }
    // Machine eka hemin nam picture quality eka tikak adu karanawa
    slowFrames = dt > 0.026 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 90) {
      slowFrames = 0;
      if (quality > 0.65) {
        quality -= 0.15;
        resize();
      }
    }
  }
  const pace = Math.hypot(player.vx, player.vz) / NITRO_TOP_SPEED;
  const rush = mode === "play" && !calmMotion ? clamp((pace - 0.45) * 1.1, 0, 0.6) + (input.nitro ? 0.4 : 0) : 0;
  rushNow += (rush - rushNow) * Math.min(1, dt * 5);
  sea.material.normalMap.offset.set(clock * 0.006, clock * 0.01);
  graphics.render({ rush: rushNow, time: clock, hidden: [road, under] });
}

buildGarage();
buildBlacklist(raceFromPanel);
dressPlayer();
newGame();
openStart();
requestAnimationFrame(frame);
