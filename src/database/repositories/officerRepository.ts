
import { getDatabase } from '../database';
import type { Officer, CreateOfficerInput } from '../types';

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
      error instanceof Error
        ? error.message
        : String(error);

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
