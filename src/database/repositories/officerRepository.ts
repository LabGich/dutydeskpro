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
  force_number: number;
  service_number: string;
  platoon_number: string;
  officer_id: number;
  created_at: string;
  updated_at: string;
};

export type CreateAdministratorInput = {
  first_name: string;
  last_name: string;
  rank?: string;
  force_number?: number;
  service_number?: string;
  platoon_number: string;
};

/**
 * Gets the next available Force Number.
 */
async function getNextForceNumber(executor: {
  executeAsync: (...args: any[]) => Promise<any>;
}): Promise<number> {
  const result = await executor.executeAsync(
    'SELECT COALESCE(MAX(force_number), 0) AS maximum FROM officers',
  );

  return (result.rows.item(0)?.maximum ?? 0) + 1;
}

/**
 * Inserts an officer at a Force Number.
 * Existing officers at that number and below are moved forward.
 *
 * This must be called inside a database transaction.
 */
async function insertOfficerAtForceNumber(
  executor: {
    executeAsync: (...args: any[]) => Promise<any>;
  },
  forceNumber: number,
  fullName: string,
  rank: string,
): Promise<number> {
  const nextNumber = await getNextForceNumber(executor);

  if (forceNumber < 1 || forceNumber > nextNumber) {
    throw new Error(`Force Number must be between 1 and ${nextNumber}.`);
  }

  // Temporarily move affected officers to negative numbers
  // to avoid collisions with the unique Force Number index.
  await executor.executeAsync(
    `UPDATE officers
     SET force_number = -force_number
     WHERE force_number >= ?`,
    [forceNumber],
  );

  // Restore them one position higher.
  await executor.executeAsync(
    `UPDATE officers
     SET force_number = -force_number + 1
     WHERE force_number < 0`,
  );

  const result = await executor.executeAsync(
    `INSERT INTO officers (
       force_number,
       service_number,
       full_name,
       rank,
       is_active
     )
     VALUES (?, NULL, ?, ?, 1)`,
    [forceNumber, fullName, rank],
  );

  if (result.insertId === undefined) {
    throw new Error('Unable to register officer. Please try again.');
  }

  return result.insertId;
}

/**
 * Repositions an existing officer.
 *
 * This must be called inside a database transaction.
 */
async function repositionOfficer(
  executor: {
    executeAsync: (...args: any[]) => Promise<any>;
  },
  officerId: number,
  targetNumber: number,
): Promise<void> {
  const officerResult = await executor.executeAsync(
    'SELECT force_number FROM officers WHERE id = ?',
    [officerId],
  );

  const currentNumber = officerResult.rows.item(0)?.force_number;

  if (currentNumber === undefined) {
    throw new Error('Officer not found. Please refresh and try again.');
  }

  const maximumResult = await executor.executeAsync(
    'SELECT COALESCE(MAX(force_number), 0) AS maximum FROM officers',
  );

  const maximum = maximumResult.rows.item(0)?.maximum ?? 0;

  if (
    !Number.isInteger(targetNumber) ||
    targetNumber < 1 ||
    targetNumber > maximum
  ) {
    throw new Error(`Force Number must be between 1 and ${maximum}.`);
  }

  if (targetNumber === currentNumber) {
    return;
  }

  // Temporarily move the edited officer out of the sequence.
  await executor.executeAsync(
    'UPDATE officers SET force_number = ? WHERE id = ?',
    [-currentNumber, officerId],
  );

  if (targetNumber < currentNumber) {
    // Move officers between the target and old position forward.
    await executor.executeAsync(
      `UPDATE officers
       SET force_number = -force_number
       WHERE force_number >= ?
         AND force_number < ?`,
      [targetNumber, currentNumber],
    );

    await executor.executeAsync(
      `UPDATE officers
       SET force_number = -force_number + 1
       WHERE force_number < 0
         AND id != ?`,
      [officerId],
    );
  } else {
    // Move officers between the old and target positions backward.
    await executor.executeAsync(
      `UPDATE officers
       SET force_number = -force_number
       WHERE force_number > ?
         AND force_number <= ?`,
      [currentNumber, targetNumber],
    );

    await executor.executeAsync(
      `UPDATE officers
       SET force_number = -force_number - 1
       WHERE force_number < 0
         AND id != ?`,
      [officerId],
    );
  }

  // Put the edited officer into the requested position.
  await executor.executeAsync(
    `UPDATE officers
     SET force_number = ?
     WHERE id = ?`,
    [targetNumber, officerId],
  );
}

/**
 * Registers a new officer.
 * Force Number defaults to the next number.
 * Rank defaults to PC.
 */
