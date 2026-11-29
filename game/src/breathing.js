// The breathing cue, on its own: three slow breaths that close the night. In for four
// seconds, out for six, and the circle swells and shrinks with the breath — never a word
// about winning, because there is nothing to win.

import { BREATH_IN_SECONDS, BREATH_OUT_SECONDS, BREATHS } from './config.js';

/** A fresh breathing cue: the first breath, breathing in, just begun. */
export function createBreath() {
  return { count: 0, phase: 'in', progress: 0 };
}

/**
 * One fixed step of the cue. Returns true when the last breath has been breathed out
 * and the night may say goodnight.
 */
export function stepBreath(breath, dt) {
  const length = breath.phase === 'in' ? BREATH_IN_SECONDS : BREATH_OUT_SECONDS;
  breath.progress += dt / length;
  if (breath.progress < 1) return false;
  breath.progress = 0;
  if (breath.phase === 'in') {
    breath.phase = 'out';
    return false;
  }
  breath.phase = 'in';
  breath.count += 1;
  return breath.count >= BREATHS;
}

/** The breathing circle's size right now, 0 when empty and 1 when full of breath. */
export function breathFullness(breath) {
  if (breath.phase === 'in') {
    const eased = 1 - Math.pow(1 - breath.progress, 2);
    return 0.35 + 0.65 * eased;
  }
  const eased = breath.progress * breath.progress;
  return 1 - 0.65 * eased;
}

/** The words the breathing cue speaks right now. */
export function breathWords(breath, sleeping) {
  if (sleeping) return 'sleep well';
  if (breath.phase === 'in') return 'breathe in…';
  return 'breathe out…';
}
