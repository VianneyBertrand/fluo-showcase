import { useEffect, useRef } from 'react';
import { ACCENT, pickVoice } from '../../../lib/speech.js';

/** Says a word with the browser's voice, American English; undefined when the browser cannot speak. */
export function useSay() {
  const voice = useRef<SpeechSynthesisVoice | null>(null);
  const canSpeak = 'speechSynthesis' in window;
  useEffect(() => {
    if (!canSpeak) return undefined;
    const choose = () => {
      voice.current = pickVoice(speechSynthesis.getVoices()) as SpeechSynthesisVoice | null;
    };
    choose();
    speechSynthesis.addEventListener('voiceschanged', choose); // voices often arrive after the page
    return () => speechSynthesis.removeEventListener('voiceschanged', choose);
  }, [canSpeak]);
  if (!canSpeak) return undefined;
  return (text: string) => {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = ACCENT;
    if (voice.current) utterance.voice = voice.current;
    utterance.rate = 0.9;
    speechSynthesis.speak(utterance);
  };
}
