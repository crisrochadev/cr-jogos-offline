<template>
  <q-page class="premium-connect-page">
    <div class="game-shell">
      <header class="premium-hud">
        <q-btn class="hud-button" icon="arrow_back" round dense flat @click="$router.back()" />

        <div class="score-pill score-pill-main">
          <span class="pill-label">Score</span>
          <strong id="sum-values">{{ formatNumber(premium.save.score) }}</strong>
        </div>

        <div ref="diamondHudRef" class="score-pill diamond-pill">
          <q-icon name="diamond" />
          <strong>{{ formatNumber(premium.save.diamonds) }}</strong>
          <q-btn icon="add" round dense flat @click="premium.dailyModalOpen.value = true" />
        </div>

        <q-btn class="hud-button" :icon="audioMuted ? 'volume_off' : 'volume_up'" round dense flat @click="toggleAudio" />
      </header>

      <section class="objective-card" :class="{ 'objective-card-pulse': premium.objectivePulse.value }">
        <div>
          <span class="eyebrow">Current Goal</span>
          <h2>{{ formatNumber(premium.currentObjective.value.goal) }}</h2>
        </div>
        <div class="reward-chip">+{{ premium.currentObjective.value.reward }} Diamonds</div>
        <div class="objective-progress-line">
          <span>Progress</span>
          <strong>{{ formatNumber(premium.currentObjective.value.progress) }} / {{ formatNumber(premium.currentObjective.value.goal) }}</strong>
        </div>
        <div class="progress-track">
          <div class="progress-fill" :style="{ width: `${premium.objectiveProgress.value}%` }"></div>
        </div>
      </section>

      <section class="status-strip">
        <div class="status-card">
          <span>Highest</span>
          <strong>{{ formatNumber(premium.save.stats.highestTile || currentWin) }}</strong>
        </div>
        <div class="status-card wide">
          <span>Next Objective</span>
          <strong>{{ formatNumber(nextWin || premium.currentObjective.value.goal) }}</strong>
          <small>{{ premium.objectiveProgress.value }}%</small>
        </div>
        <div class="status-card">
          <span>Merges</span>
          <strong>{{ premium.save.stats.totalMerges }}</strong>
        </div>
      </section>

      <section v-if="premium.activePowerup.value" class="powerup-context">
        <strong>{{ activePowerupName }}</strong>
        <span v-if="premium.activePowerup.value === 'replace'">Choose replacement:</span>
        <button
          v-for="value in replacementChoices"
          v-if="premium.activePowerup.value === 'replace'"
          :key="value.value"
          :class="{ selected: selectedReplacement === value.value }"
          @click="selectedReplacement = value.value"
        >
          {{ formatNumber(value.value) }}
        </button>
        <span v-else>{{ activePowerupHint }}</span>
      </section>

      <main
        ref="boardRef"
        class="game-board"
        :style="{ gridTemplateColumns: `repeat(${QTD_COL}, 1fr)` }"
        @pointerdown="startTouch"
        @pointermove="moveTouch"
        @pointerup="endTouch"
        @pointercancel="endTouch"
      >
        <div class="screen-flash" :class="{ active: screenFlash }"></div>

        <TransitionGroup name="float-score" tag="div" class="floating-layer">
          <div
            v-for="score in floatingScores"
            :key="score.id"
            class="floating-score"
            :style="{ left: `${score.x}px`, top: `${score.y}px` }"
          >
            +{{ formatNumber(score.value) }}
          </div>
        </TransitionGroup>

        <TransitionGroup name="combo-pop" tag="div" class="combo-layer">
          <div v-for="combo in combos" :key="combo.id" class="combo-badge">COMBO x{{ combo.count }}</div>
        </TransitionGroup>

        <div class="particle-layer">
          <span
            v-for="particle in particles"
            :key="particle.id"
            class="particle"
            :class="particle.type"
            :style="particle.style"
          ></span>
        </div>

        <div v-for="(row, rowIndex) in board" :key="rowIndex" class="tile-column">
          <TransitionGroup name="tile" tag="div" class="tile-stack">
            <button
              v-for="col in row.filter(Boolean)"
              :key="col.uid"
              :id="col.id"
              class="tile"
              :class="[
                `rarity-${getRarity(col.value)}`,
                {
                  active: active(col),
                  'tile-upgraded': col.justUpgraded,
                  'tile-new': col.isNew,
                  'tile-target': isPowerupTarget(col),
                },
              ]"
              :style="tileStyle(col)"
              type="button"
              @click.stop="handleTileClick(col)"
            >
              <span class="tile-shine"></span>
              <span class="tile-value">{{ formatNumber(col.value) }}</span>
              <span v-if="getRarity(col.value) === 'legendary'" class="legendary-aura"></span>
              <span v-if="col.merged" class="line" :style="col.mergeStyle"></span>
            </button>
          </TransitionGroup>
        </div>
      </main>

      <footer class="powerup-bar">
        <q-btn
          v-for="powerup in POWERUPS"
          :key="powerup.id"
          class="powerup-button"
          :class="{ selected: premium.activePowerup.value === powerup.id }"
          :icon="powerup.icon"
          :label="powerup.cost"
          stack
          dense
          @click="activatePowerup(powerup.id)"
        >
          <q-tooltip>{{ powerup.name }} — {{ powerup.description }}</q-tooltip>
        </q-btn>
      </footer>
    </div>

    <q-dialog v-model="shopOpen" position="bottom">
      <q-card class="premium-modal shop-modal">
        <q-card-section class="row items-center justify-between">
          <div>
            <div class="eyebrow">Powerups Shop</div>
            <h3>Spend diamonds strategically</h3>
          </div>
          <q-btn icon="close" flat round dense v-close-popup @click="audioManager.play('modalClose')" />
        </q-card-section>
        <q-card-section class="shop-list">
          <button v-for="powerup in POWERUPS" :key="powerup.id" class="shop-item" @click="activatePowerup(powerup.id)">
            <q-icon :name="powerup.icon" />
            <span><strong>{{ powerup.name }}</strong><small>{{ powerup.description }}</small></span>
            <b>{{ powerup.cost }} 💎</b>
          </button>
        </q-card-section>
      </q-card>
    </q-dialog>

    <q-dialog :model-value="Boolean(premium.milestoneModal.value)" persistent>
      <q-card v-if="premium.milestoneModal.value" class="premium-modal milestone-modal">
        <q-card-section class="text-center">
          <div class="modal-burst">✦</div>
          <div class="eyebrow">NEW MILESTONE</div>
          <h2>You created:</h2>
          <div class="milestone-value">{{ formatNumber(premium.milestoneModal.value.value) }}</div>
          <div class="reward-row"><span>Reward</span><strong>+{{ premium.milestoneModal.value.reward }} Diamonds</strong></div>
          <div class="reward-row"><span>Score Earned</span><strong>+{{ formatNumber(premium.milestoneModal.value.scoreEarned) }}</strong></div>
          <q-btn class="collect-button" label="Collect Reward" unelevated @click="collectMilestone" />
        </q-card-section>
      </q-card>
    </q-dialog>

    <q-dialog v-model="premium.dailyModalOpen.value">
      <q-card class="premium-modal daily-modal">
        <q-card-section class="text-center">
          <div class="eyebrow">Daily Reward</div>
          <h3>7-day diamond streak</h3>
          <div class="daily-grid">
            <div v-for="(reward, index) in premium.dailyRewards" :key="reward" class="daily-day" :class="{ today: index + 1 === premium.save.dailyReward.day }">
              <span>Day {{ index + 1 }}</span>
              <strong>{{ reward }} 💎</strong>
            </div>
          </div>
          <q-btn class="collect-button" :disable="!premium.save.dailyReward.available" :label="premium.save.dailyReward.available ? 'Claim Today' : 'Claimed Today'" unelevated @click="claimDaily" />
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { computed, nextTick, ref } from "vue";
import {
  INITIALS_VALUES,
  POSSIBLE_NUMBERS,
  QTD_COL,
  removeReference,
  generateTile,
} from "./game-util";
import {
  audioManager,
  unlockAudio,
  playTap,
  playMerge,
  playCombo,
  playInvalid,
  playSuccess,
} from "src/utils/sound-manager";
import {
  POWERUPS,
  formatNumber,
  getRarity,
  usePremium2048Connect,
} from "src/composables/usePremium2048Connect";

