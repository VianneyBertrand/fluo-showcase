import { t } from '../../../lib/i18n.js';

/** The hole of a sentence: a blank of the page with a line to write on. */
export function Blank() {
  return (
    <span className="mx-0.5 inline-block h-5 w-24 rounded-t-tag border-b-2 border-ink bg-paper align-baseline">
      <span className="sr-only">{t('mot manquant')}</span>
    </span>
  );
}
