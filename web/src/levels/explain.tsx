import { useState } from 'react';
import { t } from '../../../lib/i18n.js';
import { label } from '../../../lib/levels-view.js';
import { ruleOf } from '../../../lib/levels.js';
import { Button } from '@/components/ui/button';
import type { LevelData, Question } from '@/data/levels';

/**
 * The rule a question tests, why the answer is right (in English, or in French when asked: decision of 19/12/2026), and
 * two everyday sentences built the same way.
 */
export function Explain({ question, data }: { question: Question; data: LevelData }) {
  const [french, setFrench] = useState(false);
  const rule = ruleOf(data, question.rule);
  return (
    <div className="mt-4">
      {rule && <p className="font-semibold">{label(rule.title)}</p>}
      <p lang={french ? 'fr' : 'en'} className="mt-1.5 text-lead text-muted">
        {french ? question.why.fr : question.why.en}
      </p>
      <Button variant="quiet" size="sm" className="mt-1 -ml-3 text-ink underline underline-offset-3" aria-pressed={french} onClick={() => setFrench(!french)}>
        {french ? t('Voir en anglais') : t('Voir en français')}
      </Button>
      <ul lang="en" aria-label={t('Autres exemples')} className="mt-3 grid gap-1 border-l-2 border-rule-strong pl-3.5 font-serif text-reading">
        {question.examples.map((example) => (
          <li key={example}>{example}</li>
        ))}
      </ul>
    </div>
  );
}
