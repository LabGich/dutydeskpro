
import { open } from 'react-native-nitro-sqlite';
import { runMigrations } from './schema';

// One shared connection for the entire application.
const db = open({
  name: 'dutydeskpro.db',
});

let initialisationPromise: Promise<void> | null = null;

/**
 * Initialises the SQLite connection.
 * Safe to call multiple times.
 */
export function initialiseDatabase(): Promise<void> {
  if (!initialisationPromise) {
    initialisationPromise = (async () => {
      // Enforce foreign-key relationships.
      await db.executeAsync('PRAGMA foreign_keys = ON');

      // Improve concurrent read/write behaviour.
      await db.executeAsync('PRAGMA journal_mode = WAL');

      await runMigrations(db);
    })().catch((error: unknown) => {
      initialisationPromise = null;
      throw error;
    });
  }

  return initialisationPromise;
}

/**
 * Returns the shared database connection.
 */
export function getDatabase() {
  return db;
}
