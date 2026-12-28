import { t } from '../../../lib/i18n.js';

/** What the dashes of a drawing mean. `labels`: known, gap, learned, not read yet. */
export function Legend({ labels, note }: { labels: [string, string, string, string]; note: string }) {
  const marks = ['bg-ink', 'bg-fluo-ink ring-3 ring-fluo', 'bg-learned', 'bg-rule-strong'];
  return (
    <p className="mt-5 flex flex-wrap gap-x-4.5 gap-y-1 text-caption text-muted">
      {labels.map((label, i) => (
        <span key={label} className="inline-flex items-center gap-2">
          <i aria-hidden="true" className={`h-0.75 w-4 ${marks[i]}`} />
          {label}
        </span>
      ))}
      <span className="basis-full">{note}</span>
    </p>
  );
}

/** The dashes of a band: under the measure of the dashboard and under the bands of Mots. */
export function WordLegend({ note }: { note: string }) {
  return <Legend labels={[t("connu d'emblée"), t('lacune'), t('appris depuis'), t('pas encore lu')]} note={`${t("Un trait par mot, dans l'ordre où tu les lis.")} ${note}`} />;
}
