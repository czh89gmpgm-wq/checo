// Reads Czech words aloud with the voice that comes with the device.
const synth = window.speechSynthesis;
let current; // keeps the phrase alive while it plays (Safari can cut it otherwise)

const czechVoice = () => synth.getVoices().find((v) => v.lang.toLowerCase().replace('_', '-').startsWith('cs'));

synth?.getVoices(); // some browsers load the voices only after the first request

// Safari on iPhone: ask for sound like a music player's, only while speaking.
const audioSession = (type) => { if (navigator.audioSession) navigator.audioSession.type = type; };

// Returns false when the device has no Czech voice.
// Calls onProblem if the phrase fails or has not started after a moment.
export function speak(text, onProblem = () => {}) {
  if (!synth) return false;
  const voice = czechVoice();
  if (!voice && synth.getVoices().length) return false;
  // On iPhone, cancelling when nothing plays can silence the next phrase.
  if (synth.speaking || synth.pending) synth.cancel();
  if (synth.paused) synth.resume();

  const phrase = new SpeechSynthesisUtterance(text);
  current = phrase;
  phrase.lang = 'cs-CZ';
  phrase.rate = 0.9;
  if (voice) phrase.voice = voice;

  const timer = setTimeout(() => { if (current === phrase) onProblem(); }, 3000);
  const finish = () => {
    clearTimeout(timer);
    if (current === phrase) audioSession('auto');
  };
  phrase.onstart = () => clearTimeout(timer);
  phrase.onend = finish;
  phrase.onerror = (event) => {
    finish();
    if (current === phrase && !['canceled', 'interrupted'].includes(event.error)) onProblem();
  };
  audioSession('playback');
  synth.speak(phrase);
  return true;
}

export function stopSpeaking() {
  current = null;
  if (synth?.speaking || synth?.pending) synth.cancel();
  audioSession('auto');
}
