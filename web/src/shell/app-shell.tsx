import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { t, tx } from '../../../lib/i18n.js';
import type { SaveState } from '@/data/saver';
import type { LeaveProblem } from '@/data/session';
import { cn } from '@/lib/utils';
import { Tag } from '@/components/ui/tag';
import { AccountBanner } from '@/components/account-banner';
import { LanguageSwitch } from '@/components/language-switch';
import { Logo } from '@/components/logo';
import { Toast } from '@/components/toast';
import { useFluo } from '@/data/fluo';
import { AccountMenu, VisitorEntry } from './account-menu';
import { Nav } from './nav';

interface AppShellProps {
  /** The entry of the navigation the screen belongs to. */
  current: string;
  /** An exercise: on a phone nothing but the exercise, the logo and the bar of screens step aside. */
  focus?: boolean;
  /** One step at a time: a narrower column. */
  narrow?: boolean;
  gapCount: string;
  gapCountLabel: string;
  children: ReactNode;
}

const SAVE_TEXT: Record<SaveState, () => string> = {
  idle: () => '',
  saving: () => t('Enregistrement…'),
  saved: () => t('Enregistré'),
  failed: () => t('Non enregistré'),
};

const LEAVE_TEXT: Record<LeaveProblem, string> = {
  unreachable: tx('Le serveur ne répond pas. Réessaie dans un instant.'),
  'answers-lost': tx("Certaines réponses n'ont pas pu être envoyées et n'ont pas été gardées."),
};

/** The frame of every screen: the logo, the screens, who the answers belong to, the language. */
export function AppShell({ current, focus = false, narrow = false, gapCount, gapCountLabel, children }: AppShellProps) {
  const { account, demo, leave, leaving, leaveProblem, saveState, failures } = useFluo();
  const { pathname } = useLocation();
  // One message at a time: the last one.
  const message =
    leaveProblem?.failures === failures
      ? t(LEAVE_TEXT[leaveProblem.reason])
      : t('Réponses non enregistrées : le serveur ne répond pas. Elles repartiront à ton prochain clic.');
  return (
    <>
      <div className="min-h-dvh sm:flex" inert={leaving}>
        <aside className={cn('flex items-center justify-between gap-2 px-4 pt-3.5 sm:sticky sm:top-0 sm:h-dvh sm:w-16 sm:shrink-0 sm:flex-col sm:justify-start sm:overflow-y-auto sm:border-r sm:border-rule sm:bg-desk sm:px-3 sm:pt-4 sm:pb-3 lg:w-58 lg:items-stretch', focus && 'max-sm:hidden')}>
          <Logo folded className="ml-1.5 text-reading sm:mb-5 sm:ml-0 sm:self-center sm:text-title lg:ml-3 lg:self-start" />
          <Nav current={current} count={gapCount} countLabel={gapCountLabel} />
          <div className="flex items-center gap-2 text-caption text-muted sm:mt-auto sm:flex-col sm:pt-3 lg:flex-row lg:flex-wrap">
            <span aria-live="polite" className="sm:max-lg:hidden lg:basis-full lg:px-2.5">
              {SAVE_TEXT[saveState]()}
            </span>
            {!demo && (account ? <AccountMenu email={account.email} onLeave={leave} /> : <VisitorEntry />)}
            {demo && (
              <span className="lg:pl-2.5" title={t("Réponses d'exemple, gardées dans ce navigateur : rien n'est envoyé.")}>
                <Tag strong>{t('Démo')}</Tag>
              </span>
            )}
            <LanguageSwitch className="ml-auto sm:max-lg:ml-0 lg:px-2.5" />
          </div>
        </aside>
        <div className="min-w-0 flex-1 overflow-x-clip">
          {/* Not over an exercise. Decided when a screen opens: a first answer never pushes down the words being read. */}
          {!focus && <AccountBanner key={pathname} />}
          <main className={cn('@container mx-auto px-4 pt-5.5 sm:px-8 sm:pt-9 lg:px-10', narrow ? 'max-w-180' : 'max-w-240', focus ? 'sheet-only-room sm:pb-0' : 'sheet-room')}>{children}</main>
        </div>
      </div>
      <Toast count={failures + (leaveProblem?.count ?? 0)}>{message}</Toast>
    </>
  );
}