const premium = usePremium2048Connect(INITIALS_VALUES);
const boardRef = ref(null);
const diamondHudRef = ref(null);
const floatingScores = ref([]);
const particles = ref([]);
const combos = ref([]);
const screenFlash = ref(false);
const audioMuted = ref(audioManager.muted);
const shopOpen = ref(false);
const selectedReplacement = ref(2);
const selectedesToSum = ref([]);
const total = ref(null);
let isMove = false;

const board = computed({
  get: () => premium.save.board,
  set: (value) => { premium.save.board = value; },
});

const currentWin = computed(() => {
  const values = board.value.flat().map((tile) => tile?.value || 0);
  return Math.max(...values, 0);
});

const nextWin = computed(() => POSSIBLE_NUMBERS.find((n) => n.value > currentWin.value)?.value);
const replacementChoices = computed(() => {
  const values = [2, 4, 8, 16, premium.currentObjective.value.goal].filter(Boolean);
  return [...new Set(values)].map((value) => POSSIBLE_NUMBERS.find((item) => item.value === value)).filter(Boolean);
});
const activePowerupName = computed(() => POWERUPS.find((item) => item.id === premium.activePowerup.value)?.name || "Powerup");
const activePowerupHint = computed(() => POWERUPS.find((item) => item.id === premium.activePowerup.value)?.description || "Tap the board to use it.");

