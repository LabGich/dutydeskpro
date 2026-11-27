
export type Officer = {
  id: number;
  service_number: string | null;
  full_name: string;
  rank: string;
  is_active: number;
  created_at: string;
  updated_at: string;
};

export type CreateOfficerInput = {
  service_number?: string;
  full_name: string;
  rank: string;
};
