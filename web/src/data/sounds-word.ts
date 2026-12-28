// The word to take apart when the lesson on pronunciation is opened from a word.
let asked: string | null = null;

export function openSounds(word: string) {
  asked = word;
  location.hash = '#/prononciation';
}

export const soundsWord = () => asked;
export const forgetSoundsWord = () => {
  asked = null;
};
