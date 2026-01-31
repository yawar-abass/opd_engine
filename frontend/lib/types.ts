// Define the specific Patient Sources/Tiers
export enum PatientSource {
  EMERGENCY = 0,
  PAID_PRIORITY = 1,
  ONLINE_BOOKING = 2,
  FOLLOW_UP = 3,
  WALK_IN = 4,
}

export interface Token {
  id: number;
  doctor_id: number;
  patient_id: number;
  source: PatientSource;
  status: "WAITING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  est_start_time: string; // ISO Date String
  actual_start_time?: string;
  actual_end_time?: string;
}

export interface Doctor {
  id: number;
  name: string;
  specialty: string;
  avg_consult_minutes: number;
}

export interface DoctorStatus {
  doctor_name: string;
  specialty: string;
  waiting_count: number;
  tokens: Token[];
  load_percentage: number;
}

export interface DashboardStats extends DoctorStatus {
  doctor_name: string;
  specialty: string;
  waiting_patients: number;
  load_percentage: number;
}
