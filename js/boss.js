// =====================================================
// BLACKLIST - bosses 5 denek. #5 idan patan gena #1 wenakan.
//
// Boss ta challenge karanna nam race dinum saha mulu bounty eka ona.
// Dinuwama eyage car eka garage ekata enawa.
// Boss kenek kiyanne RACES wage ma race ekak (route, top, corner, police),
// eth rival kenek witharai. rank thiyenawa nam eka boss race ekak.
// =====================================================

// heat = police awama patan ganna heat level eka
// nitroGap = uba boss ta wada me meters gana issarahin nam boss nitro gahanawa (adu = amarui)
const BOSSES = [
  {
    id: "kasun", rank: 5, name: "Podi Kasun", quote: "Oya scrap ekenda enne? Mage dooli kapan!",
    needs: { wins: 1, bounty: 5000 }, prizes: [10000],
    route: corners([1, 1], [1, 5], [4, 5], [4, 2], [7, 2], [7, 6], [3, 6]),
    top: 44.5, corner: 19, nitroGap: 35, police: Infinity, heat: 1,
    car: { name: "Bambara", shape: "hatch", paint: "#f2a71b", art: "wasp", glow: "#ffd23e", bonus: { top: 3, accel: 3, grip: 3.2, turn: 0.3, nitro: 2 } },
  },
  {
    id: "ruwan", rank: 4, name: "Gini Ruwan", quote: "Mage passen awoth pichchenawa, malli!",
    needs: { wins: 2, bounty: 15000 }, prizes: [15000],
    route: corners([6, 7], [6, 4], [4, 4], [4, 1], [1, 1], [1, 4], [0, 4], [0, 7], [5, 7]),
    top: 49, corner: 21, nitroGap: 8, police: 25, heat: 1,
    car: { name: "Gini Raja", shape: "muscle", paint: "#c4161c", art: "flames", glow: "#ff6a1a", bonus: { top: 6.5, accel: 5.5, grip: 1.5, turn: 0.12, nitro: 4.5 } },
  },
  {
    id: "nadee", rank: 3, name: "Muhudu Nadee", quote: "Rella wage enawa, rella wage yanawa.",
    needs: { wins: 4, bounty: 30000 }, prizes: [22000],
    route: corners([0, 2], [5, 2], [5, 5], [7, 5], [7, 7], [2, 7], [2, 4], [4, 4], [4, 0]),
    top: 52.5, corner: 22.5, nitroGap: -15, police: 18, heat: 2,
    car: { name: "Thalmaha", shape: "gt", paint: "#1e6fe0", art: "waves", glow: "#27d8ff", bonus: { top: 8, accel: 6.5, grip: 3, turn: 0.25, nitro: 6 } },
  },
  {
    id: "suranga", rank: 2, name: "Naga Suranga", quote: "Mama kaawath issarahata yawanne na.",
    needs: { wins: 6, bounty: 50000 }, prizes: [30000],
    route: corners([7, 7], [7, 3], [5, 3], [5, 1], [2, 1], [2, 5], [0, 5], [0, 0], [7, 0]),
    top: 55, corner: 23.5, nitroGap: -18, police: 12, heat: 2,
    car: { name: "Nagaya", shape: "super", paint: "#13803b", art: "scales", glow: "#54ff6a", bonus: { top: 10.5, accel: 8, grip: 3.2, turn: 0.27, nitro: 7.5 } },
  },
  {
    id: "vikum", rank: 1, name: "Raja Vikum", quote: "Me city eke raja mama. Oya kawda?",
    needs: { wins: 8, bounty: 80000 }, prizes: [50000],
    route: corners([0, 0], [0, 6], [2, 6], [2, 2], [6, 2], [6, 7], [3, 7], [3, 3], [7, 3], [7, 0], [1, 0]),
    top: 59, corner: 24.5, nitroGap: -25, police: 6, heat: 3,
    car: { name: "Ravana", shape: "king", paint: "#17191d", art: "gold", glow: "#ffb52e", bonus: { top: 13, accel: 9.5, grip: 3.8, turn: 0.32, nitro: 9 } },
  },
];
const REMATCH_SHARE = 0.25;                     // Parada karapu boss ekka ayeth diwwoth labena kotasa

let shownBoss = BOSSES[0];

