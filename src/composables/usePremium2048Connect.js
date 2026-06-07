import { computed, reactive, ref, watch } from "vue";
import { POSSIBLE_NUMBERS, removeReference } from "src/pages/jogos/2048/game-util";

const SAVE_KEY = "premium-2048-connect-save";
const DB_NAME = "cr-jogos-offline";
const STORE_NAME = "saves";
const MILESTONES = POSSIBLE_NUMBERS.map((n) => n.value).filter((value) => value >= 16);
const DAILY_REWARDS = [25, 50, 75, 100, 150, 200, 500];

const defaultStats = () => ({
  highestTile: 0,
  bestScore: 0,
  totalMerges: 0,
  gamesPlayed: 1,
  diamondsEarned: 0,
  objectivesCompleted: 0,
  powerupsUsed: 0,
});

export const POWERUPS = [
  { id: "undo", name: "Undo Move", cost: 50, icon: "undo", description: "Restore the board before the last merge." },
  { id: "replace", name: "Replace Tile", cost: 100, icon: "published_with_changes", description: "Tap a tile to replace it with a selected value." },
  { id: "swap", name: "Swap Tiles", cost: 150, icon: "swap_horiz", description: "Select two tiles and swap their positions." },
  { id: "shuffle", name: "Shuffle Board", cost: 250, icon: "shuffle", description: "Shuffle every tile while preserving values." },
  { id: "preserve", name: "Preserve One Tile", cost: 350, icon: "shield", description: "Select one tile. All others are regenerated." },
];

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function openDatabase() {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

async function readSave() {
  const db = await openDatabase();
  if (!db) {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const request = tx.objectStore(STORE_NAME).get(SAVE_KEY);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => resolve(null);
  });
}

async function writeSave(save) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  const db = await openDatabase();
  if (!db) return;
  const tx = db.transaction(STORE_NAME, "readwrite");
  tx.objectStore(STORE_NAME).put(clone(save), SAVE_KEY);
}

function getObjectiveFor(highestTile = 0) {
  const goal = MILESTONES.find((value) => value > highestTile) || highestTile * 2 || 256;
  const index = MILESTONES.findIndex((value) => value === goal);
  return {
    goal,
    reward: Math.max(50, (index + 1) * 25),
    progress: Math.min(highestTile, goal),
    completed: false,
  };
}

function milestoneReward(value) {
  return Math.max(25, Math.round(Math.log2(value) * 15));
}

export function getRarity(value) {
  if (value >= 8192) return "legendary";
  if (value >= 1024) return "epic";
  if (value >= 128) return "rare";
  return "common";
}

export function formatNumber(value = 0) {
  return Intl.NumberFormat("en", { notation: value >= 10000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value);
}

export function usePremium2048Connect(initialBoard) {
  const ready = ref(false);
  const save = reactive({
    board: clone(initialBoard),
    score: 0,
    diamonds: 0,
    achievements: {},
    objective: getObjectiveFor(0),
    stats: defaultStats(),
    powerups: {},
    dailyReward: { day: 1, lastClaimed: null, available: true },
    moveHistory: [],
  });

  const activePowerup = ref(null);
  const powerupSelection = ref([]);
  const milestoneModal = ref(null);
  const objectivePulse = ref(false);
  const dailyModalOpen = ref(false);

  readSave().then((stored) => {
    if (stored) Object.assign(save, { ...stored, stats: { ...defaultStats(), ...(stored.stats || {}) } });
    save.objective = save.objective?.goal ? save.objective : getObjectiveFor(save.stats.highestTile);
    save.dailyReward = save.dailyReward || { day: 1, lastClaimed: null, available: true };
    save.dailyReward.available = save.dailyReward.lastClaimed !== todayKey();
    ready.value = true;
  });

  watch(save, () => {
    if (ready.value) writeSave(save);
  }, { deep: true });

  const objectiveProgress = computed(() => Math.min(100, Math.round(((save.stats.highestTile || 0) / save.objective.goal) * 100)));
  const currentObjective = computed(() => ({ ...save.objective, progress: save.stats.highestTile || 0 }));

  function snapshot(board) {
    save.moveHistory.unshift({ board: clone(board), score: save.score, at: Date.now() });
    save.moveHistory = save.moveHistory.slice(0, 10);
  }

  function addDiamonds(amount) {
    save.diamonds += amount;
    save.stats.diamondsEarned += amount;
  }

  function recordMerge(value, chainSize, board) {
    snapshot(board);
    save.score += value;
    save.stats.totalMerges += 1;
    save.stats.bestScore = Math.max(save.stats.bestScore, save.score);
    const wasHighest = value > (save.stats.highestTile || 0);
    if (wasHighest) save.stats.highestTile = value;

    let milestone = null;
    if (value >= 16 && !save.achievements[value]) {
      const reward = milestoneReward(value);
      save.achievements[value] = { value, reward, earnedAt: new Date().toISOString(), collected: false };
      milestone = { value, reward, scoreEarned: value };
      milestoneModal.value = milestone;
    }

    let goalCompleted = false;
    if (value >= save.objective.goal) {
      goalCompleted = true;
      addDiamonds(save.objective.reward);
      save.stats.objectivesCompleted += 1;
      save.objective = getObjectiveFor(value);
      objectivePulse.value = true;
      window.setTimeout(() => { objectivePulse.value = false; }, 650);
    } else {
      save.objective.progress = Math.max(save.objective.progress || 0, save.stats.highestTile || 0);
    }

    return { wasHighest, milestone, goalCompleted, combo: chainSize >= 5 ? chainSize : 0 };
  }

  function collectMilestoneReward() {
    if (!milestoneModal.value) return 0;
    const achievement = save.achievements[milestoneModal.value.value];
    if (!achievement || achievement.collected) {
      milestoneModal.value = null;
      return 0;
    }
    achievement.collected = true;
    addDiamonds(achievement.reward);
    const amount = achievement.reward;
    milestoneModal.value = null;
    return amount;
  }

  function claimDailyReward() {
    if (!save.dailyReward.available) return 0;
    const reward = DAILY_REWARDS[(save.dailyReward.day - 1) % DAILY_REWARDS.length];
    addDiamonds(reward);
    save.dailyReward.lastClaimed = todayKey();
    save.dailyReward.available = false;
    save.dailyReward.day = save.dailyReward.day >= 7 ? 1 : save.dailyReward.day + 1;
    dailyModalOpen.value = false;
    return reward;
  }

  function canAfford(powerupId) {
    const powerup = POWERUPS.find((item) => item.id === powerupId);
    return Boolean(powerup && save.diamonds >= powerup.cost);
  }

  function spendForPowerup(powerupId) {
    const powerup = POWERUPS.find((item) => item.id === powerupId);
    if (!powerup || save.diamonds < powerup.cost) return false;
    save.diamonds -= powerup.cost;
    save.powerups[powerupId] = (save.powerups[powerupId] || 0) + 1;
    save.stats.powerupsUsed += 1;
    return true;
  }

  return {
    ready,
    save,
    activePowerup,
    powerupSelection,
    milestoneModal,
    objectivePulse,
    dailyModalOpen,
    objectiveProgress,
    currentObjective,
    dailyRewards: DAILY_REWARDS,
    recordMerge,
    collectMilestoneReward,
    claimDailyReward,
    canAfford,
    spendForPowerup,
    snapshot,
  };
}
