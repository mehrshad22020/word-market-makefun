// main.js — boot: build the state, wire input, run the clock, draw.
// A ?shot=start|play|end URL freezes a staged scene for screenshots;
// anything else is a live game. No network, no storage beyond the best run.
import { advanceClock, advanceMarket, newRun } from './game.js';
import { wireInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

let state = newRun();
let audio = null;

/** Tiny WebAudio blips, made on first use: no sound files to ship. */
function blip(kind) {
  if (state.muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { sell: [660, 880], buy: [520], pick: [440], bad: [160], start: [523, 659, 784] };
    const seq = notes[kind] || [440];
    seq.forEach((freq, i) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const at = audio.currentTime + i * 0.07;
      gain.gain.setValueAtTime(0.08, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.12);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + 0.13);
    });
  } catch {
    // Sound is garnish: a browser without audio still plays the game.
  }
}

function draw() {
  render(state);
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  // Screenshot scene: stage it once, draw it, never tick the clock.
  state = stageShot(shot, Number(params.get('seed') || 7));
  document.title = `Word Market — ${shot} scene`;
  draw();
} else {
  wireInput(
    () => state,
    (next) => { state = next; },
    draw,
    blip,
  );
  draw();
  // The clock: 4 steps a second; the market itself ticks every ~1.5 seconds.
  let ticks = 0;
  setInterval(() => {
    if (state.screen !== 'play') return;
    advanceClock(state, 0.25);
    ticks += 1;
    if (ticks % 6 === 0) advanceMarket(state);
    draw();
  }, 250);
}
