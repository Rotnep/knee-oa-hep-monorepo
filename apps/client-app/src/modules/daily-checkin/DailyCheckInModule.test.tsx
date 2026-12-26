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
  type ClientBodyChartProps,
  type ConditionPlugin,
  type PTBodyChartProps,
} from "@knee-oa/body-chart";
import { evaluateKneeOAHEP } from "@knee-oa/core-engine";
import {
  createLocalDataRepository,
  DataRepositoryProvider,
  getLocalDateString,
  type DataRepository,
} from "@knee-oa/shared-storage";
import type { ClientModuleProps } from "../../types";
import { DailyCheckInModule } from "./DailyCheckInModule";

const reposToDispose: Array<DataRepository & { dispose: () => void }> = [];

function createTestRepo() {
  const uniqueKey = `client_checkin_test_${Date.now()}_${Math.random()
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

function renderWizard(
  repo: DataRepository,
  overrides: Partial<ClientModuleProps> = {}
) {
  const onNavigate = overrides.onNavigate ?? vi.fn();
  const props: ClientModuleProps = {
    activePatientId: overrides.activePatientId ?? "pat_somchai_01",
    language: overrides.language ?? "th",
    fontScale: overrides.fontScale ?? "normal",
    onNavigate,
  };

  const rendered = render(
    <DataRepositoryProvider repository={repo}>
      <DailyCheckInModule {...props} />
    </DataRepositoryProvider>
  );

  return { ...rendered, onNavigate, props };
}

describe("DailyCheckInModule", () => {
  it("completes all 4 wizard steps for a fresh check-in and navigates to hep-plan", async () => {
    const repo = createTestRepo();
    const newPatient = await repo.createPatient({
      full_name_th: "คุณทดสอบ ใหม่",
      full_name_en: "Test New Patient",
      age: 68,
    });
    await repo.savePTBaseline({
      patient_id: newPatient.patient_id,
      max_allowed_tier: 2,
      pt_mmt_quad: 4,
      pt_arom_flex: 115,
    });

    const { container, onNavigate } = renderWizard(repo, {
      activePatientId: newPatient.patient_id,
      language: "th",
      fontScale: "normal",
    });

    // Step 1
    expect(await screen.findByTestId("wizard-progress")).toHaveTextContent(
      "ขั้นตอนที่ 1 จาก 4"
    );
    expect(screen.getByText("มีไข้ตัวร้อนไหม?")).toBeInTheDocument();
    expect(
      screen.getByText("ปวดเข่ามากตอนกลางคืนจนตื่นไหม?")
    ).toBeInTheDocument();
    expect(
      screen.getByText("เข่าบวม แดง หรือร้อนผิดปกติไหม?")
    ).toBeInTheDocument();

    const feverNoBtn = container.querySelector("#btn-fever-no") as HTMLElement;
    const feverYesBtn = container.querySelector("#btn-fever-yes") as HTMLElement;
    const nightNoBtn = container.querySelector(
      "#btn-night-pain-no"
    ) as HTMLElement;
    const swellingNoBtn = container.querySelector(
      "#btn-swelling-no"
    ) as HTMLElement;
    expect(feverNoBtn).toHaveClass("min-h-[56px]");
    expect(feverYesBtn).toHaveClass("min-h-[56px]");
    expect(nightNoBtn).toHaveClass("min-h-[56px]");
    expect(swellingNoBtn).toHaveClass("min-h-[56px]");

    fireEvent.click(feverNoBtn);
    fireEvent.click(nightNoBtn);
    fireEvent.click(swellingNoBtn);

    const nextBtn1 = container.querySelector("#btn-wizard-next") as HTMLElement;
    expect(nextBtn1).toHaveClass("min-h-[62px]");
    fireEvent.click(nextBtn1);

    // Step 2
    expect(await screen.findByTestId("wizard-progress")).toHaveTextContent(
      "ขั้นตอนที่ 2 จาก 4"
    );
    const anteriorBtn = container.querySelector(
      "#client-zone-btn-anterior"
    ) as HTMLElement;
    expect(anteriorBtn).toBeInTheDocument();
    fireEvent.click(anteriorBtn);
    expect(screen.getByTestId("client-zone-summary")).toHaveTextContent(
      "ด้านหน้าเข่า"
    );

    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    // Step 3
    expect(await screen.findByTestId("wizard-progress")).toHaveTextContent(
      "ขั้นตอนที่ 3 จาก 4"
    );
    expect(screen.getByText("ระดับความปวดวันนี้ (0–10)")).toBeInTheDocument();

    for (let score = 0; score <= 10; score++) {
      const btn = container.querySelector(`#btn-nprs-${score}`) as HTMLElement;
      expect(btn).toBeInTheDocument();
      expect(btn).toHaveClass("min-h-[56px]");
    }

    fireEvent.click(container.querySelector("#btn-nprs-3") as HTMLElement);
    expect(screen.getByTestId("nprs-live-readout")).toHaveTextContent("3 / 10");

    const sharpBtn = container.querySelector(
      "#btn-symptom-sharp"
    ) as HTMLElement;
    const tightBtn = container.querySelector(
      "#btn-symptom-tight"
    ) as HTMLElement;
    expect(sharpBtn).toHaveClass("min-h-[56px]");
    expect(tightBtn).toHaveClass("min-h-[56px]");
    fireEvent.click(sharpBtn);
    fireEvent.click(tightBtn);

    const noteInput = container.querySelector(
      "#input-daily-note"
    ) as HTMLTextAreaElement;
    fireEvent.change(noteInput, {
      target: { value: "เดินขึ้นบันไดตึงเล็กน้อย" },
    });

    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    // Step 4
    expect(await screen.findByTestId("wizard-progress")).toHaveTextContent(
      "ขั้นตอนที่ 4 จาก 4"
    );
    expect(screen.getByTestId("review-safety-card")).toHaveTextContent(
      "ไม่พบอาการผิดปกติ"
    );
    expect(screen.getByTestId("review-zones-card")).toHaveTextContent(
      "ด้านหน้าเข่า"
    );
    expect(screen.getByTestId("review-pain-card")).toHaveTextContent("3 / 10");
    expect(screen.getByTestId("review-pain-card")).toHaveTextContent(
      "ปวดแปล๊บๆ"
    );
    expect(screen.getByTestId("review-pain-card")).toHaveTextContent(
      "รู้สึกตึง"
    );
    expect(screen.getByTestId("review-pain-card")).toHaveTextContent(
      "เดินขึ้นบันไดตึงเล็กน้อย"
    );

    const submitBtn = container.querySelector(
      "#btn-submit-checkin"
    ) as HTMLElement;
    expect(submitBtn).toHaveClass("min-h-[64px]");
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(onNavigate).toHaveBeenCalledWith("hep-plan");
    });

    const savedLog = await repo.getTodayLog(
      newPatient.patient_id,
      getLocalDateString()
    );
    expect(savedLog).not.toBeNull();
    expect(savedLog?.checkin.nprs).toBe(3);
    expect(savedLog?.checkin.pain_zones).toEqual(["anterior"]);
    expect(savedLog?.checkin.symptom_qualities).toEqual(["sharp", "tight"]);
    expect(savedLog?.checkin.daily_note).toBe("เดินขึ้นบันไดตึงเล็กน้อย");
    expect(savedLog?.inference.status).toBe("CLEARED");
  });

  it("navigates back to home when clicking prev on Step 1", async () => {
    const repo = createTestRepo();
    const { container, onNavigate } = renderWizard(repo);

    await screen.findByTestId("wizard-progress");
    const prevBtn = container.querySelector("#btn-wizard-prev") as HTMLElement;
    expect(prevBtn).toHaveClass("min-h-[56px]");
    fireEvent.click(prevBtn);

    expect(onNavigate).toHaveBeenCalledWith("home");
  });

  it("pre-populates existing today check-in for editing and updates repository", async () => {
    const repo = createTestRepo();
    const { container, onNavigate } = renderWizard(repo, {
      activePatientId: "pat_pranee_02",
      language: "th",
    });

    await screen.findByText("กำลังแก้ไขอาการที่บันทึกไว้แล้ววันนี้");

    expect(container.querySelector("#btn-fever-no")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(container.querySelector("#btn-night-pain-yes")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(container.querySelector("#btn-swelling-yes")).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    // Clear Pranee's night pain & swelling to convert LOCK_HEP -> CLEARED
    fireEvent.click(
      container.querySelector("#btn-night-pain-no") as HTMLElement
    );
    fireEvent.click(container.querySelector("#btn-swelling-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    // Step 2 should pre-populate diffuse with knee-joint-only overlay on both Anterior & Posterior views
    await screen.findByTestId("wizard-step-2");
    expect(screen.getByTestId("client-zone-summary")).toHaveTextContent(
      "ปวดทั่วทั้งเข่า"
    );
    for (const view of ["anterior", "posterior"] as const) {
      const overlays = container.querySelectorAll(
        `svg[data-view="${view}"] [data-diffuse-overlay="knee-joint"]`
      );
      expect(overlays.length).toBeGreaterThanOrEqual(1);
      overlays.forEach((overlay) => {
        const d = overlay.getAttribute("d") ?? "";
        const cmdRegex = /([MLCQ])\s*([^MLCQZ]+)/g;
        let match: RegExpExecArray | null;
        while ((match = cmdRegex.exec(d)) !== null) {
          const nums = match[2].match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
          for (let i = 1; i < nums.length; i += 2) {
            expect(nums[i]).toBeGreaterThanOrEqual(150);
            expect(nums[i]).toBeLessThanOrEqual(235);
          }
        }
      });
    }

    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    // Step 3 should pre-populate NPRS 8 & sharp/dull
    await screen.findByTestId("wizard-step-3");
    expect(container.querySelector("#btn-nprs-8")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(container.querySelector("#btn-symptom-sharp")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(container.querySelector("#btn-symptom-dull")).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    // Lower NPRS to 3
    fireEvent.click(container.querySelector("#btn-nprs-3") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    // Submit Step 4
    await screen.findByTestId("wizard-step-4");
    fireEvent.click(
      container.querySelector("#btn-submit-checkin") as HTMLElement
    );

    await waitFor(() => {
      expect(onNavigate).toHaveBeenCalledWith("hep-plan");
    });

    const updated = await repo.getTodayLog(
      "pat_pranee_02",
      getLocalDateString()
    );
    expect(updated?.checkin.red_flag_severe_night_pain).toBe(false);
    expect(updated?.checkin.acute_swelling_warmth).toBe(false);
    expect(updated?.checkin.nprs).toBe(3);
    expect(updated?.inference.status).toBe("CLEARED");
  });

  it("supports 'No pain today' selection on Step 2 and clears selected zones + sets NPRS to 0", async () => {
    const repo = createTestRepo();
    const { container } = renderWizard(repo, {
      activePatientId: "pat_somchai_01",
    });

    await screen.findByTestId("wizard-step-1");
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    await screen.findByTestId("wizard-step-2");
    fireEvent.click(
      container.querySelector("#client-zone-btn-no-pain") as HTMLElement
    );
    expect(screen.getByTestId("client-zone-summary")).toHaveTextContent(
      "ไม่มีอาการปวดวันนี้"
    );

    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-3");
    expect(container.querySelector("#btn-nprs-0")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(container.querySelector("#btn-nprs-0")).toHaveAttribute(
      "aria-label",
      expect.stringContaining("ระดับความปวด 0 เต็ม 10")
    );
  });

  it("scales body font size cleanly between normal (18px) and xlarge (22px) and supports English", async () => {
    const repo = createTestRepo();
    const { container, rerender } = render(
      <DataRepositoryProvider repository={repo}>
        <DailyCheckInModule
          activePatientId="pat_somchai_01"
          language="en"
          fontScale="normal"
          onNavigate={vi.fn()}
        />
      </DataRepositoryProvider>
    );

    const wizard = await screen.findByTestId("daily-checkin-wizard");
    expect(wizard).toHaveStyle({ fontSize: "18px" });
    expect(screen.getByTestId("wizard-progress")).toHaveTextContent(
      "Step 1 of 4"
    );

    rerender(
      <DataRepositoryProvider repository={repo}>
        <DailyCheckInModule
          activePatientId="pat_somchai_01"
          language="en"
          fontScale="xlarge"
          onNavigate={vi.fn()}
        />
      </DataRepositoryProvider>
    );

    expect(
      container.querySelector('[data-testid="daily-checkin-wizard"]')
    ).toHaveStyle({ fontSize: "22px" });
  });

  it("resolves condition plugin dynamically via getConditionPlugin for Step 2 body chart", async () => {
    const CustomClientChart: React.FC<ClientBodyChartProps> = ({
      selectedZones,
      onChange,
    }) => (
      <div data-testid="custom-plugin-chart">
        <button
          type="button"
          onClick={() => onChange(["groin"])}
          className="min-h-[56px]"
        >
          Custom Zone ({selectedZones.join(",")})
        </button>
      </div>
    );

    const CustomPTChart: React.FC<PTBodyChartProps> = () => <div />;

    const customPlugin: ConditionPlugin = {
      conditionId: "test_hip_oa",
      name_en: "Hip OA",
      name_th: "ข้อสะโพกเสื่อม",
      zones: [
        {
          id: "groin",
          label_th: "ขาหนีบ",
          label_en: "Groin",
          view: "anterior",
        },
      ],
      examFieldsSchema: [],
      ClientBodyChart: CustomClientChart,
      PTBodyChart: CustomPTChart,
      engineRunner: evaluateKneeOAHEP,
    };
    registerCondition(customPlugin);

    const repo = createTestRepo();
    const hipPatient = await repo.createPatient({
      full_name_th: "คุณสะโพก ทดสอบ",
      full_name_en: "Hip Test",
      age: 70,
      condition_id: "test_hip_oa",
    });

    const { container } = renderWizard(repo, {
      activePatientId: hipPatient.patient_id,
    });

    await screen.findByTestId("wizard-step-1");
    fireEvent.click(container.querySelector("#btn-fever-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-night-pain-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-swelling-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    expect(await screen.findByTestId("custom-plugin-chart")).toBeInTheDocument();
  });

  it("submits LOCK_HEP when fever is selected and REFER_PT_REASSESS when numbness is selected", async () => {
    const repo = createTestRepo();
    const patient = await repo.createPatient({
      full_name_th: "คุณทดสอบ ความปลอดภัย",
      full_name_en: "Safety Test",
      age: 71,
    });
    await repo.savePTBaseline({
      patient_id: patient.patient_id,
      max_allowed_tier: 3,
    });

    // Case 1: Fever -> LOCK_HEP
    const onNavigate = vi.fn();
    const { container, rerender } = render(
      <DataRepositoryProvider repository={repo}>
        <DailyCheckInModule
          activePatientId={patient.patient_id}
          language="th"
          fontScale="normal"
          onNavigate={onNavigate}
        />
      </DataRepositoryProvider>
    );

    await screen.findByTestId("wizard-step-1");
    fireEvent.click(container.querySelector("#btn-fever-yes") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-night-pain-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-swelling-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-2");
    fireEvent.click(
      container.querySelector("#client-zone-btn-no-pain") as HTMLElement
    );
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-3");
    fireEvent.click(container.querySelector("#btn-nprs-2") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-4");
    fireEvent.click(
      container.querySelector("#btn-submit-checkin") as HTMLElement
    );

    await waitFor(async () => {
      const log = await repo.getTodayLog(
        patient.patient_id,
        getLocalDateString()
      );
      expect(log?.inference.status).toBe("LOCK_HEP");
      expect(log?.inference.recommended_exercises).toEqual([]);
    });

    // Case 2: Switch to pat_somchai_01 -> resets to Step 1 and loads Somchai's check-in
    rerender(
      <DataRepositoryProvider repository={repo}>
        <DailyCheckInModule
          activePatientId="pat_somchai_01"
          language="th"
          fontScale="normal"
          onNavigate={onNavigate}
        />
      </DataRepositoryProvider>
    );

    expect(await screen.findByTestId("wizard-step-1")).toBeInTheDocument();
    expect(
      await screen.findByText("กำลังแก้ไขอาการที่บันทึกไว้แล้ววันนี้")
    ).toBeInTheDocument();

    // Update Somchai with numbness -> REFER_PT_REASSESS
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-2");
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-3");
    fireEvent.click(
      container.querySelector("#btn-symptom-numb") as HTMLElement
    );
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-4");
    fireEvent.click(
      container.querySelector("#btn-submit-checkin") as HTMLElement
    );

    await waitFor(async () => {
      const log = await repo.getTodayLog(
        "pat_somchai_01",
        getLocalDateString()
      );
      expect(log?.inference.status).toBe("REFER_PT_REASSESS");
      expect(log?.inference.recommended_exercises).toEqual([]);
    });
  });

  it("supports optional Client Vital Signs in Step 1 with live danger alert, Step 4 review, out-of-range guard, and LOCK_HEP submission", async () => {
    const repo = createTestRepo();
    const patient = await repo.createPatient({
      full_name_th: "คุณสมจิต วัดความดัน",
      full_name_en: "Somjit Vitals",
      age: 69,
    });
    await repo.savePTBaseline({
      patient_id: patient.patient_id,
      max_allowed_tier: 3,
      pt_vital_signs: { bp_systolic: 120, bp_diastolic: 78 },
    });

    const onNavigate = vi.fn();
    const { container } = render(
      <DataRepositoryProvider repository={repo}>
        <DailyCheckInModule
          activePatientId={patient.patient_id}
          language="th"
          fontScale="normal"
          onNavigate={onNavigate}
        />
      </DataRepositoryProvider>
    );

    await screen.findByTestId("wizard-step-1");
    fireEvent.click(container.querySelector("#btn-fever-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-night-pain-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-swelling-no") as HTMLElement);
    fireEvent.click(
      container.querySelector("#btn-toggle-client-vitals") as HTMLElement
    );

    const sbpInput = container.querySelector(
      "#input-client-bp-sys"
    ) as HTMLInputElement;
    const dbpInput = container.querySelector(
      "#input-client-bp-dia"
    ) as HTMLInputElement;
    expect(sbpInput).toBeTruthy();
    expect(sbpInput.placeholder).toBe("เช่น 120");
    expect(dbpInput.placeholder).toBe("เช่น 80");

    // Out-of-range value blocks advancing from Step 1
    fireEvent.change(sbpInput, { target: { value: "400" } });
    expect(
      screen.getByTestId("client-vitals-validation-error")
    ).toBeInTheDocument();
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    expect(screen.getByTestId("wizard-step-1")).toBeInTheDocument();

    // Danger BP reading shows live danger status, proceeds to Step 4 review, and locks HEP on submit
    fireEvent.change(sbpInput, { target: { value: "188" } });
    fireEvent.change(dbpInput, { target: { value: "112" } });
    expect(screen.getByTestId("client-vitals-live-status")).toHaveTextContent(
      "อยู่ในเกณฑ์อันตราย"
    );

    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-2");
    fireEvent.click(
      container.querySelector("#client-zone-btn-no-pain") as HTMLElement
    );
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-3");
    fireEvent.click(container.querySelector("#btn-nprs-2") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-4");

    expect(screen.getByTestId("review-vitals-row")).toHaveTextContent("188/112");

    fireEvent.click(
      container.querySelector("#btn-submit-checkin") as HTMLElement
    );

    await waitFor(async () => {
      const log = await repo.getTodayLog(
        patient.patient_id,
        getLocalDateString()
      );
      expect(log?.checkin.vital_signs?.bp_systolic).toBe(188);
      expect(log?.checkin.vital_signs?.bp_diastolic).toBe(112);
      expect(log?.inference.status).toBe("LOCK_HEP");
      expect(log?.inference.safety_gate.rule_triggered).toBe(
        "vital_sign_red_flag"
      );
    });
  });

  it("blocks Step 1 until all 3 red flags are answered, blocks empty Step 2, labels Step 1 prev as Cancel, and keeps NPRS aria-label when selected", async () => {
    const repo = createTestRepo();
    const patient = await repo.createPatient({
      full_name_th: "คุณปลอดภัย คัดกรอง",
      full_name_en: "Safety Required",
      age: 72,
    });

    const { container } = renderWizard(repo, {
      activePatientId: patient.patient_id,
      language: "th",
    });

    await screen.findByTestId("wizard-step-1");

    // Step 1 prev button reads "ยกเลิก" (Cancel)
    expect(container.querySelector("#btn-wizard-prev")).toHaveTextContent("ยกเลิก");

    // All 6 red-flag Yes/No buttons start unselected
    for (const id of [
      "#btn-fever-no",
      "#btn-fever-yes",
      "#btn-night-pain-no",
      "#btn-night-pain-yes",
      "#btn-swelling-no",
      "#btn-swelling-yes",
    ]) {
      expect(container.querySelector(id)).toHaveAttribute("aria-pressed", "false");
    }

    // Clicking Next before answering blocks advancing
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    expect(screen.getByTestId("checkin-step1-error")).toBeInTheDocument();
    expect(screen.getByTestId("wizard-step-1")).toBeInTheDocument();

    // Answer all 3 -> Step 2
    fireEvent.click(container.querySelector("#btn-fever-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-night-pain-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-swelling-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    await screen.findByTestId("wizard-step-2");
    expect(container.querySelector("#btn-wizard-prev")).toHaveTextContent(
      "ย้อนกลับ"
    );

    // Step 2 blocks Next when neither pain zone nor No pain is selected
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    expect(screen.getByTestId("checkin-step2-error")).toBeInTheDocument();
    expect(screen.getByTestId("wizard-step-2")).toBeInTheDocument();

    // Select medial zone -> allows advancing to Step 3
    fireEvent.click(container.querySelector("#client-zone-btn-medial") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    await screen.findByTestId("wizard-step-3");
    const nprs4 = container.querySelector("#btn-nprs-4") as HTMLElement;
    fireEvent.click(nprs4);
    expect(nprs4).toHaveAttribute("aria-pressed", "true");
    expect(nprs4).toHaveAttribute(
      "aria-label",
      expect.stringContaining("ระดับความปวด 4 เต็ม 10")
    );
  });

  it("saves bilateral pain_zones_by_side alongside flat pain_zones and renders side-grouped Step 4 review", async () => {
    const repo = createTestRepo();
    const patient = await repo.createPatient({
      full_name_th: "คุณทดสอบ สองข้าง",
      full_name_en: "Bilateral Patient",
      age: 67,
    });
    await repo.savePTBaseline({
      patient_id: patient.patient_id,
      affected_side: "bilateral",
      max_allowed_tier: 2,
    });

    const { container, onNavigate } = renderWizard(repo, {
      activePatientId: patient.patient_id,
      language: "th",
    });

    await screen.findByTestId("wizard-step-1");
    fireEvent.click(container.querySelector("#btn-fever-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-night-pain-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-swelling-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    // Step 2: independently click Right leg anterior & Left leg posterior (after switching tab)
    await screen.findByTestId("wizard-step-2");
    fireEvent.click(
      container.querySelector("#client-zone-svg-right-anterior") as Element
    );
    fireEvent.click(
      container.querySelector("#client-zone-svg-toggle-posterior") as HTMLElement
    );
    fireEvent.click(
      container.querySelector("#client-zone-svg-left-posterior") as Element
    );
    expect(screen.getByTestId("client-zone-summary")).toHaveTextContent(
      "เข่าขวา: ด้านหน้าเข่า · เข่าซ้าย: ด้านหลังเข่า"
    );

    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-3");
    fireEvent.click(container.querySelector("#btn-nprs-3") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    await screen.findByTestId("wizard-step-4");
    const reviewZones = screen.getByTestId("review-zones-card");
    expect(reviewZones).toHaveTextContent("เข่าขวา");
    expect(reviewZones).toHaveTextContent("ด้านหน้าเข่า");
    expect(reviewZones).toHaveTextContent("เข่าซ้าย");
    expect(reviewZones).toHaveTextContent("ด้านหลังเข่า");

    fireEvent.click(container.querySelector("#btn-submit-checkin") as HTMLElement);
    await waitFor(() => {
      expect(onNavigate).toHaveBeenCalledWith("hep-plan");
    });

    const saved = await repo.getTodayLog(patient.patient_id, getLocalDateString());
    expect(saved?.checkin.pain_zones).toEqual(["anterior", "posterior"]);
    expect(saved?.checkin.pain_zones_by_side).toEqual({
      right: ["anterior"],
      left: ["posterior"],
    });
  });

  it("lets older adults pick optional movement-range pain in plain Thai without jargon and persists painful_rom_ranges", async () => {
    const repo = createTestRepo();
    const patient = await repo.createPatient({
      full_name_th: "คุณทดสอบ ช่วงมุม",
      full_name_en: "Range Test User",
      age: 66,
    });
    await repo.savePTBaseline({
      patient_id: patient.patient_id,
      max_allowed_tier: 3,
      pt_mmt_quad: 3.5,
      pt_arom_flex: 115,
      pt_prom_flex: 120,
    });

    const { container, onNavigate } = renderWizard(repo, {
      activePatientId: patient.patient_id,
      language: "th",
    });

    await screen.findByTestId("wizard-step-1");
    fireEvent.click(container.querySelector("#btn-fever-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-night-pain-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-swelling-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    await screen.findByTestId("wizard-step-2");
    fireEvent.click(
      container.querySelector("#client-zone-svg-right-anterior") as Element
    );
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    await screen.findByTestId("wizard-step-3");
    const romSection = screen.getByTestId("step3-rom-pain-section");
    expect(romSection.textContent ?? "").not.toMatch(/inner|outer|mid[- ]range|ROM/i);

    fireEvent.click(container.querySelector("#btn-nprs-3") as HTMLElement);
    fireEvent.click(screen.getByTestId("btn-rom-pain-inner_range"));
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    await screen.findByTestId("wizard-step-4");
    expect(screen.getByTestId("review-rom-pain-row")).toHaveTextContent(
      "ตอนเหยียดเข่าใกล้ตรงสุด"
    );

    fireEvent.click(container.querySelector("#btn-submit-checkin") as HTMLElement);
    await waitFor(() => {
      expect(onNavigate).toHaveBeenCalledWith("hep-plan");
    });

    const saved = await repo.getTodayLog(patient.patient_id, getLocalDateString());
    expect(saved?.checkin.painful_rom_ranges).toEqual(["inner_range"]);
    expect(
      saved?.inference.recommended_exercises.every(
        (ex) => ex.muscle_work_range !== "inner_range"
      )
    ).toBe(true);
  });

  it("submits NPRS 7 gentle Tier 1 trial when outer_range is clear, and LOCK_HEP when outer_range hurts", async () => {
    const repo = createTestRepo();
    const patient = await repo.createPatient({
      full_name_th: "คุณทดสอบ ปวดระดับเจ็ด",
      full_name_en: "NPRS 7 CheckIn",
      age: 68,
    });
    await repo.savePTBaseline({
      patient_id: patient.patient_id,
      max_allowed_tier: 3,
      pt_mmt_quad: 3.5,
      pt_arom_flex: 105,
      pt_prom_flex: 110,
    });

    const { container, onNavigate, unmount } = renderWizard(repo, {
      activePatientId: patient.patient_id,
      language: "th",
    });

    await screen.findByTestId("wizard-step-1");
    fireEvent.click(container.querySelector("#btn-fever-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-night-pain-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-swelling-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    await screen.findByTestId("wizard-step-2");
    fireEvent.click(
      container.querySelector("#client-zone-svg-right-anterior") as Element
    );
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    await screen.findByTestId("wizard-step-3");
    fireEvent.click(container.querySelector("#btn-nprs-7") as HTMLElement);
    expect(screen.getByTestId("step3-high-pain-banner")).toHaveTextContent(
      "7–8"
    );
    expect(screen.getByTestId("btn-rom-pain-outer_range")).toHaveTextContent(
      "ตอนเริ่มขยับเข่าช่วงแรก"
    );
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    await screen.findByTestId("wizard-step-4");
    fireEvent.click(container.querySelector("#btn-submit-checkin") as HTMLElement);
    await waitFor(() => {
      expect(onNavigate).toHaveBeenCalledWith("hep-plan");
    });

    const gentleLog = await repo.getTodayLog(patient.patient_id, getLocalDateString());
    expect(gentleLog?.inference.status).toBe("CLEARED");
    expect(gentleLog?.inference.effective_max_tier).toBe(1);
    unmount();

    // Re-open check-in and select outer_range pain with NPRS 7 -> LOCK_HEP
    const second = renderWizard(repo, {
      activePatientId: patient.patient_id,
      language: "th",
    });
    await screen.findByTestId("wizard-step-1");
    fireEvent.click(second.container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-2");
    fireEvent.click(second.container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-3");
    fireEvent.click(screen.getByTestId("btn-rom-pain-outer_range"));
    fireEvent.click(second.container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-4");
    fireEvent.click(
      second.container.querySelector("#btn-submit-checkin") as HTMLElement
    );
    await waitFor(async () => {
      const lockedLog = await repo.getTodayLog(patient.patient_id, getLocalDateString());
      expect(lockedLog?.inference.status).toBe("LOCK_HEP");
      expect(lockedLog?.inference.safety_gate.rule_triggered).toBe(
        "high_pain_no_safe_exercise"
      );
    });
  });

  it("persists PT-parity multi-symptom body_chart_findings in Step 2, renders them in Step 4 review, and triggers REFER_PT_REASSESS on numbness", async () => {
    const repo = createTestRepo();
    const patient = await repo.createPatient({
      full_name_th: "คุณทดสอบ หลายอาการ",
      full_name_en: "Multi Symptom Patient",
      age: 66,
    });
    await repo.savePTBaseline({
      patient_id: patient.patient_id,
      affected_side: "right",
      max_allowed_tier: 2,
    });

    const { container, onNavigate, unmount } = renderWizard(repo, {
      activePatientId: patient.patient_id,
      language: "th",
    });

    await screen.findByTestId("wizard-step-1");
    fireEvent.click(container.querySelector("#btn-fever-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-night-pain-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-swelling-no") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    // Step 2: tap right anterior -> swap pain for swelling, severe, note
    await screen.findByTestId("wizard-step-2");
    fireEvent.click(
      container.querySelector("#client-zone-svg-right-anterior") as Element
    );
    fireEvent.click(container.querySelector("#client-finding-type-pain") as HTMLElement);
    fireEvent.click(container.querySelector("#client-finding-type-swelling") as HTMLElement);
    fireEvent.click(container.querySelector("#client-severity-severe") as HTMLElement);
    fireEvent.change(
      container.querySelector("#client-finding-note-input") as HTMLInputElement,
      { target: { value: "บวมตึงตอนเย็น" } }
    );
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    await screen.findByTestId("wizard-step-3");
    fireEvent.click(container.querySelector("#btn-nprs-3") as HTMLElement);
    fireEvent.click(container.querySelector("#btn-wizard-next") as HTMLElement);

    // Step 4 review renders color-coded symptom + severity + note
    await screen.findByTestId("wizard-step-4");
    const reviewZones = screen.getByTestId("review-zones-card");
    expect(reviewZones).toHaveTextContent("เข่าขวา");
    expect(reviewZones).toHaveTextContent("ด้านหน้าเข่า");
    expect(reviewZones).toHaveTextContent("บวม / มีน้ำในข้อ");
    expect(reviewZones).toHaveTextContent("รุนแรง");
    expect(reviewZones).toHaveTextContent("บวมตึงตอนเย็น");

    fireEvent.click(container.querySelector("#btn-submit-checkin") as HTMLElement);
    await waitFor(() => {
      expect(onNavigate).toHaveBeenCalledWith("hep-plan");
    });

    const saved = await repo.getTodayLog(patient.patient_id, getLocalDateString());
    expect(saved?.checkin.body_chart_findings).toEqual([
      {
        zone: "anterior",
        side: "right",
        finding_type: "swelling",
        severity: "severe",
        note: "บวมตึงตอนเย็น",
      },
    ]);
    expect(saved?.inference.status).toBe("CLEARED");
    unmount();

    // Tag numbness on Step 2 body chart -> REFER_PT_REASSESS
    const second = renderWizard(repo, {
      activePatientId: patient.patient_id,
      language: "th",
    });
    await screen.findByTestId("wizard-step-1");
    fireEvent.click(second.container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-2");
    fireEvent.click(
      second.container.querySelector("#client-zone-svg-right-lateral") as Element
    );
    fireEvent.click(
      second.container.querySelector("#client-finding-type-numbness") as HTMLElement
    );
    fireEvent.click(second.container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-3");
    fireEvent.click(second.container.querySelector("#btn-wizard-next") as HTMLElement);
    await screen.findByTestId("wizard-step-4");
    fireEvent.click(
      second.container.querySelector("#btn-submit-checkin") as HTMLElement
    );

    await waitFor(async () => {
      const updated = await repo.getTodayLog(
        patient.patient_id,
        getLocalDateString()
      );
      expect(updated?.inference.status).toBe("REFER_PT_REASSESS");
      expect(updated?.inference.safety_gate.rule_triggered).toBe(
        "neuro_out_of_scope"
      );
    });
  });
});
