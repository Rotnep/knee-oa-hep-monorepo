import type {
  ClientDailyCheckIn,
  InferenceResult,
  PTBaselineAssessment,
  SafetyStatus,
} from "@knee-oa/core-engine";

export interface PatientProfile {
  patient_id: string;
  full_name_th: string;
  full_name_en: string;
  age: number;
  sex?: "F" | "M" | "O";
  phone?: string;
  condition_id: string;
  created_at: string;
  updated_at: string;
}

export interface DailyLogRecord {
  checkin: ClientDailyCheckIn;
  inference: InferenceResult;
}

export interface PatientBundle {
  patient: PatientProfile;
  baseline: PTBaselineAssessment | null;
  dailyLogs: DailyLogRecord[];
}

export interface PatientOverview {
  patient: PatientProfile;
  baseline: PTBaselineAssessment | null;
  latestLog: DailyLogRecord | null;
  recentLogs: DailyLogRecord[];
  adherence7dPct: number;
  latestStatus: SafetyStatus | "PENDING_CHECKIN";
}

export interface CreatePatientInput {
  patient_id?: string;
  full_name_th: string;
  full_name_en?: string;
  age: number;
  sex?: "F" | "M" | "O";
  phone?: string;
  condition_id?: string;
}

export interface UpdatePatientInput {
  full_name_th?: string;
  full_name_en?: string;
  age?: number;
  sex?: "F" | "M" | "O" | null;
  phone?: string | null;
  condition_id?: string;
}

export type SavePTBaselineInput = Partial<PTBaselineAssessment> & {
  patient_id: string;
};

export type SubmitDailyCheckInInput = Omit<
  ClientDailyCheckIn,
  "log_id" | "date" | "completed_exercise_ids"
> & {
  log_id?: string;
  date?: string;
  completed_exercise_ids?: string[];
};

export interface ImportSyncResult {
  mode: "patient_bundle" | "full_backup";
  importedPatientIds: string[];
  primaryPatientId: string | null;
}

export interface StoredDatabase {
  version: 1;
  updatedAt: string;
  bundles: Record<string, PatientBundle>;
}

export interface DataRepository {
  listPatients(): Promise<PatientProfile[]>;
  getPatient(patientId: string): Promise<PatientProfile | null>;
  createPatient(input: CreatePatientInput): Promise<PatientProfile>;
  updatePatient(
    patientId: string,
    patch: UpdatePatientInput
  ): Promise<PatientProfile>;
  deletePatient(patientId: string): Promise<void>;
  getPTBaseline(patientId: string): Promise<PTBaselineAssessment | null>;
  savePTBaseline(baseline: SavePTBaselineInput): Promise<PTBaselineAssessment>;
  submitDailyCheckIn(input: SubmitDailyCheckInInput): Promise<DailyLogRecord>;
  toggleExerciseCompletion(
    patientId: string,
    date: string,
    exerciseId: string,
    completed?: boolean
  ): Promise<DailyLogRecord>;
  listDailyLogs(
    patientId: string,
    options?: { limit?: number }
  ): Promise<DailyLogRecord[]>;
  getTodayLog(patientId: string, date?: string): Promise<DailyLogRecord | null>;
  getPatientOverview(
    patientId: string,
    referenceDate?: string
  ): Promise<PatientOverview | null>;
  listPatientOverviews(referenceDate?: string): Promise<PatientOverview[]>;
  exportAllDataJson(): Promise<string>;
  exportPatientSyncPayload(patientId: string): Promise<string>;
  importSyncPayloadOrJson(raw: string): Promise<ImportSyncResult>;
  resetToSeedData(): Promise<void>;
  subscribe(listener: () => void): () => void;
}
