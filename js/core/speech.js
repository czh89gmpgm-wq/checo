// Reads Czech words aloud with the voice that comes with the device.
const synth = window.speechSynthesis;
let current; // keeps the phrase alive while it plays (Safari can cut it otherwise)

const czechVoice = () => synth.getVoices().find((v) => v.lang.toLowerCase().replace('_', '-').startsWith('cs'));

synth?.getVoices(); // some browsers load the voices only after the first request

// Safari on iPhone: ask for sound like a music player's, only while speaking.
const audioSession = (type) => { if (navigator.audioSession) navigator.audioSession.type = type; };

// Returns false when the device has no Czech voice.
// Calls onProblem if the phrase fails or has not started after a moment.
// automatic: nobody asked for it with a tap, so the silent mode of the iPhone keeps it quiet.
export function speak(text, onProblem = () => {}, rate = 0.9, { automatic = false } = {}) {
  if (!synth) return false;
  const voice = czechVoice();
  if (!voice && synth.getVoices().length) return false;
  // On iPhone, cancelling when nothing plays can silence the next phrase.
  if (synth.speaking || synth.pending) synth.cancel();
  if (synth.paused) synth.resume();

  const phrase = new SpeechSynthesisUtterance(text);
  current = phrase;
  phrase.lang = 'cs-CZ';
  phrase.rate = rate;
  if (voice) phrase.voice = voice;

  const timer = setTimeout(() => { if (current === phrase) onProblem(); }, 3000);
  const finish = () => {
    clearTimeout(timer);
    if (current === phrase) audioSession('auto');
  };
  let started = false;
  phrase.onstart = () => { started = true; clearTimeout(timer); };
  phrase.onend = () => {
    finish();
    if (current === phrase && !started) onProblem(); // some browsers end it at once, without a sound, if nobody has touched the screen yet
  };
  phrase.onerror = (event) => {
    finish();
    if (current === phrase && !['canceled', 'interrupted'].includes(event.error)) onProblem();
  };
  audioSession(automatic ? 'auto' : 'playback');
  synth.speak(phrase);
  return true;
}

export function stopSpeaking() {
  current = null;
  if (synth?.speaking || synth?.pending) synth.cancel();
  audioSession('auto');
}
