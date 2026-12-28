import { useActionState } from 'react';
import { t } from '../../../lib/i18n.js';
import { formatRoute } from '../../../lib/route.js';
import { Button, buttonVariants } from '@/components/ui/button';
import { openSession } from '@/data/session';
import { cn } from '@/lib/utils';
import { FormError, SignInPage } from './sign-in-page';

type Outcome = Awaited<ReturnType<typeof openSession>>;

/**
 * The link received by e-mail. Opening it uses nothing: only the button does, or a mail scanner that follows links would
 * use it up.
 */
export function LinkScreen({ token, outcome: start }: { token: string; outcome?: Outcome }) {
  const [outcome, open, opening] = useActionState(() => openSession(token), start);
  return (
    <SignInPage title={t('Se connecter à Fluo')}>
      {outcome === 'expired' ? (
        <>
          <FormError>{t('Ce lien a expiré ou a déjà servi.')}</FormError>
          <a className={cn(buttonVariants(), 'h-10')} href={formatRoute({ view: 'login' })}>
            {t('Demander un autre lien')}
          </a>
        </>
      ) : (
        <form action={open} className="grid gap-3.5">
          <Button type="submit" className="h-10" disabled={opening || outcome === 'open'}>
            {t('Se connecter')}
          </Button>
          <FormError>{outcome === 'unreachable' ? t('Le serveur ne répond pas. Réessaie dans un instant.') : undefined}</FormError>
        </form>
      )}
    </SignInPage>
  );
}