function haptic(type) {
  const patterns = { selection: 15, merge: 30, milestone: 80, celebration: [100, 80, 100] };
  navigator.vibrate?.(patterns[type]);
}

function tileStyle(tile) {
  const hue = Math.min(290, 190 + Math.log2(tile.value || 2) * 7);
  const rarity = getRarity(tile.value);
  const glow = rarity === "legendary" ? 0.95 : rarity === "epic" ? 0.7 : rarity === "rare" ? 0.45 : 0.24;
  return {
    "--tile-hue": hue,
    "--tile-glow": glow,
  };
}

function toggleAudio() {
  audioMuted.value = audioManager.toggleMute();
  audioManager.play("softClick");
}

function getTile(id) {
  let row = null;
  let col = null;
  let tile = null;
  board.value.forEach((line, r) => {
    const index = line.findIndex((c) => c && c.id === id);
    if (index >= 0 && col === null) {
      row = r;
      col = index;
      tile = line[index];
    }
  });
  return { row, col, tile };
}

function getNeighbors(row, col) {
  const neigh = {};
  const positions = [
    { r: -1, c: 0, position: "left" },
    { r: -1, c: -1, position: "left-top" },
    { r: -1, c: 1, position: "left-bottom" },
    { r: 0, c: -1, position: "top" },
    { r: 0, c: 1, position: "bottom" },
    { r: 1, c: 0, position: "right" },
    { r: 1, c: -1, position: "right-top" },
    { r: 1, c: 1, position: "right-bottom" },
  ];
  positions.forEach((item) => {
    const tile = board.value[row + item.r]?.[col + item.c];
    if (tile) neigh[tile.id] = { tile, position: item.position };
  });
  return neigh;
}

function getTileOldTile() {
  const lastTile = selectedesToSum.value[selectedesToSum.value.length - 2];
  return lastTile ? getTile(lastTile.id) : { row: null, col: null, tile: null };
}

function checkIsValidSelected(tile) {
  if (!tile) return false;
  if (selectedesToSum.value.length === 0) return true;
  const baseValue = selectedesToSum.value[0].value;
  if (tile.value !== baseValue) return false;
  const last = selectedesToSum.value[selectedesToSum.value.length - 1];
  if (last.id === tile.id) return null;
  const { row, col } = getTile(last.id);
  return Boolean(getNeighbors(row, col)[tile.id]);
}

function removeMerge(c) {
  if (!c) return;
  const result = getTile(c.id);
  if (!result?.tile) return;
  result.tile.merged = false;
  result.tile.mergeStyle = null;
}

function changeLinesMerge() {
  const curTile = selectedesToSum.value[selectedesToSum.value.length - 1];
  const old = getTileOldTile();
  if (selectedesToSum.value.length <= 1 || !curTile || !old?.tile) return;
  const currentTile = getNeighbors(old.row, old.col)[curTile.id];
  const styles = {
    bottom: { width: "5px", height: "14px", left: "calc(50% - 2.5px)", bottom: "-18px" },
    top: { width: "5px", height: "14px", left: "calc(50% - 2.5px)", top: "-18px" },
    left: { width: "14px", height: "5px", left: "-18px", top: "calc(50% - 2.5px)" },
    right: { width: "14px", height: "5px", right: "-18px", top: "calc(50% - 2.5px)" },
    "right-top": { width: "24px", height: "5px", right: "-24px", top: "-14px", transform: "rotate(-45deg)" },
    "left-top": { width: "24px", height: "5px", left: "-24px", top: "-14px", transform: "rotate(45deg)" },
    "left-bottom": { width: "24px", height: "5px", left: "-24px", bottom: "-14px", transform: "rotate(-45deg)" },
    "right-bottom": { width: "24px", height: "5px", right: "-24px", bottom: "-14px", transform: "rotate(45deg)" },
  };
  old.tile.merged = true;
  old.tile.mergeStyle = styles[currentTile?.position] || null;
}

function sumValues() {
  const totalValue = selectedesToSum.value.reduce((acc, item) => acc + item.value, 0);
  return POSSIBLE_NUMBERS.find((pn) => pn.value === totalValue) || [...POSSIBLE_NUMBERS].reverse().find((pn) => pn.value <= totalValue);
}

