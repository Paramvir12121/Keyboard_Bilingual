// Made by the browser instead of loaded, so that they are there with the first key.
// Each tone: when it starts, how long it lasts (both in seconds), its pitch, how loud, and its shape.
const SOUNDS = {
  key: [[0, 0.035, 420, 0.12, 'triangle']],
  wrong: [[0, 0.14, 150, 0.1, 'square']],
  finished: [[0, 0.14, 660, 0.12, 'sine'], [0.11, 0.28, 880, 0.12, 'sine']],
};
const SETTING = { key: 'key_press_sound', wrong: 'error_sound', finished: 'completion_sound' };

let context = null;

/** Plays the sound if the user switched it on in Settings. */
export const playSound = (name, settings) => {
  if (!settings.sounds_enabled || !settings[SETTING[name]] || !window.AudioContext) return;
  context ??= new AudioContext();
  if (context.state === 'suspended') context.resume().catch(() => {}); // the browser waits for a key or a click
  SOUNDS[name].forEach(([start, length, pitch, loudness, shape]) => {
    const from = context.currentTime + start;
    const tone = new OscillatorNode(context, { type: shape, frequency: pitch });
    const volume = new GainNode(context, { gain: 0 });
    volume.gain.setValueAtTime(loudness, from);
    volume.gain.exponentialRampToValueAtTime(0.001, from + length);
    tone.connect(volume).connect(context.destination);
    tone.start(from);
    tone.stop(from + length);
  });
};
