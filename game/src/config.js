// Lullock — The Slow Tide. The one place the game's calm lives: its palette, its pace,
// and the three steps by which the night dims and quiets. Nothing here hurries.

/** The canvas the game draws in, whatever the window. */
export const CANVAS = { width: 1280, height: 800 };

/** How dark the night overlay grows as each crescent settles (0 = first light). */
export const DIM_STEPS = [0, 0.18, 0.36, 0.55];

/** How loud the night drone is as each crescent settles (1 = full). */
export const VOLUME_STEPS = [0.5, 0.36, 0.24, 0.14];

/** The fastest the wheel ever turns, radians per second: a slow drift, never a spin. */
export const MAX_TURN_SPEED = 0.18;

/** How close, in radians, a crescent must be to its cradle before it settles. */
export const SNAP_WINDOW = 0.11;

/** The three cradles, fixed to the sky (radians, 0 = east, growing clockwise). */
export const NEST_ANGLES = [-Math.PI / 2, 0.698, Math.PI];

/** The three crescents ride the wheel 120 degrees apart. */
export const CRESCENT_OFFSETS = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];

/** The wheel's ring, where the crescents ride. */
export const WHEEL = { x: 640, y: 405, radius: 235 };

/** The breathing cue: seconds in, seconds out, and how many slow breaths close the night. */
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATHS = 3;

/** The night's own colours: deep indigo, soft gold, nothing bright. */
export const PALETTE = {
  skyTop: '#1b2140',
  skyBottom: '#0b0e1e',
  sea: '#0d1226',
  star: '#dfe6ff',
  moon: '#f2e7c9',
  crescent: '#f6ead0',
  cradle: '#8fa3d9',
  ring: '#3a4470',
  text: '#e8e4d8',
  faint: '#9aa3c7',
};
