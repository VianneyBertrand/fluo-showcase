import { useEffect } from 'react';
import { num, t } from '../../../lib/i18n.js';
import { ABOUT, LEVEL_NAME, dateText, label, levelHeadline, mistakesText, setName } from '../../../lib/levels-view.js';
import { LEVELS, overview } from '../../../lib/levels.js';
import { Headline } from '@/components/headline';
import { LinkTabs } from '@/components/ui/link-tabs';
import { Count, Row } from '@/components/work';
import { LoadError } from '@/components/load-error';
import { useFluo } from '@/data/fluo';
import { useLevels, type Bilingual, type Exercise, type LevelId } from '@/data/levels';
import { remember, remembered } from '@/data/preferences';
import type { LevelResult } from '@/data/types';

type SetState = Exercise & { result: LevelResult | null; inProgress: { answered: number; total: number } | null };

interface Rule {
  id: string;
  title: Bilingual;
  about: string;
  asked: number;
  right: number;
}

interface Overview {
  sets: SetState[];
  total: number;
  done: number;
  mistakes: number;
  skills: { id: string; fr: string; en: string; rules: Rule[] }[];
}

/** One set: its name, when it was last done and how, its last score, and its entry. */
function SetRow({ set }: { set: SetState }) {
  const { result, inProgress } = set;
  let where = '';
  if (inProgress) where = t('En cours, {answered} sur {total}', { answered: num(inProgress.answered), total: num(inProgress.total) });
  else if (result) where = t('Fait le {date}, {mistakes}', { date: dateText(result.at), mistakes: mistakesText(result.missed.length) });
  const action = () => {
    if (inProgress) return t('Reprendre');
    return result ? t('Refaire') : t('Commencer');
  };
  return (
    <Row
      name={setName(set)}
      where={where}
      figure={result ? <Count seen={result.score} total={result.total} /> : <small className="text-body font-normal text-muted">{t('{n} questions', { n: num(set.questions.length) })}</small>}
      value={result?.total ? result.score / result.total : 0}
      href={`#/test/${set.level}/${set.number}`}
      action={action()}
    />
  );
}

/** One rule: what it covers, and how many of its questions were right in the sets done. */
function RuleRow({ rule }: { rule: Rule }) {
  return (
    <Row
      name={label(rule.title)}
      where={
        <span lang="en" className="font-serif text-lead">
          {rule.about}
        </span>
      }
      figure={rule.asked ? <Count seen={rule.right} total={rule.asked} /> : <small className="text-body font-normal text-muted">{t('Pas encore testée')}</small>}
      value={rule.asked ? rule.right / rule.asked : 0}
    />
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10 sm:mt-12">
      <h2 className="mb-3 text-lead font-title">{title}</h2>
      <ul className="border-b border-rule">{children}</ul>
    </section>
  );
}

/** The level tests (decisions of 19/12/2026): what was done, the sets, then what they say of each rule. */
export function LevelsScreen({ level }: { level?: string }) {
  const { progress } = useFluo();
  const { levels, failed } = useLevels();
  // #/test opens the level last seen.
  const open = (level ?? remembered('level', LEVELS as LevelId[], 'b2')) as LevelId;
  useEffect(() => remember('level', open), [open]);
  if (failed) return <LoadError />;
  if (!levels) return null;
  const views = Object.fromEntries((LEVELS as LevelId[]).map((id) => [id, overview(levels[id], progress.levels, progress.levelRuns) as Overview])) as Record<LevelId, Overview>;
  const view = views[open];
  const head = levelHeadline(view, open) as { lead: string; count: string | null; rest: string | null };
  return (
    <>
      <Headline {...head} />
      <div className="mt-6">
        <LinkTabs
          label={t('Niveaux')}
          tabs={(LEVELS as LevelId[]).map((id) => ({ to: `/test/${id}`, label: LEVEL_NAME[id], count: `${num(views[id].done)}/${num(views[id].total)}`, current: id === open }))}
        />
      </div>
      <p className="mt-5 text-lead text-muted">{ABOUT[open]()}</p>
      <Block title={t('Séries')}>
        {view.sets.map((set) => (
          <SetRow key={set.id} set={set} />
        ))}
      </Block>
      {view.skills.map((skill) => (
        <Block key={skill.id} title={label(skill)}>
          {skill.rules.map((rule) => (
            <RuleRow key={rule.id} rule={rule} />
          ))}
        </Block>
      ))}
    </>
  );
}
