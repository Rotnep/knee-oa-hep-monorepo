import { describe, expect, it, vi } from "vitest";
import {
  createRepositoryFromEnv,
  createSupabaseDataRepository,
  getLocalDateString,
  SupabaseDataRepository,
} from "../src";

interface MockTableRow {
  [key: string]: unknown;
}

/**
 * Lightweight in-memory Supabase client mock supporting `.from().select/upsert/delete`,
 * `.eq/.order/.limit/.single/.maybeSingle`, and `.channel().on().subscribe()` Realtime callbacks.
 */
function createMockSupabaseClient() {
  const tables: Record<string, MockTableRow[]> = {
    patients: [],
    pt_baselines: [],
    daily_logs: [],
  };

  const realtimeCallbacks: Array<{ table: string; cb: () => void }> = [];

  const createQueryBuilder = (tableName: string) => {
    let op: "select" | "upsert" | "delete" = "select";
    let filters: Array<{ col: string; val: unknown }> = [];
    let orderSpec: { col: string; ascending: boolean } | null = null;
    let limitCount: number | null = null;
    let upsertPayload: MockTableRow[] = [];
    let onConflictCols: string[] = [];
    let expectSingle: "single" | "maybeSingle" | null = null;

    const execute = async () => {
      const store = tables[tableName] ?? (tables[tableName] = []);

      if (op === "delete") {
        tables[tableName] = store.filter(
          (row) => !filters.every((f) => row[f.col] === f.val)
        );
        return { data: null, error: null };
      }

      if (op === "upsert") {
        const written: MockTableRow[] = [];
        for (const item of upsertPayload) {
          const idx = store.findIndex((existing) =>
            onConflictCols.every((c) => existing[c] === item[c])
          );
          if (idx >= 0) {
            store[idx] = { ...store[idx], ...item };
            written.push(store[idx]);
          } else {
            const clone = { ...item };
            store.push(clone);
            written.push(clone);
          }
        }
        if (expectSingle === "single") {
          return { data: written[0] ?? null, error: null };
        }
        if (expectSingle === "maybeSingle") {
          return { data: written[0] ?? null, error: null };
        }
        return { data: written, error: null };
      }

      let rows = store.filter((row) =>
        filters.every((f) => row[f.col] === f.val)
      );
      if (orderSpec) {
        const { col, ascending } = orderSpec;
        rows = [...rows].sort((a, b) => {
          const av = String(a[col] ?? "");
          const bv = String(b[col] ?? "");
          return ascending ? av.localeCompare(bv) : bv.localeCompare(av);
        });
      }
      if (limitCount !== null) {
        rows = rows.slice(0, limitCount);
      }

      if (expectSingle === "single") {
        return { data: rows[0] ?? null, error: rows[0] ? null : { message: "Not found" } };
      }
      if (expectSingle === "maybeSingle") {
        return { data: rows[0] ?? null, error: null };
      }
      return { data: rows, error: null };
    };

    const builder: Record<string, unknown> = {
      select() {
        return builder;
      },
      upsert(
        rows: MockTableRow | MockTableRow[],
        opts?: { onConflict?: string }
      ) {
        op = "upsert";
        upsertPayload = Array.isArray(rows) ? rows : [rows];
        onConflictCols = (opts?.onConflict ?? "id")
          .split(",")
          .map((s) => s.trim());
        return builder;
      },
      delete() {
        op = "delete";
        return builder;
      },
      eq(col: string, val: unknown) {
        filters.push({ col, val });
        return builder;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        orderSpec = { col, ascending: opts?.ascending !== false };
        return builder;
      },
      limit(n: number) {
        limitCount = n;
        return builder;
      },
      single() {
        expectSingle = "single";
        return execute();
      },
      maybeSingle() {
        expectSingle = "maybeSingle";
        return execute();
      },
      then(resolve: (val: unknown) => unknown, reject?: (err: unknown) => unknown) {
        return execute().then(resolve, reject);
      },
    };
    return builder;
  };

  const mockChannel = {
    on(
      _type: string,
      filter: { table?: string },
      cb: () => void
    ) {
      realtimeCallbacks.push({ table: filter.table ?? "*", cb });
      return mockChannel;
    },
    subscribe() {
      return mockChannel;
    },
  };

  const removeChannel = vi.fn(async () => "ok");

  return {
    client: {
      from: (table: string) => createQueryBuilder(table),
      channel: vi.fn(() => mockChannel),
      removeChannel,
    },
    triggerRealtime(table: string) {
      for (const entry of realtimeCallbacks) {
        if (entry.table === table || entry.table === "*") {
          entry.cb();
        }
      }
    },
    removeChannel,
  };
}

