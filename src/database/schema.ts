import type { NitroSQLiteConnection } from 'react-native-nitro-sqlite';

export async function runMigrations(db: NitroSQLiteConnection): Promise<void> {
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

  // Migration 3: Prevent an officer from being assigned
  // to multiple workplaces on the same date and shift.
  if (currentVersion < 3) {
    await db.executeBatchAsync([
      {
        query: `
          CREATE TRIGGER IF NOT EXISTS prevent_duplicate_officer_shift_insert
          BEFORE INSERT ON duty_assignments
          FOR EACH ROW
          WHEN EXISTS (
            SELECT 1
            FROM duty_assignments existing
            INNER JOIN duty_rosters existing_roster
              ON existing_roster.id = existing.roster_id
            INNER JOIN duty_rosters new_roster
              ON new_roster.id = NEW.roster_id
            WHERE existing.officer_id = NEW.officer_id
              AND existing_roster.duty_date = new_roster.duty_date
              AND existing_roster.shift_type = new_roster.shift_type
          )
          BEGIN
            SELECT RAISE(
              ABORT,
              'OFFICER_ALREADY_ASSIGNED_FOR_SHIFT'
            );
          END;
        `,
      },
      {
        query: `
          CREATE TRIGGER IF NOT EXISTS prevent_duplicate_officer_shift_update
          BEFORE UPDATE OF roster_id, officer_id
          ON duty_assignments
          FOR EACH ROW
          WHEN EXISTS (
            SELECT 1
            FROM duty_assignments existing
            INNER JOIN duty_rosters existing_roster
              ON existing_roster.id = existing.roster_id
            INNER JOIN duty_rosters new_roster
              ON new_roster.id = NEW.roster_id
            WHERE existing.officer_id = NEW.officer_id
              AND existing_roster.duty_date = new_roster.duty_date
              AND existing_roster.shift_type = new_roster.shift_type
              AND existing.id != OLD.id
          )
          BEGIN
            SELECT RAISE(
              ABORT,
              'OFFICER_ALREADY_ASSIGNED_FOR_SHIFT'
            );
          END;
        `,
      },
      {
        query: 'PRAGMA user_version = 3',
      },
    ]);
  }

  // Migration 4: An officer may only have one duty allocation
  // per calendar date, regardless of shift or workplace.
  if (currentVersion < 4) {
    await db.executeBatchAsync([
      {
        query: `
          DROP TRIGGER IF EXISTS prevent_duplicate_officer_shift_insert
        `,
      },
      {
        query: `
          DROP TRIGGER IF EXISTS prevent_duplicate_officer_shift_update
        `,
      },
      {
        query: `
          CREATE TRIGGER prevent_duplicate_officer_daily_insert
          BEFORE INSERT ON duty_assignments
          FOR EACH ROW
          WHEN EXISTS (
            SELECT 1
            FROM duty_assignments existing
            INNER JOIN duty_rosters existing_roster
              ON existing_roster.id = existing.roster_id
            INNER JOIN duty_rosters new_roster
              ON new_roster.id = NEW.roster_id
            WHERE existing.officer_id = NEW.officer_id
              AND existing_roster.duty_date = new_roster.duty_date
          )
          BEGIN
            SELECT RAISE(
              ABORT,
              'OFFICER_ALREADY_ASSIGNED_FOR_DATE'
            );
          END;
        `,
      },
      {
        query: `
          CREATE TRIGGER prevent_duplicate_officer_daily_update
          BEFORE UPDATE OF roster_id, officer_id
          ON duty_assignments
          FOR EACH ROW
          WHEN EXISTS (
            SELECT 1
            FROM duty_assignments existing
            INNER JOIN duty_rosters existing_roster
              ON existing_roster.id = existing.roster_id
            INNER JOIN duty_rosters new_roster
              ON new_roster.id = NEW.roster_id
            WHERE existing.officer_id = NEW.officer_id
              AND existing_roster.duty_date = new_roster.duty_date
              AND existing.id != OLD.id
          )
          BEGIN
            SELECT RAISE(
              ABORT,
              'OFFICER_ALREADY_ASSIGNED_FOR_DATE'
            );
          END;
        `,
      },
      {
        query: 'PRAGMA user_version = 4',
      },
    ]);
  }

  // Migration 5: Officer leave/off date ranges.
  if (currentVersion < 5) {
    await db.executeBatchAsync([
      {
        query: `
          CREATE TABLE IF NOT EXISTS officer_absences (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            officer_id INTEGER NOT NULL,
            absence_type TEXT NOT NULL
              CHECK (absence_type IN ('LEAVE', 'OFF')),
            start_date TEXT NOT NULL,
            end_date TEXT NOT NULL,
            notes TEXT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            CHECK (end_date >= start_date),
            FOREIGN KEY (officer_id)
              REFERENCES officers(id) ON DELETE RESTRICT
          )
        `,
      },
      {
        query: `
          CREATE INDEX IF NOT EXISTS idx_officer_absences_dates
          ON officer_absences(officer_id, start_date, end_date)
        `,
      },
      {
        query: 'PRAGMA user_version = 5',
      },
    ]);
  }

  // Migration 6: Local administrator registration.
  if (currentVersion < 6) {
    await db.executeBatchAsync([
      {
        query: `
          CREATE TABLE IF NOT EXISTS administrators (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            first_name TEXT NOT NULL,
            last_name TEXT NOT NULL,
            service_number TEXT NOT NULL UNIQUE,
            platoon_number TEXT NOT NULL,
            officer_id INTEGER NOT NULL UNIQUE,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (officer_id)
              REFERENCES officers(id) ON DELETE RESTRICT
          )
        `,
      },
      {
        query: 'PRAGMA user_version = 6',
      },
    ]);
  }

  // Migration 7: Track actual duty roster edits.
  if (currentVersion < 7) {
    await db.executeBatchAsync([
      {
        query: `
          ALTER TABLE duty_rosters
          ADD COLUMN last_edited_at TEXT
        `,
      },
      {
        query: 'PRAGMA user_version = 7',
      },
    ]);
  }

  // Migration 8: Introduce Force Numbers.
  // Existing officers receive consecutive numbers in registration order.
  if (currentVersion < 8) {
    await db.executeBatchAsync([
      {
        query: `
          ALTER TABLE officers
          ADD COLUMN force_number INTEGER
        `,
      },
      {
        query: `
          UPDATE officers
          SET force_number = (
            SELECT COUNT(*)
            FROM officers AS earlier
            WHERE earlier.id <= officers.id
          )
        `,
      },
      {
        query: `
          CREATE UNIQUE INDEX IF NOT EXISTS idx_officers_force_number
          ON officers(force_number)
        `,
      },
      {
        query: 'PRAGMA user_version = 8',
      },
    ]);
  }

  // Migration 9: Support multiple custom shifts per duty roster.
  if (currentVersion < 9) {
    await db.executeBatchAsync([
      {
        query: `
          CREATE TABLE IF NOT EXISTS duty_shifts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            roster_id INTEGER NOT NULL,
            shift_name TEXT NOT NULL,
            start_time TEXT,
            end_time TEXT,
            sort_order INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (roster_id)
              REFERENCES duty_rosters(id)
              ON DELETE CASCADE
          )
        `,
      },
      {
        query: `
          INSERT INTO duty_shifts (
            roster_id,
            shift_name,
            start_time,
            end_time,
            sort_order
          )
          SELECT
            id,
            shift_type,
            NULL,
            NULL,
            0
          FROM duty_rosters
          WHERE NOT EXISTS (
            SELECT 1
            FROM duty_shifts
            WHERE duty_shifts.roster_id = duty_rosters.id
          )
        `,
      },
      {
        query: `
          ALTER TABLE duty_assignments
          ADD COLUMN shift_id INTEGER
          REFERENCES duty_shifts(id)
          ON DELETE RESTRICT
        `,
      },
      {
        query: `
          UPDATE duty_assignments
          SET shift_id = (
            SELECT duty_shifts.id
            FROM duty_shifts
            WHERE duty_shifts.roster_id = duty_assignments.roster_id
            ORDER BY duty_shifts.sort_order, duty_shifts.id
            LIMIT 1
          )
          WHERE shift_id IS NULL
        `,
      },
      {
        query: `
          CREATE INDEX IF NOT EXISTS idx_duty_shifts_roster
          ON duty_shifts(roster_id, sort_order)
        `,
      },
      {
        query: `
          CREATE INDEX IF NOT EXISTS idx_duty_assignments_shift
          ON duty_assignments(shift_id)
        `,
      },
      {
        query: `
          CREATE TRIGGER IF NOT EXISTS validate_duty_assignment_shift_insert
          BEFORE INSERT ON duty_assignments
          FOR EACH ROW
          WHEN NEW.shift_id IS NULL
            OR NOT EXISTS (
              SELECT 1
              FROM duty_shifts
              WHERE id = NEW.shift_id
                AND roster_id = NEW.roster_id
            )
          BEGIN
            SELECT RAISE(ABORT, 'INVALID_DUTY_SHIFT');
          END
        `,
      },
      {
        query: `
          CREATE TRIGGER IF NOT EXISTS validate_duty_assignment_shift_update
          BEFORE UPDATE OF roster_id, shift_id ON duty_assignments
          FOR EACH ROW
          WHEN NEW.shift_id IS NULL
            OR NOT EXISTS (
              SELECT 1
              FROM duty_shifts
              WHERE id = NEW.shift_id
                AND roster_id = NEW.roster_id
            )
          BEGIN
            SELECT RAISE(ABORT, 'INVALID_DUTY_SHIFT');
          END
        `,
      },
      {
        query: 'PRAGMA user_version = 9',
      },
    ]);
  }
}
