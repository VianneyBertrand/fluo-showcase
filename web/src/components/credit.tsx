import { t } from '../../../lib/i18n.js';
import { LESSON_CREDIT } from '../../../lib/ipa.js';
import { RichText } from '@/lib/rich-text';

const source = (href: string, name: string) => (
  <a className="underline underline-offset-2" href={href} target="_blank" rel="noopener">
    {name}
  </a>
);

/** Where the pronunciations of the lesson come from: in French, as the lesson itself. */
export function SoundsCredit() {
  return (
    <p className="mt-16 max-w-160 text-caption text-muted">
      <RichText text={LESSON_CREDIT} slots={{ wiktionary: source('https://en.wiktionary.org', 'Wiktionary') }} />
    </p>
  );
}

/** Where the words' cards come from: shown at the foot of the dashboard and of Mots. */
export function Credit() {
  return (
    <p className="mt-16 max-w-160 text-caption text-muted">
      <RichText
        text={t("Traductions, prononciation écrite et synonymes : {wiktionary} et {wiktionnaire} (CC BY-SA 4.0, via kaikki.org). Synonymes aussi : {wordnet} (CC BY 4.0). Phrases d'exemple : {tatoeba} (CC BY 2.0 FR).")}
        slots={{
          wiktionary: source('https://en.wiktionary.org', 'Wiktionary'),
          wiktionnaire: source('https://fr.wiktionary.org', 'Wiktionnaire'),
          wordnet: source('https://en-word.net', 'Open English WordNet'),
          tatoeba: source('https://tatoeba.org', 'Tatoeba'),
        }}
      />
    </p>
  );
}
