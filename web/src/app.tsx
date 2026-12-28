import { useEffect, useState } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router';
import { num, t } from '../../lib/i18n.js';
import { gapCounts } from '../../lib/dashboard.js';
import { parseRoute } from '../../lib/route.js';
import { FluoProvider, useFluo } from '@/data/fluo';
import { loadDictionaries } from '@/data/dictionaries';
import { loadApp, type AppData } from '@/data/load';
import type { ListId } from '@/data/types';
import { LinkScreen } from '@/account/link-screen';
import { SignInScreen } from '@/account/sign-in-screen';
import { DashboardScreen } from '@/dashboard/dashboard-screen';
import { ExerciseScreen } from '@/exercise/exercise-screen';
import { FamilyScreen, FramesScreen, LibraryScreen } from '@/phrases/library-screens';
import { ListScreen } from '@/phrases/list-screen';
import { LearnScreen } from '@/learn/learn-screen';
import { LevelSetScreen } from '@/levels/level-set-screen';
import { LevelsScreen } from '@/levels/levels-screen';
import { SoundsScreen } from '@/sounds/sounds-screen';
import { WordsScreen } from '@/words/words-screen';
import { GapsScreen } from '@/gaps/gaps-screen';
import { AppShell } from '@/shell/app-shell';

interface AppRoute {
  view: string;
  list?: string;
  band?: number;
  tab?: string;
  kind?: string;
  id?: string;
  word?: string;
  phrase?: string;
  level?: string;
  set?: number;
  token?: string;
}

/** The entry of the navigation a screen belongs to: a band's exercise is part of Mots, a phrase list of Phrases. */
const ENTRY_OF: Record<string, string> = { exercise: 'words', 'phrase-list': 'phrases', 'phrase-family': 'phrases', 'phrase-frames': 'phrases', learn: 'gaps', 'level-set': 'levels' };

function content(route: AppRoute, lang: string) {
  switch (route.view) {
    case 'learn':
      return route.phrase ? (
        <LearnScreen key={route.phrase} phrase={route.phrase} />
      ) : (
        <LearnScreen key={`${route.list} ${route.word}`} list={route.list as ListId} word={route.word as string} />
      );
    case 'levels':
      return <LevelsScreen level={route.level} />;
    case 'level-set':
      return <LevelSetScreen key={`${route.level} ${route.set}`} level={route.level as string} number={route.set as number} />;
    case 'sounds':
      return <SoundsScreen />;
    case 'gaps':
      return <GapsScreen key={`${lang} ${route.tab}`} tab={route.tab === 'learned' ? 'learned' : 'review'} />;
    case 'words':
      return <WordsScreen />;
    case 'exercise':
      return <ExerciseScreen key={`${route.list} ${route.band}`} list={route.list as ListId} band={route.band as number} />;
    case 'phrases':
      return <LibraryScreen />;
    case 'phrase-family':
      return <FamilyScreen id={route.id as string} />;
    case 'phrase-frames':
      return <FramesScreen />;
    case 'phrase-list':
      return <ListScreen key={`${route.kind} ${route.id}`} kind={route.kind as string} id={route.id as string} />;
    default:
      return <DashboardScreen />;
  }
}

/** The screen an address shows, in the frame. The addresses are those of lib/route.js. */
export function Screen() {
  const { pathname } = useLocation();
  const { lang, words, sheet, library, phrases } = useFluo();
  const route = (parseRoute(`#${pathname}`) ?? { view: 'home' }) as AppRoute;
  // A block, not an expression: recent browsers return a promise from scrollTo, which React would take for a cleanup.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  // Signing in: the navigation steps aside.
  if (route.view === 'login') return <SignInScreen />;
  if (route.view === 'login-link') return <LinkScreen key={route.token} token={route.token as string} />;
  const { total } = gapCounts({ words, sheet, library, phrases }) as { total: number };
  return (
    <AppShell
      current={ENTRY_OF[route.view] ?? route.view}
      focus={['exercise', 'phrase-list', 'learn', 'level-set'].includes(route.view)}
      narrow={route.view === 'learn' || route.view === 'level-set'}
      gapCount={total ? num(total) : ''}
      gapCountLabel={total ? t('{n} à revoir', { n: total }) : ''}
    >
      {content(route, lang)}
    </AppShell>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="*" element={<Screen />} />
    </Routes>
  );
}

export function App() {
  const [data, setData] = useState<AppData>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    loadApp().then(setData, (failure: unknown) => setError(failure instanceof Error && failure.message ? ` : ${failure.message}` : ''));
  }, []);
  // After the lists and the answers, so that they do not slow the first screen.
  useEffect(() => {
    if (data) void loadDictionaries();
  }, [data]);
  if (error !== undefined) return <p className="p-4 text-muted">{t('Impossible de charger tes réponses{why}. Recharge la page dans un instant.', { why: error })}</p>;
  if (!data) return null;
  return (
    <FluoProvider data={data}>
      {/* Source: https://reactrouter.com/start/declarative/installation */}
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </FluoProvider>
  );
}