function addOrRemove(isValid, tile) {
  if (!tile) return;
  const index = selectedesToSum.value.findIndex((s) => s.id === tile.id);
  if (index === -1 && isValid) {
    playTap(selectedesToSum.value.length);
    haptic("selection");
    selectedesToSum.value.push(tile);
    changeLinesMerge();
    return;
  }
  const lastIndex = selectedesToSum.value.length - 1;
  const penultimateIndex = selectedesToSum.value.length - 2;
  if (index === penultimateIndex) {
    selectedesToSum.value.splice(lastIndex, 1);
    removeMerge(tile);
  }
}

function eventTile(e) {
  const element = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".tile");
  if (!element) return null;
  return getTile(element.id).tile;
}

function startTouch(e) {
  unlockAudio();
  if (premium.activePowerup.value) return;
  e.preventDefault();
  isMove = true;
  const tile = eventTile(e);
  if (!tile) return;
  selectedesToSum.value = [removeReference(tile)];
  haptic("selection");
}

function moveTouch(e) {
  if (!isMove || premium.activePowerup.value) return;
  e.preventDefault();
  const tile = eventTile(e);
  if (!tile) return;
  const curTile = removeReference(tile);
  const isValid = checkIsValidSelected(curTile);
  if (isValid === null) return;
  if (!isValid) {
    playInvalid();
    return;
  }
  addOrRemove(true, curTile);
  if (selectedesToSum.value.length > 1) total.value = sumValues();
}

function endTouch(e) {
  if (!isMove) return;
  e.preventDefault();
  isMove = false;
  if (selectedesToSum.value.length > 1) mergeTiles(e);
  selectedesToSum.value.forEach(removeMerge);
  selectedesToSum.value = [];
  total.value = null;
}

function getElementCenter(id) {
  const rect = document.getElementById(id)?.getBoundingClientRect() || boardRef.value?.getBoundingClientRect();
  return { x: (rect?.left || 0) + (rect?.width || 0) / 2, y: (rect?.top || 0) + (rect?.height || 0) / 2 };
}

function spawnFloatingScore(value, id) {
  const center = getElementCenter(id);
  const score = { id: crypto.randomUUID(), value, x: center.x, y: center.y };
  floatingScores.value.push(score);
  window.setTimeout(() => { floatingScores.value = floatingScores.value.filter((item) => item.id !== score.id); }, 900);
}

function spawnCombo(count) {
  const combo = { id: crypto.randomUUID(), count };
  combos.value.push(combo);
  window.setTimeout(() => { combos.value = combos.value.filter((item) => item.id !== combo.id); }, 900);
}

function spawnParticles(type, originId, amount = 12) {
  const center = getElementCenter(originId);
  const newParticles = Array.from({ length: amount }, () => {
    const angle = Math.random() * Math.PI * 2;
    const distance = 24 + Math.random() * 60;
    return {
      id: crypto.randomUUID(),
      type,
      style: {
        left: `${center.x}px`,
        top: `${center.y}px`,
        "--tx": `${Math.cos(angle) * distance}px`,
        "--ty": `${Math.sin(angle) * distance}px`,
        "--delay": `${Math.random() * 80}ms`,
      },
    };
  });
  particles.value.push(...newParticles);
  window.setTimeout(() => {
    const ids = new Set(newParticles.map((particle) => particle.id));
    particles.value = particles.value.filter((particle) => !ids.has(particle.id));
  }, 1000);
}

function flashScreen() {
  screenFlash.value = true;
  window.setTimeout(() => { screenFlash.value = false; }, 180);
}

function mergeTiles(e) {
  const finalValue = total.value || sumValues();
  const lastSelectedId = selectedesToSum.value[selectedesToSum.value.length - 1]?.id;
  const selects = selectedesToSum.value.filter((sts) => sts.id !== lastSelectedId);
  const previousBoard = removeReference(board.value);
  const chainSize = selectedesToSum.value.length;
  const currentBest = premium.save.stats.highestTile || currentWin.value;

  board.value = board.value.map((row, rowIndex) => {
    let newrow = [...row];
    const lastTile = row.find((col) => col.id === lastSelectedId);
    if (lastTile) {
      lastTile.color = finalValue.color;
      lastTile.value = finalValue.value;
      lastTile.justUpgraded = true;
      lastTile.uid = crypto.randomUUID();
      playMerge(finalValue.value);
      haptic("merge");
      spawnFloatingScore(finalValue.value, lastSelectedId);
      spawnParticles("merge", lastSelectedId, getRarity(finalValue.value) === "common" ? 12 : 20);
      flashScreen();
      if (chainSize >= 5) {
        playCombo(chainSize);
        spawnCombo(chainSize);
      }
      window.setTimeout(() => { lastTile.justUpgraded = false; }, 430);
    }
    newrow = row.filter((col) => !selects.some((o) => o.id === col.id));
    while (newrow.length < 9) newrow.unshift(generateTile(rowIndex, newrow.length));
    return newrow.map((tile, i) => ({ ...tile, id: `row-${rowIndex}-col-${i}` }));
  });

  const result = premium.recordMerge(finalValue.value, chainSize, previousBoard);
  if (result.wasHighest || finalValue.value > currentBest) {
    haptic("milestone");
    audioManager.play("newRecord");
  }
  if (result.goalCompleted) {
    haptic("celebration");
    playSuccess();
    spawnParticles("confetti", lastSelectedId, 36);
  }
  if (result.milestone) audioManager.play("modalOpen");
  if (e?.clientX) spawnFloatingScore(finalValue.value, lastSelectedId);
}

