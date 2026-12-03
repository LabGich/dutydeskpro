
export type Officer = {
  id: number;
  force_number: number;
  service_number: string | null;
  full_name: string;
  rank: string;
  is_active: number;
  created_at: string;
  updated_at: string;
};

export type CreateOfficerInput = {
  force_number?: number;
  full_name: string;
  rank: string;
};

export type DutyShift = 'DAY' | 'NIGHT';

export type DutyShiftInput = {
  shift_name: string;
  start_time: string;
  end_time: string;
};

export type DutyShiftRecord = {
  id: number;
  roster_id: number;
  shift_name: string;
  start_time: string | null;
  end_time: string | null;
  sort_order: number;
  created_at: string;
};

export type DutyAssignmentInput = {
  officer_id: number;
  workplace_id: number;
  shift_index: number;
};

export type CreateDutyRosterInput = {
  duty_date: string;
  main_place: string;
  notes?: string;
  shifts: DutyShiftInput[];
  assignments: DutyAssignmentInput[];
};

export type DutyRoster = {
  id: number;
  duty_date: string;
  shift_type: 'DAY' | 'NIGHT';
  main_place: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  last_edited_at: string | null;
  shifts: DutyShiftRecord[];
};

export type DutyRosterAssignment = {
  id: number;
  roster_id: number;
  officer_id: number;
  workplace_id: number;
  shift_id: number;
  shift_name: string;
  start_time: string | null;
  end_time: string | null;
  officer_name: string;
  officer_rank: string;
  workplace_name: string;
  workplace_notes: string | null;
};
