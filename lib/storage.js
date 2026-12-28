// Where the answers live locally: data/local/progress/<accountId>.json (online: lib/r2-storage.js).
// Reads null when nothing has been saved yet.
import { readFile, writeFile, rename, unlink, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

export function fileStorage(path) {
  return {
    async read() {
      try {
        return JSON.parse(await readFile(path, 'utf8'));
      } catch (error) {
        if (error.code === 'ENOENT') return null;
        throw error;
      }
    },
    async write(progress) {
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path + '.tmp', JSON.stringify(progress, null, 1));
      await rename(path + '.tmp', path);
    },
    async remove() {
      try {
        await unlink(path);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    },
  };
}