describe("SupabaseDataRepository (Production Adapter)", () => {
  it("auto-seeds 3 demo patients when Supabase clinic tables are empty and computes overviews", async () => {
    const mock = createMockSupabaseClient();
    const repo = createSupabaseDataRepository({
      supabaseUrl: "https://demo.supabase.co",
      supabaseAnonKey: "anon-key",
      clinicId: "clinic_bkk_01",
      client: mock.client,
    });

    const overviews = await repo.listPatientOverviews();
    expect(overviews).toHaveLength(3);
    const byId = new Map(overviews.map((o) => [o.patient.patient_id, o]));
    expect(byId.get("pat_somchai_01")?.latestStatus).toBe("CLEARED");
    expect(byId.get("pat_pranee_02")?.latestStatus).toBe("LOCK_HEP");
    expect(byId.get("pat_wichai_03")?.latestStatus).toBe("REFER_PT_REASSESS");
  });

  it("re-evaluates today's daily log when PT updates max_allowed_tier ceiling", async () => {
    const mock = createMockSupabaseClient();
    const repo = createSupabaseDataRepository({
      supabaseUrl: "https://demo.supabase.co",
      supabaseAnonKey: "anon-key",
      client: mock.client,
    });

    const today = getLocalDateString();
    await repo.submitDailyCheckIn({
      patient_id: "pat_somchai_01",
      date: today,
      pain_zones: ["medial"],
      nprs: 2,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });

    // Lower PT ceiling to Tier 1 -> today's exercises must all be Tier 1
    await repo.savePTBaseline({
      patient_id: "pat_somchai_01",
      condition_id: "knee_oa",
      affected_side: "right",
      pt_mmt_quad: 3.5,
      pt_arom_flex: 115,
      pt_prom_flex: 120,
      max_allowed_tier: 1,
    });

    const todayLog = await repo.getTodayLog("pat_somchai_01", today);
    expect(todayLog?.inference.status).toBe("CLEARED");
    expect(todayLog?.inference.recommended_exercises.length).toBeGreaterThanOrEqual(2);
    expect(
      todayLog?.inference.recommended_exercises.every((ex) => ex.tier === 1)
    ).toBe(true);
  });

  it("subscribes to Supabase Realtime postgres_changes and cleans up channel on unsubscribe", async () => {
    const mock = createMockSupabaseClient();
    const repo = createSupabaseDataRepository({
      supabaseUrl: "https://demo.supabase.co",
      supabaseAnonKey: "anon-key",
      client: mock.client,
    });

    const listener = vi.fn();
    const unsub = repo.subscribe(listener);

    expect(mock.client.channel).toHaveBeenCalledTimes(1);
    mock.triggerRealtime("daily_logs");
    expect(listener).toHaveBeenCalledTimes(1);

    unsub();
    expect(mock.removeChannel).toHaveBeenCalledTimes(1);
  });

  it("toggles exercise completion and supports KEOA1 payload export/import roundtrip", async () => {
    const mock = createMockSupabaseClient();
    const repo = createSupabaseDataRepository({
      supabaseUrl: "https://demo.supabase.co",
      supabaseAnonKey: "anon-key",
      client: mock.client,
    });

    const today = getLocalDateString();
    const log = await repo.getTodayLog("pat_somchai_01", today);
    expect(log).not.toBeNull();
    const firstExId = log!.inference.recommended_exercises[0].id;

    const toggled = await repo.toggleExerciseCompletion(
      "pat_somchai_01",
      today,
      firstExId,
      true
    );
    expect(toggled.checkin.completed_exercise_ids).toContain(firstExId);

    const token = await repo.exportPatientSyncPayload("pat_somchai_01");
    expect(token.startsWith("KEOA1:")).toBe(true);

    const imported = await repo.importSyncPayloadOrJson(token);
    expect(imported.mode).toBe("patient_bundle");
    expect(imported.primaryPatientId).toBe("pat_somchai_01");
  });

  it("createRepositoryFromEnv selects Supabase when env vars are set and Local otherwise", () => {
    const localResult = createRepositoryFromEnv({});
    expect(localResult.mode).toBe("local");

    const supaResult = createRepositoryFromEnv({
      VITE_SUPABASE_URL: "https://example.supabase.co",
      VITE_SUPABASE_ANON_KEY: "test-anon-key",
    });
    expect(supaResult.mode).toBe("supabase");
    expect(supaResult.repository).toBeInstanceOf(SupabaseDataRepository);
  });

  it("deletes a patient under PT care and notifies listeners", async () => {
    const mock = createMockSupabaseClient();
    const repo = createSupabaseDataRepository({
      supabaseUrl: "https://demo.supabase.co",
      supabaseAnonKey: "anon-key",
      client: mock.client,
    });

    const before = await repo.listPatients();
    expect(before).toHaveLength(3);

    const listener = vi.fn();
    const unsub = repo.subscribe(listener);
    await repo.deletePatient("pat_wichai_03");
    unsub();

    expect(listener).toHaveBeenCalled();
    const after = await repo.listPatients();
    expect(after).toHaveLength(2);
    expect(after.some((p) => p.patient_id === "pat_wichai_03")).toBe(false);
  });

  it("packs and unpacks extended clinical v2 fields cleanly inside pt_exam_extra.__clinical_v2", async () => {
    const mock = createMockSupabaseClient();
    const repo = createSupabaseDataRepository({
      supabaseUrl: "https://demo.supabase.co",
      supabaseAnonKey: "anon-key",
      client: mock.client,
    });

    await repo.savePTBaseline({
      patient_id: "pat_somchai_01",
      condition_id: "knee_oa",
      affected_side: "right",
      pt_mmt_quad: 4,
      pt_mmt_hamstring: 4,
      pt_mmt_hip_abd: 3.7,
      pt_mmt_hip_ext: 4,
      pt_mmt_calf: 4.5,
      pt_arom_flex: 120,
      pt_prom_flex: 125,
      pt_deformity: "varus",
      pt_deformity_severity: "mild",
      pt_deformity_note: "Mild medial compartment wear",
      pt_lld: {
        type: "true_structural",
        right_cm: 84.5,
        left_cm: 86.0,
        diff_cm: 1.5,
        shorter_side: "right",
      },
      pt_surgical_history: {
        procedure: "arthroscopy",
        post_op_phase: "chronic_healed",
        months_post_op: 8,
        wound_or_dvt_flag: false,
      },
      pt_vital_signs: {
        bp_systolic: 124,
        bp_diastolic: 78,
        heart_rate_bpm: 72,
        temp_c: 36.6,
        spo2_pct: 98,
        resp_rate_bpm: 16,
      },
      pt_primary_priority: "quad_strength",
      pt_secondary_priority: "hip_hamstring_strength",
      pt_movement_preference: "isolated",
      pt_absolute: {
        movement_restriction: "isolated_only",
        pinned_exercise_ids: ["ex_knee_iso_quad"],
        excluded_exercise_ids: ["ex_ckc_split_squat_assisted"],
        custom_dosage_by_exercise: {
          ex_knee_iso_quad: {
            reps: "12 ครั้ง",
            sets: "3 เซต",
            precaution_note: "ไม่กลั้นหายใจ",
          },
        },
      },
      pt_exam_extra: { custom_clinician_tag: "ortho_clinic" },
      max_allowed_tier: 3,
    });

    const loaded = await repo.getPTBaseline("pat_somchai_01");
    expect(loaded).not.toBeNull();
    expect(loaded?.pt_mmt_hip_abd).toBe(3.7);
    expect(loaded?.pt_deformity).toBe("varus");
    expect(loaded?.pt_lld?.diff_cm).toBe(1.5);
    expect(loaded?.pt_surgical_history?.procedure).toBe("arthroscopy");
    expect(loaded?.pt_vital_signs?.bp_systolic).toBe(124);
    expect(loaded?.pt_primary_priority).toBe("quad_strength");
    expect(loaded?.pt_movement_preference).toBe("isolated");
    expect(loaded?.pt_absolute?.pinned_exercise_ids).toEqual([
      "ex_knee_iso_quad",
    ]);
    expect(loaded?.pt_exam_extra).toEqual({
      custom_clinician_tag: "ortho_clinic",
    });
  });

  it("persists optional client daily vital_signs through Supabase submitDailyCheckIn and omits empty objects", async () => {
    const mock = createMockSupabaseClient();
    const repo = createSupabaseDataRepository({
      supabaseUrl: "https://demo.supabase.co",
      supabaseAnonKey: "anon-key",
      client: mock.client,
    });

    const today = getLocalDateString();
    const record = await repo.submitDailyCheckIn({
      patient_id: "pat_somchai_01",
      date: today,
      pain_zones: ["medial"],
      nprs: 3,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      vital_signs: {
        bp_systolic: 162,
        bp_diastolic: 86,
        heart_rate_bpm: 78,
        spo2_pct: 98,
      },
    });

    expect(record.checkin.vital_signs?.bp_systolic).toBe(162);
    expect(record.inference.vital_signs_eval.status).toBe("caution");
    expect(record.inference.effective_max_tier).toBeLessThanOrEqual(2);

    const logs = await repo.listDailyLogs("pat_somchai_01");
    expect(logs[0]?.checkin.vital_signs?.bp_systolic).toBe(162);

    const omitted = await repo.submitDailyCheckIn({
      patient_id: "pat_somchai_01",
      date: today,
      pain_zones: ["medial"],
      nprs: 3,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      vital_signs: {},
    });
    expect(omitted.checkin.vital_signs).toBeUndefined();
  });

  it("caches reads until mutation/realtime invalidation, supports updatePatient, and persists assessment_history cleanly", async () => {
    const mock = createMockSupabaseClient();
    const fromSpy = vi.spyOn(mock.client, "from");
    const repo = createSupabaseDataRepository({
      supabaseUrl: "https://demo.supabase.co",
      supabaseAnonKey: "anon-key",
      client: mock.client,
    });

    await repo.listPatientOverviews();
    const callsAfterFirst = fromSpy.mock.calls.length;
    await repo.listPatientOverviews();
    expect(fromSpy.mock.calls.length).toBe(callsAfterFirst);

    const updated = await repo.updatePatient("pat_somchai_01", {
      full_name_th: "คุณสมชาย ใจดี (อัปเดต)",
      age: 68,
    });
    expect(updated.full_name_th).toBe("คุณสมชาย ใจดี (อัปเดต)");
    expect(updated.age).toBe(68);

    await repo.savePTBaseline({
      patient_id: "pat_somchai_01",
      assessed_at: "2026-12-14T10:00:00.000Z",
      pt_mmt_quad: 4.5,
      pt_arom_flex: 125,
      max_allowed_tier: 3,
      pt_exam_extra: { clinic_room: "B2" },
    });

    const loaded = await repo.getPTBaseline("pat_somchai_01");
    expect(loaded?.pt_exam_extra).toEqual({ clinic_room: "B2" });
    expect(loaded?.assessment_history?.length).toBeGreaterThanOrEqual(2);
  });

  it("round-trips ROM range, flexion cap, equipment, position restrictions via __clinical_v2 and check-in painful_rom_ranges", async () => {
    const mock = createMockSupabaseClient();
    const repo = createSupabaseDataRepository({
      supabaseUrl: "https://demo.supabase.co",
      supabaseAnonKey: "anon-key",
      client: mock.client,
    });

    await repo.savePTBaseline({
      patient_id: "pat_somchai_01",
      max_allowed_tier: 3,
      pt_mmt_quad: 4,
      pt_arom_flex: 120,
      pt_prom_flex: 125,
      pt_painful_ranges: ["inner_range"],
      pt_pain_free_flex_max_deg: 60,
      pt_available_equipment: ["none", "chair", "wall", "towel_pillow"],
      pt_position_restrictions: ["prone"],
      pt_exam_extra: { note_tag: "rom_v2" },
    });

    const loaded = await repo.getPTBaseline("pat_somchai_01");
    expect(loaded?.pt_painful_ranges).toEqual(["inner_range"]);
    expect(loaded?.pt_pain_free_flex_max_deg).toBe(60);
    expect(loaded?.pt_available_equipment).toEqual([
      "none",
      "chair",
      "wall",
      "towel_pillow",
    ]);
    expect(loaded?.pt_position_restrictions).toEqual(["prone"]);
    expect(loaded?.pt_exam_extra).toEqual({ note_tag: "rom_v2" });

    const today = getLocalDateString();
    const record = await repo.submitDailyCheckIn({
      patient_id: "pat_somchai_01",
      date: today,
      pain_zones: ["anterior", "medial"],
      pain_zones_by_side: { right: ["anterior"], left: ["medial"] },
      body_chart_findings: [
        {
          zone: "anterior",
          side: "right",
          finding_type: "swelling",
          severity: "moderate",
          note: "Swollen after walking",
        },
      ],
      painful_rom_ranges: ["inner_range", "deep_flexion"],
      nprs: 3,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });

    expect(record.checkin.painful_rom_ranges).toEqual([
      "inner_range",
      "deep_flexion",
    ]);
    expect(record.checkin.body_chart_findings).toEqual([
      {
        zone: "anterior",
        side: "right",
        finding_type: "swelling",
        severity: "moderate",
        note: "Swollen after walking",
      },
    ]);
    const logs = await repo.listDailyLogs("pat_somchai_01");
    expect(logs[0]?.checkin.painful_rom_ranges).toEqual([
      "inner_range",
      "deep_flexion",
    ]);
    expect(logs[0]?.checkin.body_chart_findings).toEqual([
      {
        zone: "anterior",
        side: "right",
        finding_type: "swelling",
        severity: "moderate",
        note: "Swollen after walking",
      },
    ]);
  });
});

