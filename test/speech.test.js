import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACCENT, pickVoice } from '../lib/speech.js';

const voice = (name, lang, extra = {}) => ({ name, lang, default: false, localService: true, ...extra });

// Voices like each device lists them, novelty voices first as on a Mac.
const DEVICES = {
  'Mac, Safari': [
    voice('Albert', 'en-US'), voice('Bad News', 'en-US'), voice('Bells', 'en-US'), voice('Daniel', 'en-GB'),
    voice('Eddy (English (US))', 'en-US'), voice('Fred', 'en-US'), voice('Samantha', 'en-US', { default: true }),
    voice('Thomas', 'fr-FR'), voice('Zarvox', 'en-US'), voice('Whisper', 'en-US'),
  ],
  // Vianney's Mac (French), as the browser listed its English voices on 22/10/2026, in that order.
  'Mac en français': [
    ['Aaron', 'en-US'], ['Albert', 'en-US'], ['Arthur', 'en-GB'], ['Bahh', 'en-US'], ['Boing', 'en-US'],
    ['Bonnes nouvelles', 'en-US'], ['Bouffon', 'en-US'], ['Bulles', 'en-US'], ['Catherine', 'en-AU'],
    ['Cloches', 'en-US'], ['Daniel (anglais (Royaume-Uni))', 'en-GB'], ['Eddy (anglais (États-Unis))', 'en-US'],
    ['Flo (anglais (États-Unis))', 'en-US'], ['Fred', 'en-US'], ['Grandma (anglais (États-Unis))', 'en-US'],
    ['Grandpa (anglais (États-Unis))', 'en-US'], ['Junior', 'en-US'], ['Kathy', 'en-US'],
    ['Mauvaises nouvelles', 'en-US'], ['Murmure', 'en-US'], ['Nicky', 'en-US'], ['Orgue', 'en-US'],
    ['Ralph', 'en-US'], ['Reed (anglais (États-Unis))', 'en-US'], ['Rocko (anglais (États-Unis))', 'en-US'],
    ['Samantha', 'en-US'], ['Sandy (anglais (États-Unis))', 'en-US'], ['Shelley (anglais (États-Unis))', 'en-US'],
    ['Superstar', 'en-US'], ['Trinoïdes', 'en-US'], ['Violoncelles', 'en-US'], ['Wobble', 'en-US'], ['Zarvox', 'en-US'],
  ].map(([name, lang]) => voice(name, lang)),
  'Mac, Chrome': [
    voice('Albert', 'en-US'), voice('Samantha', 'en-US'), voice('Google US English', 'en-US', { localService: false }),
    voice('Google UK English Female', 'en-GB', { localService: false }), voice('Google français', 'fr-FR'),
  ],
  'Windows, Edge': [
    voice('Microsoft David - English (United States)', 'en-US'),
    voice('Microsoft Aria Online (Natural) - English (United States)', 'en-US', { localService: false }),
    voice('Microsoft Hortense - French (France)', 'fr-FR', { default: true }),
  ],
  Android: [voice('English United States', 'en_US', { default: true }), voice('français France', 'fr_FR')],
};

const NOVELTY = /^(albert|bad news|bells|fred|zarvox|whisper|eddy|bahh|boing|bonnes|bouffon|bulles|cloches|flo|grand|junior|kathy|mauvaises|murmure|orgue|ralph|reed|rocko|sandy|shelley|superstar|trino|violon|wobble)/i;

test('on every device the voice is American, never a novelty voice', () => {
  for (const [device, voices] of Object.entries(DEVICES)) {
    const chosen = pickVoice(voices);
    assert.ok(chosen, device);
    assert.equal(chosen.lang.replace('_', '-'), ACCENT, `${device} : ${chosen.name}`);
    assert.doesNotMatch(chosen.name, NOVELTY, device);
  }
  assert.equal(pickVoice(DEVICES['Mac, Safari']).name, 'Samantha');
  assert.equal(pickVoice(DEVICES['Mac en français']).name, 'Samantha');
  const withoutSamantha = DEVICES['Mac en français'].filter((v) => v.name !== 'Samantha');
  assert.match(pickVoice(withoutSamantha).name, /^(Aaron|Nicky)$/, 'a real voice, not a translated novelty one');
  assert.match(pickVoice(DEVICES['Windows, Edge']).name, /Aria/, 'the natural voice before the old one');
});

test('without an American voice, an English one; without English, none (the browser default says it)', () => {
  assert.equal(pickVoice([voice('Daniel', 'en-GB'), voice('Thomas', 'fr-FR')]).name, 'Daniel');
  assert.equal(pickVoice([voice('Thomas', 'fr-FR')]), null);
  assert.equal(pickVoice([]), null);
  assert.equal(pickVoice([voice('Zarvox', 'en-US'), voice('Daniel', 'en-GB')]).name, 'Daniel', 'a real British voice before an American robot');
});
