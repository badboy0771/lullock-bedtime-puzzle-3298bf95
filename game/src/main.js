// Lullock — The Slow Tide. Boot and the one loop: input is read every frame, the night
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The night moves between four screens — begin, play,
// breathe, sleep — and never hurries between any of them.
//
// ?seed=N fixes the star field. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { createNightSound } from './audio.js';
import { createSession, stepSession } from './puzzle.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
const STEP = 1 / 60;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const sound = createNightSound();

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, seed);
  let painted = 0;
  function paint() {
    // A fixed hour for each scene, so the stars' slow breathing is the same every run.
    const time = name === 'play' ? 12 : name === 'end' ? 40 : 2;
    renderer.draw(scene, time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.buttons);
  let session = createSession(seed, onSettle, onDim);
  let accumulator = 0;
  let last = performance.now();
  let elapsed = 0;

  function onSettle(settled) {
    sound.chime();
    announce(
      settled === 1
        ? 'One tide settles. The light lowers.'
        : settled === 2
          ? 'Two tides settle. The sound softens.'
          : 'Three tides settle. The night is ready. Breathe.',
    );
  }

  function onDim(settled, volumeSteps) {
    sound.setDim(settled, volumeSteps);
  }

  function beginNight() {
    sound.ensure();
    sound.setDim(0, [0.5, 0.36, 0.24, 0.14]);
    session.screen = 'play';
    announce('Playing. Turn the wheel slowly. Three crescents to settle.');
  }

  function beginAgain() {
    session = createSession(seed, onSettle, onDim);
    session.screen = 'play';
    sound.ensure();
    sound.setDim(0, [0.5, 0.36, 0.24, 0.14]);
    announce('Playing again. Turn the wheel slowly.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (!(actions & ACTION_CONFIRM)) return;
    if (session.screen === 'begin') beginNight();
    else if (session.screen === 'sleep') beginAgain();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const delta = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    elapsed += delta;
    // The first gesture wakes the sound: browsers ask for one before any audio.
    handleActions();
    session.turnAsk = input.turn();
    accumulator += delta;
    while (accumulator >= STEP) {
      const before = session.screen;
      stepSession(session, STEP);
      accumulator -= STEP;
      if (session.screen === 'breathe' && before !== 'breathe') {
        announce('Breathe in… and out. Three slow breaths.');
      } else if (session.screen === 'sleep' && before !== 'sleep') {
        announce('Sleep well. Lullock will keep the light low.');
      }
    }
    renderer.draw(session, elapsed);
  }

  announce('Lullock. Press Space or click to begin the night.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
