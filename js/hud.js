// =====================================================
// HUD - stars, bounty, speed, nitro, map, messages
// =====================================================

const ui = Object.fromEntries(
  ["hud", "stars", "bounty", "alert", "chaseBox", "chaseLabel", "chaseBar", "map", "speed", "nitroBar",
    "touch", "menu", "title", "message", "playButton", "help",
    "raceBox", "racePlace", "raceInfo", "raceTime", "count", "prompt", "raceButton", "garageButton",
    "garage", "money", "prevCar", "nextCar", "carName", "carNote", "carStats", "buyButton", "upgrades", "paints",
    "garagePlay", "garageBack", "races", "raceList", "racesBack", "raceGap", "worldMap",
    "blacklistButton", "blacklist", "bossRow", "bossName", "bossQuote", "bossPrize", "bossNeeds", "bossButton", "blacklistBack"].map((id) => [id, document.getElementById(id)]),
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

// Map eke para: digu iri tikak witharai (island wala para + bridges)
const MAP_LINES = [
  ...ISLANDS.flatMap(({ i: [i0, i1], j: [j0, j1] }) => [
    ...range(i0, i1, i1 - i0).map((i) => [roadAt(i), roadAt(j0), roadAt(i), roadAt(j1)]),
    ...range(j0, j1, j1 - j0).map((j) => [roadAt(i0), roadAt(j), roadAt(i1), roadAt(j)]),
  ]),
  ...BRIDGES.map(({ rect, alongX }) => (alongX
    ? [rect.x0, (rect.z0 + rect.z1) / 2, rect.x1, (rect.z0 + rect.z1) / 2]
    : [(rect.x0 + rect.x1) / 2, rect.z0, (rect.x0 + rect.x1) / 2, rect.z1])),
];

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
  g.fillStyle = "rgba(18,58,82,0.85)";          // Muhuda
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
  g.fillStyle = "#12171f";                      // Goda bima
  for (const { rect } of ISLANDS) {
    if (farFrom(rect, car.x, car.z) > 260) continue;
    const { x0, x1, z0, z1 } = rect;
    g.beginPath();
    [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].forEach(([x, z], k) => g[k ? "lineTo" : "moveTo"](...point(x, z)));
    g.fill();
  }
  g.strokeStyle = "#8d96a5";
  g.lineWidth = ROAD_WIDTH * 0.7 * scale;
  g.lineCap = "square";
  g.beginPath();
  for (const [x0, z0, x1, z1] of MAP_LINES) {
    if (farFrom({ x0, x1, z0, z1 }, car.x, car.z) > 260) continue;
    g.moveTo(...point(x0, z0));
    g.lineTo(...point(x1, z1));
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

// Pause karaddi pena loku map eka: islands okkoma. Uda = race patan gannakota issaraha paththa (+Z)
function drawWorldMap(car) {
  const canvas = ui.worldMap;
  const g = canvas.getContext("2d");
  const { width, height } = canvas;
  const [x0, x1] = [Math.min(...ISLANDS.map(({ rect }) => rect.x0)), Math.max(...ISLANDS.map(({ rect }) => rect.x1))];
  const [z0, z1] = [Math.min(...ISLANDS.map(({ rect }) => rect.z0)), Math.max(...ISLANDS.map(({ rect }) => rect.z1))];
  const scale = Math.min((width - 60) / (x1 - x0), (height - 110) / (z1 - z0));
  const point = (x, z) => [width / 2 - (x - (x0 + x1) / 2) * scale, height / 2 + 16 - (z - (z0 + z1) / 2) * scale];
  const lines = (list, colour, thick) => {
    g.strokeStyle = colour;
    g.lineWidth = thick;
    g.beginPath();
    for (const [ax, az, bx, bz] of list) { g.moveTo(...point(ax, az)); g.lineTo(...point(bx, bz)); }
    g.stroke();
  };
  const dot = (x, z, radius, colour) => {
    g.fillStyle = colour;
    g.beginPath();
    g.arc(...point(x, z), radius, 0, Math.PI * 2);
    g.fill();
  };
  g.fillStyle = "rgb(18,58,82)";
  g.fillRect(0, 0, width, height);
  g.lineCap = "square";
  for (const { rect, shore } of ISLANDS) {
    const [right, bottom] = point(rect.x0 - 26, rect.z0 - 26);
    const [left, top] = point(rect.x1 + 26, rect.z1 + 26);
    g.fillStyle = shore;
    g.fillRect(left, top, right - left, bottom - top);
    g.fillStyle = "#12171f";
    const edge = 26 * scale;
    g.fillRect(left + edge, top + edge, right - left - edge * 2, bottom - top - edge * 2);
  }
  lines(MAP_LINES, "#8d96a5", 5);
  if (race.state) {
    const left = race.def.route.slice(race.next - 1).map((at) => [roadAt(at.i), roadAt(at.j)]);
    lines(left.slice(1).map((at, k) => [...left[k], ...at]), "#ffb52e", 8);
  } else {
    for (const mark of raceMarks.starts) if (mark.def) dot(mark.x, mark.z, mark.def.rank ? 14 : 11, mark.def.rank ? "#ff4a3d" : "#35e29a");
  }
  g.font = "700 25px 'Avenir Next Condensed', 'Roboto Condensed', 'Arial Narrow', sans-serif";
  g.textAlign = "center";
  g.lineJoin = "round";
  for (const { name, rect } of ISLANDS) {
    const [x, y] = point((rect.x0 + rect.x1) / 2, rect.z1 + 26);
    g.strokeStyle = "rgb(18,58,82)";
    g.lineWidth = 7;
    g.strokeText(name, x, y - 9);
    g.fillStyle = "#fff";
    g.fillText(name, x, y - 9);
  }
  g.save();                                     // Uba: car eka yana paththata harunu irak
  g.translate(...point(car.x, car.z));
  g.rotate(-car.heading);
  g.fillStyle = "#ffb52e";
  g.strokeStyle = "#12171f";
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(0, -21); g.lineTo(14, 15); g.lineTo(-14, 15); g.closePath();
  g.stroke();
  g.fill();
  g.restore();
}
