// Lullock's one puzzle: a slow wheel, three crescents riding it, three cradles fixed to
// the sky. The player turns the wheel — drag, or the arrow keys — and each crescent that
// drifts into its cradle settles there with a soft chime. Nothing is timed, nothing fails,
// and the wheel never turns faster than a slow drift.
//
// The cradles sit 130 and 140 degrees apart while the crescents ride 120 apart, so the
// three settle one at a time, each a small turn after the last: first the top cradle, then
// a little further, then a little further still.

import {
  CRESCENT_OFFSETS,
  DIM_STEPS,
  MAX_TURN_SPEED,
  NEST_ANGLES,
  SNAP_WINDOW,
  VOLUME_STEPS,
  WHEEL,
} from './config.js';
import { createBreath, stepBreath } from './breathing.js';

/** The small angular distance between two directions, always 0..PI. */
export function angleGap(a, b) {
  let gap = (a - b) % (2 * Math.PI);
  if (gap > Math.PI) gap -= 2 * Math.PI;
  if (gap < -Math.PI) gap += 2 * Math.PI;
  return Math.abs(gap);
}

/** The lines the night murmurs as each tide settles. */
const SETTLE_LINES = [
  'one tide settles… the light lowers',
  'two tides settle… the sound softens',
  'three tides settle… the night is ready',
];

/**
 * A fresh night: the wheel at rest, the crescents un-settled, the first cradle awake.
 * `onSettle` hears each settling (for the chime); `onDim` hears the dim step (for sound).
 */
export function createSession(seed, onSettle, onDim) {
  const random = (() => {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  })();

  // The stars, fixed for this seed: where they sit and how brightly they breathe.
  const stars = [];
  for (let index = 0; index < 140; index += 1) {
    stars.push({
      x: random() * 1280,
      y: random() * 560,
      radius: 0.6 + random() * 1.4,
      phase: random() * Math.PI * 2,
      pace: 0.15 + random() * 0.25,
    });
  }

  const session = {
    seed,
    stars,
    /** The wheel's angle, and how fast it is gliding right now. */
    wheelAngle: 0,
    wheelSpeed: 0,
    /** The turn the player is asking for, -1..1, eased toward every frame. */
    turnAsk: 0,
    crescents: CRESCENT_OFFSETS.map((offset, index) => ({
      offset,
      nest: NEST_ANGLES[index],
      settled: false,
      /** 0..1: the soft glide from the wheel into the cradle. */
      settleEase: 0,
    })),
    /** How many crescents have settled. */
    settled: 0,
    /** The dim the renderer is easing toward, and the dim it shows now. */
    dimTarget: DIM_STEPS[0],
    dimShown: DIM_STEPS[0],
    /** The line murmured under the wheel, and how long it has been there. */
    line: 'turn the wheel — slowly',
    lineAge: 0,
    /** Where the night is: begin, play, breathe, or sleep. */
    screen: 'begin',
    /** Seconds since the last crescent settled (the pause before breathing). */
    rest: 0,
    /** The breathing cue's own state: which breath, in or out, and how far through. */
    breath: createBreath(),
    /** The moon, rising only once the breathing begins. */
    moonRise: 0,
    onSettle,
    onDim,
  };
  return session;
}

/** Where a crescent is right now: on the wheel, or gliding into its cradle. */
export function crescentAngle(session, crescent) {
  if (!crescent.settled) return session.wheelAngle + crescent.offset;
  const from = session.wheelAngle + crescent.offset;
  const to = crescent.nest;
  let gap = (to - from) % (2 * Math.PI);
  if (gap > Math.PI) gap -= 2 * Math.PI;
  if (gap < -Math.PI) gap += 2 * Math.PI;
  return from + gap * crescent.settleEase;
}

/** The next cradle still waiting for its crescent, or null when all three rest. */
export function awakeNest(session) {
  const waiting = session.crescents.find((crescent) => !crescent.settled);
  return waiting ? waiting.nest : null;
}

/** How close the riding crescent is to the awake cradle, 0 when it touches. */
export function awakeGap(session) {
  const waiting = session.crescents.find((crescent) => !crescent.settled);
  if (!waiting) return null;
  return angleGap(session.wheelAngle + waiting.offset, waiting.nest);
}

/**
 * One fixed step of the night. The wheel eases toward the turn asked of it, the dim
 * eases toward its target, and a crescent that drifts into the awake cradle settles.
 */
export function stepSession(session, dt) {
  // The wheel glides: it leans into the asked turn and leans out of it just as slowly.
  const wanted = session.turnAsk * MAX_TURN_SPEED;
  const ease = 1 - Math.exp(-dt * 3);
  session.wheelSpeed += (wanted - session.wheelSpeed) * ease;
  session.wheelAngle += session.wheelSpeed * dt;
  session.lineAge += dt;

  // The light lowers over four slow seconds, never in a jump.
  const dimEase = 1 - Math.exp(-dt * 0.8);
  session.dimShown += (session.dimTarget - session.dimShown) * dimEase;

  // A settling crescent glides into its cradle over two slow seconds.
  for (const crescent of session.crescents) {
    if (crescent.settled && crescent.settleEase < 1) {
      crescent.settleEase = Math.min(1, crescent.settleEase + dt / 2);
    }
  }

  if (session.screen === 'play') {
    const waiting = session.crescents.find((crescent) => !crescent.settled);
    if (waiting && angleGap(session.wheelAngle + waiting.offset, waiting.nest) < SNAP_WINDOW) {
      waiting.settled = true;
      session.settled += 1;
      session.dimTarget = DIM_STEPS[session.settled];
      session.line = SETTLE_LINES[session.settled - 1];
      session.lineAge = 0;
      if (session.onSettle) session.onSettle(session.settled);
      if (session.onDim) session.onDim(session.settled, VOLUME_STEPS);
      if (session.settled === 3) session.rest = 0;
    }
  }

  // Three tides settled: the wheel stills, the night rests, then breathing begins.
  if (session.settled === 3 && session.screen === 'play') {
    session.rest += dt;
    if (session.rest > 2.5) {
      session.screen = 'breathe';
      session.breath = createBreath();
    }
  }

  if (session.screen === 'breathe') {
    session.moonRise = Math.min(1, session.moonRise + dt / 6);
    if (stepBreath(session.breath, dt)) session.screen = 'sleep';
  }
}

/** The wheel's own geometry, for the renderer and the input. */
export function wheelGeometry() {
  return WHEEL;
}
