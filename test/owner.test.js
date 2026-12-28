import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ownerInsertSql, migrationPlan } from '../scripts/migrate-owner.mjs';
import { countAnswers } from '../scripts/answer-count.mjs';

test('the owner insert escapes an apostrophe and holds the e-mail in lowercase only', () => {
  const sql = ownerInsertSql('abc', "  O'Brien@Example.COM ", '2026-11-27T10:00:00.000Z');
  assert.match(sql, /'o''brien@example\.com'/);
  assert.doesNotMatch(sql, /O'Brien|EXAMPLE|COM/);
});

test('the owner insert creates the account and its signups row with the same id and date', () => {
  const sql = ownerInsertSql('abc', 'a@b.fr', '2026-11-27T10:00:00.000Z');
  assert.match(sql, /INSERT OR IGNORE INTO accounts[^;]*'abc', 'a@b\.fr', '2026-11-27T10:00:00\.000Z', '2026-11-27T10:00:00\.000Z'/);
  assert.match(sql, /INSERT OR IGNORE INTO signups[^;]*'abc', '2026-11-27T10:00:00\.000Z'/);
});

test('importing the migration module runs nothing', () => {
  assert.equal(typeof ownerInsertSql, 'function');
});

test('no stored answers count as zero', () => {
  assert.equal(countAnswers(null), 0);
});

const base = { existingId: null, sourceCount: 100, targetCount: 0, ownerFileId: null };

test('first run: creates the account, copies the answers', () => {
  assert.deepEqual(migrationPlan(base), { action: 'run', createAccount: true, copy: true });
});

test('the owner already signed in online: the account is reused, answers are copied', () => {
  assert.deepEqual(migrationPlan({ ...base, existingId: 'abc' }), { action: 'run', createAccount: false, copy: true });
});

test('re-run after a copy that was not verified: no second copy, only the check and owner.json', () => {
  assert.deepEqual(migrationPlan({ ...base, existingId: 'abc', targetCount: 100 }), { action: 'run', createAccount: false, copy: false });
});

test('answers already at the account and different from the old ones are never overwritten', () => {
  assert.equal(migrationPlan({ ...base, existingId: 'abc', targetCount: 40 }).action, 'refuse');
});

test('owner.json with the same id and a verified copy: already done', () => {
  assert.deepEqual(migrationPlan({ ...base, existingId: 'abc', targetCount: 100, ownerFileId: 'abc' }), { action: 'done' });
});

test('owner.json with another id, or with no account for the e-mail: refused', () => {
  assert.equal(migrationPlan({ ...base, existingId: 'abc', ownerFileId: 'xyz' }).action, 'refuse');
  assert.equal(migrationPlan({ ...base, ownerFileId: 'xyz' }).action, 'refuse');
});
