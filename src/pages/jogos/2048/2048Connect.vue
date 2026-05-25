<template>
  <q-page
    class="bg-purple-10 flex justify-center"
    style="width: 100%; height: 100vh"
  >
    <div
      class="full-width full-hright"
      style="max-width: 400px; margin: 0 auto"
    >
      <div
        class="q-pt-sm q-px-sm"
        style="
          display: grid;
          height: 50px;
          align-items: center;
          justify-content: space-between;
          grid-template-columns: 40px 1fr 1fr 20px;
          width: 90%;
          padding: 0 10px;
        "
      >
        <q-btn
          icon="arrow_back"
          dense
          size="md"
          color="purple-2"
          round
          style="width: 20px; height: 20px"
        />

        <div
          class="col-5 bg-purple-9 row q-ml-md"
          dense
          style="
            position: relative;
            justify-content: space-between;
            align-items: center;
            height: 30px;
          "
        >
          <q-icon
            name="diamond"
            color="purple-1"
            size="sm"
            style="position: absolute; left: -10px"
          />

          <div
            class="text-purple-3 q-mx-sm text-weight-bolder text-center"
            style="flex: 1"
          >
            1259852111
          </div>

          <q-btn icon="add" dense unelevated color="purple-3" size="xs" />
        </div>
        <div
          class="col-4 bg-purple-9 row q-ml-md"
          dense
          style="
            position: relative;
            justify-content: space-between;
            align-items: center;
            height: 30px;
          "
        >
          <q-icon
            name="score"
            color="purple-1"
            size="sm"
            style="position: absolute; left: -10px"
          />

          <div
            id="sum-values"
            class="text-purple-3 q-mx-sm text-weight-bolder text-center"
            style="flex: 1"
          >
            {{ totalSum.value }}
          </div>

          <q-btn
            icon="change_circle"
            dense
            unelevated
            color="purple-3"
            size="xs"
          />
        </div>
        <q-btn
          icon="autorenew"
          color="purple-8"
          round
          dense
          class="q-ml-md"
          style="width: 20px; height: 20px"
        />
      </div>
      <div
        class="flex justify-center items-center"
        style="height: 40px; width: 90%; margin: 0 auto"
      >
        <div
          class="flex full-width justify-center q-mt-sm"
          style="gap: 10px; width: 50%"
        >
          <div
            class="flex justify-center items-center text-center text-orange-8 bg-white"
            style="
              height: 30px;
              width: 70px;
              border-radius: 5px;
              font-size: 14px;
              line-height: 0;
              padding: 0;
              font-weight: 900;
              font-size: 25px;
              box-shadow: 0 4px 4px rgba(0, 0, 0, 0.25);
              position: relative;
            "
          >
            <div
              class="absolute"
              style="
                top: -1px;
                left: -20px;
                background-color: #f57c00;
                border-radius: 100%;
              "
            >
              <q-icon
                name="keyboard_double_arrow_right"
                size="md"
                color="white"
              />
            </div>
            {{ POSSIBLE_NUMBERS[0].abv }}
          </div>
          <div class="flex" style="position: relative; flex: 1">
            <div
              style="
                width: 100%;
                height: 10px;
                position: absolute;
                top: 50%;
                transform: translateY(-50%);
                border-radius: 5px;
              "
              class="bg-accent"
            ></div>
            <div
              :style="`
                width: ${winRate}%;
                height: 10px;
                position: absolute;
                top: 50%;
                transform: translateY(-50%);
                border-radius: 5px;
              `"
              class="bg-secondary"
            ></div>
            <div
              class="flex justify-center items-center text-center text-primary absolute"
              :class="`${currentWinNumber?.color}`"
              :style="`
                height: 40px;
                width: 40px;
                border-radius: 100%;
                font-size: 14px;
                line-height: 0;
                padding: 0;
                font-weight: 900;
                font-size: 15px;
                box-shadow: 0 0 4px 5px rgba(255, 255, 255, 0.25);
                top: 50%;
                left:${winRate}% ;
                transform: translateY(-50%);
              `"
            >
              {{ currentWinNumber?.value }}
            </div>
          </div>
          <div
            class="flex justify-center items-center text-center text-green-8 bg-white"
            style="
              height: 30px;
              width: 70px;
              border-radius: 5px;
              font-size: 14px;
              line-height: 0;
              padding: 0;
              font-weight: 900;
              font-size: 25px;
              box-shadow: 0 4px 4px rgba(0, 0, 0, 0.25);
              position: relative;
            "
          >
            <div
              class="absolute"
              style="
                top: -1px;
                right: -20px;
                background-color: #388e3c;
                border-radius: 100%;
              "
            >
              <q-icon
                name="keyboard_double_arrow_left"
                size="md"
                color="white"
              />
            </div>
            {{ POSSIBLE_NUMBERS[POSSIBLE_NUMBERS.length - 1].abv }}
          </div>
        </div>
      </div>
      <div
        :style="`
          height: calc(100vh - 140px);
          display: grid;
          grid-template-columns: repeat(${QTD_COL}, 1fr);
          gap:10px
        `"
        @pointerdown="startTouch"
        @pointermove="moveTouch"
        @pointerup="endTouch"
        class="full-width justify-center q-py-md q-px-md game-board"
      >
        <div
          v-if="showScore"
          style="
            position: absolute;
            z-index: 9999;
            font-size: 30px;
            font-weight: 900;
            transition:
              transform 0.2s ease,
              opacity 0.2s ease,
              background-color 0.2s ease,
              border-color 0.2s ease;
          "
          :style="positionScore"
          class="text-white"
        >
          +{{ total && total.value }}
        </div>

        <div
          v-for="(row, rowIndex) in board"
          :key="rowIndex"
          class="column items-center full-width justify-end"
        >
          <TransitionGroup
            name="tile"
            tag="div"
            class="column items-center full-width justify-end"
          >
            <div
              v-for="col in row.filter(Boolean)"
              :key="col.uid"
              :id="col.id"
              class="flex justify-center tile text-pink-9 text-weight-bolder"
              :class="[
                col.color,
                {
                  'tile-upgraded': col.justUpgraded,
                  'tile-new': col.isNew,
                },
              ]"
              :style="{
                borderStyle: 'solid',
                borderWidth: '5px',
                borderColor: active(col) ? 'white' : 'transparent',
                boxShadow: active(col)
                  ? '0 0 10px rgba(255, 255, 255, 0.7), 0 0 20px rgba(255, 255, 255, 0.5), 0 0 30px rgba(255, 255, 255, 0.3)'
                  : '',
                margin: '6px 0',
                transition: '.5s ease-in',
              }"
            >
              {{ col.value }}
              <div
                class="line bg-white"
                v-if="col.merged"
                :style="col.mergeStyle"
              ></div>
            </div>
          </TransitionGroup>
        </div>
      </div>
      <div
        class="flex full-width q-pb-lg q-px-sm"
        style="
          height: 50px;
          align-items: center;
          justify-content: space-between;
          gap: 5px;
        "
      >
        <q-btn
          color="purple-7"
          icon="volunteer_activism"
          label="Contibuir"
          size="md"
        />
        <div class="flex items-center justify-center" style="gap: 10px">
          <q-btn icon="cleaning_services" color="cyan-8" />
          <q-btn icon="gavel" color="brown-8" />
          <q-btn icon="swap_horiz" color="green-8" />
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { computed, ref } from "vue";
import {
  INITIALS_VALUES,
  POSSIBLE_NUMBERS,
  QTD_ROW,
  QTD_COL,
  removeReference,
  generateTile,
} from "./game-util";
import { useStorage } from "@vueuse/core";
import {
  unlockAudio,
  playTap,
  playMerge,
  playCombo,
  playInvalid,
  playWhoosh,
  playSuccess,
} from "src/utils/sound-manager";

const board = useStorage("board", INITIALS_VALUES);
let isMove = false;
const tileMoved = ref(null);
const positionScore = ref({});
const current = ref(null);
const old = ref(null);
const selectedes = ref([]);
const selectedesToSum = ref([]);
const total = useStorage("total", 0);
const showScore = ref(false);
const buffer = ref(0.01);

const currentWin = computed(() => {
  const flatBoard = board.value.flat();
  return Math.max(...flatBoard.map((n) => n.value));
});
const nextWin = computed(
  () => POSSIBLE_NUMBERS.find((n) => n.value > currentWin.value)?.value,
);

const currentWinNumber = computed(() =>
  POSSIBLE_NUMBERS.find((n) => n.value == currentWin.value),
);

const winRate = computed(() => {
  const positionMaxWin = POSSIBLE_NUMBERS.findIndex(
    (pn) => pn.value === currentWin.value,
  );
  const positionPossibleMax = POSSIBLE_NUMBERS.length - 1;

  const rate = positionMaxWin / positionPossibleMax;
  return parseFloat(rate.toFixed(2)) * 100;
});

const totalSum = ref({ value: 0 });
function startTouch(e) {
  unlockAudio();
  isMove = true;
  const element = document.elementFromPoint(e.clientX, e.clientY);

  if (!element?.classList.contains("tile")) return;

  const { tile } = getTile(element.id);
  selectedesToSum.value.push(removeReference(tile));
  old.value = removeReference(tile);
}
function getTileOldTile() {
  const lastTile = selectedesToSum.value[selectedesToSum.value.length - 2];
  if (lastTile) {
    return getTile(lastTile.id);
  }
  return { row: null, col: null, tile: null };
}
function getTile(id) {
  let row = null;
  let col = null;
  let tile = null;
  board.value.filter((line, r) => {
    let index = line.findIndex((c) => c && c.id === id);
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

  for (const item of positions) {
    const tile = board.value[row + item.r]?.[col + item.c];

    if (tile) {
      neigh[tile.id] = {
        tile,
        position: item.position,
      };
    }
  }

  return neigh;
}

function getNextNumber(val) {
  return POSSIBLE_NUMBERS.find((pn) => pn.value > val);
}

function checkIsValidSelected(tile) {
  if (!tile) return false;

  // primeiro tile sempre válido
  if (selectedesToSum.value.length === 0) {
    return true;
  }

  // valor BASE da chain
  const baseValue = selectedesToSum.value[0].value;

  // precisa ser igual ao primeiro
  const sameValue = tile.value === baseValue;

  if (!sameValue) {
    return false;
  }

  // último selecionado
  const last = selectedesToSum.value[selectedesToSum.value.length - 1];

  // evita repetir o mesmo
  if (last.id === tile.id) {
    return null;
  }

  const { row, col } = getTile(last.id);

  const neighbors = getNeighbors(row, col);

  // precisa ser vizinho
  return !!neighbors[tile.id];
}

function addOrRemove(isValid, tile) {
  if (!tile) return;
  const index = selectedesToSum.value.findIndex((s) => s.id === tile.id);

  // não existe -> adiciona
  if (index === -1 && isValid) {
    playTap(selectedesToSum.value.length);
    selectedesToSum.value.push(tile);
    changeLinesMerge();
    return;
  }

  const lastIndex = selectedesToSum.value.length - 1;

  const penultimateIndex = selectedesToSum.value.length - 2;

  // só remove se for o penúltimO

  if (index === penultimateIndex) {
    selectedesToSum.value.splice(lastIndex, 1);

    removeMerge(tile);

    return;
  }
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

  if (selectedesToSum.value.length > 1 && curTile && old && old.tile) {
    const { row, col, tile } = old;
    let neighbors = getNeighbors(row, col);
    const currentTile = neighbors[curTile.id];
    tile["merged"] = true;
    if (currentTile && currentTile.position === "bottom") {
      tile["mergeStyle"] = {
        width: "5px",
        height: "10px",
        left: "calc(50% - 2.5px)",
        bottom: "-15px",
      };
    }
    if (currentTile && currentTile.position === "top") {
      tile["mergeStyle"] = {
        width: "5px",
        height: "10px",
        left: "calc(50% - 2.5px)",
        top: "-15px",
      };
    }
    if (currentTile && currentTile.position === "left") {
      tile["mergeStyle"] = {
        width: "10px",
        height: "5px",
        left: "-15px",
        top: "calc(50% - 2.5px)",
      };
    }
    if (currentTile && currentTile.position === "right") {
      tile["mergeStyle"] = {
        width: "10px",
        height: "5px",
        right: "-15px",
        top: "calc(50% - 2.5px)",
      };
    }
    if (currentTile && currentTile.position === "right-top") {
      tile["mergeStyle"] = {
        width: "20px",
        height: "5px",
        right: "-20px",
        top: "-12px",
        transform: "rotate(-45deg)",
      };
    }
    if (currentTile && currentTile.position === "left-top") {
      tile["mergeStyle"] = {
        width: "20px",
        height: "5px",
        left: "-20px",
        top: "-12px",
        transform: "rotate(45deg)",
      };
    }
    if (currentTile && currentTile.position === "left-bottom") {
      tile["mergeStyle"] = {
        width: "20px",
        height: "5px",
        left: "-20px",
        bottom: "-12px",
        transform: "rotate(-45deg)",
      };
    }
    if (currentTile && currentTile.position === "right-bottom") {
      tile["mergeStyle"] = {
        width: "20px",
        height: "5px",
        right: "-20px",
        bottom: "-12px",
        transform: "rotate(45deg)",
      };
    }
  }
}

function sumValues() {
  const total = selectedesToSum.value.reduce(
    (acc, item) => acc + item.value,
    0,
  );

  // tenta encontrar exato
  let result = POSSIBLE_NUMBERS.find((pn) => pn.value === total);

  // se não existir pega o anterior menor
  if (!result) {
    result = [...POSSIBLE_NUMBERS].reverse().find((pn) => pn.value <= total);
  }

  return result;
}

function moveTouch(e) {
  if (!isMove) return;

  const element = document.elementFromPoint(e.clientX, e.clientY);

  if (!element?.classList.contains("tile")) {
    return;
  }

  const { tile } = getTile(element.id);

  if (!tile) return;

  const curTile = removeReference(tile);

  const isValid = checkIsValidSelected(curTile);

  // BLOQUEIA A CHAIN
  // mesmo tile
  if (isValid === null) {
    return;
  }

  // tile inválido
  if (!isValid) {
    playInvalid();
    return;
  }

  addOrRemove(true, curTile);

  if (selectedesToSum.value.length > 1) {
    total.value = sumValues();
  }
}
function showScoreValue(e) {
  const elSumValues = document.getElementById("sum-values");
  if (elSumValues) {
    old.value = null;
    positionScore.value = {
      left: e.clientX + "px",
      top: e.clientY + "px",
    };
    showScore.value = true;

    const { x, width, y, height } = elSumValues.getBoundingClientRect();
    setTimeout(() => {
      positionScore.value.top = y + height / 2 + "px";
      positionScore.value.left = x + width / 2 + "px";
      positionScore.value["transform"] = "translate(-50%, -50%)";
      setTimeout(() => {
        showScore.value = false;
        totalSum.value.value += total.value.value;
        totalSum.value.color = total.value.color;
      }, 500);
    }, 100);
  }
}
function endTouch(e) {
  isMove = false;

  if (selectedesToSum.value.length > 1) mergeTiles();

  selectedesToSum.value.forEach((s) => {
    removeMerge(s);
  });

  if (
    selectedesToSum.value.length > 1 &&
    total.value &&
    total.value.value > 2
  ) {
    showScoreValue(e);
  }
  selectedesToSum.value = [];
  selectedes.value = [];
  current.value = null;
  // total.value.value = 0;
}
function createRandomTile(row, col) {
  const max = 5;

  const tile = POSSIBLE_NUMBERS[Math.floor(Math.random() * max)];

  return {
    id: `row-${row}-col-${col}-${Date.now()}-${Math.random()}`,
    ...removeReference(tile),
    merged: false,
    mergeStyle: null,
  };
}

function mergeTiles() {
  const lastSelectedId =
    selectedesToSum.value[selectedesToSum.value.length - 1]?.id;
  const selects = selectedesToSum.value.filter(
    (sts) => sts.id !== lastSelectedId,
  );

  board.value = board.value.map((row, rowIndex) => {
    let newrow = [...row];
    const lastTile = row.find((col) => col.id === lastSelectedId);
    if (lastTile) {
      lastTile.color = total.value.color;
      lastTile.value = total.value.value;
      lastTile.justUpgraded = true;
      playMerge(total.value.value);
      if (selectedesToSum.value.length >= 5) {
        playCombo(selectedesToSum.value.length);
      }
      if (total.value.value >= currentWin) {
        playSuccess();
      }
      navigator.vibrate?.([10, 20, 10]);
      setTimeout(() => {
        lastTile.justUpgraded = false;
      }, 350);
    }
    newrow = row.filter((col) => !selects.some((o) => o.id === col.id));
    if (newrow.length < 9) {
      let j = 9 - newrow.length;
      let index = newrow.length - 1;
      for (let i = 0; i < j; i++) {
        newrow.unshift(generateTile(rowIndex, index));
        index++;
      }
    }
    return newrow.map((tile, i) => ({
      ...tile,
      id: `row-${rowIndex}-col-${i}`,
    }));
  });
}
function active(tile) {
  if (!tile) return false;

  return selectedesToSum.value.some((s) => s.id === tile.id);
}
</script>

<style scoped>
.game-board {
  touch-action: none;
  overscroll-behavior: none;
}
.tile {
  margin: 5px 0;
  border-radius: 5px;
  box-shadow: 0 4px 4px 4px rgba(0, 0, 0, 0.25);
  cursor: pointer;
  font-size: 25px;
  display: flex;
  justify-content: center;
  align-items: center;
  opacity: 0.85;
  user-select: none;
  position: relative;
  transition: all 0.5s;
  /* height:calc((100% / 9) - 10px); */
  width: 100%;
}
.tile:hover {
  opacity: 1;
}
.line {
  position: absolute;
}
.tile-enter-active {
  transition:
    transform 0.25s ease,
    opacity 0.25s ease;
}

.tile-leave-active {
  transition:
    transform 0.2s ease,
    opacity 0.2s ease;

  position: absolute;
}

.tile-move {
  transition: transform 0.25s ease;
}

.tile-enter-from {
  opacity: 0;
  transform: scale(0.3);
}

.tile-enter-to {
  opacity: 1;
  transform: scale(1);
}

.tile-leave-from {
  opacity: 1;
  transform: scale(1);
}

.tile-leave-to {
  opacity: 0;
  transform: scale(0);
}
.tile-move {
  transition:
    transform 0.2s ease,
    opacity 0.2s ease;
}
.tile-enter-active {
  transition: all 0.2s ease;
}

.tile-enter-from {
  opacity: 0;
  transform: scale(0);
}
.tile-upgraded {
  animation: tileUpgrade 0.35s ease;
  z-index: 20;
}

@keyframes tileUpgrade {
  0% {
    transform: scale(1);
    filter: brightness(1);
  }

  25% {
    transform: scale(1.25);
    filter: brightness(1.4);
    box-shadow:
      0 0 10px rgba(255, 255, 255, 0.7),
      0 0 20px rgba(255, 255, 255, 0.5),
      0 0 30px rgba(255, 255, 255, 0.3);
  }

  50% {
    transform: scale(0.92);
    filter: brightness(1.2);
  }

  75% {
    transform: scale(1.08);
  }

  100% {
    transform: scale(1);
    filter: brightness(1);
  }
}
.tile-new {
  animation: tileNew 0.25s ease;
}

@keyframes tileNew {
  0% {
    transform: scale(0);
    opacity: 0;
  }

  70% {
    transform: scale(1.12);
  }

  100% {
    transform: scale(1);
    opacity: 1;
  }
}
</style>
