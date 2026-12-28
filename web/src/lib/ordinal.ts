/** The rank of a word as each language writes it: « 1532e », 1532nd. */
export function ordinal(rank: number, lang: string) {
  if (lang !== 'en') return `${rank}e`;
  const suffixes: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'st', two: 'nd', few: 'rd' };
  return `${rank}${suffixes[new Intl.PluralRules('en', { type: 'ordinal' }).select(rank)] ?? 'th'}`;
}
