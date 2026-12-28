import { t } from '../../../lib/i18n.js';
import { formatRoute } from '../../../lib/route.js';
import { Icon } from '@/components/ui/icon';

// In the sidebar, a line like those of the navigation above it: same height, same drawing, same edge.
const ENTRY =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-control px-2 font-title whitespace-nowrap text-ink hover:bg-hover lg:h-8.5 lg:gap-2.5 lg:px-2.5 lg:text-body lg:font-medium';

/** The word alone on a phone, the drawing alone where the sidebar is a rail, both in the sidebar. */
function EntryLabel({ children }: { children: string }) {
  return (
    <>
      <Icon name="person" className="text-muted max-sm:hidden" />
      <span className="sm:max-lg:sr-only">{children}</span>
    </>
  );
}

/** The way in for a visitor. Where the answers are kept is said by the banner (components/account-banner.tsx). */
export function VisitorEntry() {
  return (
    <a href={formatRoute({ view: 'login' })} className={ENTRY}>
      <EntryLabel>{t('Se connecter')}</EntryLabel>
    </a>
  );
}

const CHOICE = 'h-8 rounded-control px-2 text-left text-body font-medium hover:bg-hover';

/**
 * Whose account it is, and the two ways out of it. The browser opens and closes it by itself (Escape, a touch outside)
 * and tells screen readers which.
 * Source: https://developer.mozilla.org/en-US/docs/Web/API/Popover_API
 */
export function AccountMenu({ email, onLeave }: { email: string; onLeave: (options: { deleting: boolean }) => void }) {
  const deleteAccount = () => {
    if (confirm(t("Supprimer ton compte et toutes tes réponses\u00a0? C'est définitif."))) onLeave({ deleting: true });
  };
  return (
    <>
      <button type="button" popoverTarget="account-menu" className={ENTRY}>
        <EntryLabel>{t('Compte')}</EntryLabel>
      </button>
      <div id="account-menu" popover="auto" className="account-place w-56 lg:w-52 rounded-button border border-rule-strong bg-paper p-1.5 text-ink shadow-card open:grid">
        <p className="px-2 py-1.5 text-caption wrap-anywhere text-muted">{email}</p>
        <button type="button" className={CHOICE} onClick={() => onLeave({ deleting: false })}>
          {t('Se déconnecter')}
        </button>
        <button type="button" className={`${CHOICE} text-danger`} onClick={deleteAccount}>
          {t('Supprimer mon compte')}
        </button>
      </div>
    </>
  );
}
