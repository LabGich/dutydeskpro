import { getDatabase } from '../database';
import type {
  Officer,
  CreateOfficerInput,
  OfficerAbsence,
  CreateOfficerAbsenceInput,
} from '../types';

export type Administrator = {
  id: number;
  first_name: string;
  last_name: string;
  rank: string;
  service_number: string;
  platoon_number: string;
  officer_id: number;
  created_at: string;
  updated_at: string;
};

export type CreateAdministratorInput = {
  first_name: string;
  last_name: string;
  rank: string;
  service_number: string;
  platoon_number: string;
};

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
    const errorMessage = error instanceof Error ? error.message : String(error);

    if (
      errorMessage.includes('UNIQUE constraint failed: officers.service_number')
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
 * Updates an existing officer's details.
 */
export async function updateOfficer(
  id: number,
  input: CreateOfficerInput,
): Promise<void> {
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
      `UPDATE officers
       SET full_name = ?,
           rank = ?,
           service_number = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [fullName, rank, serviceNumber, id],
    );

    if (result.rowsAffected !== 1) {
      throw new Error('Officer not found. Please refresh and try again.');
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);

    if (message.includes('UNIQUE constraint failed: officers.service_number')) {
      throw new Error(
        'This service number is already registered to another officer.',
      );
    }

    if (message.startsWith('Officer not found')) {
      throw error;
    }

    throw new Error('Unable to update officer. Please check the details.');
  }
}

/**
 * Permanently deletes an officer only when no records depend on them.
 */
export async function deleteOfficer(id: number): Promise<void> {
  const db = getDatabase();

  const administrator = await db.executeAsync<{ id: number }>(
    'SELECT id FROM administrators WHERE officer_id = ? LIMIT 1',
    [id],
  );

  if (administrator.rows.length > 0) {
    throw new Error(
      'This officer is linked to the registered administrator. Delete the administrator registration first if you intend to remove this officer.',
    );
  }

  const assignments = await db.executeAsync<{ id: number }>(
    'SELECT id FROM duty_assignments WHERE officer_id = ? LIMIT 1',
    [id],
  );

  if (assignments.rows.length > 0) {
    throw new Error(
      'This officer has historical duty assignments and cannot be permanently deleted. Deactivate the officer instead.',
    );
  }

  const absences = await db.executeAsync<{ id: number }>(
    'SELECT id FROM officer_absences WHERE officer_id = ? LIMIT 1',
    [id],
  );

  if (absences.rows.length > 0) {
    throw new Error(
      'This officer has leave/off records. Delete those records before permanently deleting the officer.',
    );
  }

  const result = await db.executeAsync(
    'DELETE FROM officers WHERE id = ?',
    [id],
  );

  if (result.rowsAffected !== 1) {
    throw new Error(
      'Unable to delete this officer. Please refresh and try again.',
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
export async function getOfficerById(id: number): Promise<Officer | null> {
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

    const [year, month, day] = value.split('-').map(Number);

    const parsed = new Date(Date.UTC(year, month - 1, day));

    return (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day
    );
  };

  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    throw new Error('Please enter valid leave/off dates.');
  }

  if (endDate < startDate) {
    throw new Error('The end date cannot be earlier than the start date.');
  }

  const officerResult = await db.executeAsync<Officer>(
    'SELECT * FROM officers WHERE id = ? AND is_active = 1',
    [input.officer_id],
  );

  if (!officerResult.rows.item(0)) {
    throw new Error('This officer is not active or could not be found.');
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
      [input.officer_id, input.absence_type, startDate, endDate, notes],
    );

    if (result.insertId === undefined) {
      throw new Error('Unable to save the leave/off period.');
    }

    return result.insertId;
  } catch {
    throw new Error('Unable to save the leave/off period. Please try again.');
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
export async function deleteOfficerAbsence(absenceId: number): Promise<void> {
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

/**
 * Retrieves the locally registered administrator.
 */
export async function getAdministrator(): Promise<Administrator | null> {
  const db = getDatabase();

  const result = await db.executeAsync<Administrator>(`
    SELECT
      a.id,
      a.first_name,
      a.last_name,
      o.rank,
      a.service_number,
      a.platoon_number,
      a.officer_id,
      a.created_at,
      a.updated_at
    FROM administrators a
    INNER JOIN officers o ON o.id = a.officer_id
    WHERE a.id = 1
  `);

  return result.rows.item(0) ?? null;
}

/**
 * Registers the administrator and creates their linked officer record.
 */
export async function createAdministrator(
  input: CreateAdministratorInput,
): Promise<number> {
  const db = getDatabase();

  const firstName = input.first_name.trim();
  const lastName = input.last_name.trim();
  const rank = input.rank.trim();
  const serviceNumber = input.service_number.trim();
  const platoonNumber = input.platoon_number.trim();

  if (!firstName || !lastName || !rank || !serviceNumber || !platoonNumber) {
    throw new Error('Please complete all administrator registration fields.');
  }

  const existingAdministrator = await getAdministrator();

  if (existingAdministrator) {
    throw new Error(
      'An administrator is already registered. Delete the existing registration before adding another.',
    );
  }

  let officerId: number | undefined;

  try {
    const officerResult = await db.executeAsync(
      `INSERT INTO officers (service_number, full_name, rank)
       VALUES (?, ?, ?)`,
      [serviceNumber, `${firstName} ${lastName}`, rank],
    );

    if (officerResult.insertId === undefined) {
      throw new Error('Unable to create the administrator officer record.');
    }

    officerId = officerResult.insertId;

    await db.executeAsync(
      `INSERT INTO administrators (
         id,
         first_name,
         last_name,
         service_number,
         platoon_number,
         officer_id
       )
       VALUES (1, ?, ?, ?, ?, ?)`,
      [firstName, lastName, serviceNumber, platoonNumber, officerId],
    );

    return officerId;
  } catch (error: unknown) {
    if (officerId !== undefined) {
      try {
        await db.executeAsync('DELETE FROM officers WHERE id = ?', [officerId]);
      } catch (cleanupError) {
        console.error(
          'Unable to clean up incomplete administrator registration:',
          cleanupError,
        );
      }
    }

    const message = error instanceof Error ? error.message : String(error);

    if (message.includes('officers.service_number')) {
      throw new Error(
        'This service number is already registered. Please check the number.',
      );
    }

    if (message.includes('administrators.id')) {
      throw new Error('An administrator is already registered.');
    }

    if (message.includes('administrators.service_number')) {
      throw new Error(
        'This administrator service number is already registered.',
      );
    }

    if (
      error instanceof Error &&
      error.message.startsWith('Unable to create')
    ) {
      throw error;
    }

    throw new Error(
      'Unable to register administrator. Please check the details and try again.',
    );
  }
}

/**
 * Deletes the administrator registration while preserving
 * the linked officer's historical duty assignments.
 */
export async function deleteAdministrator(): Promise<void> {
  const db = getDatabase();

  const administrator = await getAdministrator();

  if (!administrator) {
    throw new Error('No administrator registration was found.');
  }

  await db.executeAsync('DELETE FROM administrators WHERE id = 1');

  await db.executeAsync(
    `UPDATE officers
     SET is_active = 0,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [administrator.officer_id],
  );
}


/**
 * Permanently removes all operational data while preserving
 * the registered administrator and their linked officer record.
 */
export async function purgeOperationalData(): Promise<void> {
  const db = getDatabase();

  try {
    await db.transaction(async tx => {
      const administratorResult = await tx.executeAsync<{
        officer_id: number;
      }>(
        'SELECT officer_id FROM administrators WHERE id = 1',
      );

      const administratorOfficerId =
        administratorResult.rows.item(0)?.officer_id;

      if (administratorOfficerId === undefined) {
        throw new Error(
          'No registered administrator was found. Purge cancelled.',
        );
      }

      // Delete dependent records first.
      await tx.executeAsync('DELETE FROM duty_assignments');
      await tx.executeAsync('DELETE FROM officer_absences');
      await tx.executeAsync('DELETE FROM duty_rosters');

      // Preserve the administrator's linked officer.
      await tx.executeAsync(
        'DELETE FROM officers WHERE id != ?',
        [administratorOfficerId],
      );

      // Delete all workplaces.
      await tx.executeAsync('DELETE FROM workplaces');
    });
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      error.message.startsWith('No registered administrator')
    ) {
      throw error;
    }

    throw new Error(
      'Database purge failed. No records were deleted. Please try again.',
    );
  }
}
