// Lullock's painter: one canvas, one night. The sky, the sea, the slow wheel with its
// three crescents and three cradles, the breathing circle, and the few words the night
// speaks. Everything is drawn in a fixed 1280x800 world and scaled to the window, so a
// screenshot is the same night at any size.

import { CANVAS, PALETTE, WHEEL } from './config.js';
import { breathFullness, breathWords } from './breathing.js';
import { awakeGap, awakeNest, crescentAngle } from './puzzle.js';

/** The font the night speaks in: the system's own, light and unhurried. */
const FONT = '300 28px system-ui, -apple-system, "Segoe UI", sans-serif';
const FONT_SMALL = '300 20px system-ui, -apple-system, "Segoe UI", sans-serif';
const FONT_TITLE = '300 64px Georgia, "Times New Roman", serif';

/** Draw one crescent moon at (x, y), pointing `angle`, in `colour`. */
function drawCrescent(ctx, x, y, radius, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.arc(radius * 0.45, -radius * 0.2, radius * 0.85, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill('evenodd');
  ctx.restore();
}

/** The soft glow a settled crescent keeps, so the night remembers it. */
function glow(ctx, x, y, radius, colour, strength) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, colour);
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = strength;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** Where on the ring an angle sits, in the canvas's own coordinates. */
function ringPoint(angle) {
  return {
    x: WHEEL.x + Math.cos(angle) * WHEEL.radius,
    y: WHEEL.y + Math.sin(angle) * WHEEL.radius,
  };
}

