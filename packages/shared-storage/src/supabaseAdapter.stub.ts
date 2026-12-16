import type { PTBaselineAssessment } from "@knee-oa/core-engine";
import type {
  CreatePatientInput,
  DailyLogRecord,
  DataRepository,
  ImportSyncResult,
  PatientOverview,
  PatientProfile,
  SavePTBaselineInput,
  SubmitDailyCheckInInput,
  UpdatePatientInput,
} from "./repository";

/**
 * Configuration options for the future Supabase DataRepository implementation.
 */
export interface SupabaseAdapterConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  /** Optional clinic/tenant scope used by PostgreSQL Row-Level Security (RLS). */
  clinicId?: string;
  /** Optional pre-initialized `@supabase/supabase-js` client instance. */
  client?: unknown;
}

/**
 * Reference PostgreSQL DDL & Migration Guide for upgrading from `localAdapter`
 * to Supabase Auth + PostgreSQL without changing any UI components.
 *
 * TODO Migration Steps:
 * 1. Install `@supabase/supabase-js` in `packages/shared-storage` and initialize
 *    `createClient(config.supabaseUrl, config.supabaseAnonKey)`.
 * 2. Configure Supabase Auth:
 *    - Clinicians (`apps/pt-app`): Email/Password or SSO with `app_metadata.role = 'pt'`.
 *    - Patients (`apps/client-app`): Phone OTP, Magic Link, or LINE Login mapped to `patients.auth_user_id`.
 * 3. Apply the SQL tables & RLS policies below in Supabase SQL Editor:
 *
 * ```sql
 * create table if not exists public.patients (
 *   patient_id text primary key,
 *   auth_user_id uuid references auth.users(id),
 *   clinic_id text,
 *   full_name_th text not null,
 *   full_name_en text not null,
 *   age integer not null check (age > 0),
 *   sex text check (sex in ('F', 'M', 'O')),
 *   phone text,
 *   condition_id text not null default 'knee_oa',
 *   created_at timestamptz not null default now(),
 *   updated_at timestamptz not null default now()
 * );
 *
 * create table if not exists public.pt_baselines (
 *   id uuid primary key default gen_random_uuid(),
 *   patient_id text not null unique references public.patients(patient_id) on delete cascade,
 *   assessed_at timestamptz not null default now(),
 *   condition_id text not null default 'knee_oa',
 *   affected_side text check (affected_side in ('left', 'right', 'bilateral')),
 *   pt_mmt_quad numeric,
 *   pt_arom_flex numeric,
 *   pt_prom_flex numeric,
 *   pt_muscle_tight jsonb,
 *   pt_func_pain_stairs jsonb,
 *   max_allowed_tier smallint not null default 1 check (max_allowed_tier between 1 and 4),
 *   pt_body_chart_findings jsonb not null default '[]'::jsonb,
 *   pt_symptom_summary text not null default '',
 *   pt_exam_extra jsonb not null default '{}'::jsonb,
 *   clinical_notes text not null default '',
 *   updated_by uuid references auth.users(id)
 * );
 *
 * create table if not exists public.daily_logs (
 *   log_id text primary key,
 *   patient_id text not null references public.patients(patient_id) on delete cascade,
 *   date date not null,
 *   checkin jsonb not null,
 *   inference jsonb not null,
 *   created_at timestamptz not null default now(),
 *   updated_at timestamptz not null default now(),
 *   unique (patient_id, date)
 * );
 *
 * -- Enable RLS:
 * -- * PTs can read/write patients, pt_baselines, and read daily_logs in their clinic_id.
 * -- * Patients can read their own patient + pt_baselines row and upsert their own daily_logs.
 * ```
 *
 * 4. Implement `savePTBaseline` in a Postgres transaction (or Supabase Edge Function / RPC)
 *    that upserts `pt_baselines` and re-evaluates today's `daily_logs` row via `core-engine`.
 * 5. Implement `subscribe(listener)` via Supabase Realtime:
 *    `supabase.channel('knee-oa-sync').on('postgres_changes', { event: '*', schema: 'public' }, () => listener()).subscribe()`.
 * 6. Swap `<DataRepositoryProvider repository={new SupabaseDataRepositoryStub(config)}>`
 *    in `apps/client-app` and `apps/pt-app` root mounts.
 */
export class SupabaseDataRepositoryStub implements DataRepository {
  public readonly config?: SupabaseAdapterConfig;

  constructor(config?: SupabaseAdapterConfig) {
    this.config = config;
  }

  private notImplemented(methodName: string): never {
    throw new Error(
      `SupabaseDataRepositoryStub.${methodName}() is not implemented yet. ` +
        `TODO: Install @supabase/supabase-js, provision tables (patients, pt_baselines, daily_logs) ` +
        `with Supabase Auth + RLS, and implement ${methodName}().`
    );
  }

