const SOUND_PACKS = {
  default: {
    selection: [{ type: "triangle", start: 520, end: 720, duration: 0.06, volume: 0.035 }],
    softClick: [{ type: "sine", start: 360, end: 460, duration: 0.05, volume: 0.025 }],
    connection: [{ type: "triangle", start: 420, end: 820, duration: 0.08, volume: 0.032 }],
    dragConnect: [{ type: "triangle", start: 480, end: 780, duration: 0.05, volume: 0.025 }],
    merge: [
      { type: "sine", start: 180, end: 520, duration: 0.16, volume: 0.06 },
      { type: "triangle", start: 760, end: 1180, duration: 0.1, volume: 0.025, delay: 35 },
    ],
    combo: [
      { type: "triangle", start: 620, end: 1240, duration: 0.12, volume: 0.05 },
      { type: "sine", start: 980, end: 1600, duration: 0.09, volume: 0.03, delay: 60 },
    ],
    newRecord: [
      { type: "sawtooth", start: 260, end: 980, duration: 0.32, volume: 0.045 },
      { type: "triangle", start: 880, end: 1760, duration: 0.22, volume: 0.035, delay: 120 },
    ],
    goalReached: [
      { type: "sine", start: 440, end: 880, duration: 0.18, volume: 0.055 },
      { type: "triangle", start: 660, end: 1320, duration: 0.18, volume: 0.045, delay: 100 },
      { type: "sine", start: 880, end: 1760, duration: 0.22, volume: 0.035, delay: 210 },
    ],
    rewardCollected: [
      { type: "triangle", start: 900, end: 1500, duration: 0.09, volume: 0.04 },
      { type: "sine", start: 1200, end: 1900, duration: 0.11, volume: 0.035, delay: 55 },
    ],
    modalOpen: [{ type: "triangle", start: 220, end: 700, duration: 0.16, volume: 0.025 }],
    modalClose: [{ type: "sine", start: 500, end: 280, duration: 0.07, volume: 0.025 }],
    invalid: [{ type: "square", start: 220, end: 110, duration: 0.08, volume: 0.016 }],
    whoosh: [{ type: "triangle", start: 180, end: 820, duration: 0.09, volume: 0.018 }],
  },
};

class PremiumAudioManager {
  constructor() {
    this.context = null;
    this.masterGain = null;
    this.volume = Number(localStorage.getItem("2048-connect-volume") ?? 0.75);
    this.muted = localStorage.getItem("2048-connect-muted") === "true";
    this.soundPack = "default";
    this.preloaded = new Set();
  }

  ensureContext() {
    if (typeof window === "undefined") return null;
    if (!this.context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      this.context = new AudioContextClass();
      this.masterGain = this.context.createGain();
      this.masterGain.connect(this.context.destination);
      this.applyVolume();
    }
    if (this.context.state === "suspended") this.context.resume();
    return this.context;
  }

  preload(pack = "default") {
    this.soundPack = SOUND_PACKS[pack] ? pack : "default";
    Object.keys(SOUND_PACKS[this.soundPack]).forEach((key) => this.preloaded.add(key));
  }

  applyVolume() {
    if (this.masterGain) {
      this.masterGain.gain.setValueAtTime(this.muted ? 0.0001 : this.volume, this.context.currentTime);
    }
  }

  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, Number(value)));
    localStorage.setItem("2048-connect-volume", String(this.volume));
    this.applyVolume();
  }

  setMuted(value) {
    this.muted = Boolean(value);
    localStorage.setItem("2048-connect-muted", String(this.muted));
    this.applyVolume();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  play(name, options = {}) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const pack = SOUND_PACKS[this.soundPack] || SOUND_PACKS.default;
    const recipe = pack[name] || pack.softClick;
    const pitch = options.pitch ?? 1;
    const gainBoost = options.gain ?? 1;

    recipe.forEach((note) => {
      window.setTimeout(() => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = note.type;
        osc.frequency.setValueAtTime(Math.max(20, note.start * pitch), ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, note.end * pitch), ctx.currentTime + note.duration);
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(note.volume * gainBoost, ctx.currentTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + note.duration);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        osc.stop(ctx.currentTime + note.duration + 0.02);
      }, note.delay || 0);
    });
  }
}

export const audioManager = new PremiumAudioManager();

export function unlockAudio() {
  audioManager.ensureContext();
  audioManager.preload();
}

export function playTap(chainSize = 1) {
  audioManager.play("selection", { pitch: 1 + chainSize * 0.025 });
}

export function playMerge(value = 2) {
  audioManager.play("merge", { pitch: Math.min(3, Math.max(0.75, value / 64)) });
}

export function playCombo(chainSize = 1) {
  audioManager.play("combo", { pitch: 1 + chainSize * 0.06 });
}

export function playInvalid() {
  audioManager.play("invalid");
}

export function playWhoosh() {
  audioManager.play("whoosh");
}

export function playSuccess() {
  audioManager.play("goalReached");
}
