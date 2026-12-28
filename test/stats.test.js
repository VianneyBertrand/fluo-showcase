import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STATS_SQL, formatStats } from '../lib/stats.js';

test('formatStats prints one line per week with the share who came back', () => {
  const out = formatStats([{ week: '2026-W48', created: 12, returned: 5 }]);
  assert.equal(out, '2026-W48  12 comptes  5 revenus (42 %)');
});

test('a week with nobody back says 0 revenus (0 %)', () => {
  assert.equal(formatStats([{ week: '2026-W49', created: 3, returned: 0 }]), '2026-W49  3 comptes  0 revenus (0 %)');
});

test('no signup at all says so', () => {
  assert.equal(formatStats([]), 'Aucun compte.');
});

test('the stats query reads signups only, never the e-mails', () => {
  assert.match(STATS_SQL, /FROM signups/);
  assert.doesNotMatch(STATS_SQL, /accounts|email/i);
});
