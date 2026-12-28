// Where the answers live online: one object per account in the R2 bucket bound as PROGRESS (see wrangler.jsonc),
// at users/<accountId>/progress.json. R2 reads back a write at once, so a reload never sees answers older than the last save.
// PROGRESS_KEY is the old single shared object, only kept for the migration of the first answers.
export const PROGRESS_KEY = 'progress.json';

export const accountKey = (accountId) => `users/${accountId}/progress.json`;

export function r2Storage(bucket, key) {
  return {
    async read() {
      const object = await bucket.get(key);
      return object ? object.json() : null;
    },
    async write(progress) {
      await bucket.put(key, JSON.stringify(progress), { httpMetadata: { contentType: 'application/json' } });
    },
    async remove() {
      await bucket.delete(key);
    },
  };
}
