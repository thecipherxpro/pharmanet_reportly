export type UserRole = 'pharmacy_admin' | 'staff_user';

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  pharmacy_id: string;
  created_at: string;
  updated_at: string;
}

export interface Pharmacy {
  id: string;
  pharmacy_name: string;
  address: string;
  created_at: string;
  updated_at: string;
}

export interface UserWithPharmacy extends User {
  pharmacy: Pharmacy;
}

export type IncidentLevel = 'near_miss' | 'actual';
export type IncidentStatus = 'draft' | 'submitted' | 'under_review' | 'closed' | 'archived';

export interface Incident {
  id: string;
  pharmacy_id: string;
  reported_by_user_id: string;
  incident_code: string;
  incident_date: string;
  medication_name: string;
  din?: string;
  strength?: string;
  dosage_form?: string;
  incident_type?: string;
  incident_level: IncidentLevel;
  description: string;
  contributing_factors?: string;
  immediate_action?: string;
  outcome?: string;
  preventive_action?: string;
  status: IncidentStatus;
  notes?: string;
  created_at: string;
  updated_at: string;
  reporter?: { full_name: string };
}

export interface IncidentDraft {
  id: string;
  user_id: string;
  pharmacy_id: string;
  draft_data_json: Record<string, unknown>;
  updated_at: string;
}

export interface AppSettings {
  exportFolder?: string;
  theme?: 'light' | 'dark';
}

export interface LocalDraft {
  id: string;
  data: Partial<Incident>;
  updatedAt: string;
  synced?: boolean;
}

export interface MedicationResult {
  drug_code: string;
  din: string;
  brand_name: string;
  descriptor?: string;
  strength?: string;
  dosage_form?: string;
  product_class?: string;
}
