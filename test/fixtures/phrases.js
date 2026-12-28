// A small phrase library shared by the phrase tests. Three families (one has no phrase), two situations.
// Descriptions are on some lists only (the family « react », the act « agree », the situation « meeting »), so a test
// can see both a list with one and a list without. « disagree » is an act added by Claude; « wrap-up » holds no phrase.
// p2 serves both situations with a different rank in each; p4 has awkward characters in its English text;
// p5 sits in no situation, so no situation page ever holds it. p3 is « vous » by default but « tu » in the meeting
// (its entry there carries its own fr), so one phrase can read differently from one list to another.
// Two frames (tournures): « sounds-like » holds p2, p1 and p5 in that order (two acts, one situation, a frame rank that
// follows neither the file order nor any other rank); « seems » holds p4 alone. p3 is in no frame, like most phrases.
export const LIB = {
  families: [
    { id: 'react', label: 'React', description: 'Dire ce que tu penses de ce qui vient d\'être dit.' },
    { id: 'ask', label: 'Ask' },
    { id: 'close', label: 'Close' },
  ],
  acts: [
    { id: 'agree', family: 'react', label: 'Agree', description: 'Dire que tu es d\'accord.' },
    { id: 'disagree', family: 'react', label: 'Disagree', added: true },
    { id: 'clarify', family: 'ask', label: 'Clarify' },
    { id: 'wrap-up', family: 'close', label: 'Wrap up' },
  ],
  situations: [
    { id: 'meeting', label: 'In a meeting', shelf: 'work', description: 'Ce qui se dit autour d\'une table de travail.' },
    { id: 'user-test', label: 'In a user test', shelf: 'work' },
  ],
  frames: [
    { id: 'sounds-like', en: 'It sounds like …', fr: 'On dirait que…', slots: ['clause', 'noun'], rank: 1 },
    { id: 'seems', en: 'That seems …', fr: 'Ça a l\'air…', slots: ['adjective'], rank: 2 },
  ],
  phrases: [
    { id: 'p1', en: 'That works for me.', fr: 'Ça me va.', family: 'react', act: 'agree', rank: 1, actRank: 1, frame: 'sounds-like', frameRank: 2, in: [{ situation: 'meeting', rank: 1 }], source: 'test' },
    {
      id: 'p2', en: 'I see it differently.', fr: 'Je le vois autrement.', family: 'react', act: 'disagree', rank: 2, actRank: 1, frame: 'sounds-like', frameRank: 1,
      in: [{ situation: 'meeting', rank: 2 }, { situation: 'user-test', rank: 1, who: 'hear' }], source: 'test',
    },
    { id: 'p3', en: 'Could you say that again?', fr: 'Pouvez-vous répéter ?', family: 'ask', act: 'clarify', rank: 1, actRank: 1, in: [{ situation: 'meeting', rank: 3, fr: 'Tu peux répéter ?' }], register: 'formal', source: 'test' },
    { id: 'p4', en: 'I didn\'t <catch> "that"', fr: 'Je n\'ai pas saisi.', family: 'ask', act: 'clarify', rank: 2, actRank: 2, frame: 'seems', frameRank: 1, in: [], register: 'informal', source: 'test' },
    { id: 'p5', en: 'Fair enough.', fr: 'Soit.', family: 'react', act: 'agree', rank: 3, actRank: 2, frame: 'sounds-like', frameRank: 3, in: [], source: 'test' },
  ],
};

export const phrase = (id) => LIB.phrases.find((p) => p.id === id);
