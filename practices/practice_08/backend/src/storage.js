import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

/**
 * Persistent JSON-file storage with serialized write queue.
 */
export function createFileStorage(filePath) {
  let writeChain = Promise.resolve();

  async function readRuns() {
    try {
      const content = await readFile(filePath, 'utf-8');
      const parsed = JSON.parse(content);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        return [];
      }
      throw err;
    }
  }

  async function writeRuns(runs) {
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, JSON.stringify(runs, null, 2), 'utf-8');
  }

  function enqueue(operation) {
    const result = writeChain.then(operation, operation);
    writeChain = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  return {
    async getAll() {
      await writeChain;
      const runs = await readRuns();
      return runs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    },

    async getById(id) {
      const runs = await this.getAll();
      return runs.find((run) => run.id === id) ?? null;
    },

    async create(run) {
      return enqueue(async () => {
        const runs = await readRuns();
        runs.unshift(run);
        await writeRuns(runs);
        return run;
      });
    },

    async updateById(id, updater) {
      return enqueue(async () => {
        const runs = await readRuns();
        const index = runs.findIndex((run) => run.id === id);
        if (index === -1) {
          return null;
        }
        const updated = updater(runs[index]);
        runs[index] = updated;
        await writeRuns(runs);
        return updated;
      });
    },

    async deleteById(id) {
      return enqueue(async () => {
        const runs = await readRuns();
        const index = runs.findIndex((run) => run.id === id);
        if (index === -1) {
          return false;
        }
        runs.splice(index, 1);
        await writeRuns(runs);
        return true;
      });
    },

    async clear() {
      return enqueue(async () => {
        await writeRuns([]);
      });
    },
  };
}