function active(tile) {
  return Boolean(tile && selectedesToSum.value.some((s) => s.id === tile.id));
}

function isPowerupTarget(tile) {
  return premium.powerupSelection.value.some((selected) => selected.id === tile.id);
}

function activatePowerup(powerupId) {
  unlockAudio();
  if (powerupId === "undo") {
    applyUndo();
    return;
  }
  if (!premium.canAfford(powerupId)) {
    shopOpen.value = true;
    playInvalid();
    return;
  }
  premium.activePowerup.value = premium.activePowerup.value === powerupId ? null : powerupId;
  premium.powerupSelection.value = [];
  audioManager.play("modalOpen");
}

function spendActivePowerup() {
  const id = premium.activePowerup.value;
  if (!premium.spendForPowerup(id)) {
    playInvalid();
    return false;
  }
  audioManager.play("rewardCollected");
  haptic("merge");
  premium.activePowerup.value = null;
  premium.powerupSelection.value = [];
  return true;
}

function handleTileClick(tile) {
  if (!premium.activePowerup.value) return;
  const action = premium.activePowerup.value;
  if (action === "replace") replaceTile(tile);
  if (action === "swap") swapTile(tile);
  if (action === "shuffle") shuffleBoard();
  if (action === "preserve") preserveTile(tile);
}

function replaceTile(tile) {
  premium.snapshot(board.value);
  const nextValue = POSSIBLE_NUMBERS.find((item) => item.value === selectedReplacement.value) || POSSIBLE_NUMBERS[0];
  const target = getTile(tile.id).tile;
  if (!target || !spendActivePowerup()) return;
  Object.assign(target, removeReference(nextValue), { justUpgraded: true, uid: crypto.randomUUID() });
  spawnParticles("reward", target.id, 18);
}

function swapTile(tile) {
  premium.powerupSelection.value.push(removeReference(tile));
  haptic("selection");
  if (premium.powerupSelection.value.length < 2) return;
  const [first, second] = premium.powerupSelection.value;
  const a = getTile(first.id);
  const b = getTile(second.id);
  if (!a.tile || !b.tile) return;
  premium.snapshot(board.value);
  if (!spendActivePowerup()) return;
  const firstClone = removeReference(a.tile);
  const secondClone = removeReference(b.tile);
  board.value[a.row][a.col] = { ...secondClone, id: firstClone.id, uid: crypto.randomUUID() };
  board.value[b.row][b.col] = { ...firstClone, id: secondClone.id, uid: crypto.randomUUID() };
  spawnParticles("reward", first.id, 12);
  spawnParticles("reward", second.id, 12);
}

function shuffleBoard() {
  premium.snapshot(board.value);
  if (!spendActivePowerup()) return;
  const flat = board.value.flat().map((tile) => removeReference(tile));
  for (let i = flat.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [flat[i], flat[j]] = [flat[j], flat[i]];
  }
  board.value = board.value.map((row, rowIndex) => row.map((tile, colIndex) => ({ ...flat.pop(), id: `row-${rowIndex}-col-${colIndex}`, uid: crypto.randomUUID() })));
  spawnParticles("confetti", board.value[2]?.[4]?.id || board.value[0]?.[0]?.id, 30);
}

function preserveTile(tile) {
  premium.snapshot(board.value);
  if (!spendActivePowerup()) return;
  board.value = board.value.map((row, rowIndex) => row.map((currentTile, colIndex) => {
    if (currentTile.id === tile.id) return { ...currentTile, uid: crypto.randomUUID(), justUpgraded: true };
    return generateTile(rowIndex, colIndex);
  }));
  spawnParticles("confetti", tile.id, 34);
}

