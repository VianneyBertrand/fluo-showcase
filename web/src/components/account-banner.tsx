import { useState } from 'react';
import { shouldOfferAccount } from '../../../lib/account-prompt.js';
import { t } from '../../../lib/i18n.js';
import { formatRoute } from '../../../lib/route.js';
import { Button, buttonVariants } from './ui/button';
import { Icon } from './ui/icon';
import { useFluo } from '@/data/fluo';
import { remember, remembered } from '@/data/preferences';

// Not the name of the first offer of an account: closing that one said nothing about where the answers are.
const DISMISSED = 'account-banner-dismissed';

/**
 * Across the top of a screen: a visitor who has answered something is told where the answers are, and how to keep them.
 * Closed once, it does not come back on this device (decisions of 27/11 and 27/12/2026). Grey, never yellow.
 */
export function AccountBanner() {
  const { visitor, progress } = useFluo();
  const [shown, setShown] = useState(() => shouldOfferAccount(visitor ? 'visitor' : 'other', progress, remembered(DISMISSED, ['1', ''], '') === '1'));
  if (!shown) return null;
  return (
    <aside className="border-b border-rule bg-soft max-sm:mt-3.5 max-sm:border-t">
      <div className="mx-auto flex max-w-240 items-center gap-x-3 px-4 py-2.5 sm:px-8 lg:px-10">
        <p className="min-w-0 flex-1 text-pretty">
          <span className="font-semibold">{t('Tes réponses sont seulement sur cet appareil.')}</span>{' '}
          {/* On a phone the button says it: the banner stays short. */}
          <span className="max-sm:hidden">{t('Crée un compte gratuit pour ne pas les perdre.')}</span>
        </p>
        <a className={buttonVariants({ variant: 'outline', size: 'sm', className: 'bg-paper' })} href={formatRoute({ view: 'login' })}>
          {t('Créer un compte')}
        </a>
        <Button
          variant="quiet"
          size="icon"
          className="-mr-2"
          aria-label={t('Fermer')}
          onClick={() => {
            remember(DISMISSED, '1');
            setShown(false);
          }}
        >
          <Icon name="close" />
        </Button>
      </div>
    </aside>
  );
}
