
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

  const result = await db.executeAsync(
    `INSERT INTO workplaces (name, description)
     VALUES (?, ?)`,
    [name, description],
  );

  if (result.insertId === undefined) {
    throw new Error('Unable to create workplace.');
  }

  return result.insertId;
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
export async function getWorkplaceById(
  id: number,
): Promise<Workplace | null> {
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
export async function deactivateWorkplace(
  id: number,
): Promise<void> {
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
