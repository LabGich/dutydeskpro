import { getDatabase } from '../database';

import type {
  CreateDutyRosterInput,
  DutyRoster,
  DutyRosterAssignment,
  DutyShiftRecord,
} from '../types';

const INACTIVE_ASSIGNMENT_ERROR = 'OFFICER_OR_WORKPLACE_INACTIVE_OR_NOT_FOUND';
const INVALID_SHIFT_ERROR = 'INVALID_DUTY_SHIFT';
const DUPLICATE_DATE_ERROR = 'DUTY_ROSTER_ALREADY_EXISTS';

type ValidatedShift = {
  shift_name: string;
  start_time: string;
  end_time: string;
};

function isValidTime(value: string): boolean {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    return false;
  }

  return true;
}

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

  if (!input.shifts || input.shifts.length === 0) {
    throw new Error('Add at least one duty shift.');
  }

  const shifts: ValidatedShift[] = input.shifts.map(shift => {
    const shiftName = shift.shift_name.trim();
    const startTime = shift.start_time.trim();
    const endTime = shift.end_time.trim();

    if (!shiftName) {
      throw new Error('Every shift must have a name.');
    }

    if (!isValidTime(startTime) || !isValidTime(endTime)) {
      throw new Error(
        `Please provide valid start and end times for ${shiftName}. Use HH:mm format.`,
      );
    }

    if (startTime === endTime) {
      throw new Error(
        `The start and end times for ${shiftName} cannot be the same.`,
      );
    }

    return {
      shift_name: shiftName,
      start_time: startTime,
      end_time: endTime,
    };
  });

  const shiftNames = shifts.map(shift => shift.shift_name.toLowerCase());

  if (new Set(shiftNames).size !== shiftNames.length) {
    throw new Error('Shift names must be unique within the same roster.');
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

    if (
      !Number.isInteger(assignment.shift_index) ||
      assignment.shift_index < 0 ||
      assignment.shift_index >= shifts.length
    ) {
      throw new Error('An assignment has an invalid duty shift.');
    }
  }

  return {
    dutyDate,
    mainPlace,
    notes: input.notes?.trim() || null,
    shifts,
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

  if (message.includes(INVALID_SHIFT_ERROR)) {
    return (
      'One or more assignments have an invalid shift selection. ' +
      'Please review the shifts and try again.'
    );
  }

  if (message.includes(DUPLICATE_DATE_ERROR)) {
    return 'A duty roster already exists for this date.';
  }

  if (message.includes('ROSTER_NOT_FOUND')) {
    return 'This duty roster could not be found. Please refresh and try again.';
  }

  return 'Unable to save the duty roster. Please check your selections and try again.';
}

/**
 * Ensures that a date has only one duty roster.
 * Must be called inside the database transaction.
 */
async function validateRosterDate(
  tx: Parameters<
    Parameters<ReturnType<typeof getDatabase>['transaction']>[0]
  >[0],
  dutyDate: string,
  excludeRosterId?: number,
): Promise<void> {
  const result = await tx.executeAsync<{ id: number }>(
    `SELECT id
     FROM duty_rosters
     WHERE duty_date = ?
       AND (? IS NULL OR id != ?)
     LIMIT 1`,
    [dutyDate, excludeRosterId ?? null, excludeRosterId ?? null],
  );

  if (result.rows.length > 0) {
    throw new Error(DUPLICATE_DATE_ERROR);
  }
}

/**
 * Inserts the shifts belonging to a roster.
 * Returns their database IDs in the same order as the input.
 */
async function insertRosterShifts(
  tx: Parameters<
    Parameters<ReturnType<typeof getDatabase>['transaction']>[0]
  >[0],
  rosterId: number,
  shifts: ValidatedShift[],
): Promise<number[]> {
  const shiftIds: number[] = [];

  for (let index = 0; index < shifts.length; index += 1) {
    const shift = shifts[index];

    const result = await tx.executeAsync(
      `INSERT INTO duty_shifts (
         roster_id,
         shift_name,
         start_time,
         end_time,
         sort_order
       )
       VALUES (?, ?, ?, ?, ?)`,
      [rosterId, shift.shift_name, shift.start_time, shift.end_time, index],
    );

    if (result.insertId === undefined) {
      throw new Error('Unable to create a duty shift.');
    }

    shiftIds.push(result.insertId);
  }

  return shiftIds;
}

/**
 * Inserts an assignment only when its officer and workplace are active.
 * The selected shift must belong to the same roster.
 */
async function insertActiveAssignment(
  tx: Parameters<
    Parameters<ReturnType<typeof getDatabase>['transaction']>[0]
  >[0],
  rosterId: number,
  officerId: number,
  workplaceId: number,
  shiftId: number,
): Promise<void> {
  const result = await tx.executeAsync(
    `INSERT INTO duty_assignments (
       roster_id,
       officer_id,
       workplace_id,
       shift_id
     )
     SELECT ?, o.id, w.id, ds.id
     FROM officers o
     INNER JOIN workplaces w ON w.id = ?
     INNER JOIN duty_shifts ds
       ON ds.id = ?
       AND ds.roster_id = ?
     WHERE o.id = ?
       AND o.is_active = 1
       AND w.is_active = 1`,
    [rosterId, workplaceId, shiftId, rosterId, officerId],
  );

  if (result.rowsAffected !== 1) {
    throw new Error(INACTIVE_ASSIGNMENT_ERROR);
  }
}

