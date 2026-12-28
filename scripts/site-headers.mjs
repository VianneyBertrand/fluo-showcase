// The headers sent with every page of the site (27/12/2026). Shared by the build (dist/_headers, read by Cloudflare) and by
// the local server, so that the verify script sees what they would block. The API answers do not carry them.

import { SITE_FILES } from './site-files.mjs';

const FONTS = Object.keys(SITE_FILES).filter((path) => path.endsWith('.woff2'));

// A page of Fluo loads and calls Fluo only: a script or a font from anywhere else is refused by the browser. That includes
// the visitor statistics Cloudflare can add to a page: the privacy page promises there are none. Inline styles stay
// allowed: the meters and the word card set their size that way.
const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "form-action 'self'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join('; ');

export const SITE_HEADERS = {
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  // Never no-referrer: it would also blank the Origin header that lib/handlers.js compares.
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

// Storybook writes scripts inside its pages and shows each component in a frame. Allowed for its own addresses, on the
// previews only: they hold no answer and no account.
export const STORYBOOK_HEADERS = {
  ...SITE_HEADERS,
  'Content-Security-Policy': CONTENT_SECURITY_POLICY
    .replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
    .replace("default-src 'none'", "default-src 'none'; frame-src 'self'")
    .replace("frame-ancestors 'none'", "frame-ancestors 'self'"),
  'X-Frame-Options': 'SAMEORIGIN',
};
const changed = Object.entries(STORYBOOK_HEADERS).filter(([name, value]) => SITE_HEADERS[name] !== value);

const block = (path, headers) => `${path}\n${Object.entries(headers).map(([name, value]) => `  ${name}: ${value}\n`).join('')}`;

/** The _headers file of Cloudflare: every rule that matches an address applies. */
export const headersFile = () => [
  block('/*', SITE_HEADERS),
  // Kept a week, so that the letters do not change shape at each visit. By exact name and never immutable: Cloudflare also
  // puts these headers on a 404, and a font missing for a minute must not stay missing.
  ...FONTS.map((path) => block(`/${path}`, { 'Cache-Control': 'public, max-age=604800' })),
  // Search engines must not list the previews of branches (their address is in wrangler.jsonc). fluo.day is not concerned.
  // « ! Name » takes away the value of the rule for every page; both would apply otherwise.
  // Source: https://developers.cloudflare.com/workers/static-assets/headers/
  `https://:branch.previews.fluo.day/storybook/*\n${changed.map(([name, value]) => `  ! ${name}\n  ${name}: ${value}\n`).join('')}`,
  block('https://:branch.previews.fluo.day/*', { 'X-Robots-Tag': 'noindex' }),
].join('\n');
