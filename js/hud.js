// =====================================================
// HUD - stars, bounty, speed, nitro, map, messages
// =====================================================

const ui = Object.fromEntries(
  ["hud", "stars", "bounty", "alert", "chaseBox", "chaseLabel", "chaseBar", "map", "speed", "nitroBar",
    "touch", "menu", "title", "message", "playButton", "help",
    "raceBox", "racePlace", "raceInfo", "raceTime", "count", "prompt", "raceButton", "garageButton",
    "garage", "money", "prevCar", "nextCar", "carName", "carNote", "carStats", "buyButton", "upgrades", "paints",
    "garagePlay", "garageBack", "races", "raceList", "racesBack"].map((id) => [id, document.getElementById(id)]),
);
const mapCtx = ui.map.getContext("2d");
let alertTimer = 0;

function showAlert(text, seconds = 2.2) {
  ui.alert.textContent = text;
  ui.alert.classList.add("show");
  alertTimer = seconds;
}

function clearAlert() {
  alertTimer = 0;
  ui.alert.classList.remove("show");
}

function updateHud(car, nitro, bounty, dt) {
  if (alertTimer > 0) {
    alertTimer -= dt;
    if (alertTimer <= 0) ui.alert.classList.remove("show");
  }
  const heat = chase.heat;
  if (ui.stars.dataset.heat !== String(heat)) {
    ui.stars.dataset.heat = heat;
    ui.stars.textContent = "★".repeat(heat) + "☆".repeat(POLICE_COUNT.length - heat);
    ui.stars.setAttribute("aria-label", `Heat ${heat}`);
  }
  ui.bounty.textContent = Math.floor(bounty).toLocaleString("en-US");
  ui.speed.textContent = Math.round(Math.abs(car.speed) * 3.6);
  ui.nitroBar.style.transform = `scaleX(${nitro})`;

  let label = "";
  let amount = 0;
  let colour = "";
  if (chase.active && chase.bustTime > 0.05) {
    [label, amount, colour] = ["Ahu wenawa! Yanna!", chase.bustTime / BUST_SECONDS, "#ff3b3b"];
  } else if (chase.active && chase.lostTime > 0.4) {
    [label, amount, colour] = ["Hangila inna…", chase.lostTime / ESCAPE_SECONDS, "#4fd18b"];
  }
  ui.chaseBox.hidden = !label;
  if (label) {
    ui.chaseLabel.textContent = label;
    ui.chaseBar.style.transform = `scaleX(${clamp(amount, 0, 1)})`;
    ui.chaseBar.style.background = colour;
  }
}

// Map eka: car eka yana paththa hamawelema uda
function drawMap(car, time) {
  const size = ui.map.width;
  const scale = size / 380;                       // 380 meters pena
  const g = mapCtx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, size, size);
  g.save();
  g.beginPath();
  g.arc(size / 2, size / 2, size / 2 - 3, 0, Math.PI * 2);
  g.fillStyle = "rgba(13,17,23,0.78)";
  g.fill();
  g.clip();

  // World eke +X kiyanne wama paththa nisa X eka anith paththata harawanawa
  const cos = Math.cos(car.heading);
  const sin = Math.sin(car.heading);
  const point = (x, z) => {
    const dx = x - car.x;
    const dz = z - car.z;
    return [size / 2 - (dx * cos - dz * sin) * scale, size * 0.58 - (dx * sin + dz * cos) * scale];
  };
  g.strokeStyle = "#8d96a5";
  g.lineWidth = ROAD_WIDTH * 0.7 * scale;
  g.lineCap = "square";
  g.beginPath();
  for (let i = 0; i <= BLOCKS; i++) {
    const r = roadAt(i);
    for (const [x0, z0, x1, z1] of [[r, -CITY_HALF, r, CITY_HALF], [-CITY_HALF, r, CITY_HALF, r]]) {
      g.moveTo(...point(x0, z0));
      g.lineTo(...point(x1, z1));
    }
  }
  g.stroke();

  const middle = roadAt(CENTRE) + SPACING / 2;
  const dot = (x, z, radius, colour) => {
    const [px, py] = point(x, z);
    g.fillStyle = colour;
    g.beginPath();
    g.arc(px, py, radius, 0, Math.PI * 2);
    g.fill();
  };
  dot(middle, middle, 13, "#e25bb0");
  for (const v of traffic) if (v.active) dot(v.x, v.z, v.type === "bus" ? 7 : 5, "#e9edf3");
  if (roadBlock.active) {                       // Road block eka: rathu irak
    const [a, b] = [blockPoint(0, -13), blockPoint(0, 13)];
    g.strokeStyle = "#ff3b3b";
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(...point(a.x, a.z));
    g.lineTo(...point(b.x, b.z));
    g.stroke();
  }
  drawRaceMap(g, size, point, dot);
  const flash = Math.floor(time * 6) % 2 === 0;
  for (const cop of police) {
    if (cop.active && cop.wreckTime <= 0) dot(cop.x, cop.z, 10, flash ? "#ff3b3b" : "#3d8bff");
  }
  g.fillStyle = "#ffb52e";
  g.beginPath();
  g.moveTo(size / 2, size * 0.58 - 17);
  g.lineTo(size / 2 + 12, size * 0.58 + 13);
  g.lineTo(size / 2 - 12, size * 0.58 + 13);
  g.fill();
  g.restore();
}
