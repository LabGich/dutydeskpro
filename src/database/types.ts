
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

export type DutyAssignmentInput = {
  officer_id: number;
  workplace_id: number;
};

export type CreateDutyRosterInput = {
  duty_date: string;
  shift_type: DutyShift;
  main_place: string;
  notes?: string;
  assignments: DutyAssignmentInput[];
};

export type DutyRoster = {
  id: number;
  duty_date: string;
  shift_type: DutyShift;
  main_place: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  last_edited_at: string | null;
};

export type DutyRosterAssignment = {
  id: number;
  roster_id: number;
  officer_id: number;
  workplace_id: number;
  officer_name: string;
  officer_rank: string;
  workplace_name: string;
  workplace_notes: string | null;
};

// export type OfficerAbsenceType = 'LEAVE' | 'OFF';

// export type OfficerAbsence = {
//   id: number;
//   officer_id: number;
//   absence_type: OfficerAbsenceType;
//   start_date: string;
//   end_date: string;
//   notes: string | null;
//   created_at: string;
// };

// export type CreateOfficerAbsenceInput = {
//   officer_id: number;
//   absence_type: OfficerAbsenceType;
//   start_date: string;
//   end_date: string;
//   notes?: string;
// };
