import { getDatabase } from '../database';

import type {
  CreateDutyRosterInput,
  DutyRoster,
  DutyRosterAssignment,
} from '../types';

const INACTIVE_ASSIGNMENT_ERROR = 'OFFICER_OR_WORKPLACE_INACTIVE_OR_NOT_FOUND';

/**
 * Validates and normalises duty roster information.
 */
function validateRosterInput(input: CreateDutyRosterInput) {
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

  if (!input.assignments || input.assignments.length === 0) {
    throw new Error('Add at least one officer to the roster.');
  }

  const officerIds = input.assignments.map(assignment => assignment.officer_id);

  if (new Set(officerIds).size !== officerIds.length) {
    throw new Error(
      'An officer cannot be assigned more than once in the same roster.',
    );
  }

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

  return {
    dutyDate,
    mainPlace,
    shiftType: input.shift_type,
    notes: input.notes?.trim() || null,
    assignments: input.assignments,
  };
}

/**
 * Converts database errors into understandable messages.
 */
function getRosterErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes('OFFICER_ALREADY_ASSIGNED_FOR_DATE')) {
    return (
      'One or more officers already have a duty assignment on this date. ' +
      'Each officer can only have one duty allocation per day.'
    );
  }

  if (message.includes(INACTIVE_ASSIGNMENT_ERROR)) {
    return (
      'One or more selected officers or workplaces are no longer active. ' +
      'Please refresh your selections and try again.'
    );
  }

  if (message.includes('ROSTER_NOT_FOUND')) {
    return 'This duty roster could not be found. Please refresh and try again.';
  }

  return 'Unable to save the duty roster. Please check your selections and try again.';
}

/**
 * Inserts an assignment only when its officer and workplace are active.
 * Must be called inside the existing database transaction.
 */
async function insertActiveAssignment(
  tx: Parameters<
    Parameters<ReturnType<typeof getDatabase>['transaction']>[0]
  >[0],
  rosterId: number,
  officerId: number,
  workplaceId: number,
): Promise<void> {
  const result = await tx.executeAsync(
    `INSERT INTO duty_assignments (
       roster_id,
       officer_id,
       workplace_id
     )
     SELECT ?, o.id, w.id
     FROM officers o
     INNER JOIN workplaces w ON w.id = ?
     WHERE o.id = ?
       AND o.is_active = 1
       AND w.is_active = 1`,
    [rosterId, workplaceId, officerId],
  );

  if (result.rowsAffected !== 1) {
    throw new Error(INACTIVE_ASSIGNMENT_ERROR);
  }
}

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
  const validated = validateRosterInput(input);

  try {
    return await db.transaction(async tx => {
      const rosterResult = await tx.executeAsync(
        `INSERT INTO duty_rosters (
          duty_date,
          shift_type,
          main_place,
          notes
        ) VALUES (?, ?, ?, ?)`,
        [
          validated.dutyDate,
          validated.shiftType,
          validated.mainPlace,
          validated.notes,
        ],
      );

      const rosterId = rosterResult.insertId;

      if (rosterId === undefined) {
        throw new Error('Unable to create duty roster.');
      }

      for (const assignment of validated.assignments) {
        await insertActiveAssignment(
          tx,
          rosterId,
          assignment.officer_id,
          assignment.workplace_id,
        );
      }

      return rosterId;
    });
  } catch (error) {
    throw new Error(getRosterErrorMessage(error));
  }
}

/**
 * Updates an existing duty roster and replaces its assignments.
 *
 * Existing assignments are removed and replaced inside
 * one transaction. Other rosters remain untouched.
 */
export async function updateDutyRoster(
  rosterId: number,
  input: CreateDutyRosterInput,
): Promise<void> {
  if (!Number.isInteger(rosterId) || rosterId <= 0) {
    throw new Error('Invalid duty roster.');
  }

  const db = getDatabase();
  const validated = validateRosterInput(input);

  try {
    await db.transaction(async tx => {
      await tx.executeAsync(
        `DELETE FROM duty_assignments
         WHERE roster_id = ?`,
        [rosterId],
      );

      const updateResult = await tx.executeAsync(
        `UPDATE duty_rosters
         SET duty_date = ?,
            shift_type = ?,
            main_place = ?,
            notes = ?,
            updated_at = CURRENT_TIMESTAMP,
            last_edited_at = CURRENT_TIMESTAMP
        WHERE id = ?`,
        [
          validated.dutyDate,
          validated.shiftType,
          validated.mainPlace,
          validated.notes,
          rosterId,
        ],
      );

      if (updateResult.rowsAffected !== 1) {
        throw new Error('ROSTER_NOT_FOUND');
      }

      for (const assignment of validated.assignments) {
        await insertActiveAssignment(
          tx,
          rosterId,
          assignment.officer_id,
          assignment.workplace_id,
        );
      }
    });
  } catch (error) {
    throw new Error(getRosterErrorMessage(error));
  }
}

/**
 * Permanently deletes a duty roster and its assignments.
 *
 * Registered officers and workplaces are never deleted.
 */
export async function deleteDutyRoster(rosterId: number): Promise<void> {
  if (!Number.isInteger(rosterId) || rosterId <= 0) {
    throw new Error('Invalid duty roster.');
  }

  const db = getDatabase();

  try {
    await db.transaction(async tx => {
      await tx.executeAsync(
        `DELETE FROM duty_assignments
         WHERE roster_id = ?`,
        [rosterId],
      );

      const result = await tx.executeAsync(
        `DELETE FROM duty_rosters
         WHERE id = ?`,
        [rosterId],
      );

      if (result.rowsAffected !== 1) {
        throw new Error('ROSTER_NOT_FOUND');
      }
    });
  } catch (error) {
    throw new Error(
      error instanceof Error && error.message.includes('ROSTER_NOT_FOUND')
        ? 'This duty roster could not be found. Please refresh and try again.'
        : 'Unable to delete the duty roster. Please try again.',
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
  excludeRosterId?: number,
): Promise<number[]> {
  const db = getDatabase();

  const result = await db.executeAsync<{ officer_id: number }>(
    `SELECT DISTINCT da.officer_id
     FROM duty_assignments da
     INNER JOIN duty_rosters dr
       ON dr.id = da.roster_id
     WHERE dr.duty_date = ?
       AND (? IS NULL OR dr.id != ?)`,
    [dutyDate, excludeRosterId ?? null, excludeRosterId ?? null],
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
       w.name AS workplace_name,
       w.description AS workplace_notes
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
