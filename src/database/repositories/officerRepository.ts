
import { getDatabase } from '../database';
import type {
  Officer,
  CreateOfficerInput,
  OfficerAbsence,
  CreateOfficerAbsenceInput,
} from '../types';

/**
 * Registers a new officer.
 */
export async function createOfficer(
  input: CreateOfficerInput,
): Promise<number> {
  const db = getDatabase();

  const fullName = input.full_name.trim();
  const rank = input.rank.trim();
  const serviceNumber = input.service_number?.trim() || null;

  if (!fullName) {
    throw new Error('Officer name is required.');
  }

  if (!rank) {
    throw new Error('Officer rank is required.');
  }

  try {
    const result = await db.executeAsync(
      `INSERT INTO officers (service_number, full_name, rank)
       VALUES (?, ?, ?)`,
      [serviceNumber, fullName, rank],
    );

    if (result.insertId === undefined) {
      throw new Error('Unable to register officer. Please try again.');
    }

    return result.insertId;
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : String(error);

    if (
      errorMessage.includes(
        'UNIQUE constraint failed: officers.service_number',
      )
    ) {
      throw new Error(
        'This service number is already registered. Please check the number and try again.',
      );
    }

    if (
      error instanceof Error &&
      error.message === 'Unable to register officer. Please try again.'
    ) {
      throw error;
    }

    throw new Error(
      'Unable to register officer. Please check the details and try again.',
    );
  }
}

/**
 * Retrieves all active officers.
 */
export async function getAllOfficers(): Promise<Officer[]> {
  const db = getDatabase();

  const result = await db.executeAsync<Officer>(
    `SELECT *
     FROM officers
     WHERE is_active = 1
     ORDER BY full_name COLLATE NOCASE ASC`,
  );

  return result.rows._array;
}

/**
 * Retrieves an officer by database ID.
 */
export async function getOfficerById(
  id: number,
): Promise<Officer | null> {
  const db = getDatabase();

  const result = await db.executeAsync<Officer>(
    'SELECT * FROM officers WHERE id = ?',
    [id],
  );

  return result.rows.item(0) ?? null;
}

/**
 * Deactivates an officer without permanently deleting their record.
 */
export async function deactivateOfficer(id: number): Promise<void> {
  const db = getDatabase();

  await db.executeAsync(
    `UPDATE officers
     SET is_active = 0,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [id],
  );
}

/**
 * Retrieves all deactivated officers.
 */
export async function getDeactivatedOfficers(): Promise<Officer[]> {
  const db = getDatabase();

  const result = await db.executeAsync<Officer>(
    `SELECT *
     FROM officers
     WHERE is_active = 0
     ORDER BY full_name COLLATE NOCASE ASC`,
  );

  return result.rows._array;
}

/**
 * Reactivates a previously deactivated officer.
 */
export async function reactivateOfficer(id: number): Promise<void> {
  const db = getDatabase();

  const result = await db.executeAsync(
    `UPDATE officers
     SET is_active = 1,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?
       AND is_active = 0`,
    [id],
  );

  if (result.rowsAffected !== 1) {
    throw new Error(
      'Unable to reactivate this officer. Please refresh and try again.',
    );
  }
}

/**
 * Records an officer's leave/off period.
 */
export async function createOfficerAbsence(
  input: CreateOfficerAbsenceInput,
): Promise<number> {
  const db = getDatabase();

  const startDate = input.start_date.trim();
  const endDate = input.end_date.trim();
  const notes = input.notes?.trim() || null;

  const isValidDate = (value: string): boolean => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

    const parsed = new Date(`${value}T00:00:00`);
    return (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  };

  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    throw new Error('Please enter valid leave/off dates.');
  }

  if (endDate < startDate) {
    throw new Error(
      'The end date cannot be earlier than the start date.',
    );
  }

  const officerResult = await db.executeAsync<Officer>(
    'SELECT * FROM officers WHERE id = ? AND is_active = 1',
    [input.officer_id],
  );

  if (!officerResult.rows.item(0)) {
    throw new Error(
      'This officer is not active or could not be found.',
    );
  }

  const overlapResult = await db.executeAsync<{ id: number }>(
    `SELECT id
     FROM officer_absences
     WHERE officer_id = ?
       AND start_date <= ?
       AND end_date >= ?
     LIMIT 1`,
    [input.officer_id, endDate, startDate],
  );

  if (overlapResult.rows.length > 0) {
    throw new Error(
      'This leave/off period overlaps an existing period for this officer.',
    );
  }

  try {
    const result = await db.executeAsync(
      `INSERT INTO officer_absences (
         officer_id,
         absence_type,
         start_date,
         end_date,
         notes
       )
       VALUES (?, ?, ?, ?, ?)`,
      [
        input.officer_id,
        input.absence_type,
        startDate,
        endDate,
        notes,
      ],
    );

    if (result.insertId === undefined) {
      throw new Error('Unable to save the leave/off period.');
    }

    return result.insertId;
  } catch {
    throw new Error(
      'Unable to save the leave/off period. Please try again.',
    );
  }
}

/**
 * Retrieves all leave/off periods for an officer.
 */
export async function getOfficerAbsences(
  officerId: number,
): Promise<OfficerAbsence[]> {
  const db = getDatabase();

  const result = await db.executeAsync<OfficerAbsence>(
    `SELECT *
     FROM officer_absences
     WHERE officer_id = ?
     ORDER BY start_date DESC`,
    [officerId],
  );

  return result.rows._array;
}

/**
 * Retrieves officers who are active and not on leave/off
 * for the specified duty date.
 */
export async function getAvailableOfficers(
  dutyDate: string,
): Promise<Officer[]> {
  const db = getDatabase();

  const result = await db.executeAsync<Officer>(
    `SELECT o.*
     FROM officers o
     WHERE o.is_active = 1
       AND NOT EXISTS (
         SELECT 1
         FROM officer_absences a
         WHERE a.officer_id = o.id
           AND a.start_date <= ?
           AND a.end_date >= ?
       )
     ORDER BY o.full_name COLLATE NOCASE ASC`,
    [dutyDate, dutyDate],
  );

  return result.rows._array;
}

/**
 * Deletes a leave/off period.
 */
export async function deleteOfficerAbsence(
  absenceId: number,
): Promise<void> {
  const db = getDatabase();

  const result = await db.executeAsync(
    'DELETE FROM officer_absences WHERE id = ?',
    [absenceId],
  );

  if (result.rowsAffected !== 1) {
    throw new Error(
      'Unable to delete this leave/off period. Please refresh and try again.',
    );
  }
}