export async function createOfficer(
  input: CreateOfficerInput,
): Promise<number> {
  const db = getDatabase();

  const fullName = input.full_name.trim();
  const rank = input.rank?.trim() || 'PC';

  const legacyNumber = input.service_number?.trim();
  const requestedNumber =
    input.force_number ?? (legacyNumber ? Number(legacyNumber) : undefined);

  if (!fullName) {
    throw new Error('Officer name is required.');
  }

  if (
    requestedNumber !== undefined &&
    (!Number.isInteger(requestedNumber) || requestedNumber < 1)
  ) {
    throw new Error('Please enter a valid positive Force Number.');
  }

  try {
    return await db.transaction(async tx => {
      const forceNumber = requestedNumber ?? (await getNextForceNumber(tx));

      return insertOfficerAtForceNumber(tx, forceNumber, fullName, rank);
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message.startsWith('Force Number')) {
      throw error;
    }

    throw new Error(
      'Unable to register officer. Please check the details and try again.',
    );
  }
}

/**
 * Updates an officer's details and Force Number.
 */
export async function updateOfficer(
  id: number,
  input: CreateOfficerInput,
): Promise<void> {
  const db = getDatabase();

  const fullName = input.full_name.trim();
  const rank = input.rank?.trim() || 'PC';

  const legacyNumber = input.service_number?.trim();
  const requestedNumber =
    input.force_number ?? (legacyNumber ? Number(legacyNumber) : undefined);

  if (!fullName) {
    throw new Error('Officer name is required.');
  }

  if (
    requestedNumber !== undefined &&
    (!Number.isInteger(requestedNumber) || requestedNumber < 1)
  ) {
    throw new Error('Please enter a valid positive Force Number.');
  }

  try {
    await db.transaction(async tx => {
      const officerResult = await tx.executeAsync(
        'SELECT id FROM officers WHERE id = ?',
        [id],
      );

      if (officerResult.rows.length === 0) {
        throw new Error('Officer not found. Please refresh and try again.');
      }

      if (requestedNumber !== undefined) {
        await repositionOfficer(tx, id, requestedNumber);
      }

      const result = await tx.executeAsync(
        `UPDATE officers
         SET full_name = ?,
             rank = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [fullName, rank, id],
      );

      if (result.rowsAffected !== 1) {
        throw new Error('Officer not found. Please refresh and try again.');
      }
    });
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      (error.message.startsWith('Force Number') ||
        error.message.startsWith('Officer not found'))
    ) {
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
      'This officer has historical duty assignments and cannot be permanently deleted.',
    );
  }

  const absences = await db.executeAsync<{ id: number }>(
    'SELECT id FROM officer_absences WHERE officer_id = ? LIMIT 1',
    [id],
  );

  if (absences.rows.length > 0) {
    throw new Error(
      'This officer has old leave/off records. Delete those records before permanently deleting the officer.',
    );
  }

  try {
    await db.transaction(async tx => {
      await tx.executeAsync('DELETE FROM officers WHERE id = ?', [id]);

      // Close the gap left by the deleted officer.
      const remaining = await tx.executeAsync<{ id: number }>(
        'SELECT id FROM officers ORDER BY force_number ASC',
      );

      // Move all numbers temporarily to avoid unique-index collisions.
      await tx.executeAsync('UPDATE officers SET force_number = -force_number');

      for (let index = 0; index < remaining.rows.length; index += 1) {
        const officer = remaining.rows.item(index);

        if (!officer) {
          continue;
        }

        await tx.executeAsync(
          'UPDATE officers SET force_number = ? WHERE id = ?',
          [index + 1, officer.id],
        );
      }
    });
  } catch {
    throw new Error(
      'Unable to delete this officer. Please refresh and try again.',
    );
  }
}

/**
 * Retrieves available officers.
 */
export async function getAllOfficers(): Promise<Officer[]> {
  const db = getDatabase();

  const result = await db.executeAsync<Officer>(
    `SELECT *
     FROM officers
     WHERE is_active = 1
     ORDER BY force_number ASC`,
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
 * Marks an officer Off Duty.
 */
export async function markOfficerOffDuty(id: number): Promise<void> {
  const db = getDatabase();

  const result = await db.executeAsync(
    `UPDATE officers
     SET is_active = 0,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND is_active = 1`,
    [id],
  );

  if (result.rowsAffected !== 1) {
    throw new Error(
      'Unable to mark this officer Off Duty. Please refresh and try again.',
    );
  }
}

/**
 * Marks an officer Available.
 */
export async function markOfficerAvailable(id: number): Promise<void> {
  const db = getDatabase();

  const result = await db.executeAsync(
    `UPDATE officers
     SET is_active = 1,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND is_active = 0`,
    [id],
  );

  if (result.rowsAffected !== 1) {
    throw new Error(
      'Unable to mark this officer Available. Please refresh and try again.',
    );
  }
}

/**
 * Retrieves all Off Duty officers.
 */
export async function getOffDutyOfficers(): Promise<Officer[]> {
  const db = getDatabase();

  const result = await db.executeAsync<Officer>(
    `SELECT *
     FROM officers
     WHERE is_active = 0
     ORDER BY force_number ASC`,
  );

  return result.rows._array;
}

/**
 * Retrieves every registered officer, regardless of availability.
 */
export async function getEveryOfficer(): Promise<Officer[]> {
  const db = getDatabase();

  const result = await db.executeAsync<Officer>(
    `SELECT *
     FROM officers
     ORDER BY force_number ASC`,
  );

  return result.rows._array;
}

/**
 * Legacy compatibility function.
 * The new availability workflow no longer uses date ranges.
 */
export async function deactivateOfficer(id: number): Promise<void> {
  return markOfficerOffDuty(id);
}

/**
 * Legacy compatibility function.
 */
export async function getDeactivatedOfficers(): Promise<Officer[]> {
  return getOffDutyOfficers();
}

/**
 * Legacy compatibility function.
 */
export async function reactivateOfficer(id: number): Promise<void> {
  return markOfficerAvailable(id);
}

/**
 * Legacy leave/off functions retained temporarily while the
 * old screen is being replaced.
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
    throw new Error('This officer is not available or could not be found.');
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
 * Duty allocation now depends only on the officer's current availability.
 * The date argument is retained for compatibility with existing screens.
 */
export async function getAvailableOfficers(
  _dutyDate: string,
): Promise<Officer[]> {
  return getAllOfficers();
}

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
 * Force Number is read from the linked officer record.
 */
export async function getAdministrator(): Promise<Administrator | null> {
  const db = getDatabase();

  const result = await db.executeAsync<Administrator>(`
    SELECT
      a.id,
      a.first_name,
      a.last_name,
      o.rank,
      o.force_number,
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
 * The administrator uses the same Force Number sequence as all officers.
 */
export async function createAdministrator(
  input: CreateAdministratorInput,
): Promise<number> {
  const db = getDatabase();

  const firstName = input.first_name.trim();
  const lastName = input.last_name.trim();
  const rank = input.rank?.trim() || 'PC';
  const platoonNumber = input.platoon_number.trim();

  const legacyNumber = input.service_number?.trim();
  const requestedNumber =
    input.force_number ?? (legacyNumber ? Number(legacyNumber) : undefined);

  if (!firstName || !lastName || !platoonNumber) {
    throw new Error('Please complete all administrator registration fields.');
  }

  if (
    requestedNumber !== undefined &&
    (!Number.isInteger(requestedNumber) || requestedNumber < 1)
  ) {
    throw new Error('Please enter a valid positive Force Number.');
  }

  const existingAdministrator = await getAdministrator();

  if (existingAdministrator) {
    throw new Error(
      'An administrator is already registered. Delete the existing registration before adding another.',
    );
  }

  try {
    return await db.transaction(async tx => {
      const forceNumber = requestedNumber ?? (await getNextForceNumber(tx));

      const officerId = await insertOfficerAtForceNumber(
        tx,
        forceNumber,
        `${firstName} ${lastName}`,
        rank,
      );

      // service_number is retained in the legacy administrator table
      // until its schema is fully retired.
      await tx.executeAsync(
        `INSERT INTO administrators (
           id,
           first_name,
           last_name,
           service_number,
           platoon_number,
           officer_id
         )
         VALUES (1, ?, ?, ?, ?, ?)`,
        [firstName, lastName, String(forceNumber), platoonNumber, officerId],
      );

      return officerId;
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message.startsWith('Force Number')) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);

    if (message.includes('administrators.id')) {
      throw new Error('An administrator is already registered.');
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

  await db.transaction(async tx => {
    await tx.executeAsync('DELETE FROM administrators WHERE id = 1');

    await tx.executeAsync(
      `UPDATE officers
       SET is_active = 0,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [administrator.officer_id],
    );
  });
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
      }>('SELECT officer_id FROM administrators WHERE id = 1');

      const administratorOfficerId =
        administratorResult.rows.item(0)?.officer_id;

      if (administratorOfficerId === undefined) {
        throw new Error(
          'No registered administrator was found. Purge cancelled.',
        );
      }

      await tx.executeAsync('DELETE FROM duty_assignments');
      await tx.executeAsync('DELETE FROM officer_absences');
      await tx.executeAsync('DELETE FROM duty_rosters');

      await tx.executeAsync('DELETE FROM officers WHERE id != ?', [
        administratorOfficerId,
      ]);

      await tx.executeAsync('DELETE FROM workplaces');

      // Reset the preserved administrator to Force Number 1.
      await tx.executeAsync(
        'UPDATE officers SET force_number = 1 WHERE id = ?',
        [administratorOfficerId],
      );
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