/** The renderer: hold the canvas, draw the session, and say where its buttons are. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const buttons = { begin: null, again: null };

  function fit() {
    const scale = Math.min(window.innerWidth / CANVAS.width, window.innerHeight / CANVAS.height);
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(CANVAS.width * scale * ratio);
    canvas.height = Math.round(CANVAS.height * scale * ratio);
    canvas.style.width = `${CANVAS.width * scale}px`;
    canvas.style.height = `${CANVAS.height * scale}px`;
    ctx.setTransform(canvas.width / CANVAS.width, 0, 0, canvas.height / CANVAS.height, 0, 0);
  }

  function text(line, x, y, font, colour, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(line, x, y);
    ctx.globalAlpha = 1;
  }

  function drawSky(session, time) {
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS.height);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);

    // The stars breathe almost too slowly to notice, and dim with the night.
    const dim = session.dimShown;
    for (const star of session.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * star.pace + star.phase);
      ctx.globalAlpha = twinkle * (1 - dim * 0.5);
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The sea at the bottom, three slow lines of it, like a tide going out.
    ctx.strokeStyle = PALETTE.sea;
    ctx.lineWidth = 2;
    for (let row = 0; row < 3; row += 1) {
      ctx.globalAlpha = 0.5 - row * 0.12;
      ctx.beginPath();
      for (let x = 0; x <= CANVAS.width; x += 16) {
        const y = 690 + row * 34 + Math.sin(x / 180 + time * 0.25 + row * 2) * 5;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawWheel(session) {
    const dim = session.dimShown;
    // The wheel's ring, faint as a tide line.
    ctx.strokeStyle = PALETTE.ring;
    ctx.globalAlpha = 0.8 - dim * 0.3;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(WHEEL.x, WHEEL.y, WHEEL.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // The cradles, fixed to the sky: the awake one glows, the resting ones only whisper.
    const awake = awakeNest(session);
    const gap = awakeGap(session);
    for (const crescent of session.crescents) {
      const point = ringPoint(crescent.nest);
      const isAwake = awake !== null && crescent.nest === awake;
      const nearness = isAwake && gap !== null ? Math.max(0, 1 - gap / 0.6) : 0;
      const strength = crescent.settled ? 0.5 : isAwake ? 0.22 + nearness * 0.5 : 0.1;
      glow(ctx, point.x, point.y, 64, 'rgba(143, 163, 217, 0.55)', strength);
      ctx.save();
      ctx.translate(point.x, point.y);
      ctx.rotate(crescent.nest + Math.PI / 2);
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.arc(13, -6, 26, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.cradle;
      ctx.globalAlpha = crescent.settled ? 0.9 : isAwake ? 0.55 + nearness * 0.4 : 0.28;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // The crescents ride the wheel, each glowing softly where it is.
    for (const crescent of session.crescents) {
      const angle = crescentAngle(session, crescent);
      const point = ringPoint(angle);
      if (!crescent.settled) {
        glow(ctx, point.x, point.y, 52, 'rgba(246, 234, 208, 0.35)', 0.5);
      }
      drawCrescent(ctx, point.x, point.y, 30, angle, PALETTE.crescent);
      if (crescent.settled) {
        glow(ctx, point.x, point.y, 70, 'rgba(246, 234, 208, 0.4)', 0.55 * crescent.settleEase);
      }
    }
  }

  function drawTitle(session) {
    // The moon, small at first, rising only when the breathing begins.
    const moonY = 150 - session.moonRise * 46;
    const moonGlow = 0.35 + session.moonRise * 0.3;
    glow(ctx, 1080, moonY, 120, 'rgba(242, 231, 201, 0.5)', moonGlow);
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(1080, moonY, 44, 0, Math.PI * 2);
    ctx.fill();

    text('Lullock', 640, 84, FONT_TITLE, PALETTE.text, 0.95);
    text('the bedtime puzzle that dims you to sleep', 640, 130, FONT_SMALL, PALETTE.faint, 0.9);
  }

  function drawBegin(session) {
    drawTitle(session);
    text('one slow wheel · three crescents · three tides to settle', 640, 672, FONT_SMALL, PALETTE.faint, 0.85);
    text('drag the wheel — or hold ← → — as slowly as you like', 640, 700, FONT_SMALL, PALETTE.text, 0.9);

    // The begin button, drawn on the canvas so a screenshot can show it.
    const button = { x: 520, y: 724, width: 240, height: 52 };
    buttons.begin = button;
    ctx.strokeStyle = PALETTE.crescent;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(button.x, button.y, button.width, button.height, 26);
    ctx.stroke();
    ctx.globalAlpha = 1;
    text('begin the night', 640, 751, FONT_SMALL, PALETTE.text, 0.95);
  }

  function drawPlay(session) {
    drawTitle(session);
    const alpha = session.lineAge < 6 ? 0.9 : 0.45;
    text(session.line, 640, 672, FONT_SMALL, PALETTE.text, alpha);
    text(
      session.settled === 0
        ? 'the wheel turns only as fast as you turn it'
        : 'nothing to win · nothing to lose · only the night',
      640, 700, FONT_SMALL, PALETTE.faint, 0.75,
    );
    // Three small tide marks under the line: one lit per settled crescent.
    for (let index = 0; index < 3; index += 1) {
      ctx.fillStyle = index < session.settled ? PALETTE.crescent : PALETTE.ring;
      ctx.globalAlpha = index < session.settled ? 0.95 : 0.6;
      ctx.beginPath();
      ctx.arc(604 + index * 36, 730, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBreathe(session) {
    drawTitle(session);
    const fullness = breathFullness(session.breath);
    const radius = 46 + fullness * 92;
    const centre = { x: 640, y: 405 };
    glow(ctx, centre.x, centre.y, radius + 60, 'rgba(242, 231, 201, 0.4)', 0.5);
    ctx.strokeStyle = PALETTE.crescent;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    text(breathWords(session.breath, false), centre.x, centre.y, FONT, PALETTE.text, 0.95);
    text(`breath ${Math.min(session.breath.count + 1, 3)} of 3 — slow in, slower out`, 640, 672, FONT_SMALL, PALETTE.faint, 0.85);
  }

  function drawSleep(session) {
    drawTitle(session);
    text('sleep well', 640, 380, FONT_TITLE, PALETTE.text, 0.95);
    text('Lullock will keep the light low', 640, 452, FONT_SMALL, PALETTE.faint, 0.9);
    const button = { x: 520, y: 560, width: 240, height: 52 };
    buttons.again = button;
    ctx.strokeStyle = PALETTE.crescent;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(button.x, button.y, button.width, button.height, 26);
    ctx.stroke();
    ctx.globalAlpha = 1;
    text('begin again', 640, 587, FONT_SMALL, PALETTE.text, 0.95);
  }

  /** Paint the session as it is, at `time` seconds since the night began. */
  function draw(session, time) {
    fit();
    buttons.begin = null;
    buttons.again = null;
    drawSky(session, time);
    if (session.screen === 'begin' || session.screen === 'play') drawWheel(session);
    if (session.screen === 'begin') drawBegin(session);
    else if (session.screen === 'play') drawPlay(session);
    else if (session.screen === 'breathe') drawBreathe(session);
    else drawSleep(session);
    // The night itself, laid over everything, deepening as the tides settle.
    if (session.dimShown > 0) {
      ctx.fillStyle = `rgba(5, 7, 18, ${session.dimShown.toFixed(3)})`;
      ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    }
  }

  return { draw, buttons, fit };
}
