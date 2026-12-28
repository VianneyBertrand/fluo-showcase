import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { phraseProgress } from '../../../lib/dashboard.js';
import { num, plural, t, tx } from '../../../lib/i18n.js';
import { FRAMES_PAGE, isNext, listState, pageKey, phraseHeadline } from '../../../lib/phrase-page.js';
import { familyActs, frameLists, framesSummary, libraryLists, phraseGaps } from '../../../lib/phrases.js';
import { formatRoute } from '../../../lib/route.js';
import { Headline } from '@/components/headline';
import { Legend } from '@/components/legend';
import { BackLink } from '@/components/ui/back-link';
import { useFluo } from '@/data/fluo';
import { ListRow, type ListCounts } from './list-row';

interface Row extends ListCounts {
  kind: string;
  id: string;
  label: string;
  description?: string;
  page?: number;
  pages?: number;
  acts?: number;
}

interface Frame extends ListCounts {
  kind: string;
  id: string;
  en: string;
  fr: string;
  page?: number;
  pages?: number;
}

/** Where the phrases come from, shown as for the example sentences of a word card (the spec). */
export const SOURCE = tx('phrases rédigées par Claude, relues');
const FRAMES_DESCRIPTION = tx('Les moules de phrase les plus courants : un début fixe, puis ce que tu veux dire.');
const EXPLAIN_TWO = tx("Les mêmes phrases, rangées de deux façons. Par situation, pour préparer un moment précis. Par intention, pour retrouver toutes les façons de dire une chose. Une phrase marquée dans une liste l'est partout.");
const EXPLAIN_THREE = tx("Les mêmes phrases, rangées de trois façons. Par situation, pour préparer un moment précis. Par intention, pour retrouver toutes les façons de dire une chose. Par tournure, pour reconnaître un moule de phrase, quel que soit ce qui le suit. Une phrase marquée dans une liste l'est partout.");

/** The way into a list you sweep. A list is « continued » only once one of its pages was validated. */
function sweepWay(row: ListCounts & { page?: number; pages?: number }) {
  if (listState(row) === 'done') return t('Revoir');
  return (row.page ?? 1) > 1 ? t('Continuer, page {page} sur {pages}', { page: row.page ?? 1, pages: row.pages ?? 1 }) : t('Commencer');
}

const sweepRow = (row: Row, next = false) => (
  <ListRow
    key={row.id}
    row={row}
    href={formatRoute({ view: 'phrase-list', kind: row.kind, id: row.id })}
    label={row.label}
    description={row.description}
    drawing={pageKey(row)}
    way={sweepWay(row)}
    unread={plural(row.total, 'phrase', 'phrases')}
    next={next}
  />
);

const PhraseLegend = ({ note = '' }: { note?: string }) => (
  <Legend labels={[t("connue d'emblée"), t('lacune'), t('apprise depuis'), t('pas encore lue')]} note={`${t("Un trait par phrase, dans l'ordre où tu les lis.")}${note ? ` ${note}` : ''}`} />
);

const Rows = ({ children }: { children: ReactNode }) => <ul className="mt-3 border-b border-rule">{children}</ul>;

/** The head of a page under the library: back, its title, what it holds. */
function SubHead({ title, description }: { title: string; description?: string }) {
  return (
    <div>
      <BackLink href={formatRoute({ view: 'phrases' })}>{t('Phrases')}</BackLink>
      <h1 className="text-title font-title">{title}</h1>
      {description && <p className="mt-1 max-w-160 text-muted">{description}</p>}
    </div>
  );
}

