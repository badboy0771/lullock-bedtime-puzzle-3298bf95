// Lullock's sound: nothing recorded, everything synthesised in the browser. A low drone
// like a faraway tide, and one soft chime each time a crescent settles. The drone is born
// quiet and only ever gets quieter, over seconds, never in a jump.

/** How long a dim or quiet step takes to arrive, in seconds: slow, like the light. */
const FADE_SECONDS = 4;

/** The chime's two soft notes, and how quietly they ring. */
const CHIME_NOTES = [523.25, 783.99];
const CHIME_GAIN = 0.05;

/**
 * A night drone that starts on the player's first gesture (browsers need one) and then
 * only ever fades: setDim moves its loudness toward VOLUME_STEPS[settled], over seconds.
 */
export function createNightSound() {
  let context = null;
  let droneGain = null;
  let started = false;

  /** Build the audio graph, once, on the first gesture. Safe to call again. */
  function ensure() {
    if (started) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      droneGain = context.createGain();
      droneGain.gain.value = 0;
      droneGain.connect(context.destination);

      // Two low sines, a fifth apart, beating almost too slowly to notice.
      for (const frequency of [55, 82.41]) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        const voiceGain = context.createGain();
        voiceGain.gain.value = 0.5;
        voice.connect(voiceGain);
        voiceGain.connect(droneGain);
        voice.start();
      }

      // A breath of filtered noise underneath, like a tide heard from indoors.
      const length = context.sampleRate * 4;
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let index = 0; index < length; index += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[index] = last * 3.2;
      }
      const tide = context.createBufferSource();
      tide.buffer = buffer;
      tide.loop = true;
      const tideFilter = context.createBiquadFilter();
      tideFilter.type = 'lowpass';
      tideFilter.frequency.value = 320;
      const tideGain = context.createGain();
      tideGain.gain.value = 0.35;
      tide.connect(tideFilter);
      tideFilter.connect(tideGain);
      tideGain.connect(droneGain);
      tide.start();

      // The tide swells and ebbs on its own, once every sixteen seconds.
      const swell = context.createOscillator();
      swell.frequency.value = 1 / 16;
      const swellGain = context.createGain();
      swellGain.gain.value = 0.12;
      swell.connect(swellGain);
      swellGain.connect(tideGain.gain);
      swell.start();

      started = true;
      return true;
    } catch {
      return false;
    }
  }

  /** Bring the drone to the loudness of `settled` crescents, over FADE_SECONDS. */
  function setDim(settled, volumeSteps) {
    if (!started || !context || !droneGain) return;
    const target = volumeSteps[Math.min(settled, volumeSteps.length - 1)];
    droneGain.gain.setTargetAtTime(target, context.currentTime, FADE_SECONDS / 3);
  }

  /** One soft chime: two sines that bloom and fade over four slow seconds. */
  function chime() {
    if (!started || !context) return;
    const now = context.currentTime;
    for (const frequency of CHIME_NOTES) {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency;
      const voiceGain = context.createGain();
      voiceGain.gain.setValueAtTime(0, now);
      voiceGain.gain.linearRampToValueAtTime(CHIME_GAIN, now + 0.4);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 4);
      voice.connect(voiceGain);
      voiceGain.connect(context.destination);
      voice.start(now);
      voice.stop(now + 4.2);
    }
  }

  return { ensure, setDim, chime };
}