  async listPatients(): Promise<PatientProfile[]> {
    // TODO: SELECT * FROM public.patients ORDER BY created_at ASC;
    return this.notImplemented("listPatients");
  }

  async getPatient(_patientId: string): Promise<PatientProfile | null> {
    // TODO: SELECT * FROM public.patients WHERE patient_id = $1 LIMIT 1;
    return this.notImplemented("getPatient");
  }

  async createPatient(_input: CreatePatientInput): Promise<PatientProfile> {
    // TODO: INSERT INTO public.patients (...) VALUES (...) RETURNING *;
    return this.notImplemented("createPatient");
  }

  async updatePatient(
    _patientId: string,
    _patch: UpdatePatientInput
  ): Promise<PatientProfile> {
    // TODO: UPDATE public.patients SET ... WHERE patient_id = $1 RETURNING *;
    return this.notImplemented("updatePatient");
  }

  async deletePatient(_patientId: string): Promise<void> {
    // TODO: DELETE FROM public.patients WHERE patient_id = $1;
    return this.notImplemented("deletePatient");
  }

  async getPTBaseline(
    _patientId: string
  ): Promise<PTBaselineAssessment | null> {
    // TODO: SELECT * FROM public.pt_baselines WHERE patient_id = $1 LIMIT 1;
    return this.notImplemented("getPTBaseline");
  }

  async savePTBaseline(
    _baseline: SavePTBaselineInput
  ): Promise<PTBaselineAssessment> {
    // TODO: UPSERT public.pt_baselines ON CONFLICT (patient_id), then re-evaluate today's daily_logs row.
    return this.notImplemented("savePTBaseline");
  }

  async submitDailyCheckIn(
    _input: SubmitDailyCheckInInput
  ): Promise<DailyLogRecord> {
    // TODO: Fetch baseline, run condition plugin engineRunner, UPSERT public.daily_logs ON CONFLICT (patient_id, date).
    return this.notImplemented("submitDailyCheckIn");
  }

  async toggleExerciseCompletion(
    _patientId: string,
    _date: string,
    _exerciseId: string,
    _completed?: boolean
  ): Promise<DailyLogRecord> {
    // TODO: Update checkin.completed_exercise_ids JSONB in public.daily_logs WHERE patient_id = $1 AND date = $2.
    return this.notImplemented("toggleExerciseCompletion");
  }

  async listDailyLogs(
    _patientId: string,
    _options?: { limit?: number }
  ): Promise<DailyLogRecord[]> {
    // TODO: SELECT checkin, inference FROM public.daily_logs WHERE patient_id = $1 ORDER BY date DESC LIMIT $2;
    return this.notImplemented("listDailyLogs");
  }

  async getTodayLog(
    _patientId: string,
    _date?: string
  ): Promise<DailyLogRecord | null> {
    // TODO: SELECT checkin, inference FROM public.daily_logs WHERE patient_id = $1 AND date = $2 LIMIT 1;
    return this.notImplemented("getTodayLog");
  }

  async getPatientOverview(
    _patientId: string,
    _referenceDate?: string
  ): Promise<PatientOverview | null> {
    // TODO: Query patient + baseline + last 7 days of daily_logs (or call Postgres RPC view).
    return this.notImplemented("getPatientOverview");
  }

  async listPatientOverviews(
    _referenceDate?: string
  ): Promise<PatientOverview[]> {
    // TODO: Query clinic overview view joining patients, pt_baselines, and 7-day daily_logs summary.
    return this.notImplemented("listPatientOverviews");
  }

  async exportAllDataJson(): Promise<string> {
    // TODO: Export clinic-scoped patients, pt_baselines, and daily_logs JSON snapshot.
    return this.notImplemented("exportAllDataJson");
  }

  async exportPatientSyncPayload(_patientId: string): Promise<string> {
    // TODO: Generate signed short-lived patient handoff token or KEOA1 payload from Supabase rows.
    return this.notImplemented("exportPatientSyncPayload");
  }

  async importSyncPayloadOrJson(_raw: string): Promise<ImportSyncResult> {
    // TODO: Validate payload and upsert patients, pt_baselines, and daily_logs into Supabase.
    return this.notImplemented("importSyncPayloadOrJson");
  }

  async resetToSeedData(): Promise<void> {
    // TODO: Optional demo/staging reset RPC (disabled in production clinic environments).
    return this.notImplemented("resetToSeedData");
  }

  subscribe(_listener: () => void): () => void {
    // TODO: Subscribe to Supabase Realtime `postgres_changes` on `patients`, `pt_baselines`, `daily_logs`.
    return () => {
      // No-op unsubscribe in stub mode
    };
  }
}

export function createSupabaseDataRepositoryStub(
  config?: SupabaseAdapterConfig
): DataRepository {
  return new SupabaseDataRepositoryStub(config);
}
