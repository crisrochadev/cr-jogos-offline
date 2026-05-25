const sounds = {
  tap: new Audio('/sounds/tap.mp3'),
  merge: new Audio('/sounds/merge.mp3'),
  mergeBig: new Audio('/sounds/merge-big.mp3'),
  success: new Audio('/sounds/success.mp3'),
  invalid: new Audio('/sounds/invalid.mp3'),
  combo: new Audio('/sounds/combo.mp3'),
  whoosh: new Audio('/sounds/whoosh.mp3'),
};

Object.values(sounds).forEach((audio) => {
  audio.preload = 'auto';
});

export function playSound(name, options = {}) {
  const original = sounds[name];

  if (!original) return;

  const audio = original.cloneNode();

  audio.volume = options.volume ?? 0.5;

  if (options.playbackRate) {
    audio.playbackRate = options.playbackRate;
  }

  audio.currentTime = 0;

  audio.play().catch(() => {});
}