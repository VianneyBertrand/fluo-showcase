import { useActionState, useEffect, useRef } from 'react';
import { t, tx } from '../../../lib/i18n.js';
import { Button } from '@/components/ui/button';
import { useFluo } from '@/data/fluo';
import { askForLink, type LinkAnswer } from '@/data/session';
import { FormError, SignInPage } from './sign-in-page';

const ERRORS: Record<Exclude<LinkAnswer, 'sent'>, string> = {
  'too-many': tx('Trop de demandes. Réessaie dans une heure.'),
  invalid: tx("Cette adresse e-mail n'a pas l'air valide."),
  unreachable: tx('Le serveur ne répond pas. Réessaie dans un instant.'),
};

interface Asked {
  email: string;
  answer?: LinkAnswer;
}

/** An e-mail address asks for a link; once asked, the screen says to look in the mailbox. */
export function SignInScreen({ asked = { email: '' } }: { asked?: Asked }) {
  const { lang } = useFluo();
  // Source: https://react.dev/reference/react/useActionState
  const [{ email, answer }, ask, asking] = useActionState(async (_: Asked, form: FormData): Promise<Asked> => {
    const address = String(form.get('email'));
    return { email: address, answer: await askForLink(address, lang) };
  }, asked);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus(), []);

  return (
    <SignInPage title={t('Se connecter')}>
      {answer === 'sent' ? (
        <output className="text-lead">{t("Regarde ta boîte mail\u00a0: un lien t'attend. Il marche 15 minutes.")}</output>
      ) : (
        <form action={ask} className="grid gap-3.5">
          <p className="text-muted">{t('Entre ton adresse e-mail\u00a0: tu reçois un lien pour te connecter, sans mot de passe.')}</p>
          <input
            ref={field}
            type="email"
            name="email"
            autoComplete="email"
            required
            defaultValue={email}
            aria-label={t('Adresse e-mail')}
            placeholder={t('Adresse e-mail')}
            className="h-10 rounded-button border border-rule-strong bg-paper px-3 text-lead placeholder:text-muted"
          />
          <Button type="submit" className="h-10" disabled={asking}>
            {t('Recevoir un lien')}
          </Button>
          <FormError>{answer && t(ERRORS[answer])}</FormError>
        </form>
      )}
      <p className="text-muted">
        <a href="?demo" className="underline underline-offset-2">
          {t('Essayer la démo')}
        </a>
        {' · '}
        <a href="/privacy.html" className="underline underline-offset-2">
          {t('Confidentialité')}
        </a>
      </p>
    </SignInPage>
  );
}
