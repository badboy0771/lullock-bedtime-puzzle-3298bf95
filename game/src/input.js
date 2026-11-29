// Lullock's input: the wheel is turned, never yanked. Drag it with the pointer, or hold
// an arrow key — either way the turn the player asks for is a gentle -1..1, and the
// puzzle eases the wheel toward it. Buttons drawn on the canvas (begin, begin again) are
// hit-tested here in the canvas's own coordinates.

import { CANVAS } from './config.js';

export const ACTION_CONFIRM = 1;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);

/** Turn the pointer's client coordinates into the canvas's 1280x800 world. */
function toWorld(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS.width,
    y: ((clientY - rect.top) / rect.height) * CANVAS.height,
  };
}

function inside(point, box) {
  return (
    box !== null &&
    point.x >= box.x &&
    point.x <= box.x + box.width &&
    point.y >= box.y &&
    point.y <= box.y + box.height
  );
}

export function createInput(canvas, buttons) {
  let left = false;
  let right = false;
  let actions = 0;
  /** The turn a drag is asking for right now, -1..1; 0 when no drag is happening. */
  let dragTurn = 0;
  let dragging = false;
  let lastX = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
    dragTurn = 0;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toWorld(canvas, event.clientX, event.clientY);
    if (inside(point, buttons.begin) || inside(point, buttons.again)) {
      actions |= ACTION_CONFIRM;
      return;
    }
    dragging = true;
    lastX = event.clientX;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    // A sideways drag turns the wheel: how far the pointer moved since the last event,
    // scaled so a calm drag asks for a calm turn, and clamped so a yank still only asks.
    const moved = event.clientX - lastX;
    lastX = event.clientX;
    dragTurn = Math.max(-1, Math.min(1, moved * 0.02));
  });
  function endDrag() {
    dragging = false;
    dragTurn = 0;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  return {
    /** The turn asked for right now: the keys first, else the drag, else stillness. */
    turn() {
      if (left && !right) return -1;
      if (right && !left) return 1;
      return dragTurn;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
