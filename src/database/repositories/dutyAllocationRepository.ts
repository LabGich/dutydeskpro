import { getDatabase } from '../database';
import type {
  CreateDutyRosterInput,
  DutyRoster,
  DutyRosterAssignment,
} from '../types';

/**
 * Creates a duty roster and all its officer assignments.
 *
 * Everything is saved in one transaction.
 * If any assignment fails, the entire operation rolls back.
 */
export async function createDutyRoster(
  input: CreateDutyRosterInput,
): Promise<number> {
  const db = getDatabase();

  const mainPlace = input.main_place.trim();
  const dutyDate = input.duty_date.trim();

  if (!mainPlace) {
    throw new Error('Main place is required.');
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dutyDate)) {
    throw new Error('Duty date must use YYYY-MM-DD format.');
  }

  const parsedDate = new Date(`${dutyDate}T00:00:00Z`);

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== dutyDate
  ) {
    throw new Error('Please provide a valid duty date.');
  }

  if (!['DAY', 'NIGHT'].includes(input.shift_type)) {
    throw new Error('Invalid duty shift.');
  }

  if (input.assignments.length === 0) {
    throw new Error('Add at least one officer to the roster.');
  }

  // Prevent duplicate officers before starting the transaction.
  const officerIds = input.assignments.map(assignment => assignment.officer_id);

  if (new Set(officerIds).size !== officerIds.length) {
    throw new Error(
      'An officer cannot be assigned more than once in the same roster.',
    );
  }

  // Validate assignment IDs.
  for (const assignment of input.assignments) {
    if (
      !Number.isInteger(assignment.officer_id) ||
      assignment.officer_id <= 0 ||
      !Number.isInteger(assignment.workplace_id) ||
      assignment.workplace_id <= 0
    ) {
      throw new Error('Invalid officer or workplace selection.');
    }
  }

  try {
    return db.transaction(async tx => {
      // Create the roster first.
      const rosterResult = tx.execute(
        `INSERT INTO duty_rosters (
        duty_date,
        shift_type,
        main_place,
        notes
      ) VALUES (?, ?, ?, ?)`,
        [dutyDate, input.shift_type, mainPlace, input.notes?.trim() || null],
      );

      const rosterId = rosterResult.insertId;

      if (rosterId === undefined) {
        throw new Error('Unable to create duty roster.');
      }

      // Add each officer to the selected workplace.
      for (const assignment of input.assignments) {
        const result = await tx.executeAsync(
          `INSERT INTO duty_assignments (
          roster_id,
          officer_id,
          workplace_id
        )
        SELECT ?, o.id, w.id
        FROM officers o
        CROSS JOIN workplaces w
        WHERE o.id = ?
          AND o.is_active = 1
          AND w.id = ?
          AND w.is_active = 1`,
          [rosterId, assignment.officer_id, assignment.workplace_id],
        );

        if (result.rowsAffected !== 1) {
          throw new Error(
            'An officer or workplace does not exist or is inactive.',
          );
        }
      }

      return rosterId;
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';

    if (message.includes('OFFICER_ALREADY_ASSIGNED_FOR_SHIFT')) {
      throw new Error(
        'One or more officers are already assigned to another workplace for this date and shift. Each officer can only have one workplace assignment per shift.',
      );
    }

    throw new Error(
      'Unable to save the duty roster. Please check your selections and try again.',
    );
  }
}

/**
 * Retrieves all saved duty rosters.
 */
export async function getAllDutyRosters(): Promise<DutyRoster[]> {
  const db = getDatabase();

  const result = await db.executeAsync<DutyRoster>(
    `SELECT *
     FROM duty_rosters
     ORDER BY duty_date DESC, created_at DESC`,
  );

  return result.rows._array;
}


/**
 * Retrieves officer IDs already assigned to any roster
 * on a particular date, regardless of shift or workplace.
 */
export async function getOfficerIdsAssignedOnDate(
  dutyDate: string,
): Promise<number[]> {
  const db = getDatabase();

  const result = await db.executeAsync<{ officer_id: number }>(
    `SELECT DISTINCT da.officer_id
     FROM duty_assignments da
     INNER JOIN duty_rosters dr
       ON dr.id = da.roster_id
     WHERE dr.duty_date = ?`,
    [dutyDate],
  );

  return result.rows._array.map(row => row.officer_id);
}


/**
 * Retrieves all officer assignments for a specific roster.
 */
export async function getDutyRosterAssignments(
  rosterId: number,
): Promise<DutyRosterAssignment[]> {
  const db = getDatabase();

  const result = await db.executeAsync<DutyRosterAssignment>(
    `SELECT
       da.id,
       da.roster_id,
       da.officer_id,
       da.workplace_id,
       o.full_name AS officer_name,
       o.rank AS officer_rank,
       w.name AS workplace_name
     FROM duty_assignments da
     INNER JOIN officers o ON o.id = da.officer_id
     INNER JOIN workplaces w ON w.id = da.workplace_id
     WHERE da.roster_id = ?
     ORDER BY w.name COLLATE NOCASE, o.full_name COLLATE NOCASE`,
    [rosterId],
  );

  return result.rows._array;
}

/**
 * Retrieves the number of officers assigned to each workplace
 * on a specific date.
 */
export async function getWorkplaceAssignmentCounts(
  dutyDate: string,
): Promise<Record<number, number>> {
  const db = getDatabase();

  const result = await db.executeAsync<{
    workplace_id: number;
    total: number;
  }>(
    `SELECT
       da.workplace_id,
       COUNT(DISTINCT da.officer_id) AS total
     FROM duty_assignments da
     INNER JOIN duty_rosters dr
       ON dr.id = da.roster_id
     WHERE dr.duty_date = ?
     GROUP BY da.workplace_id`,
    [dutyDate],
  );

  const counts: Record<number, number> = {};

  for (const row of result.rows._array) {
    counts[row.workplace_id] = row.total;
  }

  return counts;
}