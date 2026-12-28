import { isSessionChange } from '../../../lib/store.js';
import type { Saver } from './saver';
import type { Store } from './types';

// The version online, written by the build (version.json); null on the local server, which has none.
const siteVersion = () =>
  fetch('/version.json', { cache: 'no-store' })
    .then((response) => (response.ok ? (response.json() as Promise<{ version?: string }>) : null))
    .then((body) => body?.version ?? null)
    .catch(() => null);

/**
 * A link to another page (the demo, the privacy page) unloads this one, and the browser may cancel a save on its way: the
 * answers go first. If they cannot, the page stays, and says why.
 */
async function leaveFor(saver: Saver, url: string) {
  await saver.flush();
  if (!saver.isDirty()) location.assign(url);
}

/**
 * What the browser tells the app: leaving the tab sends the answers still waiting; coming back to a
 * phone tab kept for days reloads it when a newer version is out; a sign-in or sign-out in another tab starts over.
 * Returns the function that stops listening.
 */
export function listenToBrowser(saver: Saver, store: Store) {
  const loadedVersion = siteVersion();
  async function reloadIfOutdated() {
    const [loaded, online] = await Promise.all([loadedVersion, siteVersion()]);
    if (!loaded || !online || loaded === online) return;
    await saver.flush();
    if (!saver.isDirty()) location.reload();
  }
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') void saver.flush();
    else void reloadIfOutdated();
  };
  // Back from another page, the browser may show this page as it was left: the answers given there since would be
  // overwritten by the next one. It reads them again.
  const onPageShow = (event: PageTransitionEvent) => {
    if (event.persisted && !saver.isDirty()) location.reload();
  };
  const onClick = (event: MouseEvent) => {
    const link = (event.target as Element).closest('a');
    const stays = !link || link.target === '_blank' || link.getAttribute('href')?.startsWith('#');
    if (stays || event.ctrlKey || event.metaKey || event.shiftKey || !saver.isDirty()) return;
    event.preventDefault();
    void leaveFor(saver, link.href);
  };
  // A visitor tab only keeps its answers in this browser, so it saves them first; an account tab saves nothing.
  const onStorage = async (event: StorageEvent) => {
    if (!isSessionChange(event) || store.demo) return;
    if (store.mode !== 'account') await saver.flush();
    saver.leave();
  };
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pageshow', onPageShow);
  window.addEventListener('storage', onStorage);
  document.addEventListener('click', onClick);
  return () => {
    document.removeEventListener('click', onClick);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pageshow', onPageShow);
    window.removeEventListener('storage', onStorage);
  };
}
