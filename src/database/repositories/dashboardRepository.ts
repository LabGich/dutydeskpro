import { getDatabase } from '../database';

export type DashboardStats = {
  officers: number;
  workplaces: number;
  allocations: number;
};

export type ShiftDutySummary = {
  rosterCount: number;
  officerCount: number;
};

export type TodaysDutyOverview = {
  totalOfficersAssigned: number;
  day: ShiftDutySummary;
  night: ShiftDutySummary;
};

export type RecentDutyAllocation = {
  id: number;
  duty_date: string;
  shift_type: 'DAY' | 'NIGHT';
  main_place: string;
  officer_count: number;
};

/**
 * Retrieves the current dashboard statistics.
 *
 * Officers and workplaces count active records only.
 * Allocations count all saved duty rosters.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  const db = getDatabase();

  const [officerResult, workplaceResult, allocationResult] =
    await Promise.all([
      db.executeAsync<{ total: number }>(
        `SELECT COUNT(*) AS total
         FROM officers
         WHERE is_active = 1`,
      ),

      db.executeAsync<{ total: number }>(
        `SELECT COUNT(*) AS total
         FROM workplaces
         WHERE is_active = 1`,
      ),

      db.executeAsync<{ total: number }>(
        `SELECT COUNT(*) AS total
         FROM duty_rosters`,
      ),
    ]);

  return {
    officers: officerResult.rows.item(0)?.total ?? 0,
    workplaces: workplaceResult.rows.item(0)?.total ?? 0,
    allocations: allocationResult.rows.item(0)?.total ?? 0,
  };
}

/**
 * Retrieves today's duty roster and assignment summary.
 */
export async function getTodaysDutyOverview(
  dutyDate: string,
): Promise<TodaysDutyOverview> {
  const db = getDatabase();

  const result = await db.executeAsync<{
    shift_type: 'DAY' | 'NIGHT';
    roster_count: number;
    officer_count: number;
  }>(
    `SELECT
       dr.shift_type,
       COUNT(DISTINCT dr.id) AS roster_count,
       COUNT(DISTINCT da.officer_id) AS officer_count
     FROM duty_rosters dr
     LEFT JOIN duty_assignments da
       ON da.roster_id = dr.id
     WHERE dr.duty_date = ?
     GROUP BY dr.shift_type`,
    [dutyDate],
  );

  const overview: TodaysDutyOverview = {
    totalOfficersAssigned: 0,
    day: {
      rosterCount: 0,
      officerCount: 0,
    },
    night: {
      rosterCount: 0,
      officerCount: 0,
    },
  };

  for (const row of result.rows._array) {
    if (row.shift_type === 'DAY') {
      overview.day = {
        rosterCount: row.roster_count,
        officerCount: row.officer_count,
      };
    }

    if (row.shift_type === 'NIGHT') {
      overview.night = {
        rosterCount: row.roster_count,
        officerCount: row.officer_count,
      };
    }
  }

  overview.totalOfficersAssigned =
    overview.day.officerCount + overview.night.officerCount;

  return overview;
}

export async function getRecentDutyAllocations(): Promise<
  RecentDutyAllocation[]
> {
  const db = getDatabase();

  const result = await db.executeAsync<RecentDutyAllocation>(
    `SELECT
       dr.id,
       dr.duty_date,
       dr.shift_type,
       dr.main_place,
       COUNT(DISTINCT da.officer_id) AS officer_count
     FROM duty_rosters dr
     LEFT JOIN duty_assignments da
       ON da.roster_id = dr.id
     GROUP BY dr.id
     ORDER BY dr.duty_date DESC, dr.created_at DESC, dr.id DESC
     LIMIT 5`,
  );

  return result.rows._array;
}