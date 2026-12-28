import { t } from '../../../lib/i18n.js';
import { Button } from './ui/button';

/** A screen whose files did not come (a weak network): it says so, and offers to ask again. */
export function LoadError({ onRetry = () => location.reload() }: { onRetry?: () => void }) {
  return (
    <div role="alert" className="mt-7">
      <p className="text-muted">{t('La page n’a pas pu se charger. Vérifie ta connexion.')}</p>
      <Button variant="outline" size="lg" className="mt-4" onClick={onRetry}>
        {t('Réessayer')}
      </Button>
    </div>
  );
}
