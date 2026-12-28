import { readFileSync } from 'node:fs';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { setLang } from '../../../lib/i18n.js';

/** What a whole screen needs from the browser in a test: English, the files of data/, a screen without a mouse. */
export function setUpBrowser() {
  beforeEach(() => {
    setLang('en');
    // The dictionaries are fetched once for the whole file: real from the start.
    vi.stubGlobal('fetch', async (url: string) => {
      const name = /\/data\/([\w-]+\.json)/.exec(url)?.[1];
      return new Response(name ? readFileSync(`data/${name}`, 'utf8') : '{}');
    });
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('scrollTo', () => {});
  });
  afterEach(() => {
    cleanup();
    setLang('fr');
    vi.unstubAllGlobals();
  });
}
