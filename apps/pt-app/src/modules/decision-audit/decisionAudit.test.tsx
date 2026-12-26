import * as React from "react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  createLocalDataRepository,
  DataRepositoryProvider,
} from "@knee-oa/shared-storage";
import type { PTModuleProps } from "../../types";
import { DecisionAuditModule } from "./index";

const ZERO_CODE_REGEX =
  /\b(LOCK_HEP|REFER_PT_REASSESS|PENDING_CHECKIN|CLEARED|pt_[a-z0-9_]+|pat_[a-z0-9_]+|ex_[a-z0-9_]+|rom_pain_[a-z0-9_]+|ctx_[a-z0-9_]+|red_flag_[a-z0-9_]+|high_pain_no_safe_exercise|no_suitable_exercise|symptom_numb|symptom_radiating|acute_swelling_warmth|max_allowed_tier|max_nprs|rule_triggered|tier_rationale|node_\d+|leaf_\d+|gini|knee_hep_xy_train|knee_oa_cart)\b|<=|>=|===|==/;

function makeStorageKey(suffix: string): string {
  return `pt_audit_test_${suffix}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

describe("DecisionAuditModule", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders concise clinical report, Stage 1 screening, readable decision steps, and prescribed exercises with zero raw code", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("somchai"),
      enableDevBridge: false,
    });

    const props: PTModuleProps = {
      activePatientId: "pat_somchai_01",
      onSelectPatient: vi.fn(),
      onNavigate: vi.fn(),
      language: "en",
    };

    const { container, rerender } = render(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule {...props} />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("clinical-report-summary")).toHaveTextContent(
        "Straight Leg Raise"
      );
    });

    expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
      "Cleared for Home Exercises"
    );
    expect(screen.getByTestId("stage2-decision-path-panel")).toBeInTheDocument();
    expect(screen.getByTestId("decision-step-node_0")).toHaveTextContent(
      "Today's Pain Level"
    );
    expect(screen.getByTestId("decision-step-node_0")).toHaveTextContent(
      "3/10"
    );
    expect(screen.getByTestId(/^decision-leaf-leaf_\d+$/)).toBeInTheDocument();
    expect(
      screen.getByTestId("recommended-exercise-ex_knee_slr")
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("recommended-exercise-ex_hip_glute_bridge")
    ).toBeInTheDocument();
    expect(screen.getByTestId("ceiling-uncapped-banner")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    // Check Thai translation of clinical report is natural & code-free
    rerender(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule {...props} language="th" />
      </DataRepositoryProvider>
    );
    await waitFor(() => {
      expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
        "พร้อมออกกำลังกายตามโปรแกรม"
      );
    });
    expect(screen.getByTestId("decision-step-node_0")).toHaveTextContent(
      "ระดับความปวดวันนี้"
    );
    expect(screen.getByTestId("decision-step-node_0")).toHaveTextContent(
      "3/10"
    );
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    repo.dispose();
  });

  it("displays readable clinical triggers for safety hold and reassessment and halts exercise selection", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("gates"),
      enableDevBridge: false,
    });

    const { container, rerender } = render(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule
          activePatientId="pat_pranee_02"
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="en"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
        /Exercises Paused/
      );
    });
    expect(screen.getByTestId("safety-gate-triggers")).toHaveTextContent(
      "Severe night pain disrupting sleep"
    );
    expect(screen.getByTestId("safety-gate-acute-swelling")).toBeInTheDocument();
    expect(screen.getByTestId("stage2-halted-panel")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    rerender(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule
          activePatientId="pat_wichai_03"
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="th"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
        "ส่งต่อนักกายภาพบำบัดประเมินซ้ำ"
      );
    });
    expect(screen.getByTestId("safety-gate-triggers")).toHaveTextContent(
      "มีอาการชาบริเวณข้อเข่าหรือขา"
    );
    expect(screen.getByTestId("safety-gate-triggers")).toHaveTextContent(
      "มีอาการปวดร้าวลงขาหรือน่อง"
    );
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    repo.dispose();
  });

  it("displays human-readable conservative default labels when optional baseline fields are omitted", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("defaults"),
      enableDevBridge: false,
    });

    const patient = await repo.createPatient({
      full_name_th: "คุณทดสอบ ค่าเริ่มต้น",
      full_name_en: "Defaults Patient",
      age: 68,
    });

    await repo.savePTBaseline({
      patient_id: patient.patient_id,
    });

    await repo.submitDailyCheckIn({
      patient_id: patient.patient_id,
      pain_zones: ["anterior"],
      nprs: 2,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });

    const { container, rerender } = render(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule
          activePatientId={patient.patient_id}
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="en"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("audit-unmeasured-section")).toBeInTheDocument();
    });

    const defaultsPanelEn = screen.getByTestId("applied-defaults-panel");
    expect(defaultsPanelEn.textContent).not.toMatch(
      /Missing |defaulted conservatively|95°|100°/i
    );
    expect(
      screen.getByTestId("audit-unmeasured-pt_mmt_quad")
    ).toHaveTextContent("Not recorded");
    expect(
      screen.getByTestId("audit-unmeasured-pt_arom_flex")
    ).toHaveTextContent("Not recorded");
    expect(
      screen.getByTestId("audit-unmeasured-max_allowed_tier")
    ).toHaveTextContent("Not recorded");
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    // Switch to Thai and verify blank-safe snapshot wording
    rerender(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule
          activePatientId={patient.patient_id}
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="th"
        />
      </DataRepositoryProvider>
    );
    await waitFor(() => {
      expect(screen.getByTestId("applied-defaults-panel")).toHaveTextContent(
        "ไม่ได้บันทึก"
      );
    });
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    // Save explicit 3.7 MMT (4-) and verify +/- MMT formatting renders in clinical summary
    await repo.savePTBaseline({
      patient_id: patient.patient_id,
      pt_mmt_quad: 3.7,
      pt_arom_flex: 110,
      pt_prom_flex: 115,
      pt_muscle_tight: "mild",
      pt_func_pain_stairs: 3,
      pt_absolute: {
        movement_restriction: "isolated_only",
        pinned_exercise_ids: ["ex_knee_iso_quad"],
      },
      max_allowed_tier: 2,
    });
    await repo.submitDailyCheckIn({
      patient_id: patient.patient_id,
      pain_zones: ["medial"],
      nprs: 3,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });

    await waitFor(() => {
      expect(screen.getByTestId("clinical-report-summary")).toHaveTextContent(
        "4-/5"
      );
    });
    expect(screen.getByTestId("pt-override-active-banner")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    repo.dispose();
  });

  it("runs Symptom Simulator sandbox live (ceiling cap, safety hold, neuro screen, vital danger) without mutating saved data and resets cleanly", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("sim"),
      enableDevBridge: false,
    });

    const { container } = render(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule
          activePatientId="pat_somchai_01"
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="en"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId(/^decision-leaf-leaf_\d+$/)).toBeInTheDocument();
    });

    // Click #btn-toggle-simulator to activate sandbox
    const toggleBtn = document.getElementById(
      "btn-toggle-simulator"
    ) as HTMLButtonElement;
    expect(toggleBtn).toBeInTheDocument();
    fireEvent.click(toggleBtn);
    expect(screen.getByTestId("simulation-active-banner")).toBeInTheDocument();

    // 1. Simulate Vital Sign Danger -> locks HEP safely
    fireEvent.click(document.getElementById("sim-vital-danger") as HTMLInputElement);
    await waitFor(() => {
      expect(screen.getByTestId("stage2-halted-panel")).toBeInTheDocument();
    });
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);
    fireEvent.click(document.getElementById("sim-vital-danger") as HTMLInputElement);

    // 2. Lower simulated max_allowed_tier to 1 -> triggers ceiling enforcement
    fireEvent.click(document.getElementById("sim-tier-1") as HTMLButtonElement);
    await waitFor(() => {
      expect(screen.getByTestId("ceiling-capped-banner")).toBeInTheDocument();
    });
    expect(
      screen.getByTestId("capped-exercise-ex_knee_slr")
    ).toBeInTheDocument();
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    // 2. Toggle numbness -> triggers clinician reassessment
    fireEvent.click(
      document.getElementById("sim-quality-numb") as HTMLButtonElement
    );
    await waitFor(() => {
      expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
        "Refer for PT Reassessment"
      );
    });
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    // 3. Raise pain to 9 -> triggers hard safety hold (overrides reassessment)
    fireEvent.click(document.getElementById("sim-nprs-9") as HTMLButtonElement);
    await waitFor(() => {
      expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
        /Exercises Paused/
      );
    });
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    // 4. Reset to Patient's Latest Log -> restores CLEARED Tier 2 Somchai log
    fireEvent.click(
      document.getElementById("btn-reset-simulator") as HTMLButtonElement
    );
    await waitFor(() => {
      expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
        "Cleared for Home Exercises"
      );
    });
    expect(screen.queryByTestId("simulation-active-banner")).toBeNull();
    expect(screen.getByTestId(/^decision-leaf-leaf_\d+$/)).toBeInTheDocument();

    // Verify stored repository data was never mutated
    const storedOverview = await repo.getPatientOverview("pat_somchai_01");
    expect(storedOverview?.latestStatus).toBe("CLEARED");
    expect(storedOverview?.latestLog?.checkin.nprs).toBe(3);
    expect(storedOverview?.baseline?.max_allowed_tier).toBe(2);

    repo.dispose();
  });

  it("does not fabricate 0/10 pain or show 'Simulated' when a patient has no daily check-in yet", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("no_checkin"),
      enableDevBridge: false,
    });

    const pat = await repo.createPatient({
      full_name_th: "คุณรอเช็กอิน ทดสอบ",
      full_name_en: "No CheckIn Patient",
      age: 63,
    });
    await repo.savePTBaseline({
      patient_id: pat.patient_id,
      max_allowed_tier: 2,
    });

    const { container, rerender } = render(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule
          activePatientId={pat.patient_id}
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="en"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("decision-step-node_0")).toBeInTheDocument();
    });

    const node0 = screen.getByTestId("decision-step-node_0");
    expect(node0).toHaveTextContent("No pain score recorded today");
    expect(node0.textContent).not.toContain("0/10");

    const safetyPanel = screen.getByTestId("stage1-safety-gate-panel");
    expect(safetyPanel).toHaveTextContent("Pending Check-In");
    expect(safetyPanel.textContent).not.toContain("Simulated");
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    rerender(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule
          activePatientId={pat.patient_id}
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="th"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("decision-step-node_0")).toHaveTextContent(
        "ยังไม่ได้บันทึกความปวดวันนี้"
      );
    });
    expect(screen.getByTestId("decision-step-node_0").textContent).not.toContain(
      "0/10"
    );
    expect(screen.getByTestId("stage1-safety-gate-panel")).toHaveTextContent(
      "รอผู้ป่วยคัดกรอง"
    );
    expect(
      screen.getByTestId("stage1-safety-gate-panel").textContent
    ).not.toContain("จำลองเกณฑ์");

    repo.dispose();
  });

  it("deduplicates LLD precautions and supports Share QR modal, Print button, and inline dosage editing on /audit", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("lld_share_inline"),
      enableDevBridge: false,
    });

    await repo.savePTBaseline({
      patient_id: "pat_somchai_01",
      pt_mmt_quad: 3.5,
      pt_arom_flex: 115,
      pt_prom_flex: 120,
      pt_muscle_tight: "mild",
      pt_func_pain_stairs: 4,
      max_allowed_tier: 2,
      pt_lld: { type: "true_structural", diff_cm: 2.0, shorter_side: "left" },
    });

    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});

    const { container } = render(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule
          activePatientId="pat_somchai_01"
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="en"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("safety-gate-clinical-precautions")
      ).toBeInTheDocument();
    });

    // LLD precaution renders once (not duplicated inside safety-gate-guidance)
    const guidanceEl = screen.getByTestId("safety-gate-guidance");
    const precautionsEl = screen.getByTestId("safety-gate-clinical-precautions");
    expect(guidanceEl.textContent).not.toMatch(/Leg length discrepancy/i);
    expect(
      precautionsEl.textContent?.match(/Leg length discrepancy/gi)?.length
    ).toBe(1);

    // Print button invokes window.print
    fireEvent.click(document.getElementById("btn-audit-print")!);
    expect(printSpy).toHaveBeenCalledTimes(1);

    // Share modal opens with QR SVG and direct patient URL
    fireEvent.click(document.getElementById("btn-audit-share")!);
    await waitFor(() => {
      expect(screen.getByTestId("pt-share-plan-modal")).toBeInTheDocument();
      expect(screen.getByTestId("share-plan-qr-svg")).toBeInTheDocument();
    });
    expect(
      (screen.getByTestId("share-plan-url-input") as HTMLInputElement).value
    ).toContain("?patient=pat_somchai_01");
    fireEvent.click(
      screen.getByLabelText(/Close share dialog|ปิดหน้าต่างแชร์/i)
    );
    await waitFor(() => {
      expect(screen.queryByTestId("pt-share-plan-modal")).toBeNull();
    });

    // Inline dosage editing saves to repository & refreshes exercise card cleanly
    fireEvent.click(screen.getByTestId("btn-edit-dosage-ex_knee_slr"));
    fireEvent.change(document.getElementById("inline-reps-ex_knee_slr")!, {
      target: { value: "15 reps" },
    });
    fireEvent.change(document.getElementById("inline-sets-ex_knee_slr")!, {
      target: { value: "3 sets" },
    });
    fireEvent.click(screen.getByTestId("btn-save-dosage-ex_knee_slr"));

    await waitFor(() => {
      expect(screen.getByTestId("audit-dosage-save-toast")).toBeInTheDocument();
      expect(
        screen.getByTestId("recommended-exercise-ex_knee_slr")
      ).toHaveTextContent("Custom Dosage");
      expect(
        screen.getByTestId("recommended-exercise-ex_knee_slr")
      ).toHaveTextContent("15 reps");
    });

    const saved = await repo.getPTBaseline("pat_somchai_01");
    expect(
      saved?.pt_absolute?.custom_dosage_by_exercise?.ex_knee_slr
    ).toEqual({
      reps: "15 reps",
      sets: "3 sets",
    });

    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);
    repo.dispose();
  });

  it("renders v4 NPRS 7 gentle Tier 1 trial caution and outer_range high-pain lock cleanly with zero raw code", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("nprs7_v4"),
      enableDevBridge: false,
    });

    const pat = await repo.createPatient({
      full_name_th: "คุณทดสอบ ปวดเจ็ด",
      full_name_en: "NPRS 7 Audit Patient",
      age: 69,
    });
    await repo.savePTBaseline({
      patient_id: pat.patient_id,
      max_allowed_tier: 3,
      pt_mmt_quad: 3.5,
      pt_arom_flex: 100,
      pt_prom_flex: 105,
    });
    await repo.submitDailyCheckIn({
      patient_id: pat.patient_id,
      pain_zones: ["anterior"],
      nprs: 7,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });

    const { container, unmount } = render(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule
          activePatientId={pat.patient_id}
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="th"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("stage1-safety-gate-panel")).toHaveTextContent(
        "คัดเฉพาะท่าเบาระดับ 1"
      );
    });
    expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
      "พร้อมออกกำลังกายตามโปรแกรม"
    );
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);
    unmount();

    // Update check-in with outer_range pain -> LOCK_HEP
    await repo.submitDailyCheckIn({
      patient_id: pat.patient_id,
      pain_zones: ["anterior"],
      nprs: 7,
      symptom_qualities: ["sharp"],
      painful_rom_ranges: ["outer_range"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });

    const lockedView = render(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule
          activePatientId={pat.patient_id}
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="th"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("safety-gate-triggers")).toHaveTextContent(
        "มีอาการเจ็บตั้งแต่ช่วงเริ่มขยับหรือช่วงองศาแรก"
      );
    });
    expect(screen.getByTestId("stage2-halted-panel")).toBeInTheDocument();
    expect(lockedView.container.textContent).not.toMatch(ZERO_CODE_REGEX);

    repo.dispose();
  });
});

