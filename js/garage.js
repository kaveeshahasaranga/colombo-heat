// =====================================================
// GARAGE - salli, cars, upgrades, paata. Okkoma browser eke save wenawa.
// =====================================================

// bonus: settings.js eke CAR_TOP_SPEED, CAR_ACCEL, GRIP... walata wadi wena gana
const GARAGE_CARS = [
  { id: "sinha", name: "Sinha GT", shape: "gt", price: 0, paint: CAR_COLOR, note: "Ube palaweni car eka", bonus: { top: 0, accel: 0, grip: 0, turn: 0, nitro: 0 } },
  { id: "nariya", name: "Nariya R", shape: "hatch", price: 12000, paint: "#1e6fe0", note: "Wangu walata hodama", bonus: { top: 2, accel: 2.5, grip: 3, turn: 0.3, nitro: 1 } },
  { id: "kotiya", name: "Kotiya V8", shape: "muscle", price: 28000, paint: "#c4161c", note: "Loku engine eka, digu paarata", bonus: { top: 6, accel: 5, grip: 0.5, turn: 0.05, nitro: 4 } },
  { id: "rajaliya", name: "Rajaliya X", shape: "super", price: 60000, paint: "#e8eaee", note: "Colombo wala wegawathma eka", bonus: { top: 10, accel: 8, grip: 3, turn: 0.25, nitro: 7 } },
  // Bosses ge cars: ganna ba, boss parada karama hambenawa
  ...BOSSES.map(({ id, rank, name, car }) => ({
    ...car, id, price: null, note: `Blacklist #${rank} ${name} ge car eka`, look: { art: car.art, number: rank, glow: car.glow },
  })),
];
const UPGRADES = [
  { id: "engine", name: "Engine", note: "Wege + accel" },
  { id: "tires", name: "Tires", note: "Grip + harawuma" },
  { id: "nitro", name: "Nitro", note: "Tank + wege" },
];
const UPGRADE_PRICES = [2000, 4500, 9000];
const PAINTS = [["Kahapata", CAR_COLOR], ["Rathu", "#c4161c"], ["Nil", "#1e6fe0"], ["Kola", "#13803b"], ["Dam", "#7b2fd0"], ["Rosa", "#e0428f"], ["Sudu", "#e8eaee"], ["Kalu", "#17191d"]];

const SAVE_KEY = "colombo-heat-garage";
const rupees = (n) => `Rs ${Math.floor(n).toLocaleString("en-US")}`;
const newCarState = (car) => ({ engine: 0, tires: 0, nitro: 0, paint: car.paint });
const wallet = loadWallet();
let shownCar = GARAGE_CARS.findIndex((car) => car.id === wallet.car);

function loadWallet() {
  const fresh = { money: START_MONEY, car: "sinha", cars: { sinha: newCarState(GARAGE_CARS[0]) }, races: {}, bosses: {}, wins: 0, bounty: 0 };
  try {
    fresh.bounty = Math.max(0, Number(localStorage.getItem("colombo-heat-best")) || 0);   // Parana best eka patan ganna denawa
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!saved) return fresh;
    if (Number.isFinite(saved.money)) fresh.money = Math.max(0, saved.money);
    for (const car of GARAGE_CARS) {
      const old = saved.cars?.[car.id];
      if (!old) continue;
      const state = newCarState(car);
      for (const { id } of UPGRADES) state[id] = clamp(Math.floor(Number(old[id]) || 0), 0, UPGRADE_PRICES.length);
      if (PAINTS.some(([, colour]) => colour === old.paint)) state.paint = old.paint;
      fresh.cars[car.id] = state;
    }
    if (fresh.cars[saved.car]) fresh.car = saved.car;
    for (const { id } of RACES) {
      const old = saved.races?.[id];
      if (old && old.place >= 1 && old.time > 0) fresh.races[id] = { place: Number(old.place), time: Number(old.time) };
    }
    for (const { id } of BOSSES) {
      const time = Number(saved.bosses?.[id]?.time);
      if (time > 0 && fresh.cars[id]) fresh.bosses[id] = { time };
    }
    if (Number.isFinite(saved.bounty)) fresh.bounty = Math.max(0, saved.bounty);
    fresh.wins = Number.isFinite(saved.wins) ? Math.max(0, saved.wins) : Object.values(fresh.races).filter((one) => one.place === 1).length;
  } catch { /* save eka kiyawanna bari nam aluthen patan gannawa */ }
  return fresh;
}

