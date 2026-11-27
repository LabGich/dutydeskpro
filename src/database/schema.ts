
import type { NitroSQLiteConnection } from 'react-native-nitro-sqlite';

export async function runMigrations(
  db: NitroSQLiteConnection,
): Promise<void> {
  const result = await db.executeAsync<{ user_version: number }>(
    'PRAGMA user_version',
  );

  const currentVersion = result.rows.item(0)?.user_version ?? 0;

  // Migration 1: Officers and workplaces.
  if (currentVersion < 1) {
    await db.executeBatchAsync([
      {
        query: `
          CREATE TABLE IF NOT EXISTS officers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            service_number TEXT UNIQUE,
            full_name TEXT NOT NULL,
            rank TEXT NOT NULL,
            is_active INTEGER NOT NULL DEFAULT 1
              CHECK (is_active IN (0, 1)),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
          )
        `,
      },
      {
        query: `
          CREATE INDEX IF NOT EXISTS idx_officers_full_name
          ON officers(full_name)
        `,
      },
      {
        query: `
          CREATE TABLE IF NOT EXISTS workplaces (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            description TEXT,
            is_active INTEGER NOT NULL DEFAULT 1
              CHECK (is_active IN (0, 1)),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
          )
        `,
      },
      {
        query: 'PRAGMA user_version = 1',
      },
    ]);
  }

  // Migration 2: Duty rosters and assignments.
  if (currentVersion < 2) {
    await db.executeBatchAsync([
      {
        query: `
          CREATE TABLE IF NOT EXISTS duty_rosters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            duty_date TEXT NOT NULL,
            shift_type TEXT NOT NULL
              CHECK (shift_type IN ('DAY', 'NIGHT')),
            main_place TEXT NOT NULL,
            notes TEXT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
          )
        `,
      },
      {
        query: `
          CREATE INDEX IF NOT EXISTS idx_duty_rosters_date
          ON duty_rosters(duty_date)
        `,
      },
      {
        query: `
          CREATE TABLE IF NOT EXISTS duty_assignments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            roster_id INTEGER NOT NULL,
            officer_id INTEGER NOT NULL,
            workplace_id INTEGER NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (roster_id)
              REFERENCES duty_rosters(id) ON DELETE RESTRICT,
            FOREIGN KEY (officer_id)
              REFERENCES officers(id) ON DELETE RESTRICT,
            FOREIGN KEY (workplace_id)
              REFERENCES workplaces(id) ON DELETE RESTRICT,
            UNIQUE (roster_id, officer_id)
          )
        `,
      },
      {
        query: `
          CREATE INDEX IF NOT EXISTS idx_assignments_roster
          ON duty_assignments(roster_id)
        `,
      },
      {
        query: `
          CREATE INDEX IF NOT EXISTS idx_assignments_officer
          ON duty_assignments(officer_id)
        `,
      },
      {
        query: 'PRAGMA user_version = 2',
      },
    ]);
  }
}
