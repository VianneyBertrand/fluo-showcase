import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldOfferAccount } from '../lib/account-prompt.js';
import { emptyProgress, setStatus, withSheet, withPhraseSheet, STATUS } from '../lib/vocab.js';

const AT = '2026-11-27T10:00:00.000Z';
const withWord = withSheet(emptyProgress(), 'nation', setStatus(emptyProgress().lists.nation, 'time', STATUS.UNKNOWN, AT));
const withPhrase = withPhraseSheet(emptyProgress(), setStatus(emptyProgress().phrases, 'p-1', STATUS.KNOWN, AT));

// Decision of 27/11/2026 (accounts): the prompt to create an account is for a visitor who has something to lose.
test('a visitor with a word answer, or a phrase answer, is offered an account', () => {
  assert.equal(shouldOfferAccount('visitor', withWord, false), true);
  assert.equal(shouldOfferAccount('visitor', withPhrase, false), true);
});

test('a level test counts too, finished or only started', () => {
  assert.equal(shouldOfferAccount('visitor', { ...emptyProgress(), levels: { 'b2-set-1': { score: 5, total: 8, at: AT, missed: [] } } }, false), true);
  assert.equal(shouldOfferAccount('visitor', { ...emptyProgress(), levelRuns: { 'b2-set-1': { answers: { 'b2-1': 0 }, at: AT } } }, false), true);
});

test('nobody else is offered one: not the demo, not an account, not a visitor without answers', () => {
  assert.equal(shouldOfferAccount('demo', withWord, false), false);
  assert.equal(shouldOfferAccount('account', withWord, false), false);
  assert.equal(shouldOfferAccount('visitor', emptyProgress(), false), false);
  assert.equal(shouldOfferAccount('visitor', null, false), false);
});

test('once closed on this device, the prompt stays closed', () => {
  assert.equal(shouldOfferAccount('visitor', withWord, true), false);
});
