import { getDatabase } from '../database';

export type Workplace = {
  id: number;
  name: string;
  description: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
};

export type CreateWorkplaceInput = {
  name: string;
  description?: string;
};

/**
 * Creates a workplace.
 */
export async function createWorkplace(
  input: CreateWorkplaceInput,
): Promise<number> {
  const db = getDatabase();

  const name = input.name.trim();
  const description = input.description?.trim() || null;

  if (!name) {
    throw new Error('Workplace name is required.');
  }

  try {
    const existingWorkplace = await db.executeAsync<{ id: number }>(
      `SELECT id
       FROM workplaces
       WHERE LOWER(TRIM(name)) = LOWER(?)
       LIMIT 1`,
      [name],
    );

    if (existingWorkplace.rows.length > 0) {
      throw new Error(
        'A workplace with this name already exists. Please use a different name.',
      );
    }

    const result = await db.executeAsync(
      `INSERT INTO workplaces (name, description)
       VALUES (?, ?)`,
      [name, description],
    );

    if (result.insertId === undefined) {
      throw new Error('Unable to create workplace. Please try again.');
    }

    return result.insertId;
  } catch (error: unknown) {
    if (
      error instanceof Error &&
      (error.message.includes('already exists') ||
        error.message.includes('Unable to create workplace'))
    ) {
      throw error;
    }

    throw new Error(
      'Unable to create workplace. Please check the details and try again.',
    );
  }
}

/**
 * Updates an existing workplace.
 */
export async function updateWorkplace(
  id: number,
  input: CreateWorkplaceInput,
): Promise<void> {
  const db = getDatabase();

  const name = input.name.trim();
  const description = input.description?.trim() || null;

  if (!name) {
    throw new Error('Workplace name is required.');
  }

  const existingWorkplace = await db.executeAsync<{ id: number }>(
    `SELECT id
     FROM workplaces
     WHERE LOWER(TRIM(name)) = LOWER(?)
       AND id != ?
     LIMIT 1`,
    [name, id],
  );

  if (existingWorkplace.rows.length > 0) {
    throw new Error(
      'A workplace with this name already exists. Please use a different name.',
    );
  }

  const result = await db.executeAsync(
    `UPDATE workplaces
     SET name = ?,
         description = ?,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [name, description, id],
  );

  if (result.rowsAffected !== 1) {
    throw new Error(
      'Unable to update this workplace. Please refresh and try again.',
    );
  }
}

/**
 * Permanently deletes a workplace only when it has no duty assignments.
 */
export async function deleteWorkplace(id: number): Promise<void> {
  const db = getDatabase();

  const assignments = await db.executeAsync<{ total: number }>(
    `SELECT COUNT(*) AS total
     FROM duty_assignments
     WHERE workplace_id = ?`,
    [id],
  );

  const assignmentCount = assignments.rows.item(0)?.total ?? 0;

  if (assignmentCount > 0) {
    throw new Error(
      'This workplace has historical duty assignments and cannot be deleted. Deactivate it instead to preserve duty records.',
    );
  }

  const result = await db.executeAsync(
    `DELETE FROM workplaces
     WHERE id = ?`,
    [id],
  );

  if (result.rowsAffected !== 1) {
    throw new Error('Unable to delete this workplace. It may no longer exist.');
  }
}

/**
 * Retrieves all active workplaces.
 */
export async function getAllWorkplaces(): Promise<Workplace[]> {
  const db = getDatabase();

  const result = await db.executeAsync<Workplace>(
    `SELECT *
     FROM workplaces
     WHERE is_active = 1
     ORDER BY name COLLATE NOCASE ASC`,
  );

  return result.rows._array;
}

/**
 * Retrieves a workplace by ID.
 */
export async function getWorkplaceById(id: number): Promise<Workplace | null> {
  const db = getDatabase();

  const result = await db.executeAsync<Workplace>(
    'SELECT * FROM workplaces WHERE id = ?',
    [id],
  );

  return result.rows.item(0) ?? null;
}

/**
 * Deactivates a workplace without deleting its record.
 */
export async function deactivateWorkplace(id: number): Promise<void> {
  const db = getDatabase();

  await db.executeAsync(
    `UPDATE workplaces
     SET is_active = 0,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [id],
  );
}

/**
 * Retrieves all deactivated workplaces.
 */
export async function getDeactivatedWorkplaces(): Promise<Workplace[]> {
  const db = getDatabase();

  const result = await db.executeAsync<Workplace>(
    `SELECT *
     FROM workplaces
     WHERE is_active = 0
     ORDER BY name COLLATE NOCASE ASC`,
  );

  return result.rows._array;
}

/**
 * Reactivates a previously deactivated workplace.
 */
export async function reactivateWorkplace(id: number): Promise<void> {
  const db = getDatabase();

  const result = await db.executeAsync(
    `UPDATE workplaces
     SET is_active = 1,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = ?
       AND is_active = 0`,
    [id],
  );

  if (result.rowsAffected !== 1) {
    throw new Error(
      'Unable to reactivate this workplace. Please refresh and try again.',
    );
  }
}
