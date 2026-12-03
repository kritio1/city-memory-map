import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';
import { createSeedData } from './seed.js';

let cache = null;
let queue = Promise.resolve();

async function ensureDir() {
  await fs.mkdir(path.dirname(config.dataFile), { recursive: true });
}

async function load() {
  if (cache) return cache;
  await ensureDir();
  try {
    cache = JSON.parse(await fs.readFile(config.dataFile, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
    cache = createSeedData();
    await persist();
  }
  return cache;
}

async function persist() {
  await fs.mkdir(path.dirname(config.dataFile), { recursive: true });
  const tmp = `${config.dataFile}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(cache, null, 2), 'utf8');
  await fs.rename(tmp, config.dataFile);
}

/** 串行化写操作，避免并发请求互相覆盖 */
function mutate(fn) {
  const result = queue.then(async () => {
    const db = await load();
    const value = await fn(db);
    await persist();
    return value;
  });
  queue = result.catch(() => {});
  return result;
}

export const store = { read: load, mutate };
