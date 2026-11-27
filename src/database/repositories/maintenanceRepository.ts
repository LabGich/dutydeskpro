
import { getDatabase } from '../database';

/**
 * READ-ONLY: Displays the number of records in each table.
 */
export async function inspectDatabaseContents() {
  const db = getDatabase();

  const tables = [
    'officers',
    'workplaces',
    'duty_rosters',
    'duty_assignments',
  ];

  const counts: Record<string, number> = {};

  for (const table of tables) {
    const result = await db.executeAsync<{ total: number }>(
      `SELECT COUNT(*) AS total FROM ${table}`,
    );

    counts[table] = result.rows.item(0)?.total ?? 0;
  }

  console.log('DutyDeskPro database inspection:', counts);

  return counts;
}

/**
 * DESTRUCTIVE: Permanently deletes all application records.
 *
 * Preserves the database structure and migration version.
 * Uses a transaction so the deletion is all-or-nothing.
 */
export async function deleteAllDatabaseRecords(): Promise<void> {
  const db = getDatabase();

  await db.transaction(async tx => {
    // Delete assignments before their referenced records.
    await tx.executeAsync('DELETE FROM duty_assignments');

    await tx.executeAsync('DELETE FROM duty_rosters');

    await tx.executeAsync('DELETE FROM officers');

    await tx.executeAsync('DELETE FROM workplaces');
  });

  console.log('All DutyDeskPro database records have been deleted.');
}