// ---------- Kauda ilangata, puluwanda ----------
const currentBoss = () => BOSSES.find((boss) => !wallet.bosses[boss.id]) || null;
const meetsNeeds = (boss) => wallet.wins >= boss.needs.wins && wallet.bounty >= boss.needs.bounty;

// Dan challenge karanna puluwan aluth boss (nathnam null)
function readyBoss() {
  const boss = currentBoss();
  return boss && meetsNeeds(boss) ? boss : null;
}

// Menu wala pennana eka peliya
function bossLine() {
  const boss = currentBoss();
  if (!boss) return "Blacklist eka iwarai. Colombo raja ubai!";
  const who = `Blacklist #${boss.rank} ${boss.name}`;
  if (meetsNeeds(boss)) return `${who}: dan challenge karanna puluwan!`;
  const wins = boss.needs.wins - wallet.wins;
  const more = boss.needs.bounty - wallet.bounty;
  const left = [];
  if (wins > 0) left.push(wins === 1 ? "race ekak dinanna" : `races ${wins}k dinanna`);
  if (more > 0) left.push(`bounty ${Math.ceil(more).toLocaleString("en-US")} ganna`);
  return `${who}: thawa ${left.join(", ")}`;
}

// Boss race eka iwara unama. first = palaweni wathawata dinuwa (car eka hambenawa)
function recordBoss(boss, place, time) {
  if (place > 1) return { first: false, prize: 0 };
  const old = wallet.bosses[boss.id];
  const prize = Math.round(boss.prizes[0] * (old ? REMATCH_SHARE : 1));
  wallet.bosses[boss.id] = { time: old ? Math.min(old.time, time) : time };
  if (!old) wallet.cars[boss.id] = newCarState(GARAGE_CARS.find((car) => car.id === boss.id));
  earn(prize);
  return { first: !old, prize };
}

// ---------- Blacklist screen eka ----------
function showBlacklist(boss = currentBoss() || BOSSES.at(-1)) {
  shownBoss = boss;
  const next = currentBoss();
  const beaten = wallet.bosses[boss.id];
  const open = Boolean(beaten) || (boss === next && meetsNeeds(boss));

  for (const button of ui.bossRow.children) {
    const own = BOSSES.find((other) => String(other.rank) === button.dataset.rank);
    const done = Boolean(wallet.bosses[own.id]);
    button.classList.toggle("done", done);
    button.setAttribute("aria-pressed", String(own === boss));
    button.setAttribute("aria-label", `#${own.rank} ${own.name}${done ? ", parada kala" : ""}`);
  }
  ui.bossName.textContent = boss.name;
  ui.bossQuote.textContent = `"${boss.quote}"`;
  ui.bossPrize.textContent = beaten
    ? `Parada kala. Ube welawa: ${formatTime(beaten.time)}`
    : `Dinuwoth: ${boss.car.name} car eka + ${rupees(boss.prizes[0])}`;

  ui.bossNeeds.hidden = Boolean(beaten);
  ui.bossNeeds.replaceChildren(...[
    ["Race dinum", wallet.wins, boss.needs.wins],
    ["Bounty", Math.floor(wallet.bounty), boss.needs.bounty],
  ].flatMap(([name, have, need]) => statRow(name, have / need, `${Math.min(have, need).toLocaleString("en-US")} / ${need.toLocaleString("en-US")}`)));

  ui.bossButton.disabled = !open;
  if (beaten) ui.bossButton.textContent = `Ayeth race: ${rupees(boss.prizes[0] * REMATCH_SHARE)}`;
  else if (open) ui.bossButton.textContent = "Challenge karanna";
  else ui.bossButton.textContent = boss === next ? "Thama ba, uda deka purawanna" : `Mulin #${next.rank} parada karanna`;

  const car = GARAGE_CARS.find((one) => one.id === boss.id);
  dressPlayer({ car, state: newCarState(car) });
}

function browseBoss(step) {
  showBlacklist(BOSSES[(BOSSES.indexOf(shownBoss) + step + BOSSES.length) % BOSSES.length]);
}

function buildBlacklist(start) {
  ui.bossRow.append(...BOSSES.map((boss) => {
    const button = document.createElement("button");
    button.dataset.rank = boss.rank;
    button.textContent = boss.rank;
    button.style.setProperty("--glow", boss.car.glow);
    button.addEventListener("click", () => showBlacklist(boss));
    return button;
  }));
  ui.bossButton.addEventListener("click", () => start(shownBoss));
}
