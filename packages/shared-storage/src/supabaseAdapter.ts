import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  evaluateKneeOAHEP,
  normalizeVitalSigns,
  type ClientDailyCheckIn,
  type InferenceResult,
  type PTBaselineAssessment,
} from "@knee-oa/core-engine";
import { getConditionPlugin } from "@knee-oa/body-chart";
import type {
  CreatePatientInput,
  DailyLogRecord,
  DataRepository,
  ImportSyncResult,
  PatientBundle,
  PatientOverview,
  PatientProfile,
  SavePTBaselineInput,
  StoredDatabase,
  SubmitDailyCheckInInput,
  UpdatePatientInput,
} from "./repository";
import { computeAdherence7dPct } from "./adherence";
import { buildMergedAssessmentHistory } from "./history";
import {
  createLocalDataRepository,
  decodeUtf8Base64Url,
  encodeUtf8Base64Url,
  extractSyncPayloadFromString,
  SYNC_PAYLOAD_PREFIX,
} from "./localAdapter";
import {
  createSeedBundles,
  getLocalDateString,
} from "./seedData";
import type { SupabaseAdapterConfig } from "./supabaseAdapter.stub";

export type StorageBackendMode = "supabase" | "local";

interface PatientRow {
  patient_id: string;
  clinic_id?: string;
  full_name_th: string;
  full_name_en: string;
  age: number;
  sex?: "F" | "M" | "O" | null;
  phone?: string | null;
  condition_id: string;
  created_at: string;
  updated_at: string;
}

interface BaselineRow {
  patient_id: string;
  clinic_id?: string;
  assessed_at: string;
  condition_id: string;
  affected_side?: "left" | "right" | "bilateral" | null;
  pt_mmt_quad?: number | null;
  pt_arom_flex?: number | null;
  pt_prom_flex?: number | null;
  pt_muscle_tight?: PTBaselineAssessment["pt_muscle_tight"] | null;
  pt_func_pain_stairs?: PTBaselineAssessment["pt_func_pain_stairs"] | null;
  max_allowed_tier?: PTBaselineAssessment["max_allowed_tier"] | null;
  pt_body_chart_findings?: PTBaselineAssessment["pt_body_chart_findings"] | null;
  pt_symptom_summary?: string | null;
  pt_exam_extra?: Record<string, unknown> | null;
  clinical_notes?: string | null;
  tier_rationale?: string | null;
}

interface DailyLogRow {
  log_id: string;
  patient_id: string;
  clinic_id?: string;
  date: string;
  checkin: ClientDailyCheckIn;
  inference: InferenceResult;
  created_at?: string;
  updated_at?: string;
}

function runConditionInference(
  conditionId: string,
  baseline: PTBaselineAssessment | null,
  checkIn: ClientDailyCheckIn
): InferenceResult {
  try {
    const plugin = getConditionPlugin(conditionId || "knee_oa");
    return plugin.engineRunner(baseline, checkIn);
  } catch {
    return evaluateKneeOAHEP(baseline, checkIn);
  }
}

