import * as React from "react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  createLocalDataRepository,
  DataRepositoryProvider,
} from "@knee-oa/shared-storage";
import type { PTModuleProps } from "../../types";
import { PatientSummaryModule } from "./index";

const ZERO_CODE_REGEX =
  /\b(LOCK_HEP|REFER_PT_REASSESS|PENDING_CHECKIN|CLEARED|pt_[a-z0-9_]+|pat_[a-z0-9_]+|ex_[a-z0-9_]+|red_flag_[a-z0-9_]+|symptom_numb|symptom_radiating|acute_swelling_warmth|max_allowed_tier|max_nprs|rule_triggered|tier_rationale|node_\d+|leaf_\d+|gini|knee_hep_xy_train|knee_oa_cart)\b|<=|>=|===|==/;

const THAI_CHAR_REGEX = /[\u0E00-\u0E7F]/;

function makeStorageKey(suffix: string): string {
  return `pt_summary_test_${suffix}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

describe("PatientSummaryModule", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders screening, prescribed exercises, baseline exam, body findings, pain chart, and daily logs together on one page with zero raw code or Thai in EN mode", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("unified"),
      enableDevBridge: false,
    });
    const onNavigate = vi.fn();

    const props: PTModuleProps = {
      activePatientId: "pat_somchai_01",
      onSelectPatient: vi.fn(),
      onNavigate,
      language: "en",
    };

    const { container, rerender } = render(
      <DataRepositoryProvider repository={repo}>
        <PatientSummaryModule {...props} />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("patient-summary-module")).toBeInTheDocument();
      expect(screen.getByTestId("clinical-report-summary")).toHaveTextContent(
        "Straight Leg Raise"
      );
    });

    // Part A: Safety screening & prescribed exercises
    expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
      "Cleared for Home Exercises"
    );
    expect(
      screen.getByTestId("recommended-exercise-ex_knee_slr")
    ).toBeInTheDocument();

    // Part B: Recorded physical exam & findings card
    expect(screen.getByTestId("applied-defaults-panel")).toBeInTheDocument();
    expect(
      screen.getByTestId("summary-body-findings-card")
    ).toBeInTheDocument();

    // Part C: Pain trends, adherence KPI strip, SVG chart, distribution & logs
    expect(
      screen.getByTestId("weekly-clinical-summary-strip")
    ).toBeInTheDocument();
    expect(screen.getByTestId("kpi-avg-nprs")).toHaveTextContent("4.0");
    expect(screen.getByTestId("kpi-peak-nprs")).toHaveTextContent("5");
    expect(screen.getByTestId("nprs-trajectory-svg")).toBeInTheDocument();
    expect(screen.getByTestId("zone-frequency-card")).toBeInTheDocument();
    expect(screen.getByTestId("daily-log-table-section")).toBeInTheDocument();

    // Zero raw code & zero Thai UI labels in EN mode (ignoring patient-authored diary note text)
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);
    expect(
      (container.textContent ?? "").replace(
        "เช้านี้เข่าเบาลง เดินรอบบ้านได้สบายขึ้น",
        ""
      )
    ).not.toMatch(THAI_CHAR_REGEX);

    // Back to dashboard and edit assessment CTAs
    fireEvent.click(screen.getByTestId("btn-back-to-dashboard"));
    expect(onNavigate).toHaveBeenCalledWith("dashboard");

    fireEvent.click(screen.getByTestId("btn-summary-edit-assessment"));
    expect(onNavigate).toHaveBeenCalledWith("assessment", "pat_somchai_01");

    // Re-render in Thai and verify code-free Thai copy
    rerender(
      <DataRepositoryProvider repository={repo}>
        <PatientSummaryModule {...props} language="th" />
      </DataRepositoryProvider>
    );
    await waitFor(() => {
      expect(screen.getByTestId("safety-gate-passed-badge")).toHaveTextContent(
        "พร้อมออกกำลังกายตามโปรแกรม"
      );
    });
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    repo.dispose();
  });

  it("supports instant 7d/14d/30d switching, inline dosage editing, and Share QR modal", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("actions"),
      enableDevBridge: false,
    });

    render(
      <DataRepositoryProvider repository={repo}>
        <PatientSummaryModule
          activePatientId="pat_somchai_01"
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="en"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("kpi-adherence-7d")).toHaveTextContent(
        "7-Day Adherence"
      );
    });

    // Range switching updates labels synchronously without refetch
    fireEvent.click(document.getElementById("btn-range-14d")!);
    expect(screen.getByTestId("kpi-adherence-7d")).toHaveTextContent(
      "14-Day Adherence"
    );
    fireEvent.click(document.getElementById("btn-range-30d")!);
    expect(screen.getByTestId("kpi-adherence-7d")).toHaveTextContent(
      "30-Day Adherence"
    );

    // Inline dosage edit saves cleanly and shows toast
    fireEvent.click(screen.getByTestId("btn-edit-dosage-ex_knee_slr"));
    fireEvent.change(document.getElementById("inline-reps-ex_knee_slr")!, {
      target: { value: "15 reps" },
    });
    fireEvent.click(screen.getByTestId("btn-save-dosage-ex_knee_slr"));
    await waitFor(() => {
      expect(screen.getByTestId("audit-dosage-save-toast")).toBeInTheDocument();
    });

    const updated = await repo.getPTBaseline("pat_somchai_01");
    expect(
      updated?.pt_absolute?.custom_dosage_by_exercise?.ex_knee_slr?.reps
    ).toBe("15 reps");

    // Share QR modal opens cleanly
    fireEvent.click(document.getElementById("btn-audit-share")!);
    expect(screen.getByTestId("pt-share-plan-modal")).toBeInTheDocument();
    expect(screen.getByTestId("share-plan-qr-svg")).toBeInTheDocument();

    repo.dispose();
  });
});
