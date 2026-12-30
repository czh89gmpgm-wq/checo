// The short sounds of a session: right, wrong and the end. They are made here with notes, so there are no audio files.
// On the iPhone they stay quiet in silent mode.

// Each note: [frequency in Hz, when it starts, how long it lasts], in seconds.
const SOUNDS = {
  right: { wave: 'sine', volume: 0.22, notes: [[659, 0, 0.18], [988, 0.09, 0.35]] },
  wrong: { wave: 'triangle', volume: 0.26, notes: [[330, 0, 0.2], [247, 0.13, 0.35]] }, // not lower: a phone speaker would hardly play it
  done: { wave: 'sine', volume: 0.2, notes: [[523, 0, 0.2], [659, 0.11, 0.2], [784, 0.22, 0.2], [1047, 0.33, 0.6]] },
};

let audio; // made with the first sound, because the iPhone only allows it after a tap

export function playSound(name) {
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContext) return;
  audio ??= new AudioContext();
  // The iPhone pauses it when the voice speaks or the app goes to the background.
  if (audio.state !== 'running') audio.resume().catch(() => {});

  const { wave, volume, notes } = SOUNDS[name];
  for (const [frequency, wait, length] of notes) {
    const start = audio.currentTime + 0.01 + wait;
    const note = new OscillatorNode(audio, { type: wave, frequency });
    // It starts at once and fades out, like a bell.
    const loudness = new GainNode(audio, { gain: 0 });
    loudness.gain.setValueAtTime(0, start);
    loudness.gain.linearRampToValueAtTime(volume, start + 0.01);
    loudness.gain.exponentialRampToValueAtTime(0.001, start + length);
    note.connect(loudness).connect(audio.destination);
    note.start(start);
    note.stop(start + length);
  }
}