function saveWallet() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(wallet)); } catch { /* save nowunath game eka wada */ }
}

function earn(amount) {
  wallet.money += amount;
  saveWallet();
}

// Car ekaka aththa hakiyawan: settings + car eke bonus + upgrades
function carStats(car, state) {
  return {
    topSpeed: CAR_TOP_SPEED + car.bonus.top + state.engine * 1.5,
    accel: CAR_ACCEL + car.bonus.accel + state.engine * 1.2,
    gripPower: GRIP + car.bonus.grip + state.tires * 0.8,
    turnPower: TURN_POWER + car.bonus.turn + state.tires * 0.07,
    nitroTop: NITRO_TOP_SPEED + car.bonus.nitro + state.nitro * 1.5,
    tank: 1 + state.nitro * 0.25,
  };
}

// ---------- Garage screen eka ----------
function garageChoice() {
  const car = GARAGE_CARS[shownCar];
  const owned = wallet.cars[car.id];
  return { car, owned: Boolean(owned), state: owned || newCarState(car) };
}

function showStats({ car, state }) {
  const now = carStats(car, state);
  const best = carStats(GARAGE_CARS.at(-1), { engine: 3, tires: 3, nitro: 3 });
  const low = { topSpeed: 36, accel: 10, gripPower: 4, nitroTop: 48 };
  const rows = [
    ["Wege", "topSpeed", `${Math.round(now.topSpeed * 3.6)} km/h`],
    ["Accel", "accel", now.accel.toFixed(1)],
    ["Grip", "gripPower", now.gripPower.toFixed(1)],
    ["Nitro", "nitroTop", `${Math.round(now.nitroTop * 3.6)} km/h`],
  ];
  ui.carStats.replaceChildren(...rows.flatMap(([name, key, text]) => statRow(name, Math.max(0.04, (now[key] - low[key]) / (best[key] - low[key])), text)));
}

// Nama + bar eka + ankaya (garage saha blacklist dekema)
function statRow(name, share, text) {
  const label = document.createElement("dt");
  label.textContent = name;
  const value = document.createElement("dd");
  const bar = document.createElement("span");
  bar.className = "bar";
  const fill = document.createElement("i");
  fill.style.transform = `scaleX(${clamp(share, 0, 1)})`;
  bar.append(fill);
  const number = document.createElement("span");
  number.textContent = text;
  value.append(bar, number);
  return [label, value];
}

function showGarage() {
  const choice = garageChoice();
  const { car, owned, state } = choice;
  ui.money.textContent = rupees(wallet.money);
  ui.carName.textContent = car.name;
  ui.carNote.textContent = car.note;
  showStats(choice);

  const short = car.price - wallet.money;
  ui.buyButton.hidden = owned;
  ui.buyButton.disabled = Boolean(car.look) || short > 0;
  if (car.look) ui.buyButton.textContent = `Blacklist #${car.look.number} parada karala ganna`;
  else ui.buyButton.textContent = short > 0 ? `${rupees(car.price)} (thawa ${rupees(short)} ona)` : `Ganna: ${rupees(car.price)}`;
  ui.upgrades.hidden = !owned;
  ui.paints.hidden = !owned;
  ui.garagePlay.hidden = !owned;

  for (const button of ui.upgrades.children) {
    const id = button.dataset.upgrade;
    const level = state[id];
    const full = level >= UPGRADE_PRICES.length;
    button.disabled = full || wallet.money < UPGRADE_PRICES[level];
    button.children[1].textContent = "●".repeat(level) + "○".repeat(UPGRADE_PRICES.length - level);
    button.children[1].setAttribute("aria-label", `Level ${level}`);
    button.children[2].textContent = full ? "Full" : rupees(UPGRADE_PRICES[level]);
  }
  for (const button of ui.paints.children) button.setAttribute("aria-pressed", String(button.dataset.paint === state.paint));
}

