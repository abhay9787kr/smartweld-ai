export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export type ShipStatus = 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';

export interface Ship {
  id: string;
  ship_code: string;
  name: string;
  project_description: string | null;
  status: ShipStatus;
  created_at: string;
  updated_at: string;
}

export interface ShipCreate {
  ship_code: string;
  name: string;
  project_description?: string | null;
  status?: ShipStatus;
}

export interface ShipUpdate {
  name?: string;
  project_description?: string | null;
  status?: ShipStatus;
}

export interface WeldingStation {
  id: string;
  station_code: string;
  name: string;
  location: string;
  is_enabled: boolean;
  last_seen_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StationCreate {
  station_code: string;
  name: string;
  location: string;
  is_enabled?: boolean;
}

export interface StationUpdate {
  name?: string;
  location?: string;
  is_enabled?: boolean;
}

export interface Welder {
  id: string;
  welder_code: string;
  name: string;
  qualification_reference: string | null;
  qualification_details: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface WelderCreate {
  welder_code: string;
  name: string;
  qualification_reference?: string | null;
  qualification_details?: string | null;
  is_active?: boolean;
}

export interface WelderUpdate {
  name?: string;
  qualification_reference?: string | null;
  qualification_details?: string | null;
  is_active?: boolean;
}

export interface WeldingMachine {
  id: string;
  machine_code: string;
  make: string;
  model: string;
  machine_type: string;
  calibration_certificate: string | null;
  calibration_due_at: string | null;
  calibration_notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MachineCreate {
  machine_code: string;
  make: string;
  model: string;
  machine_type: string;
  calibration_certificate?: string | null;
  calibration_due_at?: string | null;
  calibration_notes?: string | null;
  is_active?: boolean;
}

export interface MachineUpdate {
  make?: string;
  model?: string;
  machine_type?: string;
  calibration_certificate?: string | null;
  calibration_due_at?: string | null;
  calibration_notes?: string | null;
  is_active?: boolean;
}

export interface ParameterLimitSpec {
  unit: string;
  min: number;
  max: number;
}

export interface WPS {
  id: string;
  wps_code: string;
  revision: string;
  welding_process: string;
  base_material: string;
  filler_material: string | null;
  material_notes: string | null;
  thickness_min_mm: number;
  thickness_max_mm: number;
  is_approved: boolean;
  is_active: boolean;
  parameter_limits: Record<string, ParameterLimitSpec>;
  created_at: string;
  updated_at: string;
}

export interface WPSCreate {
  wps_code: string;
  revision: string;
  welding_process: string;
  base_material: string;
  filler_material?: string | null;
  material_notes?: string | null;
  thickness_min_mm: number;
  thickness_max_mm: number;
  is_approved?: boolean;
  is_active?: boolean;
  parameter_limits: Record<string, ParameterLimitSpec>;
}

export interface WPSUpdate {
  revision?: string;
  welding_process?: string;
  base_material?: string;
  filler_material?: string | null;
  material_notes?: string | null;
  thickness_min_mm?: number;
  thickness_max_mm?: number;
  is_approved?: boolean;
  is_active?: boolean;
  parameter_limits?: Record<string, ParameterLimitSpec>;
}

export type JointStatus =
  | 'PLANNED'
  | 'IN_PROGRESS'
  | 'WELDED'
  | 'AWAITING_INSPECTION'
  | 'ACCEPTED'
  | 'REWORK_REQUIRED'
  | 'REJECTED';

export interface WeldJoint {
  id: string;
  joint_code: string;
  ship_id: string;
  wps_id: string;
  station_id: string | null;
  welder_id: string | null;
  machine_id: string | null;
  location: string;
  status: JointStatus;
  notes: string | null;
  accepted_by: string | null;
  accepted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface JointCreate {
  joint_code: string;
  ship_id: string;
  wps_id: string;
  station_id?: string | null;
  welder_id?: string | null;
  machine_id?: string | null;
  location: string;
  notes?: string | null;
  status?: 'PLANNED';
}

export interface JointUpdate {
  wps_id?: string;
  station_id?: string | null;
  welder_id?: string | null;
  machine_id?: string | null;
  location?: string;
  notes?: string | null;
  status?: JointStatus;
  accepted_by?: string | null;
}
