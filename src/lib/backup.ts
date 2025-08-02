import type { AppState } from './types';

const APP = 'pack-it-up';
export const BACKUP_VERSION = 1;

export type Backup = { app: typeof APP; version: number; exportedAt: string; state: AppState };

export function makeBackup(state: AppState, now = new Date()): string {
  const backup: Backup = { app: APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), state };
  return JSON.stringify(backup, null, 2);
}

export function backupFileName(now = new Date()): string {
  return `pack-it-up-backup-${now.toISOString().slice(0, 10)}.json`;
}

/**
 * Reads a backup file's text. Throws an Error with a message fit to show the
 * user when it isn't a Pack It Up backup.
 */
export function parseBackup(text: string): Partial<AppState> {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('That file isn’t a Pack It Up backup.');
  }
  const b = data as Partial<Backup>;
  if (b?.app !== APP || typeof b.state !== 'object' || b.state === null) {
    throw new Error('That file isn’t a Pack It Up backup.');
  }
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION) {
    throw new Error('This backup was made by a newer version of Pack It Up. Update the app and try again.');
  }
  const s = b.state as Partial<AppState>;
  if (!Array.isArray(s.bundles) || !Array.isArray(s.trips)) {
    throw new Error('This backup looks damaged — it has no bundles or trips.');
  }
  return s;
}
