// Reads Czech words aloud with the voice that comes with the device.
const synth = window.speechSynthesis;
let current; // keeps the phrase alive while it plays (Safari can cut it otherwise)

const czechVoice = () => synth.getVoices().find((v) => v.lang.toLowerCase().replace('_', '-').startsWith('cs'));

synth?.getVoices(); // some browsers load the voices only after the first request

// Returns false when the device has no Czech voice.
export function speak(text) {
  if (!synth) return false;
  const voice = czechVoice();
  if (!voice && synth.getVoices().length) return false;
  synth.cancel();
  current = new SpeechSynthesisUtterance(text);
  current.lang = 'cs-CZ';
  current.rate = 0.9;
  if (voice) current.voice = voice;
  synth.speak(current);
  return true;
}

export const stopSpeaking = () => synth?.cancel();