/** Phrases: what was read and highlighted, then the same phrases sorted two ways, three when there are frames. */
export function LibraryScreen() {
  const { library, phrases } = useFluo();
  const lists = libraryLists(library, phrases) as Row[];
  if (!lists.length) {
    return (
      <>
        <h1 className="text-title font-title">{t('Phrases')}</h1>
        <p className="mt-3 max-w-120 text-muted">{t("Aucune phrase pour l'instant.")}</p>
      </>
    );
  }
  const frames = framesSummary(library, phrases) as ListCounts & { frames: number };
  // What was read and where the reading goes on come from the dashboard's figures, the gaps from the sidebar's.
  const standing = { ...phraseProgress(library, phrases), gaps: phraseGaps(library, phrases).length } as { seen: number; total: number; gaps: number; next: { kind: string; id: string } | null };
  const head = phraseHeadline(standing) as { lead: string; count: string | null; rest: string | null };
  const block = (title: string, kind: string) => {
    const mine = lists.filter((list) => list.kind === kind);
    if (!mine.length) return null;
    return (
      <section className="mt-11">
        <h2 className="text-lead font-title">{title}</h2>
        <Rows>
          {mine.map((row) =>
            kind === 'family' ? (
              <ListRow
                key={row.id}
                row={row}
                href={formatRoute({ view: 'phrase-family', id: row.id })}
                label={row.label}
                description={row.description}
                drawing={pageKey(row)}
                way={(row.acts ?? 0) > 1 ? t('Voir les {n} intentions', { n: num(row.acts ?? 0) }) : t("Voir l'intention")}
                unread={plural(row.total, 'phrase', 'phrases')}
                next={isNext(row, standing)}
              />
            ) : (
              sweepRow(row, isNext(row, standing))
            ),
          )}
        </Rows>
      </section>
    );
  };
  return (
    <>
      <Headline {...head} />
      <p className="mt-4 max-w-160 text-lead text-muted">{t(frames.frames > 0 ? EXPLAIN_THREE : EXPLAIN_TWO)}</p>
      {block(t('Par situation'), 'situation')}
      {block(t('Par intention'), 'family')}
      {frames.frames > 0 && (
        <section className="mt-11">
          <h2 className="text-lead font-title">{t('Par tournure')}</h2>
          <Rows>
            <ListRow
              row={frames}
              href={formatRoute({ view: 'phrase-frames' })}
              label={t('Les tournures')}
              description={t(FRAMES_DESCRIPTION)}
              drawing={FRAMES_PAGE}
              way={frames.frames > 1 ? t('Voir les {n} tournures', { n: num(frames.frames) }) : t('Voir la tournure')}
              unread={plural(frames.total, 'exemple', 'exemples')}
            />
          </Rows>
        </section>
      )}
      <PhraseLegend note={t('Ordre estimé · {source}.', { source: t(SOURCE) })} />
    </>
  );
}

/** The page of a family: its intentions, each a list. A family with none goes back to the library. */
export function FamilyScreen({ id }: { id: string }) {
  const { library, phrases } = useFluo();
  const family = (library.families as { id: string; label: string; description?: string }[]).find((f) => f.id === id);
  const acts = familyActs(library, phrases, id) as Row[];
  if (!family || !acts.length) return <Navigate to="/phrases" replace />;
  return (
    <>
      <SubHead title={family.label} description={family.description} />
      <ul className="mt-6 border-b border-rule">{acts.map((act) => sweepRow(act))}</ul>
      <PhraseLegend />
    </>
  );
}

/** The index of frames: the English mould is the name, its French the line under it. */
export function FramesScreen() {
  const { library, phrases } = useFluo();
  const frames = frameLists(library, phrases) as Frame[];
  if (!frames.length) return <Navigate to="/phrases" replace />;
  return (
    <>
      <SubHead title={t('Par tournure')} description={t(FRAMES_DESCRIPTION)} />
      <ul className="mt-6 border-b border-rule">
        {frames.map((frame) => (
          <ListRow
            key={frame.id}
            row={frame}
            href={formatRoute({ view: 'phrase-list', kind: 'frame', id: frame.id })}
            label={frame.en}
            labelLang="en"
            description={frame.fr}
            drawing={pageKey(frame)}
            way={sweepWay(frame)}
            unread={plural(frame.total, 'exemple', 'exemples')}
            compact
          />
        ))}
      </ul>
      <PhraseLegend />
    </>
  );
}