function browseCar(step) {
  shownCar = (shownCar + step + GARAGE_CARS.length) % GARAGE_CARS.length;
  const { car, owned } = garageChoice();
  if (owned && wallet.car !== car.id) { wallet.car = car.id; saveWallet(); }
  dressPlayer();
  showGarage();
}

function buyCar() {
  const { car, owned } = garageChoice();
  if (owned || car.look || wallet.money < car.price) return;
  wallet.money -= car.price;
  wallet.cars[car.id] = newCarState(car);
  wallet.car = car.id;
  saveWallet();
  playBeep(880, 0.25);
  dressPlayer();
  showGarage();
}

function buyUpgrade(id) {
  const { owned, state } = garageChoice();
  const price = UPGRADE_PRICES[state[id]];
  if (!owned || price === undefined || wallet.money < price) return;
  wallet.money -= price;
  state[id]++;
  saveWallet();
  playBeep(660, 0.15);
  dressPlayer();
  showGarage();
}

function paintCar(colour) {
  const { owned, state } = garageChoice();
  if (!owned || state.paint === colour) return;
  state.paint = colour;
  saveWallet();
  dressPlayer();
  showGarage();
}

function buildGarage() {
  ui.upgrades.append(...UPGRADES.map(({ id, name, note }) => {
    const button = document.createElement("button");
    button.dataset.upgrade = id;
    const label = document.createElement("span");
    label.textContent = name;
    const small = document.createElement("small");
    small.textContent = note;
    label.append(small);
    button.append(label, document.createElement("span"), document.createElement("span"));
    button.addEventListener("click", () => buyUpgrade(id));
    return button;
  }));
  ui.paints.append(...PAINTS.map(([name, colour]) => {
    const button = document.createElement("button");
    button.dataset.paint = colour;
    button.style.background = colour;
    button.setAttribute("aria-label", `Paata: ${name}`);
    button.addEventListener("click", () => paintCar(colour));
    return button;
  }));
  ui.prevCar.addEventListener("click", () => browseCar(-1));
  ui.nextCar.addEventListener("click", () => browseCar(1));
  ui.buyButton.addEventListener("click", buyCar);
}

// ---------- Race list eka ----------
function buildRaceList(start) {
  ui.raceList.replaceChildren(...RACES.map((def) => {
    const button = document.createElement("button");
    const old = wallet.races[def.id];
    const parts = [
      ["strong", def.name], ["span", def.note], ["b", `1st: ${rupees(def.prizes[0])}`],
      ["small", old ? `Ube hondama: ${ordinal(old.place)}, ${formatTime(old.time)}` : "Thama duwala na"],
    ];
    button.append(...parts.map(([tag, text]) => {
      const part = document.createElement(tag);
      part.textContent = text;
      return part;
    }));
    button.addEventListener("click", () => start(def));
    return button;
  }));
}

const ordinal = (place) => ["1st", "2nd", "3rd", "4th"][place - 1];

// Race eke prathipalaya save karanawa. Hambuna salli gana return karanawa.
function recordRace(def, place, time) {
  const prize = def.prizes[place - 1] || 0;
  const old = wallet.races[def.id];
  if (place <= 3 && (!old || place < old.place || (place === old.place && time < old.time))) wallet.races[def.id] = { place, time };
  if (place === 1) wallet.wins++;
  earn(prize);
  return prize;
}
