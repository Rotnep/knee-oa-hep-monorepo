import * as React from "react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  registerCondition,
  type ConditionPlugin,
  type PTBodyChartProps,
} from "@knee-oa/body-chart";
import { evaluateKneeOAHEP } from "@knee-oa/core-engine";
import {
  createLocalDataRepository,
  DataRepositoryProvider,
  type DataRepository,
} from "@knee-oa/shared-storage";
import type { PTModuleProps } from "../../types";
import { AssessmentModule } from "./AssessmentModule";

const reposToDispose: Array<DataRepository & { dispose: () => void }> = [];

function createTestRepo() {
  const uniqueKey = `pt_assess_test_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 9)}`;
  const repo = createLocalDataRepository({
    storageKey: uniqueKey,
    channelName: `${uniqueKey}_chan`,
    enableDevBridge: false,
  });
  reposToDispose.push(repo);
  return repo;
}

afterEach(() => {
  cleanup();
  while (reposToDispose.length > 0) {
    const repo = reposToDispose.pop();
    repo?.dispose();
  }
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.clear();
  }
});

function renderAssessment(
  repo: DataRepository,
  overrides: Partial<PTModuleProps> = {}
) {
  const onSelectPatient = overrides.onSelectPatient ?? vi.fn();
  const onNavigate = overrides.onNavigate ?? vi.fn();
  const props: PTModuleProps = {
    activePatientId: overrides.activePatientId ?? "pat_somchai_01",
    onSelectPatient,
    onNavigate,
    language: overrides.language ?? "en",
  };

  return {
    onSelectPatient,
    onNavigate,
    ...render(
      <DataRepositoryProvider repository={repo}>
        <AssessmentModule {...props} />
      </DataRepositoryProvider>
    ),
  };
}

