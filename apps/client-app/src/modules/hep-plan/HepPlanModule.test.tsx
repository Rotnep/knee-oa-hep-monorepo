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
  createLocalDataRepository,
  DataRepositoryProvider,
  getLocalDateString,
  type DataRepository,
} from "@knee-oa/shared-storage";
import type { ClientModuleProps } from "../../types";
import { HepPlanModule } from "./HepPlanModule";

const reposToDispose: Array<DataRepository & { dispose: () => void }> = [];

function createTestRepo() {
  const uniqueKey = `client_hep_test_${Date.now()}_${Math.random()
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

function renderHepPlan(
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

  return {
    onNavigate,
    ...render(
      <DataRepositoryProvider repository={repo}>
        <HepPlanModule {...props} />
      </DataRepositoryProvider>
    ),
  };
}

describe("HepPlanModule", () => {
  it("renders friendly empty prompt with giant check-in CTA when no check-in exists today", async () => {
    const repo = createTestRepo();
    const newPatient = await repo.createPatient({
      full_name_th: "คุณมานะ ใจสุข",
      full_name_en: "Mana Jaisuk",
      age: 68,
    });

    const { onNavigate } = renderHepPlan(repo, {
      activePatientId: newPatient.patient_id,
      language: "th",
    });

    await waitFor(() => {
      expect(screen.getByTestId("hep-empty-card")).toBeInTheDocument();
    });

    const ctaBtn = screen.getByRole("button", {
      name: /เริ่มบันทึกอาการวันนี้/,
    });
    expect(ctaBtn).toHaveClass("min-h-[64px]");

    fireEvent.click(ctaBtn);
    expect(onNavigate).toHaveBeenCalledWith("daily-checkin");
  });

  it("renders full-focus LOCK_HEP alert card with zero exercises and edit button", async () => {
    const repo = createTestRepo();
    const { onNavigate } = renderHepPlan(repo, {
      activePatientId: "pat_pranee_02",
      language: "th",
    });

    await waitFor(() => {
      expect(screen.getByTestId("safety-alert-LOCK_HEP")).toBeInTheDocument();
    });

    const alertCard = screen.getByTestId("safety-alert-LOCK_HEP");
    expect(alertCard).toHaveAttribute("data-status", "LOCK_HEP");
    expect(alertCard).toHaveTextContent("งดออกกำลังกายชั่วคราว");
    expect(screen.getByTestId("safety-triggers-list")).toHaveTextContent(
      "ปวดเข่ามากตอนกลางคืนจนรบกวนการนอน"
    );
    expect(screen.getByTestId("safety-triggers-list")).toHaveTextContent(
      "8 จาก 10 คะแนน"
    );
    expect(screen.getByTestId("safety-triggers-list").textContent).not.toContain(
      "NPRS"
    );
    expect(screen.queryAllByTestId(/^exercise-card-/)).toHaveLength(0);

    const editBtn = screen.getByRole("button", { name: /แก้ไขอาการวันนี้/ });
    expect(editBtn).toHaveClass("min-h-[56px]");
    fireEvent.click(editBtn);
    expect(onNavigate).toHaveBeenCalledWith("daily-checkin");
  });

  it("renders REFER_PT_REASSESS amber alert card with zero exercises and triggers", async () => {
    const repo = createTestRepo();
    renderHepPlan(repo, {
      activePatientId: "pat_wichai_03",
      language: "th",
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("safety-alert-REFER_PT_REASSESS")
      ).toBeInTheDocument();
    });

    const alertCard = screen.getByTestId("safety-alert-REFER_PT_REASSESS");
    expect(alertCard).toHaveAttribute("data-status", "REFER_PT_REASSESS");
    expect(screen.getByTestId("safety-triggers-list")).toHaveTextContent(
      "มีอาการชาบริเวณข้อเข่าหรือขา"
    );
    expect(screen.getByTestId("safety-triggers-list")).toHaveTextContent(
      "มีอาการปวดร้าวลงขาหรือน่อง"
    );
    expect(screen.queryAllByTestId(/^exercise-card-/)).toHaveLength(0);
    expect(
      screen.getByRole("button", { name: /แก้ไขอาการวันนี้/ })
    ).toBeInTheDocument();
  });

  it("renders CLEARED exercises, SVG illustrations, dosage badges, steps, safety guidance, and persists completion toggles", async () => {
    const repo = createTestRepo();
    renderHepPlan(repo, {
      activePatientId: "pat_somchai_01",
      language: "th",
      fontScale: "xlarge",
    });

    await waitFor(() => {
      expect(screen.getByTestId("hep-progress-summary")).toBeInTheDocument();
    });

    const root = screen.getByTestId("hep-plan-module");
    expect(root).toHaveStyle({ fontSize: "22px" });

    expect(screen.getByTestId("hep-safety-reminder")).toBeInTheDocument();
    expect(screen.getByTestId("pt-ceiling-badge")).toHaveTextContent(
      "ระดับท่าฝึกที่นักกายภาพบำบัดแนะนำ: ระดับ 2"
    );
    expect(screen.getByTestId("hep-progress-summary")).toHaveTextContent(
      "ทำแล้ว 0 จาก 2 ท่า"
    );

    const cardSlr = screen.getByTestId("exercise-card-ex_knee_slr");
    expect(cardSlr).toHaveAttribute("data-exercise-tier", "2");
    expect(cardSlr).toHaveTextContent("นอนหงายยกขาเหยียดตรง");
    expect(cardSlr).toHaveTextContent("Straight Leg Raise (SLR)");
    expect(cardSlr).toHaveTextContent("คำแนะนำความปลอดภัย");
    expect(cardSlr).toHaveTextContent("จำนวนครั้ง");
    expect(cardSlr).toHaveTextContent("จำนวนเซต");
    expect(cardSlr).toHaveTextContent("เวลาค้าง / จังหวะ");
    expect(cardSlr).toHaveTextContent("ความถี่");

    // Verify every rendered exercise card shows a clean illustration image
    const slrImg = screen.getByTestId("exercise-image-ex_knee_slr") as HTMLImageElement;
    expect(slrImg.tagName).toBe("IMG");
    expect(slrImg.getAttribute("src")).toMatch(/^data:image\/svg\+xml/);
    expect(slrImg.getAttribute("alt")).toBeTruthy();

    const bridgeImg = screen.getByTestId("exercise-image-ex_hip_glute_bridge") as HTMLImageElement;
    expect(bridgeImg.tagName).toBe("IMG");
    expect(bridgeImg.getAttribute("src")).toMatch(/^data:image\/svg\+xml/);

    const toggleSlrBtn = document.getElementById(
      "btn-toggle-ex-ex_knee_slr"
    ) as HTMLButtonElement;
    expect(toggleSlrBtn).toBeInTheDocument();
    expect(toggleSlrBtn).toHaveClass("min-h-[62px]");
    expect(toggleSlrBtn).toHaveAttribute("aria-pressed", "false");
    expect(toggleSlrBtn).toHaveTextContent("แตะเมื่อทำเสร็จ");

    fireEvent.click(toggleSlrBtn);

    await waitFor(() => {
      expect(toggleSlrBtn).toHaveAttribute("aria-pressed", "true");
    });
    expect(toggleSlrBtn.className).toContain("bg-[#047857]");
    expect(screen.getByTestId("hep-progress-summary")).toHaveTextContent(
      "ทำแล้ว 1 จาก 2 ท่า"
    );

    const toggleBridgeBtn = document.getElementById(
      "btn-toggle-ex-ex_hip_glute_bridge"
    ) as HTMLButtonElement;
    fireEvent.click(toggleBridgeBtn);

    await waitFor(() => {
      expect(screen.getByTestId("hep-all-done-banner")).toBeInTheDocument();
    });
    expect(screen.getByTestId("hep-progress-summary")).toHaveTextContent(
      "ทำแล้ว 2 จาก 2 ท่า"
    );

    const updatedTodayLog = await repo.getTodayLog(
      "pat_somchai_01",
      getLocalDateString()
    );
    expect(updatedTodayLog?.checkin.completed_exercise_ids).toEqual([
      "ex_knee_slr",
      "ex_hip_glute_bridge",
    ]);
  });

  it("displays acute swelling precaution banner and caps exercises to Tier 1 when swelling is flagged", async () => {
    const repo = createTestRepo();
    await repo.submitDailyCheckIn({
      patient_id: "pat_wichai_03",
      date: getLocalDateString(),
      pain_zones: ["anterior"],
      nprs: 3,
      symptom_qualities: ["tight"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: true,
    });

    renderHepPlan(repo, {
      activePatientId: "pat_wichai_03",
      language: "en",
    });

    await waitFor(() => {
      expect(
        screen.getByTestId("acute-swelling-precaution-banner")
      ).toBeInTheDocument();
    });

    const cards = screen.getAllByTestId(/^exercise-card-/);
    expect(cards.length).toBeGreaterThanOrEqual(2);
    for (const card of cards) {
      expect(card).toHaveAttribute("data-exercise-tier", "1");
    }
  });

  it("reacts live to PT baseline ceiling updates via repository revision", async () => {
    const repo = createTestRepo();
    renderHepPlan(repo, {
      activePatientId: "pat_somchai_01",
      language: "th",
    });

    await waitFor(() => {
      expect(screen.getByTestId("exercise-card-ex_knee_slr")).toBeInTheDocument();
    });

    // PT lowers Somchai's ceiling to Tier 1
    await repo.savePTBaseline({
      patient_id: "pat_somchai_01",
      max_allowed_tier: 1,
    });

    await waitFor(() => {
      expect(screen.getByTestId("pt-ceiling-badge")).toHaveTextContent(
        "ระดับท่าฝึกที่นักกายภาพบำบัดแนะนำ: ระดับ 1"
      );
    });

    const cards = screen.getAllByTestId(/^exercise-card-/);
    expect(cards.length).toBeGreaterThanOrEqual(2);
    for (const card of cards) {
      expect(card).toHaveAttribute("data-exercise-tier", "1");
    }
  });

  it("never shows contradictory Tier 1 exercise text inside LOCK_HEP swelling card and renders ExerciseHoldTimer", async () => {
    const repo = createTestRepo();
    const { container } = renderHepPlan(repo, {
      activePatientId: "pat_pranee_02",
      language: "th",
    });

    const lockAlert = await screen.findByTestId("safety-alert-LOCK_HEP");
    expect(lockAlert.textContent).not.toContain("ปรับเป็นท่าระดับ 1");
    expect(lockAlert.textContent).toContain("งดท่าออกกำลังกายทุกชนิดชั่วคราว");

    cleanup();

    renderHepPlan(repo, {
      activePatientId: "pat_somchai_01",
      language: "th",
    });
    const timerBox = await screen.findByTestId("hold-timer-ex_hip_glute_bridge");
    expect(timerBox).toBeInTheDocument();
    expect(container.querySelector("header")?.textContent ?? "").not.toContain(
      "(ข้อเข่าเสื่อม (Knee OA))"
    );
  });

  it("renders pain-free comfort ROM cue on cleared cards with conditional recurvatum warning", async () => {
    const repo = createTestRepo();
    await repo.savePTBaseline({
      patient_id: "pat_somchai_01",
      pt_deformity: "recurvatum",
      pt_deformity_severity: "mild",
      max_allowed_tier: 2,
    });

    renderHepPlan(repo, {
      activePatientId: "pat_somchai_01",
      language: "th",
    });

    const cues = await screen.findAllByTestId("exercise-rom-comfort-cue");
    expect(cues.length).toBeGreaterThanOrEqual(2);
    expect(cues[0]).toHaveTextContent("ขยับเท่าที่ไหวโดยไม่เจ็บ");
    expect(cues[0]).toHaveTextContent("ไม่ดันเข่าแอ่นไปด้านหลัง");
  });

  it("shows gentle Tier 1 trial for NPRS 7 without initial-range pain and friendly no-safe-match LOCK_HEP card when outer_range hurts", async () => {
    const repo = createTestRepo();
    const patient = await repo.createPatient({
      full_name_th: "คุณทดสอบ ปวดสูง",
      full_name_en: "High Pain Test",
      age: 70,
    });
    await repo.savePTBaseline({
      patient_id: patient.patient_id,
      max_allowed_tier: 4,
    });

    // Case 1: NPRS 7 without outer_range pain -> CLEARED gentle Tier 1
    await repo.submitDailyCheckIn({
      patient_id: patient.patient_id,
      date: getLocalDateString(),
      pain_zones: ["anterior"],
      nprs: 7,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });

    const { unmount } = renderHepPlan(repo, {
      activePatientId: patient.patient_id,
      language: "th",
    });

    await waitFor(() => {
      expect(screen.getByTestId("clinical-precautions-banner")).toHaveTextContent(
        "7/10"
      );
    });
    const gentleCards = screen.getAllByTestId(/^exercise-card-/);
    expect(gentleCards.length).toBeGreaterThanOrEqual(1);
    expect(gentleCards.length).toBeLessThanOrEqual(2);
    for (const card of gentleCards) {
      expect(card).toHaveAttribute("data-exercise-tier", "1");
    }
    unmount();

    // Case 2: NPRS 7 WITH outer_range (initial-range) pain -> LOCK_HEP friendly message
    await repo.submitDailyCheckIn({
      patient_id: patient.patient_id,
      date: getLocalDateString(),
      pain_zones: ["anterior"],
      nprs: 7,
      symptom_qualities: ["sharp"],
      painful_rom_ranges: ["outer_range"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });

    renderHepPlan(repo, {
      activePatientId: patient.patient_id,
      language: "th",
    });

    const lockAlert = await screen.findByTestId("safety-alert-LOCK_HEP");
    expect(lockAlert).toHaveTextContent(
      "วันนี้ยังไม่มีท่าฝึกที่เหมาะและปลอดภัย — แนะนำให้พักเข่าก่อน"
    );
    expect(screen.queryAllByTestId(/^exercise-card-/)).toHaveLength(0);
  });
});
