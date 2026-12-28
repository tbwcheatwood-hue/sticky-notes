import { app } from 'electron';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { emptyStore, parseStoreFile, type LoadedStore, type StoreFile } from '../shared/types.js';

function storePath(): string {
  return path.join(app.getPath('userData'), 'notes.json');
}

function corruptBackupPath(): string {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  return path.join(app.getPath('userData'), `notes.corrupt-${stamp}.json`);
}

/**
 * Load the notes file. Missing file -> empty store (existed: false).
 * Corrupt / invalid file -> renamed to a timestamped backup, then an empty
 * clean store is returned so the app never crashes on bad data.
 */
export async function loadStore(): Promise<LoadedStore> {
  const file = storePath();
  let raw: string;
  try {
    raw = await fs.readFile(file, 'utf-8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return { ...emptyStore(), existed: false };
    }
    throw err;
  }
  try {
    const parsed = parseStoreFile(JSON.parse(raw) as unknown);
    if (!parsed) throw new Error('Store failed validation');
    return { ...parsed, existed: true };
  } catch {
    try {
      await fs.rename(file, corruptBackupPath());
    } catch {
      // Backup is best-effort; still start clean rather than crash.
    }
    return { ...emptyStore(), existed: true };
  }
}

/** Atomic write: temp file + rename, so a crash mid-write never truncates notes. */
export async function saveStore(store: StoreFile): Promise<void> {
  const file = storePath();
  const tmp = `${file}.tmp-${process.pid}`;
  await fs.writeFile(tmp, JSON.stringify(store, null, 2), 'utf-8');
  await fs.rename(tmp, file);
}

export function userDataDir(): string {
  return app.getPath('userData');
}
