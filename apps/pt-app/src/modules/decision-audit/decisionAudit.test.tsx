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

  it("renders model provenance, Stage 1 pass, vertical Stage 2 decision_path trace, and prescribed exercises for cleared patient", async () => {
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

    render(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule {...props} />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("model-provenance-header")).toHaveTextContent(
        "knee_hep_xy_train.csv"
      );
    });

    expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
      "PASS"
    );
    expect(screen.getByTestId("stage2-decision-path-panel")).toBeInTheDocument();
    expect(screen.getByTestId("decision-step-node_0")).toBeInTheDocument();
    expect(screen.getByTestId("decision-leaf-leaf_3")).toBeInTheDocument();
    expect(
      screen.getByTestId("recommended-exercise-ex_knee_slr")
    ).toBeInTheDocument();
    expect(
      screen.getByTestId("recommended-exercise-ex_hip_glute_bridge")
    ).toBeInTheDocument();
    expect(screen.getByTestId("ceiling-uncapped-banner")).toBeInTheDocument();

    repo.dispose();
  });

  it("displays Stage 1 triggers for LOCK_HEP and REFER_PT_REASSESS and halts Stage 2", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("gates"),
      enableDevBridge: false,
    });

    const { rerender } = render(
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
        "LOCK_HEP"
      );
    });
    expect(screen.getByTestId("safety-gate-triggers")).toHaveTextContent(
      "red_flag_severe_night_pain"
    );
    expect(screen.getByTestId("safety-gate-acute-swelling")).toBeInTheDocument();
    expect(screen.getByTestId("stage2-halted-panel")).toBeInTheDocument();

    rerender(
      <DataRepositoryProvider repository={repo}>
        <DecisionAuditModule
          activePatientId="pat_wichai_03"
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="en"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
        "REFER_PT_REASSESS"
      );
    });
    expect(screen.getByTestId("safety-gate-triggers")).toHaveTextContent(
      "symptom_numb"
    );
    expect(screen.getByTestId("safety-gate-triggers")).toHaveTextContent(
      "symptom_radiating"
    );

    repo.dispose();
  });

  it("displays applied conservative defaults badges when optional baseline fields are omitted", async () => {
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

    render(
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
      expect(screen.getByTestId("audit-default-pt_mmt_quad")).toHaveTextContent(
        "3/5"
      );
    });

    expect(screen.getByTestId("audit-default-pt_arom_flex")).toHaveTextContent(
      "95°"
    );
    expect(screen.getByTestId("audit-default-pt_prom_flex")).toHaveTextContent(
      "100°"
    );
    expect(
      screen.getByTestId("audit-default-max_allowed_tier")
    ).toHaveTextContent("Tier 1");

    repo.dispose();
  });

  it("runs Simulate Check-In sandbox live (ceiling cap, red flag, neuro screen) without mutating saved data and resets cleanly", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("sim"),
      enableDevBridge: false,
    });

    render(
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
      expect(screen.getByTestId("decision-leaf-leaf_3")).toBeInTheDocument();
    });

    // Click #btn-toggle-simulator to activate sandbox
    const toggleBtn = document.getElementById(
      "btn-toggle-simulator"
    ) as HTMLButtonElement;
    expect(toggleBtn).toBeInTheDocument();
    fireEvent.click(toggleBtn);
    expect(screen.getByTestId("simulation-active-banner")).toBeInTheDocument();

    // 1. Lower simulated max_allowed_tier to 1 -> triggers ceiling enforcement on leaf_3 Tier 2 exercises
    fireEvent.click(document.getElementById("sim-tier-1") as HTMLButtonElement);
    await waitFor(() => {
      expect(screen.getByTestId("ceiling-capped-banner")).toBeInTheDocument();
    });
    expect(
      screen.getByTestId("capped-exercise-ex_knee_slr")
    ).toBeInTheDocument();

    // 2. Toggle numbness -> triggers REFER_PT_REASSESS
    fireEvent.click(
      document.getElementById("sim-quality-numb") as HTMLButtonElement
    );
    await waitFor(() => {
      expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
        "REFER_PT_REASSESS"
      );
    });

    // 3. Raise NPRS to 8 -> triggers LOCK_HEP (Rule A overrides Rule B)
    fireEvent.click(document.getElementById("sim-nprs-8") as HTMLButtonElement);
    await waitFor(() => {
      expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
        "LOCK_HEP"
      );
    });

    // 4. Reset to Patient's Latest Log -> restores CLEARED Tier 2 Somchai log
    fireEvent.click(
      document.getElementById("btn-reset-simulator") as HTMLButtonElement
    );
    await waitFor(() => {
      expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
        "PASS"
      );
    });
    expect(screen.queryByTestId("simulation-active-banner")).toBeNull();
    expect(screen.getByTestId("decision-leaf-leaf_3")).toBeInTheDocument();

    // Verify stored repository data was never mutated
    const storedOverview = await repo.getPatientOverview("pat_somchai_01");
    expect(storedOverview?.latestStatus).toBe("CLEARED");
    expect(storedOverview?.latestLog?.checkin.nprs).toBe(3);
    expect(storedOverview?.baseline?.max_allowed_tier).toBe(2);

    repo.dispose();
  });
});
