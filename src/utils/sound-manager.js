const AudioContextClass =
  window.AudioContext || window.webkitAudioContext;

const audioCtx = new AudioContextClass();

const LOCAL_MODE = false;

const LOCAL_SOUNDS = {
  tap: "/sounds/tap.mp3",
  merge: "/sounds/merge.mp3",
  combo: "/sounds/combo.mp3",
  invalid: "/sounds/invalid.mp3",
  success: "/sounds/success.mp3",
  whoosh: "/sounds/whoosh.mp3",
};

function playLocalSound(name, volume = 0.3) {
  const src = LOCAL_SOUNDS[name];

  if (!src) return;

  const audio = new Audio(src);

  audio.volume = volume;

  audio.play().catch(() => {});
}

function createOscillator({
  type = "sine",
  frequency = 440,
  duration = 0.1,
  volume = 0.03,
  startFrequency = null,
  endFrequency = null,
}) {
  const osc = audioCtx.createOscillator();

  const gain = audioCtx.createGain();

  osc.type = type;

  osc.frequency.setValueAtTime(
    startFrequency || frequency,
    audioCtx.currentTime,
  );

  if (endFrequency) {
    osc.frequency.exponentialRampToValueAtTime(
      endFrequency,
      audioCtx.currentTime + duration,
    );
  }

  gain.gain.setValueAtTime(
    0.0001,
    audioCtx.currentTime,
  );

  gain.gain.exponentialRampToValueAtTime(
    volume,
    audioCtx.currentTime + 0.01,
  );

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    audioCtx.currentTime + duration,
  );

  osc.connect(gain);

  gain.connect(audioCtx.destination);

  osc.start();

  osc.stop(audioCtx.currentTime + duration);
}

export function unlockAudio() {
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

export function playTap(chainSize = 1) {
  if (LOCAL_MODE) {
    playLocalSound("tap", 0.15);
    return;
  }

  createOscillator({
    type: "triangle",
    duration: 0.07,
    volume: 0.02,
    startFrequency: 500 + chainSize * 20,
    endFrequency: 700 + chainSize * 20,
  });
}

export function playMerge(value = 2) {
  if (LOCAL_MODE) {
    playLocalSound("merge", 0.35);
    return;
  }

  const multiplier = Math.min(value / 32, 8);

  createOscillator({
    type: "sine",
    duration: 0.18,
    volume: 0.05,
    startFrequency: 180 * multiplier,
    endFrequency: 420 * multiplier,
  });

  setTimeout(() => {
    createOscillator({
      type: "triangle",
      duration: 0.12,
      volume: 0.02,
      startFrequency: 600 * multiplier,
      endFrequency: 900 * multiplier,
    });
  }, 40);
}

export function playCombo(chainSize = 1) {
  if (LOCAL_MODE) {
    playLocalSound("combo", 0.4);
    return;
  }

  createOscillator({
    type: "triangle",
    duration: 0.12,
    volume: 0.04,
    startFrequency: 500 + chainSize * 30,
    endFrequency: 1200 + chainSize * 30,
  });

  setTimeout(() => {
    createOscillator({
      type: "sine",
      duration: 0.08,
      volume: 0.025,
      startFrequency: 1000,
      endFrequency: 1500,
    });
  }, 60);
}

export function playInvalid() {
  if (LOCAL_MODE) {
    playLocalSound("invalid", 0.2);
    return;
  }

  createOscillator({
    type: "square",
    duration: 0.08,
    volume: 0.015,
    startFrequency: 220,
    endFrequency: 120,
  });
}

export function playWhoosh() {
  if (LOCAL_MODE) {
    playLocalSound("whoosh", 0.15);
    return;
  }

  createOscillator({
    type: "triangle",
    duration: 0.09,
    volume: 0.01,
    startFrequency: 200,
    endFrequency: 900,
  });
}

export function playSuccess() {
  if (LOCAL_MODE) {
    playLocalSound("success", 0.5);
    return;
  }

  createOscillator({
    type: "sine",
    duration: 0.2,
    volume: 0.05,
    startFrequency: 400,
    endFrequency: 900,
  });

  setTimeout(() => {
    createOscillator({
      type: "triangle",
      duration: 0.15,
      volume: 0.03,
      startFrequency: 800,
      endFrequency: 1400,
    });
  }, 100);
}