describe("AssessmentModule", () => {
  it("loads active patient baseline, syncs affected side with PTBodyChart, and edits/deletes findings", async () => {
    const repo = createTestRepo();
    renderAssessment(repo, { activePatientId: "pat_somchai_01", language: "en" });

    // Wait for patient baseline to load
    await waitFor(() => {
      expect(screen.getByTestId("pt-assessment-module")).toBeInTheDocument();
    });

    // Existing findings from Somchai's seed baseline (2 findings: medial pain, anterior tightness)
    expect(screen.getByTestId("finding-row-0")).toBeInTheDocument();
    expect(screen.getByTestId("finding-row-1")).toBeInTheDocument();

    // Affected side starts as "right" and syncs with PTBodyChart
    const assessLeftBtn = document.getElementById("assess-side-left") as HTMLButtonElement;
    const chartLeftBtn = document.getElementById("pt-side-btn-left") as HTMLButtonElement;
    expect(assessLeftBtn).toHaveAttribute("aria-pressed", "false");
    expect(chartLeftBtn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(assessLeftBtn);
    expect(assessLeftBtn).toHaveAttribute("aria-pressed", "true");
    expect(chartLeftBtn).toHaveAttribute("aria-pressed", "true");

    // Quick severity & note edit on finding 0
    const severeBtn = screen.getByTestId("finding-sev-0-severe");
    fireEvent.click(severeBtn);
    expect(severeBtn).toHaveAttribute("aria-pressed", "true");

    const noteInput = screen.getByTestId("finding-note-0") as HTMLInputElement;
    fireEvent.change(noteInput, { target: { value: "Updated medial palpation note" } });
    expect(noteInput.value).toBe("Updated medial palpation note");

    // Delete finding 1
    fireEvent.click(screen.getByTestId("btn-delete-finding-1"));
    expect(screen.queryByTestId("finding-row-1")).not.toBeInTheDocument();
  });

  it("displays exact conservative default badges when optional fields are cleared and omits blank fields on save", async () => {
    const repo = createTestRepo();
    const { onNavigate } = renderAssessment(repo, {
      activePatientId: "pat_somchai_01",
      language: "en",
    });

    await waitFor(() => {
      expect(screen.getByTestId("pt-assessment-module")).toBeInTheDocument();
    });

    // Clear all 5 optional physical exam fields
    fireEvent.click(document.getElementById("btn-clear-pt_mmt_quad")!);
    fireEvent.click(document.getElementById("btn-clear-pt_arom_flex")!);
    fireEvent.click(document.getElementById("btn-clear-pt_prom_flex")!);
    fireEvent.click(document.getElementById("btn-clear-pt_muscle_tight")!);
    fireEvent.click(document.getElementById("btn-clear-pt_func_pain_stairs")!);

    expect(screen.getByTestId("default-pill-pt_mmt_quad")).toHaveTextContent(
      "Not entered · Using 3/5"
    );
    expect(screen.getByTestId("default-pill-pt_arom_flex")).toHaveTextContent(
      "Not entered · Using 95°"
    );
    expect(screen.getByTestId("default-pill-pt_prom_flex")).toHaveTextContent(
      "Not entered · Using 100°"
    );
    expect(screen.getByTestId("default-pill-pt_muscle_tight")).toHaveTextContent(
      "Not entered · Using Moderate"
    );
    expect(
      screen.getByTestId("default-pill-pt_func_pain_stairs")
    ).toHaveTextContent("Not entered · Using 5/10");

    const previewBox = screen.getByTestId("resolved-baseline-preview");
    expect(previewBox.textContent).not.toMatch(
      /Missing |defaulted conservatively|pt_mmt_quad:|pt_arom_flex:|pt_prom_flex:/i
    );
    expect(previewBox).toHaveTextContent(
      "Not recorded yet — using Grade 3/5"
    );

    // Select Tier 1 safety ceiling and fill rationale + extra accordion fields
    fireEvent.click(document.getElementById("tier-card-1")!);
    fireEvent.change(document.getElementById("input-tier_rationale")!, {
      target: { value: "Cap at Tier 1 while testing defaults" },
    });

    const toggleExtraBtn = document.getElementById("btn-toggle-exam-extra")!;
    if (toggleExtraBtn.getAttribute("aria-expanded") !== "true") {
      fireEvent.click(toggleExtraBtn);
    }
    fireEvent.change(document.getElementById("input-extra-effusion_grade")!, {
      target: { value: "mild" },
    });
    fireEvent.change(document.getElementById("input-extra-gait_pattern")!, {
      target: { value: "Antalgic gait" },
    });
    fireEvent.change(document.getElementById("input-extra-special_tests")!, {
      target: { value: "Patellar grind (+)" },
    });

    // Save baseline
    fireEvent.click(document.getElementById("btn-save-baseline")!);

    await waitFor(() => {
      expect(screen.getByTestId("save-confirmation-banner")).toBeInTheDocument();
    });

    // Verify saved baseline omits blank optional fields so defaults.ts resolves them
    const savedBaseline = await repo.getPTBaseline("pat_somchai_01");
    expect(savedBaseline).not.toBeNull();
    expect(savedBaseline?.pt_mmt_quad).toBeUndefined();
    expect(savedBaseline?.pt_arom_flex).toBeUndefined();
    expect(savedBaseline?.pt_prom_flex).toBeUndefined();
    expect(savedBaseline?.pt_muscle_tight).toBeUndefined();
    expect(savedBaseline?.pt_func_pain_stairs).toBeUndefined();
    expect(savedBaseline?.max_allowed_tier).toBe(1);
    expect(savedBaseline?.tier_rationale).toBe(
      "Cap at Tier 1 while testing defaults"
    );
    expect(savedBaseline?.pt_exam_extra?.effusion_grade).toBe("mild");
    expect(savedBaseline?.pt_exam_extra?.gait_pattern).toBe("Antalgic gait");
    expect(savedBaseline?.pt_exam_extra?.special_tests).toBe(
      "Patellar grind (+)"
    );

    // Verify today's log was immediately re-evaluated under Tier 1 ceiling
    const todayOverview = await repo.getPatientOverview("pat_somchai_01");
    expect(todayOverview?.latestLog?.inference.effective_max_tier).toBe(1);
    expect(
      todayOverview?.latestLog?.inference.recommended_exercises.every(
        (ex) => ex.tier <= 1
      )
    ).toBe(true);
    expect(
      todayOverview?.latestLog?.inference.applied_defaults.map((d) => d.field)
    ).toEqual(
      expect.arrayContaining([
        "pt_mmt_quad",
        "pt_arom_flex",
        "pt_prom_flex",
        "pt_muscle_tight",
        "pt_func_pain_stairs",
      ])
    );

    // Clicking Open Decision Audit button navigates to decision-audit
    fireEvent.click(document.getElementById("btn-open-decision-audit")!);
    expect(onNavigate).toHaveBeenCalledWith("decision-audit", "pat_somchai_01");
  });

  it("supports standard +/- MMT selection (3+, 4-) and validates out-of-range ROM inputs", async () => {
    const repo = createTestRepo();
    renderAssessment(repo, { activePatientId: "pat_somchai_01", language: "en" });

    await waitFor(() => {
      expect(screen.getByTestId("pt-assessment-module")).toBeInTheDocument();
    });

    // Clear MMT then select clinical 3+/5 and 4-/5
    fireEvent.click(document.getElementById("btn-clear-pt_mmt_quad")!);
    expect(screen.getByTestId("default-pill-pt_mmt_quad")).toBeInTheDocument();

    fireEvent.click(document.getElementById("mmt-grade-3_plus")!);
    expect(
      screen.queryByTestId("default-pill-pt_mmt_quad")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("mmt-selected-description")).toHaveTextContent(
      "Grade 3+/5"
    );

    fireEvent.click(document.getElementById("mmt-grade-4_minus")!);
    expect(screen.getByTestId("mmt-selected-description")).toHaveTextContent(
      "Grade 4-/5"
    );

    // Out of range AROM (> 145) disables save button and shows validation error
    const aromInput = document.getElementById(
      "input-pt_arom_flex"
    ) as HTMLInputElement;
    fireEvent.change(aromInput, { target: { value: "160" } });
    expect(
      screen.getByText(/between 0° and 145°/i)
    ).toBeInTheDocument();
    expect(document.getElementById("btn-save-baseline")).toBeDisabled();

    // Fix AROM back to 118° and save
    fireEvent.change(aromInput, { target: { value: "118" } });
    expect(document.getElementById("btn-save-baseline")).not.toBeDisabled();

    fireEvent.click(document.getElementById("btn-save-baseline")!);
    await waitFor(() => {
      expect(screen.getByTestId("save-confirmation-banner")).toBeInTheDocument();
    });

    const saved = await repo.getPTBaseline("pat_somchai_01");
    expect(saved?.pt_mmt_quad).toBe(3.7);
    expect(saved?.pt_arom_flex).toBe(118);
  });

  it("renders dynamic condition plugin PTBodyChart cleanly without hardcoded Knee UI", async () => {
    const MockCustomChart: React.FC<PTBodyChartProps> = ({
      affectedSide,
      language,
    }) => (
      <div data-testid="custom-condition-body-chart">
        Custom Condition Chart ({affectedSide}, {language})
      </div>
    );

    const customPlugin: ConditionPlugin = {
      conditionId: "custom_shoulder_test",
      name_en: "Shoulder Impingement Test",
      name_th: "ภาวะข้อไหล่ติดทดสอบ",
      zones: [
        {
          id: "anterior",
          label_th: "ด้านหน้าไหล่",
          label_en: "Anterior Shoulder",
          view: "anterior",
        },
      ],
      examFieldsSchema: [],
      ClientBodyChart: () => <div />,
      PTBodyChart: MockCustomChart,
      engineRunner: evaluateKneeOAHEP,
    };
    registerCondition(customPlugin);

    const repo = createTestRepo();
    const created = await repo.createPatient({
      patient_id: "pat_shoulder_99",
      full_name_th: "ทดสอบ ข้อไหล่",
      full_name_en: "Shoulder Test",
      age: 58,
      condition_id: "custom_shoulder_test",
    });

    renderAssessment(repo, {
      activePatientId: created.patient_id,
      language: "en",
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("custom-condition-body-chart")
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText("Shoulder Impingement Test")
    ).toBeInTheDocument();
    // Newly created patient without baseline shows conservative defaults immediately
    expect(screen.getByTestId("default-pill-pt_mmt_quad")).toBeInTheDocument();
    expect(screen.getByTestId("default-pill-pt_arom_flex")).toBeInTheDocument();
  });

  it("renders Thai language labels and reacts to activePatientId switches and external revision updates", async () => {
    const repo = createTestRepo();
    const onSelectPatient = vi.fn();
    const onNavigate = vi.fn();

    const { rerender } = render(
      <DataRepositoryProvider repository={repo}>
        <AssessmentModule
          activePatientId="pat_pranee_02"
          onSelectPatient={onSelectPatient}
          onNavigate={onNavigate}
          language="th"
        />
      </DataRepositoryProvider>
    );

    // Pranee has exercise-on-hold status
    await waitFor(() => {
      expect(screen.getByTestId("pt-assessment-module")).toBeInTheDocument();
    });
    expect(
      screen.getAllByText(/งดออกกำลังกายชั่วคราว|พบสัญญาณอันตราย/).length
    ).toBeGreaterThan(0);

    // Clear MMT to verify Thai natural preliminary default badge & explanation
    fireEvent.click(document.getElementById("btn-clear-pt_mmt_quad")!);
    expect(screen.getByTestId("default-pill-pt_mmt_quad")).toHaveTextContent(
      "ยังไม่ได้ระบุ · ใช้ค่าเบื้องต้น 3/5"
    );
    expect(screen.getByTestId("resolved-baseline-preview")).toHaveTextContent(
      "ยังไม่ได้ระบุผลตรวจ — ใช้เกรด 3/5 (พอต้านแรงโน้มถ่วงได้) ไปก่อนเพื่อไม่ให้ท่าฝึกหนักเกินไป"
    );

    // Switch patient to Wichai (Tier 3, REFER_PT_REASSESS)
    rerender(
      <DataRepositoryProvider repository={repo}>
        <AssessmentModule
          activePatientId="pat_wichai_03"
          onSelectPatient={onSelectPatient}
          onNavigate={onNavigate}
          language="en"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(
        document.getElementById("tier-card-3")?.getAttribute("aria-checked")
      ).toBe("true");
    });
    expect(
      screen.queryByTestId("default-pill-pt_mmt_quad")
    ).not.toBeInTheDocument();
  });
});
