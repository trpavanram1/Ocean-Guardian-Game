// Synthesised sound effects (Web Audio API) - same notes as build_sounds() in the Pygame version.
let audio = null;
let enabled = true;

export const setSoundEnabled = (v) => { enabled = v; };

function getCtx() {
  if (!audio) {
    try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (audio.state === 'suspended') audio.resume();
  return audio;
}

function sequence(freqs, noteDuration, volume, wave = 'sine') {
  if (!enabled) return;
  const ac = getCtx();
  if (!ac) return;
  let t = ac.currentTime + 0.01;
  for (const f of freqs) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = wave;
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + noteDuration * 0.1);
    gain.gain.setValueAtTime(volume, t + noteDuration * 0.55);
    gain.gain.linearRampToValueAtTime(0, t + noteDuration);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + noteDuration + 0.02);
    t += noteDuration;
  }
}

export const sfx = {
  start: () => sequence([392, 523, 659, 784], 0.11, 0.22),
  food: () => sequence([700, 1050], 0.06, 0.16),
  trash: () => sequence([260, 170], 0.11, 0.08, 'square'),
  hurt: () => sequence([140], 0.22, 0.08, 'square'),
  gameover: () => sequence([440, 370, 294, 220], 0.22, 0.22),
  highscore: () => sequence([523, 659, 784, 1046, 1318], 0.1, 0.22),
};