function mapPatientRow(row: PatientRow): PatientProfile {
  return {
    patient_id: row.patient_id,
    full_name_th: row.full_name_th,
    full_name_en: row.full_name_en,
    age: Number(row.age),
    sex: row.sex ?? undefined,
    phone: row.phone ?? undefined,
    condition_id: row.condition_id || "knee_oa",
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

const CLINICAL_V2_KEY = "__clinical_v2";

const CLINICAL_V2_FIELDS = [
  "pt_mmt_hamstring",
  "pt_mmt_hip_abd",
  "pt_mmt_hip_ext",
  "pt_mmt_calf",
  "pt_deformity",
  "pt_deformity_severity",
  "pt_deformity_note",
  "pt_lld",
  "pt_surgical_history",
  "pt_vital_signs",
  "pt_primary_priority",
  "pt_secondary_priority",
  "pt_movement_preference",
  "pt_painful_ranges",
  "pt_pain_free_flex_max_deg",
  "pt_available_equipment",
  "pt_position_restrictions",
  "pt_absolute",
  "assessment_history",
] as const;

function packClinicalV2IntoExamExtra(
  baseline: PTBaselineAssessment
): Record<string, unknown> {
  const baseExtra: Record<string, unknown> =
    baseline.pt_exam_extra && typeof baseline.pt_exam_extra === "object"
      ? { ...baseline.pt_exam_extra }
      : {};
  delete baseExtra[CLINICAL_V2_KEY];

  const v2Payload: Record<string, unknown> = {};
  for (const key of CLINICAL_V2_FIELDS) {
    const val = baseline[key];
    if (val !== undefined && val !== null && val !== "") {
      v2Payload[key] = val;
    }
  }

  if (Object.keys(v2Payload).length > 0) {
    baseExtra[CLINICAL_V2_KEY] = v2Payload;
  }
  return baseExtra;
}

function unpackClinicalV2FromExamExtra(
  rawExtra: Record<string, unknown> | null | undefined
): {
  examExtra: Record<string, unknown>;
  clinicalV2: Partial<PTBaselineAssessment>;
} {
  if (!rawExtra || typeof rawExtra !== "object") {
    return { examExtra: {}, clinicalV2: {} };
  }
  const examExtra: Record<string, unknown> = { ...rawExtra };
  const rawV2 = examExtra[CLINICAL_V2_KEY];
  delete examExtra[CLINICAL_V2_KEY];

  const clinicalV2: Partial<PTBaselineAssessment> = {};
  if (rawV2 && typeof rawV2 === "object" && !Array.isArray(rawV2)) {
    const v2Obj = rawV2 as Record<string, unknown>;
    for (const key of CLINICAL_V2_FIELDS) {
      if (v2Obj[key] !== undefined && v2Obj[key] !== null) {
        (clinicalV2 as Record<string, unknown>)[key] = v2Obj[key];
      }
    }
  }
  return { examExtra, clinicalV2 };
}

function mapBaselineRow(row: BaselineRow): PTBaselineAssessment {
  const { examExtra, clinicalV2 } = unpackClinicalV2FromExamExtra(
    row.pt_exam_extra
  );
  const out: PTBaselineAssessment = {
    ...clinicalV2,
    patient_id: row.patient_id,
    assessed_at: row.assessed_at,
    condition_id: row.condition_id || "knee_oa",
    pt_body_chart_findings: Array.isArray(row.pt_body_chart_findings)
      ? row.pt_body_chart_findings
      : [],
    pt_symptom_summary: row.pt_symptom_summary ?? "",
    pt_exam_extra: examExtra,
    clinical_notes: row.clinical_notes ?? "",
    tier_rationale: row.tier_rationale ?? "",
  };
  if (row.affected_side != null) out.affected_side = row.affected_side;
  if (row.pt_mmt_quad != null) out.pt_mmt_quad = Number(row.pt_mmt_quad);
  if (row.pt_arom_flex != null) out.pt_arom_flex = Number(row.pt_arom_flex);
  if (row.pt_prom_flex != null) out.pt_prom_flex = Number(row.pt_prom_flex);
  if (row.pt_muscle_tight != null) out.pt_muscle_tight = row.pt_muscle_tight;
  if (row.pt_func_pain_stairs != null) {
    out.pt_func_pain_stairs = row.pt_func_pain_stairs;
  }
  if (row.max_allowed_tier != null) {
    out.max_allowed_tier = Number(
      row.max_allowed_tier
    ) as PTBaselineAssessment["max_allowed_tier"];
  }
  return out;
}

function mapDailyLogRow(row: DailyLogRow): DailyLogRecord {
  return {
    checkin: row.checkin,
    inference: row.inference,
  };
}

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

/**
 * Production Supabase DataRepository with PostgreSQL persistence and
 * cross-device Supabase Realtime synchronization (`postgres_changes`).
 */
export class SupabaseDataRepository implements DataRepository {
  public readonly backendMode: StorageBackendMode = "supabase";
  private readonly client: SupabaseClient;
  private readonly clinicId: string;
  private readonly listeners = new Set<() => void>();
  private realtimeChannel: ReturnType<SupabaseClient["channel"]> | null = null;
  private seedChecked = false;
  private readonly cacheTtlMs = 15_000;
  private readonly readCache = new Map<string, { expiresAt: number; value: unknown }>();
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(config: SupabaseAdapterConfig) {
    this.clinicId = config.clinicId?.trim() || "default_clinic";
    this.client = config.client
      ? (config.client as SupabaseClient)
      : createClient(config.supabaseUrl, config.supabaseAnonKey, {
          realtime: { params: { eventsPerSecond: 5 } },
        });
  }

  private invalidateCache(): void {
    this.readCache.clear();
    this.inFlight.clear();
  }

  private async cachedRead<T>(key: string, loader: () => Promise<T>): Promise<T> {
    const now = Date.now();
    const cached = this.readCache.get(key);
    if (cached && cached.expiresAt > now) {
      return cached.value as T;
    }

    const existingPromise = this.inFlight.get(key);
    if (existingPromise) {
      return (await existingPromise) as T;
    }

    const promise = (async () => {
      try {
        const result = await loader();
        this.readCache.set(key, {
          expiresAt: Date.now() + this.cacheTtlMs,
          value: result,
        });
        return result;
      } finally {
        this.inFlight.delete(key);
      }
    })();

    this.inFlight.set(key, promise);
    return await promise;
  }

  private notifyListeners(): void {
    this.invalidateCache();
    for (const listener of this.listeners) {
      try {
        listener();
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  private ensureRealtimeSubscription(): void {
    if (this.realtimeChannel || this.listeners.size === 0) return;

    const channel = this.client
      .channel(`knee-oa-hep-realtime-${this.clinicId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "patients" },
        () => this.notifyListeners()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pt_baselines" },
        () => this.notifyListeners()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "daily_logs" },
        () => this.notifyListeners()
      )
      .subscribe();

    this.realtimeChannel = channel;
  }

  private teardownRealtimeIfUnused(): void {
    if (this.listeners.size > 0 || !this.realtimeChannel) return;
    const ch = this.realtimeChannel;
    this.realtimeChannel = null;
    try {
      void this.client.removeChannel(ch);
    } catch {
      // Ignore cleanup errors
    }
  }

  private async ensureSeededIfEmpty(): Promise<void> {
    if (this.seedChecked) return;
    this.seedChecked = true;
    const { data, error } = await this.client
      .from("patients")
      .select("patient_id")
      .eq("clinic_id", this.clinicId)
      .limit(1);

    if (error) {
      this.seedChecked = false;
      throw new Error(`Supabase query failed: ${error.message}`);
    }
    if (!data || data.length === 0) {
      await this.seedBundlesIntoSupabase(createSeedBundles());
    }
  }

  private async seedBundlesIntoSupabase(bundles: PatientBundle[]): Promise<void> {
    const patientRows: PatientRow[] = [];
    const baselineRows: BaselineRow[] = [];
    const logRows: DailyLogRow[] = [];

    for (const b of bundles) {
      patientRows.push({
        patient_id: b.patient.patient_id,
        clinic_id: this.clinicId,
        full_name_th: b.patient.full_name_th,
        full_name_en: b.patient.full_name_en,
        age: b.patient.age,
        sex: b.patient.sex ?? null,
        phone: b.patient.phone ?? null,
        condition_id: b.patient.condition_id || "knee_oa",
        created_at: b.patient.created_at,
        updated_at: b.patient.updated_at,
      });

      if (b.baseline) {
        baselineRows.push({
          patient_id: b.baseline.patient_id,
          clinic_id: this.clinicId,
          assessed_at: b.baseline.assessed_at ?? new Date().toISOString(),
          condition_id: b.baseline.condition_id ?? b.patient.condition_id ?? "knee_oa",
          affected_side: b.baseline.affected_side ?? null,
          pt_mmt_quad: b.baseline.pt_mmt_quad ?? null,
          pt_arom_flex: b.baseline.pt_arom_flex ?? null,
          pt_prom_flex: b.baseline.pt_prom_flex ?? null,
          pt_muscle_tight: b.baseline.pt_muscle_tight ?? null,
          pt_func_pain_stairs: b.baseline.pt_func_pain_stairs ?? null,
          max_allowed_tier: b.baseline.max_allowed_tier ?? null,
          pt_body_chart_findings: b.baseline.pt_body_chart_findings ?? [],
          pt_symptom_summary: b.baseline.pt_symptom_summary ?? "",
          pt_exam_extra: packClinicalV2IntoExamExtra(b.baseline),
          clinical_notes: b.baseline.clinical_notes ?? "",
          tier_rationale: b.baseline.tier_rationale ?? "",
        });
      }

      for (const log of b.dailyLogs) {
        logRows.push({
          log_id: log.checkin.log_id,
          patient_id: log.checkin.patient_id,
          clinic_id: this.clinicId,
          date: log.checkin.date,
          checkin: log.checkin,
          inference: log.inference,
          created_at: log.checkin.created_at ?? new Date().toISOString(),
          updated_at: log.checkin.updated_at ?? new Date().toISOString(),
        });
      }
    }

    if (patientRows.length > 0) {
      const { error } = await this.client
        .from("patients")
        .upsert(patientRows, { onConflict: "patient_id" });
      if (error) throw new Error(`Supabase upsert patients failed: ${error.message}`);
    }
    if (baselineRows.length > 0) {
      const { error } = await this.client
        .from("pt_baselines")
        .upsert(baselineRows, { onConflict: "patient_id" });
      if (error) throw new Error(`Supabase upsert pt_baselines failed: ${error.message}`);
    }
    if (logRows.length > 0) {
      const { error } = await this.client
        .from("daily_logs")
        .upsert(logRows, { onConflict: "patient_id,date" });
      if (error) throw new Error(`Supabase upsert daily_logs failed: ${error.message}`);
    }
  }

  async listPatients(): Promise<PatientProfile[]> {
    return this.cachedRead("patients:all", async () => {
      await this.ensureSeededIfEmpty();
      const { data, error } = await this.client
        .from("patients")
        .select("*")
        .eq("clinic_id", this.clinicId)
        .order("created_at", { ascending: true });

      if (error) throw new Error(`listPatients failed: ${error.message}`);
      return ((data ?? []) as PatientRow[]).map(mapPatientRow);
    });
  }

  async getPatient(patientId: string): Promise<PatientProfile | null> {
    return this.cachedRead(`patient:${patientId}`, async () => {
      await this.ensureSeededIfEmpty();
      const { data, error } = await this.client
        .from("patients")
        .select("*")
        .eq("patient_id", patientId)
        .eq("clinic_id", this.clinicId)
        .maybeSingle();

      if (error) throw new Error(`getPatient failed: ${error.message}`);
      return data ? mapPatientRow(data as PatientRow) : null;
    });
  }

  async createPatient(input: CreatePatientInput): Promise<PatientProfile> {
    await this.ensureSeededIfEmpty();
    const now = new Date().toISOString();
    const customId = input.patient_id?.trim();
    const patientId = customId || generateId("pat");

    if (customId) {
      const existing = await this.getPatient(patientId);
      if (existing) {
        throw new Error(`Patient with ID "${patientId}" already exists.`);
      }
    }

    const row: PatientRow = {
      patient_id: patientId,
      clinic_id: this.clinicId,
      full_name_th: input.full_name_th.trim(),
      full_name_en: input.full_name_en?.trim() || input.full_name_th.trim(),
      age: Number(input.age),
      sex: input.sex ?? null,
      phone: input.phone?.trim() || null,
      condition_id: input.condition_id?.trim() || "knee_oa",
      created_at: now,
      updated_at: now,
    };

    const { data, error } = await this.client
      .from("patients")
      .upsert(row, { onConflict: "patient_id" })
      .select("*")
      .single();

    if (error) throw new Error(`createPatient failed: ${error.message}`);
    this.notifyListeners();
    return mapPatientRow(data as PatientRow);
  }

  async updatePatient(
    patientId: string,
    patch: UpdatePatientInput
  ): Promise<PatientProfile> {
    await this.ensureSeededIfEmpty();
    const existing = await this.getPatient(patientId);
    if (!existing) {
      throw new Error(`Patient not found: "${patientId}".`);
    }

    const nextNameTh =
      patch.full_name_th !== undefined
        ? patch.full_name_th.trim()
        : existing.full_name_th;
    if (!nextNameTh) {
      throw new Error("full_name_th is required.");
    }

    const nextNameEn =
      patch.full_name_en !== undefined
        ? patch.full_name_en.trim() || nextNameTh
        : existing.full_name_en;

    const nextAge =
      patch.age !== undefined ? Math.round(patch.age) : existing.age;
    if (!Number.isFinite(nextAge) || nextAge <= 0) {
      throw new Error("age must be a positive number.");
    }

    const nextSex =
      patch.sex === null
        ? null
        : patch.sex !== undefined
          ? patch.sex
          : existing.sex ?? null;

    const nextPhone =
      patch.phone === null
        ? null
        : patch.phone !== undefined
          ? patch.phone.trim() || null
          : existing.phone ?? null;

    const nextConditionId =
      patch.condition_id !== undefined && patch.condition_id.trim()
        ? patch.condition_id.trim()
        : existing.condition_id;

    const now = new Date().toISOString();
    const row: PatientRow = {
      patient_id: patientId,
      clinic_id: this.clinicId,
      full_name_th: nextNameTh,
      full_name_en: nextNameEn,
      age: nextAge,
      sex: nextSex,
      phone: nextPhone,
      condition_id: nextConditionId,
      created_at: existing.created_at,
      updated_at: now,
    };

    const { data, error } = await this.client
      .from("patients")
      .upsert(row, { onConflict: "patient_id" })
      .select("*")
      .single();

    if (error) throw new Error(`updatePatient failed: ${error.message}`);
    this.notifyListeners();
    return mapPatientRow(data as PatientRow);
  }

  async deletePatient(patientId: string): Promise<void> {
    await this.ensureSeededIfEmpty();
    const { error } = await this.client
      .from("patients")
      .delete()
      .eq("patient_id", patientId)
      .eq("clinic_id", this.clinicId);

    if (error) throw new Error(`deletePatient failed: ${error.message}`);
    this.notifyListeners();
  }

  async getPTBaseline(patientId: string): Promise<PTBaselineAssessment | null> {
    return this.cachedRead(`baseline:${patientId}`, async () => {
      await this.ensureSeededIfEmpty();
      const { data, error } = await this.client
        .from("pt_baselines")
        .select("*")
        .eq("patient_id", patientId)
        .eq("clinic_id", this.clinicId)
        .maybeSingle();

      if (error) throw new Error(`getPTBaseline failed: ${error.message}`);
      return data ? mapBaselineRow(data as BaselineRow) : null;
    });
  }

  async savePTBaseline(
    baseline: SavePTBaselineInput
  ): Promise<PTBaselineAssessment> {
    await this.ensureSeededIfEmpty();
    const now = new Date().toISOString();
    const [patient, prevBaseline] = await Promise.all([
      this.getPatient(baseline.patient_id),
      this.getPTBaseline(baseline.patient_id),
    ]);
    const conditionId =
      baseline.condition_id || patient?.condition_id || "knee_oa";

    const assessedAt = baseline.assessed_at || now;
    const candidateBaseline: PTBaselineAssessment = {
      ...baseline,
      patient_id: baseline.patient_id,
      assessed_at: assessedAt,
      condition_id: conditionId,
    };
    candidateBaseline.assessment_history = buildMergedAssessmentHistory(
      prevBaseline,
      candidateBaseline
    );

    const row: BaselineRow = {
      patient_id: baseline.patient_id,
      clinic_id: this.clinicId,
      assessed_at: assessedAt,
      condition_id: conditionId,
      affected_side: baseline.affected_side ?? null,
      pt_mmt_quad: baseline.pt_mmt_quad ?? null,
      pt_arom_flex: baseline.pt_arom_flex ?? null,
      pt_prom_flex: baseline.pt_prom_flex ?? null,
      pt_muscle_tight: baseline.pt_muscle_tight ?? null,
      pt_func_pain_stairs: baseline.pt_func_pain_stairs ?? null,
      max_allowed_tier: baseline.max_allowed_tier ?? null,
      pt_body_chart_findings: baseline.pt_body_chart_findings ?? [],
      pt_symptom_summary: baseline.pt_symptom_summary ?? "",
      pt_exam_extra: packClinicalV2IntoExamExtra(candidateBaseline),
      clinical_notes: baseline.clinical_notes ?? "",
      tier_rationale: baseline.tier_rationale ?? "",
    };

    const { data, error } = await this.client
      .from("pt_baselines")
      .upsert(row, { onConflict: "patient_id" })
      .select("*")
      .single();

    if (error) throw new Error(`savePTBaseline failed: ${error.message}`);
    const saved = mapBaselineRow(data as BaselineRow);

    // Re-evaluate today's check-in immediately so Client App reflects new PT Safety Ceiling
    const today = getLocalDateString();
    const todayLog = await this.getTodayLog(baseline.patient_id, today);
    if (todayLog) {
      const updatedInference = runConditionInference(
        conditionId,
        saved,
        todayLog.checkin
      );
      const validIds = new Set(
        updatedInference.recommended_exercises.map((ex) => ex.id)
      );
      const updatedCheckin: ClientDailyCheckIn = {
        ...todayLog.checkin,
        completed_exercise_ids: (todayLog.checkin.completed_exercise_ids ?? []).filter(
          (id) => validIds.has(id)
        ),
        updated_at: now,
      };

      const { error: logErr } = await this.client
        .from("daily_logs")
        .upsert(
          {
            log_id: updatedCheckin.log_id,
            patient_id: updatedCheckin.patient_id,
            clinic_id: this.clinicId,
            date: updatedCheckin.date,
            checkin: updatedCheckin,
            inference: updatedInference,
            updated_at: now,
          },
          { onConflict: "patient_id,date" }
        );
      if (logErr) {
        throw new Error(`Re-evaluating today's log failed: ${logErr.message}`);
      }
    }

    this.notifyListeners();
    return saved;
  }

  async submitDailyCheckIn(
    input: SubmitDailyCheckInInput
  ): Promise<DailyLogRecord> {
    await this.ensureSeededIfEmpty();
    const now = new Date().toISOString();
    const date = input.date || getLocalDateString();

    const [patient, baseline, existing] = await Promise.all([
      this.getPatient(input.patient_id),
      this.getPTBaseline(input.patient_id),
      this.getTodayLog(input.patient_id, date),
    ]);

    const conditionId =
      baseline?.condition_id || patient?.condition_id || "knee_oa";

    const checkin: ClientDailyCheckIn = {
      log_id: input.log_id || existing?.checkin.log_id || generateId("log"),
      patient_id: input.patient_id,
      date,
      pain_zones: [...(input.pain_zones ?? [])],
      ...(input.pain_zones_by_side
        ? {
            pain_zones_by_side: {
              left: [...input.pain_zones_by_side.left],
              right: [...input.pain_zones_by_side.right],
            },
          }
        : {}),
      ...(Array.isArray(input.body_chart_findings) &&
      input.body_chart_findings.length > 0
        ? {
            body_chart_findings: input.body_chart_findings.map((f) => ({
              ...f,
            })),
          }
        : {}),
      ...(input.painful_rom_ranges && input.painful_rom_ranges.length > 0
        ? { painful_rom_ranges: Array.from(new Set(input.painful_rom_ranges)) }
        : {}),
      nprs: Math.min(10, Math.max(0, Math.round(Number(input.nprs)))),
      symptom_qualities: [...(input.symptom_qualities ?? [])],
      red_flag_fever: Boolean(input.red_flag_fever),
      red_flag_severe_night_pain: Boolean(input.red_flag_severe_night_pain),
      acute_swelling_warmth: Boolean(input.acute_swelling_warmth),
      completed_exercise_ids: [
        ...(input.completed_exercise_ids ??
          existing?.checkin.completed_exercise_ids ??
          []),
      ],
      ...(normalizeVitalSigns(input.vital_signs)
        ? { vital_signs: normalizeVitalSigns(input.vital_signs)! }
        : {}),
      daily_note: input.daily_note ?? "",
      created_at: existing?.checkin.created_at ?? now,
      updated_at: now,
    };

    const inference = runConditionInference(conditionId, baseline, checkin);
    const validIds = new Set(inference.recommended_exercises.map((e) => e.id));
    checkin.completed_exercise_ids = checkin.completed_exercise_ids.filter((id) =>
      validIds.has(id)
    );

    const { error } = await this.client.from("daily_logs").upsert(
      {
        log_id: checkin.log_id,
        patient_id: checkin.patient_id,
        clinic_id: this.clinicId,
        date: checkin.date,
        checkin,
        inference,
        created_at: checkin.created_at,
        updated_at: now,
      },
      { onConflict: "patient_id,date" }
    );

    if (error) throw new Error(`submitDailyCheckIn failed: ${error.message}`);
    this.notifyListeners();
    return { checkin, inference };
  }

  async toggleExerciseCompletion(
    patientId: string,
    date: string,
    exerciseId: string,
    completed?: boolean
  ): Promise<DailyLogRecord> {
    const existing = await this.getTodayLog(patientId, date);
    if (!existing) {
      throw new Error(`No daily log found for ${patientId} on ${date}.`);
    }

    const currentSet = new Set(existing.checkin.completed_exercise_ids ?? []);
    const nextCompleted =
      typeof completed === "boolean" ? completed : !currentSet.has(exerciseId);

    if (nextCompleted) currentSet.add(exerciseId);
    else currentSet.delete(exerciseId);

    const now = new Date().toISOString();
    const updatedCheckin: ClientDailyCheckIn = {
      ...existing.checkin,
      completed_exercise_ids: Array.from(currentSet),
      updated_at: now,
    };

    const { error } = await this.client.from("daily_logs").upsert(
      {
        log_id: updatedCheckin.log_id,
        patient_id: updatedCheckin.patient_id,
        clinic_id: this.clinicId,
        date: updatedCheckin.date,
        checkin: updatedCheckin,
        inference: existing.inference,
        updated_at: now,
      },
      { onConflict: "patient_id,date" }
    );

    if (error) {
      throw new Error(`toggleExerciseCompletion failed: ${error.message}`);
    }
    this.notifyListeners();
    return { checkin: updatedCheckin, inference: existing.inference };
  }

  async listDailyLogs(
    patientId: string,
    options?: { limit?: number }
  ): Promise<DailyLogRecord[]> {
    const cacheKey = `logs:${patientId}:${options?.limit ?? "all"}`;
    return this.cachedRead(cacheKey, async () => {
      await this.ensureSeededIfEmpty();
      let query = this.client
        .from("daily_logs")
        .select("log_id, patient_id, date, checkin, inference")
        .eq("patient_id", patientId)
        .eq("clinic_id", this.clinicId)
        .order("date", { ascending: false });

      if (options?.limit && options.limit > 0) {
        query = query.limit(options.limit);
      }

      const { data, error } = await query;
      if (error) throw new Error(`listDailyLogs failed: ${error.message}`);
      return ((data ?? []) as DailyLogRow[]).map(mapDailyLogRow);
    });
  }

  async getTodayLog(
    patientId: string,
    date?: string
  ): Promise<DailyLogRecord | null> {
    const targetDate = date || getLocalDateString();
    return this.cachedRead(`today:${patientId}:${targetDate}`, async () => {
      await this.ensureSeededIfEmpty();
      const { data, error } = await this.client
        .from("daily_logs")
        .select("log_id, patient_id, date, checkin, inference")
        .eq("patient_id", patientId)
        .eq("clinic_id", this.clinicId)
        .eq("date", targetDate)
        .maybeSingle();

      if (error) throw new Error(`getTodayLog failed: ${error.message}`);
      return data ? mapDailyLogRow(data as DailyLogRow) : null;
    });
  }

  async getPatientOverview(
    patientId: string,
    referenceDate?: string
  ): Promise<PatientOverview | null> {
    const refDate = referenceDate || getLocalDateString();
    return this.cachedRead(`overview:${patientId}:${refDate}`, async () => {
      const patient = await this.getPatient(patientId);
      if (!patient) return null;
      const [baseline, logs] = await Promise.all([
        this.getPTBaseline(patientId),
        this.listDailyLogs(patientId, { limit: 30 }),
      ]);

      const latestLog = logs[0] ?? null;
      return {
        patient,
        baseline,
        latestLog,
        recentLogs: logs.slice(0, 7),
        adherence7dPct: computeAdherence7dPct(logs, refDate, patient.created_at),
        latestStatus: latestLog ? latestLog.inference.status : "PENDING_CHECKIN",
      };
    });
  }

  async listPatientOverviews(referenceDate?: string): Promise<PatientOverview[]> {
    const refDate = referenceDate || getLocalDateString();
    return this.cachedRead(`overviews:all:${refDate}`, async () => {
      await this.ensureSeededIfEmpty();

      const [patientsRes, baselinesRes, logsRes] = await Promise.all([
        this.client
          .from("patients")
          .select("*")
          .eq("clinic_id", this.clinicId)
          .order("created_at", { ascending: true }),
        this.client
          .from("pt_baselines")
          .select("*")
          .eq("clinic_id", this.clinicId),
        this.client
          .from("daily_logs")
          .select("log_id, patient_id, date, checkin, inference")
          .eq("clinic_id", this.clinicId)
          .order("date", { ascending: false }),
      ]);

      if (patientsRes.error) {
        throw new Error(
          `listPatientOverviews patients: ${patientsRes.error.message}`
        );
      }
      if (baselinesRes.error) {
        throw new Error(
          `listPatientOverviews baselines: ${baselinesRes.error.message}`
        );
      }
      if (logsRes.error) {
        throw new Error(`listPatientOverviews logs: ${logsRes.error.message}`);
      }

      const baselineByPatient = new Map<string, PTBaselineAssessment>();
      for (const row of (baselinesRes.data ?? []) as BaselineRow[]) {
        baselineByPatient.set(row.patient_id, mapBaselineRow(row));
      }

      const logsByPatient = new Map<string, DailyLogRecord[]>();
      for (const row of (logsRes.data ?? []) as DailyLogRow[]) {
        const list = logsByPatient.get(row.patient_id) ?? [];
        list.push(mapDailyLogRow(row));
        logsByPatient.set(row.patient_id, list);
      }

      return ((patientsRes.data ?? []) as PatientRow[]).map((pRow) => {
        const patient = mapPatientRow(pRow);
        const baseline = baselineByPatient.get(patient.patient_id) ?? null;
        const logs = logsByPatient.get(patient.patient_id) ?? [];
        const latestLog = logs[0] ?? null;
        return {
          patient,
          baseline,
          latestLog,
          recentLogs: logs.slice(0, 7),
          adherence7dPct: computeAdherence7dPct(logs, refDate, patient.created_at),
          latestStatus: latestLog ? latestLog.inference.status : "PENDING_CHECKIN",
        };
      });
    });
  }

  async exportAllDataJson(): Promise<string> {
    const overviews = await this.listPatientOverviews();
    const bundles: Record<string, PatientBundle> = {};
    for (const ov of overviews) {
      const allLogs = await this.listDailyLogs(ov.patient.patient_id);
      bundles[ov.patient.patient_id] = {
        patient: ov.patient,
        baseline: ov.baseline,
        dailyLogs: allLogs,
      };
    }
    const db: StoredDatabase = {
      version: 1,
      updatedAt: new Date().toISOString(),
      bundles,
    };
    return JSON.stringify(db, null, 2);
  }

  async exportPatientSyncPayload(patientId: string): Promise<string> {
    const patient = await this.getPatient(patientId);
    if (!patient) {
      throw new Error(`Patient not found: ${patientId}`);
    }
    const [baseline, dailyLogs] = await Promise.all([
      this.getPTBaseline(patientId),
      this.listDailyLogs(patientId, { limit: 14 }),
    ]);
    const bundle: PatientBundle = { patient, baseline, dailyLogs };
    return `${SYNC_PAYLOAD_PREFIX}${encodeUtf8Base64Url(JSON.stringify(bundle))}`;
  }

  async importSyncPayloadOrJson(raw: string): Promise<ImportSyncResult> {
    const trimmed = raw.trim();
    if (!trimmed) {
      throw new Error("Empty sync payload or JSON.");
    }

    const token = extractSyncPayloadFromString(trimmed);
    const jsonText = token
      ? decodeUtf8Base64Url(token.slice(SYNC_PAYLOAD_PREFIX.length))
      : trimmed;

    const parsed = JSON.parse(jsonText) as
      | PatientBundle
      | StoredDatabase
      | { bundles?: Record<string, PatientBundle> };

    if ("patient" in parsed && parsed.patient?.patient_id) {
      const bundle = parsed as PatientBundle;
      await this.seedBundlesIntoSupabase([bundle]);
      this.notifyListeners();
      return {
        mode: "patient_bundle",
        importedPatientIds: [bundle.patient.patient_id],
        primaryPatientId: bundle.patient.patient_id,
      };
    }

    if ("bundles" in parsed && parsed.bundles && typeof parsed.bundles === "object") {
      const bundleList = Object.values(parsed.bundles);
      await this.seedBundlesIntoSupabase(bundleList);
      this.notifyListeners();
      const ids = bundleList.map((b) => b.patient.patient_id);
      return {
        mode: "full_backup",
        importedPatientIds: ids,
        primaryPatientId: ids[0] ?? null,
      };
    }

    throw new Error("Unrecognized sync payload or JSON format.");
  }

  async resetToSeedData(): Promise<void> {
    await this.client
      .from("patients")
      .delete()
      .eq("clinic_id", this.clinicId);
    this.seedChecked = true;
    await this.seedBundlesIntoSupabase(createSeedBundles());
    this.notifyListeners();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    this.ensureRealtimeSubscription();
    return () => {
      this.listeners.delete(listener);
      this.teardownRealtimeIfUnused();
    };
  }
}

export function createSupabaseDataRepository(
  config: SupabaseAdapterConfig
): SupabaseDataRepository {
  return new SupabaseDataRepository(config);
}

export interface RepositoryEnvVars {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  VITE_CLINIC_ID?: string;
}

/**
 * Selects the Production Supabase Realtime repository when `VITE_SUPABASE_URL`
 * and `VITE_SUPABASE_ANON_KEY` are configured, otherwise falls back cleanly to
 * the local/dev prototype adapter.
 */
export function createRepositoryFromEnv(env?: RepositoryEnvVars): {
  repository: DataRepository;
  mode: StorageBackendMode;
} {
  const url = env?.VITE_SUPABASE_URL?.trim();
  const anonKey = env?.VITE_SUPABASE_ANON_KEY?.trim();

  if (url && anonKey) {
    return {
      repository: createSupabaseDataRepository({
        supabaseUrl: url,
        supabaseAnonKey: anonKey,
        clinicId: env?.VITE_CLINIC_ID?.trim() || "default_clinic",
      }),
      mode: "supabase",
    };
  }

  return {
    repository: createLocalDataRepository(),
    mode: "local",
  };
}
