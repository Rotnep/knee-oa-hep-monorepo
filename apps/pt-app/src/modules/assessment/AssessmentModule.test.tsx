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

    // Existing findings from Somchai's seed baseline render once cleanly (2 findings)
    expect(screen.getAllByTestId("finding-row-0")).toHaveLength(1);
    expect(screen.getAllByTestId("finding-row-1")).toHaveLength(1);

    // Affected side starts as "right" with single #pt-side-btn-* control (duplicate #assess-side-* removed)
    expect(document.getElementById("assess-side-left")).toBeNull();
    const chartLeftBtn = document.getElementById("pt-side-btn-left") as HTMLButtonElement;
    expect(chartLeftBtn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(chartLeftBtn);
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

    expect(
      screen.queryByTestId("default-pill-pt_mmt_quad")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("default-pill-pt_arom_flex")
    ).not.toBeInTheDocument();

    const previewBox = screen.getByTestId("resolved-baseline-preview");
    expect(previewBox.textContent).not.toMatch(
      /Missing |defaulted conservatively|95°|100°|pt_mmt_quad:/i
    );
    expect(previewBox).toHaveTextContent("Not recorded");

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

    // Verify saved baseline omits blank optional fields with zero synthetic defaults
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

    // Verify today's log was immediately re-evaluated under Tier 1 ceiling with zero fake defaults
    const todayOverview = await repo.getPatientOverview("pat_somchai_01");
    expect(todayOverview?.latestLog?.inference.effective_max_tier).toBe(1);
    expect(
      todayOverview?.latestLog?.inference.recommended_exercises.every(
        (ex) => ex.tier <= 1
      )
    ).toBe(true);
    expect(todayOverview?.latestLog?.inference.applied_defaults).toHaveLength(
      0
    );
    expect(todayOverview?.latestLog?.inference.unmeasured_fields).toEqual(
      expect.arrayContaining([
        "pt_mmt_quad",
        "pt_arom_flex",
        "pt_prom_flex",
        "pt_muscle_tight",
        "pt_func_pain_stairs",
      ])
    );

    // Clicking Open Patient Summary button navigates to patient-summary
    fireEvent.click(document.getElementById("btn-open-decision-audit")!);
    expect(onNavigate).toHaveBeenCalledWith("patient-summary", "pat_somchai_01");
  });

  it("supports standard +/- MMT selection (3+, 4-) and validates out-of-range ROM inputs", async () => {
    const repo = createTestRepo();
    renderAssessment(repo, { activePatientId: "pat_somchai_01", language: "en" });

    await waitFor(() => {
      expect(screen.getByTestId("pt-assessment-module")).toBeInTheDocument();
    });

    // Clear MMT then select clinical 3+/5 and 4-/5
    fireEvent.click(document.getElementById("btn-clear-pt_mmt_quad")!);
    expect(
      screen.queryByTestId("default-pill-pt_mmt_quad")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("mmt-selected-description")).toHaveTextContent(
      "Not graded yet"
    );

    fireEvent.click(document.getElementById("mmt-grade-3_plus")!);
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
    // Newly created patient without baseline shows blank/not-recorded cleanly (zero synthetic defaults)
    expect(
      screen.queryByTestId("default-pill-pt_mmt_quad")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("resolved-baseline-preview")).toHaveTextContent(
      "Not recorded"
    );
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

    // Clear MMT to verify Thai blank-safe display with zero synthetic 3/5 fallback
    fireEvent.click(document.getElementById("btn-clear-pt_mmt_quad")!);
    expect(
      screen.queryByTestId("default-pill-pt_mmt_quad")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("mmt-selected-description")).toHaveTextContent(
      "ยังไม่ได้ระบุระดับ — สามารถเว้นว่างไว้ได้"
    );
    expect(screen.getByTestId("resolved-baseline-preview")).toHaveTextContent(
      "ไม่ได้บันทึก"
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

  it("saves multi-muscle MMT selections cleanly while keeping untested muscles undefined", async () => {
    const repo = createTestRepo();
    const pat = await repo.createPatient({
      full_name_th: "ผู้ป่วยทดสอบ กล้ามเนื้อ",
      full_name_en: "MMT Blank Patient",
      age: 64,
      condition_id: "knee_oa",
    });

    renderAssessment(repo, {
      activePatientId: pat.patient_id,
      language: "en",
    });

    await waitFor(() => {
      expect(screen.getByTestId("mmt-group-pt_mmt_hamstring")).toBeInTheDocument();
    });

    fireEvent.click(document.getElementById("pt_mmt_hamstring-grade-3_plus")!);
    fireEvent.click(document.getElementById("pt_mmt_hip_abd-grade-4_minus")!);
    fireEvent.click(document.getElementById("btn-save-baseline")!);

    await waitFor(() => {
      expect(screen.getByTestId("save-confirmation-banner")).toBeInTheDocument();
    });

    const saved = await repo.getPTBaseline(pat.patient_id);
    expect(saved?.pt_mmt_hamstring).toBeCloseTo(3.3, 1);
    expect(saved?.pt_mmt_hip_abd).toBeCloseTo(3.7, 1);
    expect(saved?.pt_mmt_quad).toBeUndefined();
    expect(saved?.pt_mmt_hip_ext).toBeUndefined();
    expect(saved?.pt_mmt_calf).toBeUndefined();
  });

  it("alerts and locks today's HEP when dangerous Vital Signs are saved", async () => {
    const repo = createTestRepo();
    renderAssessment(repo, {
      activePatientId: "pat_somchai_01",
      language: "en",
    });

    await waitFor(() => {
      expect(screen.getByTestId("vital-signs-section")).toBeInTheDocument();
    });

    fireEvent.change(document.getElementById("input-vital-bp_systolic")!, {
      target: { value: "185" },
    });
    fireEvent.change(document.getElementById("input-vital-bp_diastolic")!, {
      target: { value: "112" },
    });

    expect(screen.getByTestId("vital-signs-danger-alert")).toBeInTheDocument();
    expect(
      screen.getByTestId("assessment-halting-alert-banner")
    ).toBeInTheDocument();

    fireEvent.click(document.getElementById("btn-save-baseline")!);

    await waitFor(() => {
      expect(screen.getByTestId("save-confirmation-banner")).toBeInTheDocument();
    });

    const ov = await repo.getPatientOverview("pat_somchai_01");
    expect(ov?.latestStatus).toBe("LOCK_HEP");
    expect(ov?.latestLog?.inference.safety_gate.rule_triggered).toBe(
      "vital_sign_red_flag"
    );
  });

  it("persists Deformity, LLD, Surgical History, Primary Priority, and PT Absolute Pin/Exclude orders", async () => {
    const repo = createTestRepo();
    renderAssessment(repo, {
      activePatientId: "pat_somchai_01",
      language: "en",
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("structural-surgical-section")
      ).toBeInTheDocument();
    });

    fireEvent.click(document.getElementById("deformity-varus")!);
    fireEvent.click(document.getElementById("deformity-severity-moderate")!);

    fireEvent.click(document.getElementById("lld-type-true_structural")!);
    fireEvent.change(document.getElementById("input-lld-diff-cm")!, {
      target: { value: "1.6" },
    });
    expect(screen.getByTestId("lld-precaution-alert")).toBeInTheDocument();

    fireEvent.click(document.getElementById("surgical-proc-tka")!);
    fireEvent.change(document.getElementById("select-post-op-phase")!, {
      target: { value: "subacute" },
    });

    fireEvent.click(
      document.getElementById("priority-primary-hip_hamstring_strength")!
    );

    fireEvent.click(document.getElementById("abs-pin-ex_knee_iso_quad")!);
    fireEvent.click(
      document.getElementById("abs-exclude-ex_ckc_split_squat_assisted")!
    );

    fireEvent.click(document.getElementById("btn-save-baseline")!);

    await waitFor(() => {
      expect(screen.getByTestId("save-confirmation-banner")).toBeInTheDocument();
    });

    const saved = await repo.getPTBaseline("pat_somchai_01");
    expect(saved?.pt_deformity).toBe("varus");
    expect(saved?.pt_deformity_severity).toBe("moderate");
    expect(saved?.pt_lld?.diff_cm).toBe(1.6);
    expect(saved?.pt_surgical_history?.procedure).toBe("tka");
    expect(saved?.pt_surgical_history?.post_op_phase).toBe("subacute");
    expect(saved?.pt_primary_priority).toBe("hip_hamstring_strength");
    expect(saved?.pt_absolute?.pinned_exercise_ids).toContain(
      "ex_knee_iso_quad"
    );
    expect(saved?.pt_absolute?.excluded_exercise_ids).toContain(
      "ex_ckc_split_squat_assisted"
    );

    const ov = await repo.getPatientOverview("pat_somchai_01");
    expect(ov?.latestLog?.inference.pt_override_active).toBe(true);
    expect(
      ov?.latestLog?.inference.recommended_exercises.some(
        (ex) => ex.id === "ex_knee_iso_quad" && ex.pt_pinned === true
      )
    ).toBe(true);
  });

  it("allows selecting 'other' deformity option, highlights custom alignment note, and persists it cleanly", async () => {
    const repo = createTestRepo();
    renderAssessment(repo, {
      activePatientId: "pat_somchai_01",
      language: "th",
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("structural-surgical-section")
      ).toBeInTheDocument();
    });

    fireEvent.click(document.getElementById("deformity-other")!);
    const noteInput = document.getElementById(
      "input-deformity-note"
    ) as HTMLInputElement;
    expect(noteInput).toBeInTheDocument();
    expect(noteInput.className).toContain("border-amber-400");

    fireEvent.change(noteInput, {
      target: { value: "กระดูกสะบ้าเอียงออกด้านนอกเล็กน้อย" },
    });

    fireEvent.click(document.getElementById("btn-save-baseline")!);

    await waitFor(() => {
      expect(screen.getByTestId("save-confirmation-banner")).toBeInTheDocument();
    });

    const saved = await repo.getPTBaseline("pat_somchai_01");
    expect(saved?.pt_deformity).toBe("other");
    expect(saved?.pt_deformity_note).toBe(
      "กระดูกสะบ้าเอียงออกด้านนอกเล็กน้อย"
    );
  });

  it("keeps form mounted with persistent save toast & CTA, builds AssessmentHistoryPanel rows, displays all 5 MMT summary groups, and clears LLD properly", async () => {
    const repo = createTestRepo();
    const { onNavigate } = renderAssessment(repo, {
      activePatientId: "pat_somchai_01",
      language: "en",
    });

    await waitFor(() => {
      expect(screen.getByTestId("pt-assessment-module")).toBeInTheDocument();
    });

    // All 5 MMT groups render in summary preview and unmeasured values render as "—"
    expect(screen.getByTestId("summary-pt_mmt_quad")).toBeInTheDocument();
    expect(screen.getByTestId("summary-pt_mmt_hamstring")).toBeInTheDocument();
    expect(screen.getByTestId("summary-pt_mmt_hip_abd")).toBeInTheDocument();
    expect(screen.getByTestId("summary-pt_mmt_hip_ext")).toBeInTheDocument();
    expect(screen.getByTestId("summary-pt_mmt_calf")).toBeInTheDocument();
    fireEvent.click(document.getElementById("btn-clear-pt_mmt_hip_ext")!);
    expect(screen.getByTestId("summary-pt_mmt_hip_ext")).toHaveTextContent("—");

    // Pin an exercise and verify accessible <label> elements exist for Reps, Sets, Hold, Frequency
    fireEvent.click(document.getElementById("abs-pin-ex_knee_iso_quad")!);
    expect(screen.getByLabelText(/Reps \(count\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Sets$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Hold \(sec\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Frequency/i)).toBeInTheDocument();

    // Record LLD and check clear button shows "Clear" (NOT "Not recorded") + recorded badge appears
    fireEvent.click(document.getElementById("lld-type-true_structural")!);
    fireEvent.change(document.getElementById("input-lld-diff-cm")!, {
      target: { value: "1.8" },
    });
    expect(screen.getByTestId("lld-recorded-badge")).toHaveTextContent(
      "Recorded: 1.8 cm diff"
    );
    const clearLldBtn = document.getElementById("btn-clear-lld")!;
    expect(clearLldBtn).toHaveTextContent("Clear");
    expect(clearLldBtn).not.toHaveTextContent("Not recorded");

    // Save assessment -> stays mounted (no skeleton flash), shows floating toast & populates history
    fireEvent.click(document.getElementById("btn-save-baseline")!);
    await waitFor(() => {
      expect(screen.getByTestId("pt-assessment-save-toast")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("pt-assessment-skeleton")).toBeNull();
    expect(screen.getByTestId("assessment-history-panel")).toBeInTheDocument();

    fireEvent.click(document.getElementById("btn-toggle-assessment-history")!);
    expect(screen.getByTestId("history-row-0")).toHaveTextContent("1.8 cm");

    // Clear LLD explicitly and re-save -> pt_lld becomes undefined/null in repository
    fireEvent.click(document.getElementById("btn-clear-lld")!);
    expect(screen.queryByTestId("lld-recorded-badge")).toBeNull();
    fireEvent.click(document.getElementById("btn-save-baseline")!);

    await waitFor(async () => {
      const updated = await repo.getPTBaseline("pat_somchai_01");
      expect(updated?.pt_lld).toBeFalsy();
    });

    // Toast CTA navigates cleanly to patient-summary
    fireEvent.click(screen.getByTestId("btn-toast-open-audit"));
    expect(onNavigate).toHaveBeenCalledWith("patient-summary", "pat_somchai_01");
  });

  it("opens PT tagger with the clicked bilateral leg side pre-selected and saves per-leg findings cleanly", async () => {
    const repo = createTestRepo();
    renderAssessment(repo, {
      activePatientId: "pat_somchai_01",
      language: "en",
    });

    await waitFor(() => {
      expect(screen.getByTestId("pt-assessment-module")).toBeInTheDocument();
    });

    // Click Left leg lateral SVG while patient affectedSide starts as "right"
    fireEvent.click(document.getElementById("pt-zone-svg-left-lateral")!);
    expect(document.getElementById("pt-inline-finding-tagger")).toBeInTheDocument();
    expect(document.getElementById("pt-tagger-side-left")).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    fireEvent.click(document.getElementById("pt-finding-type-tenderness")!);
    fireEvent.click(document.getElementById("btn-save-baseline")!);

    await waitFor(() => {
      expect(screen.getByTestId("save-confirmation-banner")).toBeInTheDocument();
    });

    const saved = await repo.getPTBaseline("pat_somchai_01");
    expect(saved?.pt_body_chart_findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          zone: "lateral",
          side: "left",
          finding_type: "tenderness",
        }),
      ])
    );
  });

  it("saves painful ROM ranges, pain-free flexion cap, household equipment preset, and position restrictions cleanly", async () => {
    const repo = createTestRepo();
    renderAssessment(repo, {
      activePatientId: "pat_somchai_01",
      language: "th",
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("rom-range-equipment-section")
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId("rom-range-chip-inner_range"));
    fireEvent.click(screen.getByTestId("rom-range-chip-deep_flexion"));
    fireEvent.change(document.getElementById("input-pain-free-flex-max")!, {
      target: { value: "65" },
    });
    fireEvent.click(screen.getByTestId("equipment-preset-home"));
    fireEvent.click(screen.getByTestId("position-restrict-chip-prone"));

    fireEvent.click(document.getElementById("btn-save-baseline")!);
    await waitFor(() => {
      expect(screen.getByTestId("save-confirmation-banner")).toBeInTheDocument();
    });

    const saved = await repo.getPTBaseline("pat_somchai_01");
    expect(saved?.pt_painful_ranges).toEqual(["inner_range", "deep_flexion"]);
    expect(saved?.pt_pain_free_flex_max_deg).toBe(65);
    expect(saved?.pt_available_equipment).toEqual([
      "none",
      "chair",
      "wall",
      "towel_pillow",
    ]);
    expect(saved?.pt_position_restrictions).toEqual(["prone"]);
  });

  it("highlights knee-only diffuse overlay on both Anterior and Posterior views when tagging diffuse in AssessmentModule", async () => {
    const repo = createTestRepo();
    const { container } = renderAssessment(repo, {
      activePatientId: "pat_somchai_01",
      language: "th",
    });

    await waitFor(() => {
      expect(screen.getByTestId("pt-assessment-module")).toBeInTheDocument();
    });

    // Click bottom quick-pill #pt-zone-svg-diffuse -> defaults to Somchai's affectedSide ("right")
    fireEvent.click(container.querySelector("#pt-zone-svg-diffuse")!);
    expect(container.querySelector("#pt-tagger-side-right")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    fireEvent.click(container.querySelector("#pt-finding-type-pain")!);

    for (const view of ["anterior", "posterior"] as const) {
      const overlays = container.querySelectorAll(
        `svg[data-view="${view}"] [data-diffuse-overlay="knee-joint"][data-side="right"]`
      );
      expect(overlays).toHaveLength(1);
      expect(
        container.querySelector(
          `svg[data-view="${view}"] [data-diffuse-overlay="knee-joint"][data-side="left"]`
        )
      ).toBeNull();

      const d = overlays[0].getAttribute("d") ?? "";
      const cmdRegex = /([MLCQ])\s*([^MLCQZ]+)/g;
      let match: RegExpExecArray | null;
      while ((match = cmdRegex.exec(d)) !== null) {
        const nums = match[2].match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
        for (let i = 1; i < nums.length; i += 2) {
          expect(nums[i]).toBeGreaterThanOrEqual(150);
          expect(nums[i]).toBeLessThanOrEqual(235);
        }
      }
    }

    fireEvent.click(document.getElementById("btn-save-baseline")!);
    await waitFor(() => {
      expect(screen.getByTestId("save-confirmation-banner")).toBeInTheDocument();
    });

    const saved = await repo.getPTBaseline("pat_somchai_01");
    expect(saved?.pt_body_chart_findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          zone: "diffuse",
          side: "right",
          finding_type: "pain",
        }),
      ])
    );
  });

  it("toggles Comfort-Guided ROM mode vs Custom ROM limits and clears custom angles cleanly", async () => {
    const repo = createTestRepo();
    renderAssessment(repo, {
      activePatientId: "pat_somchai_01",
      language: "th",
    });

    await waitFor(() => {
      expect(screen.getByTestId("rom-mode-comfort")).toBeInTheDocument();
    });

    expect(screen.getByTestId("rom-mode-comfort")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByTestId("rom-mode-custom")).toHaveAttribute(
      "aria-pressed",
      "false"
    );

    fireEvent.click(screen.getByTestId("rom-range-chip-outer_range"));
    fireEvent.change(document.getElementById("input-pain-free-flex-max")!, {
      target: { value: "55" },
    });
    expect(screen.getByTestId("rom-mode-custom")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByTestId("rom-mode-comfort")).toHaveAttribute(
      "aria-pressed",
      "false"
    );

    // Switching back to Comfort-Guided clears both ranges and flexion angle cap
    fireEvent.click(screen.getByTestId("rom-mode-comfort"));
    expect(screen.getByTestId("rom-mode-comfort")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(
      (document.getElementById("input-pain-free-flex-max") as HTMLInputElement)
        .value
    ).toBe("");
    expect(screen.getByTestId("rom-range-chip-outer_range")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });
});

