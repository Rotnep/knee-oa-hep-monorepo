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
});