/**
 * Inserts all assignments using the database IDs of their selected shifts.
 */
async function insertRosterAssignments(
  tx: Parameters<
    Parameters<ReturnType<typeof getDatabase>['transaction']>[0]
  >[0],
  rosterId: number,
  assignments: CreateDutyRosterInput['assignments'],
  shiftIds: number[],
): Promise<void> {
  for (const assignment of assignments) {
    const shiftId = shiftIds[assignment.shift_index];

    if (shiftId === undefined) {
      throw new Error(INVALID_SHIFT_ERROR);
    }

    await insertActiveAssignment(
      tx,
      rosterId,
      assignment.officer_id,
      assignment.workplace_id,
      shiftId,
    );
  }
}

/**
 * Creates a duty roster, its shifts and all officer assignments.
 *
 * Everything is saved in one transaction.
 * If any operation fails, the entire operation rolls back.
 */
export async function createDutyRoster(
  input: CreateDutyRosterInput,
): Promise<number> {
  const db = getDatabase();
  const validated = validateRosterInput(input);

  try {
    return await db.transaction(async tx => {
      await validateRosterDate(tx, validated.dutyDate);

      const rosterResult = await tx.executeAsync(
        `INSERT INTO duty_rosters (
          duty_date,
          shift_type,
          main_place,
          notes
        )
        VALUES (?, 'DAY', ?, ?)`,
        [validated.dutyDate, validated.mainPlace, validated.notes],
      );

      const rosterId = rosterResult.insertId;

      if (rosterId === undefined) {
        throw new Error('Unable to create duty roster.');
      }

      const shiftIds = await insertRosterShifts(tx, rosterId, validated.shifts);

      await insertRosterAssignments(
        tx,
        rosterId,
        validated.assignments,
        shiftIds,
      );

      return rosterId;
    });
  } catch (error) {
    throw new Error(getRosterErrorMessage(error));
  }
}

/**
 * Updates an existing duty roster and replaces its shifts
 * and assignments inside one transaction.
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
      const existingRoster = await tx.executeAsync<{ id: number }>(
        `SELECT id
         FROM duty_rosters
         WHERE id = ?
         LIMIT 1`,
        [rosterId],
      );

      if (existingRoster.rows.length !== 1) {
        throw new Error('ROSTER_NOT_FOUND');
      }

      await validateRosterDate(tx, validated.dutyDate, rosterId);

      await tx.executeAsync(
        `DELETE FROM duty_assignments
         WHERE roster_id = ?`,
        [rosterId],
      );

      await tx.executeAsync(
        `DELETE FROM duty_shifts
         WHERE roster_id = ?`,
        [rosterId],
      );

      const updateResult = await tx.executeAsync(
        `UPDATE duty_rosters
         SET duty_date = ?,
             shift_type = 'DAY',
             main_place = ?,
             notes = ?,
             updated_at = CURRENT_TIMESTAMP,
             last_edited_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [validated.dutyDate, validated.mainPlace, validated.notes, rosterId],
      );

      if (updateResult.rowsAffected !== 1) {
        throw new Error('ROSTER_NOT_FOUND');
      }

      const shiftIds = await insertRosterShifts(tx, rosterId, validated.shifts);

      await insertRosterAssignments(
        tx,
        rosterId,
        validated.assignments,
        shiftIds,
      );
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
/**
 * Retrieves all saved duty rosters, including every shift.
 */
export async function getAllDutyRosters(): Promise<DutyRoster[]> {
  const db = getDatabase();

  // Retrieve the database roster rows without the JavaScript shifts array.
  const result = await db.executeAsync<Omit<DutyRoster, 'shifts'>>(
    `SELECT *
     FROM duty_rosters
     ORDER BY duty_date DESC, created_at DESC`,
  );

  // Attach all shifts, including shifts without officer assignments.
  const rosters: DutyRoster[] = await Promise.all(
    result.rows._array.map(async roster => {
      const shifts = await getDutyRosterShifts(roster.id);

      return {
        ...roster,
        shifts,
      };
    }),
  );

  return rosters;
}

/**
 * Retrieves all shifts belonging to a specific roster.
 */
export async function getDutyRosterShifts(
  rosterId: number,
): Promise<DutyShiftRecord[]> {
  const db = getDatabase();

  const result = await db.executeAsync<DutyShiftRecord>(
    `SELECT
       id,
       roster_id,
       shift_name,
       start_time,
       end_time,
       sort_order,
       created_at
     FROM duty_shifts
     WHERE roster_id = ?
     ORDER BY sort_order ASC, id ASC`,
    [rosterId],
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
 * Retrieves all officer assignments for a specific roster,
 * including their associated shift information.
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
       da.shift_id,
       ds.shift_name,
       ds.start_time,
       ds.end_time,
       o.full_name AS officer_name,
       o.rank AS officer_rank,
       w.name AS workplace_name,
       w.description AS workplace_notes
     FROM duty_assignments da
     INNER JOIN duty_shifts ds ON ds.id = da.shift_id
     INNER JOIN officers o ON o.id = da.officer_id
     INNER JOIN workplaces w ON w.id = da.workplace_id
     WHERE da.roster_id = ?
     ORDER BY
       ds.sort_order,
       w.name COLLATE NOCASE,
       o.full_name COLLATE NOCASE`,
    [rosterId],
  );

  return result.rows._array;
}

/**
 * Retrieves the number of officers assigned to each workplace
 * on a specific date, across all shifts.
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
