import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import type { PTBaselineAssessment } from "@knee-oa/core-engine";
import {
  createLocalDataRepository,
  createSupabaseDataRepositoryStub,
  DataRepositoryProvider,
  getLocalDateString,
  SEED_BUNDLES,
  SYNC_PAYLOAD_PREFIX,
  useDataRepository,
  type DataRepository,
  type PatientProfile,
} from "../src";

function makeUniqueKey(suffix: string): string {
  return `test_knee_oa_${suffix}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

describe("@knee-oa/shared-storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("formats local calendar dates without UTC drift and builds 3 Thai senior seed bundles", () => {
    const lateNightLocal = new Date(2026, 11, 7, 23, 55, 0);
    expect(getLocalDateString(lateNightLocal)).toBe("2026-12-07");

    expect(SEED_BUNDLES).toHaveLength(3);
    const today = getLocalDateString();

    const somchai = SEED_BUNDLES.find(
      (b) => b.patient.patient_id === "pat_somchai_01"
    );
    const pranee = SEED_BUNDLES.find(
      (b) => b.patient.patient_id === "pat_pranee_02"
    );
    const wichai = SEED_BUNDLES.find(
      (b) => b.patient.patient_id === "pat_wichai_03"
    );

    expect(somchai).toBeDefined();
    expect(somchai?.patient.full_name_th).toContain("สมชาย");
    expect(somchai?.dailyLogs).toHaveLength(7);
    const somchaiToday = somchai?.dailyLogs.find((l) => l.checkin.date === today);
    expect(somchaiToday?.inference.status).toBe("CLEARED");
    expect(
      somchaiToday?.inference.recommended_exercises.length
    ).toBeGreaterThanOrEqual(2);
    expect(
      somchaiToday?.inference.recommended_exercises.every((ex) => ex.tier <= 2)
    ).toBe(true);

    expect(pranee).toBeDefined();
    expect(pranee?.patient.full_name_th).toContain("ปราณี");
    expect(pranee?.dailyLogs).toHaveLength(7);
    const praneeToday = pranee?.dailyLogs.find((l) => l.checkin.date === today);
    expect(praneeToday?.inference.status).toBe("LOCK_HEP");
    expect(praneeToday?.inference.recommended_exercises).toHaveLength(0);

    expect(wichai).toBeDefined();
    expect(wichai?.patient.full_name_th).toContain("วิชัย");
    expect(wichai?.dailyLogs).toHaveLength(7);
    const wichaiToday = wichai?.dailyLogs.find((l) => l.checkin.date === today);
    expect(wichaiToday?.inference.status).toBe("REFER_PT_REASSESS");
    expect(wichaiToday?.inference.recommended_exercises).toHaveLength(0);
  });

  it("handles CLEARED, LOCK_HEP, and REFER_PT_REASSESS check-ins plus adherence calculation", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeUniqueKey("checkins"),
      enableDevBridge: false,
    });

    const patient = await repo.createPatient({
      full_name_th: "คุณทดสอบ ระบบ",
      full_name_en: "Test Patient",
      age: 68,
      sex: "F",
    });

    await repo.savePTBaseline({
      patient_id: patient.patient_id,
      affected_side: "left",
      pt_mmt_quad: 3,
      pt_arom_flex: 110,
      pt_prom_flex: 115,
      pt_muscle_tight: "moderate",
      pt_func_pain_stairs: 4,
      max_allowed_tier: 2,
    });

    const today = getLocalDateString();
    const clearedLog = await repo.submitDailyCheckIn({
      patient_id: patient.patient_id,
      date: today,
      pain_zones: ["medial"],
      nprs: 3,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });

    expect(clearedLog.inference.status).toBe("CLEARED");
    expect(clearedLog.inference.recommended_exercises.length).toBeGreaterThanOrEqual(2);
    expect(
      clearedLog.inference.recommended_exercises.every((ex) => ex.tier <= 2)
    ).toBe(true);

    const firstExId = clearedLog.inference.recommended_exercises[0].id;
    const toggled = await repo.toggleExerciseCompletion(
      patient.patient_id,
      today,
      firstExId
    );
    expect(toggled.checkin.completed_exercise_ids).toEqual([firstExId]);

    const overviewAfterOne = await repo.getPatientOverview(patient.patient_id);
    expect(overviewAfterOne?.latestStatus).toBe("CLEARED");
    expect(overviewAfterOne?.adherence7dPct).toBe(
      Math.round((1 / clearedLog.inference.recommended_exercises.length) * 100)
    );

    // Same-day update triggering REFER_PT_REASSESS
    const referredLog = await repo.submitDailyCheckIn({
      patient_id: patient.patient_id,
      date: today,
      pain_zones: ["posterior"],
      nprs: 4,
      symptom_qualities: ["numb"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });
    expect(referredLog.inference.status).toBe("REFER_PT_REASSESS");
    expect(referredLog.inference.recommended_exercises).toHaveLength(0);
    expect(referredLog.checkin.completed_exercise_ids).toEqual([]);

    // Same-day update triggering LOCK_HEP
    const lockedLog = await repo.submitDailyCheckIn({
      patient_id: patient.patient_id,
      date: today,
      pain_zones: ["diffuse"],
      nprs: 8,
      symptom_qualities: ["sharp"],
      red_flag_fever: true,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: true,
    });
    expect(lockedLog.inference.status).toBe("LOCK_HEP");
    expect(lockedLog.inference.recommended_exercises).toHaveLength(0);

    // Seed Case B (Pranee) has 6 prior cleared days + today LOCK_HEP -> adherence stays > 0
    const praneeOverview = await repo.getPatientOverview("pat_pranee_02");
    expect(praneeOverview?.latestStatus).toBe("LOCK_HEP");
    expect(praneeOverview?.adherence7dPct).toBeGreaterThan(50);

    repo.dispose();
  });

  it("re-evaluates today's prescription on savePTBaseline when max_allowed_tier changes and preserves valid completed exercises", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeUniqueKey("reeval"),
      enableDevBridge: false,
    });

    const patient = await repo.createPatient({
      full_name_th: "คุณมานะ ปลอดภัย",
      full_name_en: "Mana Safe",
      age: 66,
    });

    const baselineTier2: PTBaselineAssessment = {
      patient_id: patient.patient_id,
      condition_id: "knee_oa",
      affected_side: "right",
      pt_mmt_quad: 3.5,
      pt_arom_flex: 105,
      pt_prom_flex: 110,
      pt_muscle_tight: "moderate",
      pt_func_pain_stairs: 4,
      max_allowed_tier: 2,
    };
    await repo.savePTBaseline(baselineTier2);

    const today = getLocalDateString();
    const initialLog = await repo.submitDailyCheckIn({
      patient_id: patient.patient_id,
      date: today,
      pain_zones: ["lateral"],
      nprs: 2,
      symptom_qualities: ["dull", "tight"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });

    expect(initialLog.inference.status).toBe("CLEARED");
    const tier1Ex = initialLog.inference.recommended_exercises.find(
      (ex) => ex.tier === 1
    );
    const tier2Ex = initialLog.inference.recommended_exercises.find(
      (ex) => ex.tier === 2
    );
    expect(tier1Ex).toBeDefined();
    expect(tier2Ex).toBeDefined();

    // Mark both Tier 1 and Tier 2 exercises completed
    if (tier1Ex) {
      await repo.toggleExerciseCompletion(
        patient.patient_id,
        today,
        tier1Ex.id,
        true
      );
    }
    if (tier2Ex) {
      await repo.toggleExerciseCompletion(
        patient.patient_id,
        today,
        tier2Ex.id,
        true
      );
    }

    // PT lowers ceiling to Tier 1
    await repo.savePTBaseline({
      ...baselineTier2,
      max_allowed_tier: 1,
    });

    const reevaluatedToday = await repo.getTodayLog(patient.patient_id, today);
    expect(reevaluatedToday).not.toBeNull();
    expect(reevaluatedToday?.inference.effective_max_tier).toBe(1);
    expect(
      reevaluatedToday?.inference.recommended_exercises.every(
        (ex) => ex.tier <= 1
      )
    ).toBe(true);
    expect(reevaluatedToday?.inference.recommended_exercises.length).toBeGreaterThanOrEqual(2);

    // Tier 1 completed exercise remains if still prescribed; Tier 2 completed exercise was removed
    if (tier2Ex) {
      expect(reevaluatedToday?.checkin.completed_exercise_ids).not.toContain(
        tier2Ex.id
      );
    }
    if (
      tier1Ex &&
      reevaluatedToday?.inference.recommended_exercises.some(
        (ex) => ex.id === tier1Ex.id
      )
    ) {
      expect(reevaluatedToday?.checkin.completed_exercise_ids).toContain(
        tier1Ex.id
      );
    }

    repo.dispose();
  });

  it("roundtrips Thai UTF-8 KEOA1 sync payloads, URL hash/search links, and full JSON backups", async () => {
    const sourceRepo = createLocalDataRepository({
      storageKey: makeUniqueKey("sync_src"),
      enableDevBridge: false,
    });

    const thaiPatient = await sourceRepo.createPatient({
      patient_id: "pat_thai_utf8",
      full_name_th: "คุณสมหญิง ทดสอบภาษาไทย เข่าดี",
      full_name_en: "Somying ThaiTest",
      age: 70,
      sex: "F",
    });

    await sourceRepo.savePTBaseline({
      patient_id: thaiPatient.patient_id,
      affected_side: "bilateral",
      max_allowed_tier: 2,
      clinical_notes: "บันทึกภาษาไทย: เน้นเพิ่มความแข็งแรงกล้ามเนื้อต้นขา",
    });

    await sourceRepo.submitDailyCheckIn({
      patient_id: thaiPatient.patient_id,
      pain_zones: ["anterior", "medial"],
      nprs: 3,
      symptom_qualities: ["tight"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      daily_note: "วันนี้เดินขึ้นบันไดได้คล่องขึ้น ไม่เสียวเข่า",
    });

    const payload = await sourceRepo.exportPatientSyncPayload(
      thaiPatient.patient_id
    );
    expect(payload.startsWith(SYNC_PAYLOAD_PREFIX)).toBe(true);

    // Import into a clean repository via hash URL format
    const targetRepo = createLocalDataRepository({
      storageKey: makeUniqueKey("sync_dst"),
      enableDevBridge: false,
    });

    const importHashResult = await targetRepo.importSyncPayloadOrJson(
      `http://localhost:5173/#sync=${encodeURIComponent(payload)}`
    );
    expect(importHashResult.mode).toBe("patient_bundle");
    expect(importHashResult.primaryPatientId).toBe("pat_thai_utf8");

    const importedProfile = await targetRepo.getPatient("pat_thai_utf8");
    expect(importedProfile?.full_name_th).toBe(
      "คุณสมหญิง ทดสอบภาษาไทย เข่าดี"
    );
    const importedBaseline = await targetRepo.getPTBaseline("pat_thai_utf8");
    expect(importedBaseline?.clinical_notes).toContain("บันทึกภาษาไทย");
    const importedToday = await targetRepo.getTodayLog("pat_thai_utf8");
    expect(importedToday?.checkin.daily_note).toBe(
      "วันนี้เดินขึ้นบันไดได้คล่องขึ้น ไม่เสียวเข่า"
    );

    // Verify full JSON backup export/import
    const backupJson = await sourceRepo.exportAllDataJson();
    const resetTarget = createLocalDataRepository({
      storageKey: makeUniqueKey("backup_dst"),
      enableDevBridge: false,
    });
    const backupImport = await resetTarget.importSyncPayloadOrJson(backupJson);
    expect(backupImport.mode).toBe("full_backup");
    expect(backupImport.importedPatientIds).toContain("pat_thai_utf8");
    expect((await resetTarget.getPatient("pat_thai_utf8"))?.full_name_th).toBe(
      "คุณสมหญิง ทดสอบภาษาไทย เข่าดี"
    );

    sourceRepo.dispose();
    targetRepo.dispose();
    resetTarget.dispose();
  });

  it("supports DataRepositoryProvider with custom mock repository and automatic URL sync import", async () => {
    const mockPatient: PatientProfile = {
      patient_id: "pat_mock_01",
      full_name_th: "คุณจำลอง ทดสอบ",
      full_name_en: "Mock Patient",
      age: 74,
      condition_id: "knee_oa",
      created_at: "2026-12-01T00:00:00.000Z",
      updated_at: "2026-12-01T00:00:00.000Z",
    };

    const listeners = new Set<() => void>();
    const listPatientsSpy = vi.fn(async () => [mockPatient]);

    const mockRepo: DataRepository = {
      listPatients: listPatientsSpy,
      getPatient: async (id) => (id === mockPatient.patient_id ? mockPatient : null),
      createPatient: async () => mockPatient,
      updatePatient: async (_id, patch) => ({
        ...mockPatient,
        ...patch,
        sex: patch.sex ?? mockPatient.sex,
        phone: patch.phone ?? mockPatient.phone,
      }),
      deletePatient: async () => {},
      getPTBaseline: async () => null,
      savePTBaseline: async (b) => b,
      submitDailyCheckIn: async () => {
        throw new Error("not used");
      },
      toggleExerciseCompletion: async () => {
        throw new Error("not used");
      },
      listDailyLogs: async () => [],
      getTodayLog: async () => null,
      getPatientOverview: async () => null,
      listPatientOverviews: async () => [],
      exportAllDataJson: async () => "{}",
      exportPatientSyncPayload: async () => "KEOA1:mock",
      importSyncPayloadOrJson: async () => ({
        mode: "patient_bundle",
        importedPatientIds: ["pat_mock_01"],
        primaryPatientId: "pat_mock_01",
      }),
      resetToSeedData: async () => {},
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };

    function MockConsumer(): React.ReactElement {
      const repo = useDataRepository();
      const [names, setNames] = React.useState<string>("loading");

      React.useEffect(() => {
        void repo.listPatients().then((list) => {
          setNames(list.map((p) => p.full_name_en).join(", "));
        });
      }, [repo]);

      return React.createElement(
        "div",
        null,
        React.createElement("span", { "data-testid": "names" }, names),
        React.createElement(
          "span",
          { "data-testid": "imported" },
          repo.importedPatientId ?? "none"
        )
      );
    }

    render(
      React.createElement(
        DataRepositoryProvider,
        { repository: mockRepo },
        React.createElement(MockConsumer)
      )
    );

    await waitFor(() => {
      expect(screen.getByTestId("names").textContent).toBe("Mock Patient");
    });
    expect(listPatientsSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("imported").textContent).toBe("none");

    // Now test automatic ?sync=... import on mount using a real local repo
    const srcRepo = createLocalDataRepository({
      storageKey: makeUniqueKey("url_src"),
      enableDevBridge: false,
    });
    const somchaiToken = await srcRepo.exportPatientSyncPayload("pat_somchai_01");
    srcRepo.dispose();

    const dstRepo = createLocalDataRepository({
      storageKey: makeUniqueKey("url_dst"),
      enableDevBridge: false,
    });
    window.history.replaceState(
      null,
      "",
      `/?sync=${encodeURIComponent(somchaiToken)}`
    );

    cleanup();
    render(
      React.createElement(
        DataRepositoryProvider,
        { repository: dstRepo },
        React.createElement(MockConsumer)
      )
    );

    await waitFor(() => {
      expect(screen.getByTestId("imported").textContent).toBe("pat_somchai_01");
    });

    dstRepo.dispose();
  });

  it("provides SupabaseDataRepositoryStub with clear migration errors and adopts dev bridge server state when localStorage is empty", async () => {
    const stub = createSupabaseDataRepositoryStub({
      supabaseUrl: "https://example.supabase.co",
      supabaseAnonKey: "anon-key",
    });
    const unsub = stub.subscribe(() => {});
    unsub();
    await expect(stub.listPatients()).rejects.toThrow(
      /patients, pt_baselines, daily_logs/
    );

    // Verify dev bridge GET /__hep_sync/state adoption & POST on mutation
    const remoteSource = createLocalDataRepository({
      storageKey: makeUniqueKey("bridge_remote"),
      enableDevBridge: false,
    });
    await remoteSource.createPatient({
      patient_id: "pat_bridge_remote",
      full_name_th: "คุณเชื่อมโยง ข้ามพอร์ต",
      full_name_en: "Bridge Remote",
      age: 71,
    });
    const remoteJson = JSON.parse(await remoteSource.exportAllDataJson());
    remoteSource.dispose();

    const postBodies: string[] = [];
    const fetchMock = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/__hep_sync/state") && (!init || init.method === "GET")) {
          return new Response(JSON.stringify(remoteJson), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        if (url.endsWith("/__hep_sync/state") && init?.method === "POST") {
          postBodies.push(String(init.body ?? ""));
          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response("Not Found", { status: 404 });
      }
    );
    vi.stubGlobal("fetch", fetchMock);

    const bridgedRepo = createLocalDataRepository({
      storageKey: makeUniqueKey("bridge_local"),
      enableDevBridge: true,
    });

    const listener = vi.fn();
    bridgedRepo.subscribe(listener);

    const firstPatient = await bridgedRepo.getPatient("pat_bridge_remote");
    expect(firstPatient?.full_name_en).toBe("Bridge Remote");
    expect(listener).toHaveBeenCalled();

    await act(async () => {
      await bridgedRepo.createPatient({
        patient_id: "pat_bridge_new",
        full_name_th: "คุณใหม่ ส่งต่อ",
        full_name_en: "Bridge New",
        age: 64,
      });
    });

    await waitFor(() => {
      expect(postBodies.length).toBeGreaterThan(0);
    });
    expect(postBodies[postBodies.length - 1]).toContain("pat_bridge_new");

    bridgedRepo.dispose();
  });

  it("handles #sync hash URLs, EventSource live sync events, listPatientOverviews, resetToSeedData, and omitted baseline defaults", async () => {
    // 1. Test #sync=... hash import via DataRepositoryProvider
    const srcRepo = createLocalDataRepository({
      storageKey: makeUniqueKey("hash_src"),
      enableDevBridge: false,
    });
    const wichaiToken = await srcRepo.exportPatientSyncPayload("pat_wichai_03");
    srcRepo.dispose();

    const hashDstRepo = createLocalDataRepository({
      storageKey: makeUniqueKey("hash_dst"),
      enableDevBridge: false,
    });

    function HashConsumer(): React.ReactElement {
      const repo = useDataRepository();
      return React.createElement(
        "span",
        { "data-testid": "hash-imported" },
        repo.importedPatientId ?? "none"
      );
    }

    window.history.replaceState(
      null,
      "",
      `/#sync=${encodeURIComponent(wichaiToken)}`
    );

    render(
      React.createElement(
        DataRepositoryProvider,
        { repository: hashDstRepo },
        React.createElement(HashConsumer)
      )
    );

    await waitFor(() => {
      expect(screen.getByTestId("hash-imported").textContent).toBe(
        "pat_wichai_03"
      );
    });

    // 2. Test listPatientOverviews, listDailyLogs limit, omitted optional fields -> conservative defaults, and resetToSeedData
    const overviews = await hashDstRepo.listPatientOverviews();
    expect(overviews).toHaveLength(3);
    const limitedLogs = await hashDstRepo.listDailyLogs("pat_somchai_01", {
      limit: 3,
    });
    expect(limitedLogs).toHaveLength(3);

    const minimalPatient = await hashDstRepo.createPatient({
      full_name_th: "คุณค่าเริ่มต้น ทดสอบ",
      age: 69,
    });
    await hashDstRepo.savePTBaseline({
      patient_id: minimalPatient.patient_id,
    });
    const minimalLog = await hashDstRepo.submitDailyCheckIn({
      patient_id: minimalPatient.patient_id,
      pain_zones: ["anterior"],
      nprs: 2,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });
    expect(minimalLog.inference.effective_max_tier).toBe(1);
    expect(minimalLog.inference.applied_defaults).toHaveLength(0);
    expect(minimalLog.inference.unmeasured_fields.length).toBeGreaterThan(0);

    await hashDstRepo.resetToSeedData();
    expect(await hashDstRepo.getPatient(minimalPatient.patient_id)).toBeNull();
    expect(await hashDstRepo.listPatients()).toHaveLength(3);
    hashDstRepo.dispose();

    // 3. Test EventSource SSE live sync event
    let sseListeners: Record<string, Array<(ev: MessageEvent) => void>> = {};
    class MockEventSource {
      public onerror: (() => void) | null = null;
      constructor(_url: string) {
        sseListeners = {};
      }
      addEventListener(type: string, cb: (ev: MessageEvent) => void): void {
        sseListeners[type] = sseListeners[type] ?? [];
        sseListeners[type].push(cb);
      }
      close(): void {}
    }
    vi.stubGlobal("EventSource", MockEventSource);

    // Build valid updated remote DB
    const helperRepo = createLocalDataRepository({
      storageKey: makeUniqueKey("sse_helper"),
      enableDevBridge: false,
    });
    await helperRepo.createPatient({
      patient_id: "pat_sse_live",
      full_name_th: "คุณสด เรียลไทม์",
      full_name_en: "SSE Live",
      age: 63,
    });
    const updatedRemoteSnapshot = JSON.parse(await helperRepo.exportAllDataJson());
    // Ensure timestamp is strictly newer
    updatedRemoteSnapshot.updatedAt = new Date(Date.now() + 60_000).toISOString();
    helperRepo.dispose();

    let serverState: unknown = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith("/__hep_sync/state") && (!init || init.method === "GET")) {
          return new Response(JSON.stringify(serverState), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      })
    );

    const sseRepo = createLocalDataRepository({
      storageKey: makeUniqueKey("sse_local"),
      enableDevBridge: true,
    });
    const sseSub = vi.fn();
    sseRepo.subscribe(sseSub);

    // Update mock server state and fire SSE sync message
    serverState = updatedRemoteSnapshot;
    const messageCallbacks = sseListeners["message"] ?? [];
    expect(messageCallbacks.length).toBeGreaterThan(0);
    for (const cb of messageCallbacks) {
      cb(
        new MessageEvent("message", {
          data: JSON.stringify({
            type: "sync",
            updatedAt: updatedRemoteSnapshot.updatedAt,
          }),
        })
      );
    }

    await waitFor(async () => {
      const synced = await sseRepo.getPatient("pat_sse_live");
      expect(synced?.full_name_en).toBe("SSE Live");
    });
    expect(sseSub).toHaveBeenCalled();

    sseRepo.dispose();
  });

  it("persists optional client daily vital_signs cleanly and runs engine screening on submitted vitals", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeUniqueKey("client_vitals"),
      enableDevBridge: false,
    });

    const today = getLocalDateString();
    const record = await repo.submitDailyCheckIn({
      patient_id: "pat_somchai_01",
      date: today,
      pain_zones: ["anterior"],
      nprs: 2,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      vital_signs: {
        bp_systolic: 186,
        bp_diastolic: 112,
        heart_rate_bpm: 92,
        temp_c: 36.8,
        spo2_pct: 97,
      },
    });

    expect(record.checkin.vital_signs?.bp_systolic).toBe(186);
    expect(record.checkin.vital_signs?.bp_diastolic).toBe(112);
    expect(record.inference.status).toBe("LOCK_HEP");
    expect(record.inference.vital_signs_eval.status).toBe("danger");

    const logs = await repo.listDailyLogs("pat_somchai_01");
    expect(logs[0]?.checkin.vital_signs?.bp_systolic).toBe(186);

    const emptyVitalsRecord = await repo.submitDailyCheckIn({
      patient_id: "pat_somchai_01",
      date: today,
      pain_zones: ["anterior"],
      nprs: 2,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      vital_signs: {},
    });
    expect(emptyVitalsRecord.checkin.vital_signs).toBeUndefined();

    repo.dispose();
  });

  it("computes rolling 7-day adherence using expected active days, supports updatePatient, prevents duplicate custom HN, and records assessment_history", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeUniqueKey("adherence_v2"),
      enableDevBridge: false,
    });

    // Registered 14 days ago -> full 7 expected days in 7d window
    const createdPatient = await repo.createPatient({
      patient_id: "HN-8801",
      full_name_th: "คุณสมศรี ใจสู้",
      full_name_en: "Somsri Jaisoo",
      age: 70,
      phone: "081-111-2222",
    });
    await expect(
      repo.createPatient({
        patient_id: "HN-8801",
        full_name_th: "คุณซ้ำ รหัส",
        age: 65,
      })
    ).rejects.toThrow(/already exists/i);

    const updated = await repo.updatePatient(createdPatient.patient_id, {
      full_name_th: "คุณสมศรี ปรับปรุง",
      age: 71,
      phone: "089-999-0000",
    });
    expect(updated.full_name_th).toBe("คุณสมศรี ปรับปรุง");
    expect(updated.age).toBe(71);
    expect(updated.phone).toBe("089-999-0000");

    // Save two sequential baseline assessments -> assessment_history retains both chronologically
    const t1 = "2026-12-01T09:00:00.000Z";
    const t2 = "2026-12-10T09:00:00.000Z";
    await repo.savePTBaseline({
      patient_id: "HN-8801",
      assessed_at: t1,
      pt_mmt_quad: 3,
      pt_arom_flex: 95,
      max_allowed_tier: 1,
    });
    const saved2 = await repo.savePTBaseline({
      patient_id: "HN-8801",
      assessed_at: t2,
      pt_mmt_quad: 4,
      pt_arom_flex: 110,
      max_allowed_tier: 2,
    });
    expect(saved2.assessment_history).toHaveLength(2);
    expect(saved2.assessment_history?.[0].pt_mmt_quad).toBe(4);
    expect(saved2.assessment_history?.[1].pt_mmt_quad).toBe(3);

    // Log 1 completed day out of 7 + 1 zero-completion day out of 7 (simulate historical creation by importing bundle)
    const today = getLocalDateString();
    const logToday = await repo.submitDailyCheckIn({
      patient_id: "HN-8801",
      date: today,
      pain_zones: ["medial"],
      nprs: 2,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });
    for (const ex of logToday.inference.recommended_exercises) {
      await repo.toggleExerciseCompletion("HN-8801", today, ex.id, true);
    }
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getLocalDateString(yesterday);
    await repo.submitDailyCheckIn({
      patient_id: "HN-8801",
      date: yesterdayStr,
      pain_zones: ["medial"],
      nprs: 3,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });

    // If evaluated with patientCreatedAt 10 days ago, 1 done + 1 0/N + 5 missed days = 1/7 ≈ 14% (NOT 50% or 100%)
    const tenDaysAgo = new Date();
    tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
    const exportJson = JSON.parse(await repo.exportAllDataJson()) as {
      version: 1;
      updatedAt: string;
      bundles: Record<string, { patient: { created_at: string } }>;
    };
    exportJson.bundles["HN-8801"].patient.created_at = tenDaysAgo.toISOString();
    await repo.importSyncPayloadOrJson(JSON.stringify(exportJson));

    const ov = await repo.getPatientOverview("HN-8801", today);
    expect(ov?.adherence7dPct).toBe(14);

    repo.dispose();
  });

  it("round-trips ROM range, flexion cap, equipment, position restrictions, and client painful_rom_ranges in localAdapter", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeUniqueKey("rom_roundtrip"),
      enableDevBridge: false,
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

    const record = await repo.submitDailyCheckIn({
      patient_id: "pat_somchai_01",
      date: getLocalDateString(),
      pain_zones: ["anterior"],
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
    expect(record.inference.status).toBe("CLEARED");
    expect(
      record.inference.recommended_exercises.every(
        (ex) =>
          ex.muscle_work_range !== "inner_range" &&
          ex.knee_flexion_arc_deg[1] <= 60 &&
          ex.body_position !== "prone" &&
          ["none", "chair", "wall", "towel_pillow"].includes(ex.equipment)
      )
    ).toBe(true);

    repo.dispose();
  });

  it("round-trips client body_chart_findings through submitDailyCheckIn and getTodayLog in localAdapter", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeUniqueKey("findings_roundtrip"),
      enableDevBridge: false,
    });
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
          note: "บวมเล็กน้อยตอนเย็น",
        },
        {
          zone: "medial",
          side: "left",
          finding_type: "pain",
          severity: "mild",
        },
      ],
      nprs: 3,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });

    expect(record.checkin.body_chart_findings).toHaveLength(2);
    const loaded = await repo.getTodayLog("pat_somchai_01", today);
    expect(loaded?.checkin.body_chart_findings).toEqual([
      {
        zone: "anterior",
        side: "right",
        finding_type: "swelling",
        severity: "moderate",
        note: "บวมเล็กน้อยตอนเย็น",
      },
      {
        zone: "medial",
        side: "left",
        finding_type: "pain",
        severity: "mild",
      },
    ]);

    repo.dispose();
  });
});
