const SAVE_KEY = 'space_idle_mvp_save_v1';
const now = () => Date.now();

const state = {
  iron: 0,
  copper: 0,
  alloy: 0,
  fuel: 0,
  autoMiners: 0,
  copperDrills: 0,
  minerShips: 0,
  expeditionEndAt: 0,
  lastSavedAt: now()
};

function load() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return;
  try {
    Object.assign(state, JSON.parse(raw));
  } catch (_) {}
}

function save() {
  state.lastSavedAt = now();
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

function rateIron() { return state.autoMiners * 5; }
function rateCopper() { return state.copperDrills * 1; }

function updateUI() {
  set('iron', Math.floor(state.iron));
  set('copper', Math.floor(state.copper));
  set('alloy', Math.floor(state.alloy));
  set('fuel', Math.floor(state.fuel));
  set('autoMiners', state.autoMiners);
  set('copperDrills', state.copperDrills);
  set('minerShips', state.minerShips);
  set('ironRate', rateIron());
  set('copperRate', rateCopper());
  const expedition = state.expeditionEndAt > now();
  set('expeditionStatus', expedition ? `탐사 중 (${Math.ceil((state.expeditionEndAt-now())/1000)}초)` : '대기중');
}

function set(id, value) { document.getElementById(id).textContent = value; }
function afford(cost) {
  return Object.entries(cost).every(([k,v]) => state[k] >= v);
}
function spend(cost) {
  Object.entries(cost).forEach(([k,v]) => state[k] -= v);
}

function applyOfflineProgress() {
  const elapsedSec = Math.min(60 * 60 * 8, Math.floor((now() - state.lastSavedAt) / 1000));
  if (elapsedSec <= 1) return;
  const ironGain = elapsedSec * rateIron();
  const copperGain = elapsedSec * rateCopper();
  state.iron += ironGain;
  state.copper += copperGain;
  document.getElementById('offlineReport').textContent =
    `오프라인 ${elapsedSec}초: 철 +${Math.floor(ironGain)}, 구리 +${Math.floor(copperGain)}`;
}

function setupEvents() {
  document.getElementById('mineIron').onclick = () => { state.iron += 1; updateUI(); };

  document.getElementById('buyAutoMiner').onclick = () => {
    const cost = { iron: 60, copper: 10 };
    if (!afford(cost)) return;
    spend(cost); state.autoMiners += 1; updateUI();
  };

  document.getElementById('buyCopperDrill').onclick = () => {
    const cost = { iron: 40 };
    if (!afford(cost)) return;
    spend(cost); state.copperDrills += 1; updateUI();
  };

  document.getElementById('refineAlloy').onclick = () => {
    const cost = { iron: 10 };
    if (!afford(cost)) return;
    spend(cost); state.alloy += 1; updateUI();
  };

  document.getElementById('craftFuel').onclick = () => {
    const cost = { alloy: 5, copper: 5 };
    if (!afford(cost)) return;
    spend(cost); state.fuel += 1; updateUI();
  };

  document.getElementById('buildMinerShip').onclick = () => {
    const cost = { alloy: 30, copper: 20 };
    if (!afford(cost)) return;
    spend(cost); state.minerShips += 1; updateUI();
  };

  document.getElementById('sendExpedition').onclick = () => {
    if (state.minerShips < 1 || state.fuel < 1 || state.expeditionEndAt > now()) return;
    state.fuel -= 1;
    state.expeditionEndAt = now() + 30_000;
    updateUI();
  };

  document.getElementById('resetGame').onclick = () => {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
  };
}

function gameTick() {
  state.iron += rateIron();
  state.copper += rateCopper();

  if (state.expeditionEndAt > 0 && state.expeditionEndAt <= now()) {
    state.expeditionEndAt = 0;
    state.iron += 120;
    state.copper += 40;
  }
  updateUI();
  save();
}

load();
setupEvents();
applyOfflineProgress();
updateUI();
setInterval(gameTick, 1000);
