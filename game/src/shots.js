// The screenshot scenes behind ?shot=start|play|end. Each one stages the real session at
// a real moment of the night — never a mock-up — so the frame is what a short session
// really looks like, and the same seed always gives the same frame.
//
// start: the night as it opens, bright, the wheel barely turned, the begin button waiting.
// play: two tides settled and the light lowered, the wheel mid-turn toward the third.
// end: the closing breathing cue, the night at its dimmest, the circle half full of breath.
import { DIM_STEPS } from './config.js';
import { createSession } from './puzzle.js';

function settle(session, index) {
  const crescent = session.crescents[index];
  crescent.settled = true;
  crescent.settleEase = 1;
  session.settled = index + 1;
  session.dimTarget = DIM_STEPS[session.settled];
  session.dimShown = DIM_STEPS[session.settled];
}

/**
 * Stage the named scene from a fresh session and return the session to paint.
 * Any other name stages the opening, as `start` does.
 */
export function stageShot(name, seed) {
  const session = createSession(seed, null, null);
  if (name === 'play') {
    session.screen = 'play';
    session.wheelAngle = -1.2;
    settle(session, 0);
    settle(session, 1);
    session.line = 'two tides settle… the sound softens';
    session.lineAge = 0;
    return session;
  }
  if (name === 'end') {
    settle(session, 0);
    settle(session, 1);
    settle(session, 2);
    session.screen = 'breathe';
    session.breath = { count: 0, phase: 'in', progress: 0.5 };
    session.moonRise = 0.7;
    return session;
  }
  session.screen = 'begin';
  session.wheelAngle = 0.35;
  return session;
}
