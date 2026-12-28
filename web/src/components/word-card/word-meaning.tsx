import { Fragment } from 'react';
import { t } from '../../../../lib/i18n.js';
import { otherSenses } from '../../../../lib/word-detail.js';
import { RichText } from '@/lib/rich-text';
import type { Form, Sense, WordDetails } from '@/lib/word-details';
import { Tag } from '../ui/tag';
import { RelatedWords, type StatusOf } from './related-words';

/** « saisir, agripper  to grip »: the French, then the English sense it translates. */
function SenseText({ fr, sense }: Sense) {
  return (
    <>
      {fr}
      {sense && (
        <>
          {' '}
          <span lang="en" className="ml-0.5 font-serif text-muted italic">
            {sense}
          </span>
        </>
      )}
    </>
  );
}

function OtherSenses({ senses }: { senses: Sense[] }) {
  if (!senses.length) return null;
  const list = senses.map((sense, i) => (
    <Fragment key={`${sense.fr} ${sense.sense}`}>
      {i > 0 && ' · '}
      <SenseText {...sense} />
    </Fragment>
  ));
  return (
    <p className="mt-1.5 text-muted">
      <RichText text={t('Aussi : {senses}')} slots={{ senses: list }} />
    </p>
  );
}

function Forms({ forms = [] }: { forms?: Form[] }) {
  if (!forms.length) return null;
  return (
    <p className="mt-1 text-muted">
      {forms.map(([label, words], i) => (
        <Fragment key={label}>
          {i > 0 ? ` · ${t(label).toLowerCase()}` : t(label)}
          {t(' : ')}
          <span lang="en" className="text-ink">
            {words.join(', ')}
          </span>
        </Fragment>
      ))}
    </p>
  );
}

/** What the word means: one block per nature, or the senses of the dictionaries for a word that has none. */
export function WordMeaning({ details, statusOf }: { details: WordDetails; statusOf?: StatusOf }) {
  const { natures = [], senses = [], forms = {}, synonyms } = details;
  if (natures.length) {
    return (
      <div className="grid gap-3">
        {natures.map((nature) => (
          <div key={`${nature.nature} ${nature.fr}`}>
            <p className="text-lead">
              <Tag>{t(nature.nature)}</Tag> <SenseText fr={nature.fr} sense={nature.sense} />
            </p>
            <Forms forms={forms[nature.nature]} />
            <RelatedWords related={nature} statusOf={statusOf} />
          </div>
        ))}
        <OtherSenses senses={otherSenses(senses, natures)} />
      </div>
    );
  }
  const [first, ...others] = senses;
  return (
    <div>
      {first ? (
        <p className="text-lead">
          <SenseText {...first} />
        </p>
      ) : (
        <p className="text-muted">{t('Pas de traduction pour ce mot.')}</p>
      )}
      <OtherSenses senses={others} />
      <Forms forms={Object.values(forms).flat()} />
      <RelatedWords related={synonyms} statusOf={statusOf} />
      {synonyms?.other?.map((group) => (
        <RelatedWords key={group.fr} related={group} sense={group.fr} statusOf={statusOf} />
      ))}
    </div>
  );
}
