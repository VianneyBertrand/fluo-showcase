import { t } from '../../../lib/i18n.js';
import { formatRoute } from '../../../lib/route.js';
import { cn } from '@/lib/utils';

/** The name of the app under one stroke of the highlighter, the way home. `folded`: the f alone where the sidebar is a rail. */
export function Logo({ folded = false, className }: { folded?: boolean; className?: string }) {
  return (
    <a href={formatRoute({ view: 'home' })} aria-label={t('Fluo, tableau de bord')} className={cn('py-1', className)}>
      <span className="stroke stroke-logo font-title tracking-tight text-fluo-ink">
        f<span className={cn(folded && 'sm:hidden lg:inline')}>luo</span>
      </span>
    </a>
  );
}
