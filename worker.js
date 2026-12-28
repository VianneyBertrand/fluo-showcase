// Cloudflare Worker: the API on /api/* (accounts in D1, answers in R2), the site files (dist/) for everything else.
// RESEND_API_KEY is a Worker secret; without it no login link is ever sent (see lib/handlers.js).
import { apiRoutes } from './lib/handlers.js';
import { accountsRepo } from './lib/accounts.js';
import { resendMailer } from './lib/mail.js';
import { r2Storage, accountKey } from './lib/r2-storage.js';

// The preview of a branch (PREVIEW, in the previews block of wrangler.jsonc) has no database and no bucket, on purpose
// (27/12/2026): it can never reach a real account or real answers. Nobody is signed in there, so the app opens as a
// visitor. The flag is explicit: online, a missing database stays an error, never "signed out" (see chooseStore()).
function routePreview(request, env) {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
  return Response.json({ error: 'Pas de compte sur un aperçu.' }, { status: pathname === '/api/me' ? 401 : 503 });
}

export function routeRequest(request, env) {
  if (env.PREVIEW) return routePreview(request, env);
  const routes = apiRoutes({
    accounts: accountsRepo(env.DB),
    storageFor: (id) => r2Storage(env.PROGRESS, accountKey(id)),
    // fetch is looked up at call time, so it is always called as a plain global.
    mailer: env.RESEND_API_KEY
      ? resendMailer({ apiKey: env.RESEND_API_KEY, from: env.MAIL_FROM, fetch: (...args) => fetch(...args) })
      : undefined,
    loginUrl: (req, token) => `${new URL(req.url).origin}/#/connexion/${token}`,
  });
  const route = routes[new URL(request.url).pathname];
  if (!route) return env.ASSETS.fetch(request);
  const handler = route[request.method];
  return handler ? handler(request) : new Response(null, { status: 405 });
}

export default { fetch: routeRequest };