function applyUndo() {
  if (!premium.canAfford("undo") || !premium.save.moveHistory.length) {
    playInvalid();
    return;
  }
  if (!premium.spendForPowerup("undo")) return;
  const last = premium.save.moveHistory.shift();
  board.value = last.board;
  premium.save.score = last.score;
  audioManager.play("whoosh");
  haptic("merge");
}

function collectMilestone() {
  const reward = premium.collectMilestoneReward();
  if (!reward) return;
  audioManager.play("rewardCollected");
  haptic("celebration");
  const id = board.value.flat().find((tile) => tile.value >= premium.save.stats.highestTile)?.id || board.value[0]?.[0]?.id;
  spawnParticles("diamond", id, 24);
  nextTick(() => spawnParticles("diamond", id, 12));
}

function claimDaily() {
  const reward = premium.claimDailyReward();
  if (!reward) return;
  audioManager.play("rewardCollected");
  haptic("celebration");
  spawnParticles("diamond", board.value[0]?.[0]?.id, 20);
}
</script>

<style scoped>
.premium-connect-page {
  min-height: 100vh;
  background:
    radial-gradient(circle at 20% 10%, rgba(255, 221, 87, 0.22), transparent 26%),
    radial-gradient(circle at 90% 18%, rgba(102, 229, 255, 0.18), transparent 28%),
    linear-gradient(160deg, #17072f 0%, #30105f 48%, #10051f 100%);
  color: white;
  overflow: hidden;
  touch-action: none;
}
.game-shell {
  width: min(100vw, 430px);
  height: 100vh;
  margin: 0 auto;
  padding: max(10px, env(safe-area-inset-top)) 12px max(8px, env(safe-area-inset-bottom));
  display: grid;
  grid-template-rows: auto auto auto auto 1fr auto;
  gap: 8px;
}
.premium-hud,
.status-strip,
.powerup-bar {
  display: grid;
  align-items: center;
  gap: 8px;
}
.premium-hud { grid-template-columns: 38px 1fr 1fr 38px; }
.hud-button,
.score-pill,
.objective-card,
.status-card,
.powerup-button,
.premium-modal {
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: linear-gradient(145deg, rgba(255,255,255,0.2), rgba(255,255,255,0.07));
  box-shadow: 0 14px 34px rgba(0,0,0,0.24), inset 0 1px 0 rgba(255,255,255,0.24);
  backdrop-filter: blur(18px);
}
.hud-button { color: white; }
.score-pill {
  height: 42px;
  border-radius: 16px;
  padding: 6px 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
}
.score-pill strong { font-size: 16px; overflow: hidden; text-overflow: ellipsis; }
.pill-label,
.eyebrow,
.status-card span { display: block; font-size: 10px; letter-spacing: .12em; text-transform: uppercase; color: rgba(255,255,255,.62); }
.diamond-pill { color: #95f3ff; }
.objective-card {
  border-radius: 22px;
  padding: 12px;
  position: relative;
  overflow: hidden;
  transition: transform .45s cubic-bezier(.34,1.56,.64,1), box-shadow .45s ease;
}
.objective-card::after {
  content: "";
  position: absolute;
  inset: -60% auto auto -30%;
  width: 60%;
  height: 220%;
  transform: rotate(25deg);
  background: linear-gradient(90deg, transparent, rgba(255,255,255,.18), transparent);
  animation: highlightSweep 4s ease-in-out infinite;
}
.objective-card-pulse { transform: scale(1.03); box-shadow: 0 0 40px rgba(255, 225, 116, .45); }
.objective-card h2 { margin: 2px 0; font-size: 29px; line-height: 1; }
.reward-chip { position: absolute; right: 12px; top: 14px; border-radius: 999px; padding: 7px 10px; background: rgba(114, 255, 221, .16); color: #9ffff0; font-weight: 800; }
.objective-progress-line { display: flex; justify-content: space-between; margin-top: 7px; font-size: 12px; color: rgba(255,255,255,.76); }
.progress-track { height: 10px; margin-top: 6px; border-radius: 999px; overflow: hidden; background: rgba(0,0,0,.26); }
.progress-fill { height: 100%; border-radius: inherit; background: linear-gradient(90deg, #ffd166, #55fbd4, #66d9ff); transition: width .55s cubic-bezier(.22,1,.36,1); }
.status-strip { grid-template-columns: 1fr 1.35fr 1fr; }
.powerup-context {
  min-height: 38px;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 9px;
  border-radius: 16px;
  background: rgba(255,255,255,.12);
  border: 1px solid rgba(114,255,221,.32);
  box-shadow: 0 0 22px rgba(114,255,221,.14);
  overflow-x: auto;
}
.powerup-context strong { white-space: nowrap; color: #72ffdd; }
.powerup-context span { white-space: nowrap; color: rgba(255,255,255,.72); font-size: 12px; }
.powerup-context button {
  border: 0;
  border-radius: 999px;
  padding: 5px 10px;
  color: white;
  background: rgba(255,255,255,.14);
  font-weight: 900;
}
.powerup-context button.selected { color: #220936; background: linear-gradient(90deg, #fff176, #72ffdd); }
.status-card { min-height: 48px; border-radius: 16px; padding: 7px 9px; text-align: center; }
.status-card strong { display: block; font-size: 15px; }
.status-card small { color: #a3f7ff; }
.game-board {
  position: relative;
  display: grid;
  gap: 8px;
  min-height: 0;
  padding: 10px;
  border-radius: 28px;
  background: linear-gradient(145deg, rgba(13, 7, 31, .64), rgba(255,255,255,.09));
  box-shadow: inset 0 0 30px rgba(0,0,0,.22), 0 18px 44px rgba(0,0,0,.3);
  touch-action: none;
  overscroll-behavior: none;
  user-select: none;
  overflow: hidden;
}
.tile-column,
.tile-stack { min-height: 0; display: flex; flex-direction: column; justify-content: flex-end; gap: 7px; }
.tile {
  flex: 1 1 0;
  min-height: 0;
  width: 100%;
  border: 2px solid rgba(255,255,255,.12);
  border-radius: 15px;
  color: #fff;
  cursor: pointer;
  font-size: clamp(13px, 4vw, 23px);
  font-weight: 1000;
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
  overflow: visible;
  background:
    radial-gradient(circle at 30% 18%, rgba(255,255,255,.45), transparent 30%),
    linear-gradient(145deg, hsl(var(--tile-hue), 74%, 62%), hsl(calc(var(--tile-hue) + 34), 80%, 36%));
  box-shadow:
    0 10px 16px rgba(0,0,0,.28),
    0 0 calc(var(--tile-glow) * 28px) hsla(var(--tile-hue), 95%, 70%, var(--tile-glow));
  transform: translate3d(0,0,0);
  transition: border-color .12s ease, box-shadow .18s ease, filter .18s ease;
  will-change: transform, opacity;
}
.tile-value { position: relative; z-index: 2; text-shadow: 0 2px 8px rgba(0,0,0,.24); pointer-events: none; }
.tile-shine { position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(120deg, rgba(255,255,255,.28), transparent 42%); pointer-events: none; }
.tile.active,
.tile-target { border-color: #fff; filter: brightness(1.18); box-shadow: 0 0 0 3px rgba(255,255,255,.25), 0 0 26px rgba(255,255,255,.78); }
.rarity-rare { border-color: rgba(117, 247, 255, .42); }
.rarity-epic { border-color: rgba(210, 150, 255, .7); animation: epicPulse 2.2s ease-in-out infinite; }
.rarity-legendary { border-color: rgba(255, 226, 112, .94); animation: legendaryPulse 1.6s ease-in-out infinite; }
.legendary-aura { position: absolute; inset: -9px; border-radius: 20px; border: 1px solid rgba(255, 231, 117, .55); filter: blur(1px); animation: auraSpin 4s linear infinite; pointer-events: none; }
.line { position: absolute; z-index: 5; border-radius: 999px; background: linear-gradient(90deg, rgba(255,255,255,.2), #fff, rgba(255,255,255,.2)); box-shadow: 0 0 12px #fff; pointer-events: none; }
.powerup-bar { grid-template-columns: repeat(5, 1fr); }
.powerup-button { min-height: 48px; border-radius: 16px; color: white; }
.powerup-button.selected { color: #72ffdd; box-shadow: 0 0 24px rgba(114,255,221,.4); }
.floating-layer,
.combo-layer,
.particle-layer { position: fixed; inset: 0; pointer-events: none; z-index: 50; }
.floating-score { position: fixed; transform: translate(-50%, -50%); color: #fff3a3; font-size: 28px; font-weight: 1000; text-shadow: 0 4px 14px rgba(0,0,0,.4), 0 0 18px rgba(255,219,89,.9); }
.combo-badge { position: fixed; left: 50%; top: 26%; transform: translate(-50%, -50%); padding: 8px 16px; border-radius: 999px; font-size: 22px; font-weight: 1000; color: #18072f; background: linear-gradient(90deg, #fff176, #72ffdd); box-shadow: 0 16px 34px rgba(0,0,0,.3); }
.particle { position: fixed; width: 8px; height: 8px; border-radius: 999px; background: #fff176; box-shadow: 0 0 14px currentColor; animation: particleFly .82s cubic-bezier(.16,1,.3,1) forwards; animation-delay: var(--delay); }
.particle.merge { color: #fff; background: #fff; }
.particle.diamond { color: #80f7ff; background: #80f7ff; clip-path: polygon(50% 0, 100% 45%, 50% 100%, 0 45%); }
.particle.reward,
.particle.confetti { color: #ff9ff3; background: currentColor; border-radius: 2px; }
.screen-flash { position: absolute; inset: 0; opacity: 0; background: radial-gradient(circle, rgba(255,255,255,.32), transparent 62%); transition: opacity .16s ease; z-index: 2; pointer-events: none; }
.screen-flash.active { opacity: 1; }
.premium-modal { width: min(92vw, 390px); border-radius: 28px; color: white; background: linear-gradient(155deg, rgba(64,26,116,.94), rgba(18,8,38,.96)); }
.milestone-modal { overflow: hidden; }
.modal-burst { font-size: 46px; color: #fff176; animation: legendaryPulse 1.1s ease-in-out infinite; }
.milestone-value { margin: 8px auto 14px; font-size: 48px; font-weight: 1000; color: #fff176; text-shadow: 0 0 30px rgba(255,241,118,.7); }
.reward-row { display: flex; justify-content: space-between; margin: 8px 0; padding: 10px 12px; border-radius: 14px; background: rgba(255,255,255,.08); }
.collect-button { width: 100%; margin-top: 14px; border-radius: 18px; min-height: 48px; font-weight: 900; color: #210936; background: linear-gradient(90deg, #fff176, #72ffdd); }
.shop-list { display: grid; gap: 9px; }
.shop-item { display: grid; grid-template-columns: 34px 1fr auto; align-items: center; gap: 10px; width: 100%; color: white; border: 0; border-radius: 16px; padding: 11px; text-align: left; background: rgba(255,255,255,.08); }
.shop-item small { display: block; color: rgba(255,255,255,.64); }
.daily-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin: 14px 0; }
.daily-day { border-radius: 16px; padding: 10px; background: rgba(255,255,255,.08); }
.daily-day.today { outline: 2px solid #72ffdd; box-shadow: 0 0 20px rgba(114,255,221,.25); }
.tile-move { transition: transform .38s cubic-bezier(.22, 1, .36, 1); }
.tile-enter-active { transition: transform .36s cubic-bezier(.34, 1.56, .64, 1), opacity .26s ease; }
.tile-leave-active { position: absolute; transition: transform .2s ease, opacity .2s ease; }
.tile-enter-from { opacity: 0; transform: translate3d(0,-26px,0) scale(.55); }
.tile-leave-to { opacity: 0; transform: scale(.15); }
.tile-upgraded { animation: tileUpgrade .46s cubic-bezier(.34, 1.56, .64, 1); z-index: 20; }
.tile-new { animation: tileNew .32s cubic-bezier(.34, 1.56, .64, 1); }
.float-score-leave-active { transition: transform .9s cubic-bezier(.16,1,.3,1), opacity .9s ease; }
.float-score-leave-to { transform: translate(-50%, -150%) scale(.68); opacity: 0; }
.combo-pop-leave-active { transition: transform .9s cubic-bezier(.16,1,.3,1), opacity .9s ease; }
.combo-pop-leave-to { transform: translate(-50%, -120%) scale(.75); opacity: 0; }
@keyframes tileUpgrade { 0% { transform: scale(1); } 34% { transform: scale(1.15); filter: brightness(1.45); } 58% { transform: scale(.96); } 100% { transform: scale(1); } }
@keyframes tileNew { 0% { opacity: 0; transform: translate3d(0,-28px,0) scale(.3); } 72% { opacity: 1; transform: translate3d(0,0,0) scale(1.08); } 100% { transform: scale(1); } }
@keyframes particleFly { from { transform: translate3d(0,0,0) scale(1); opacity: 1; } to { transform: translate3d(var(--tx), var(--ty), 0) scale(.2); opacity: 0; } }
@keyframes epicPulse { 0%,100% { filter: brightness(1); } 50% { filter: brightness(1.18); } }
@keyframes legendaryPulse { 0%,100% { transform: scale(1); filter: brightness(1); } 50% { transform: scale(1.035); filter: brightness(1.28); } }
@keyframes auraSpin { from { transform: rotate(0); } to { transform: rotate(360deg); } }
@keyframes highlightSweep { 0%, 55% { transform: translateX(-80%) rotate(25deg); } 100% { transform: translateX(260%) rotate(25deg); } }
@media (max-height: 720px) {
  .game-shell { gap: 6px; padding-top: 8px; }
  .objective-card { padding: 9px 11px; }
  .objective-card h2 { font-size: 24px; }
  .status-card { min-height: 40px; padding: 5px; }
  .powerup-button { min-height: 42px; }
  .tile-column, .tile-stack { gap: 5px; }
}
</style>
