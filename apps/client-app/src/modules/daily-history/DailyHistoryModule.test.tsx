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
  getRelativeLocalDateString,
  type DataRepository,
} from "@knee-oa/shared-storage";
import { formatDisplayDate } from "@knee-oa/ui-tokens";
import type { ClientModuleProps } from "../../types";
import { DailyHistoryModule } from "./DailyHistoryModule";

const reposToDispose: Array<DataRepository & { dispose: () => void }> = [];

function createTestRepo() {
  const uniqueKey = `client_history_test_${Date.now()}_${Math.random()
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

function renderDailyHistory(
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
        <DailyHistoryModule {...props} />
      </DataRepositoryProvider>
    ),
  };
}

describe("DailyHistoryModule", () => {
  it("renders empty prompt with giant CTA button when patient has no logs yet", async () => {
    const repo = createTestRepo();
    const newPatient = await repo.createPatient({
      full_name_th: "คุณสุดา ใจดี",
      full_name_en: "Suda Jaidee",
      age: 70,
    });

    const { onNavigate } = renderDailyHistory(repo, {
      activePatientId: newPatient.patient_id,
      language: "th",
    });

    await waitFor(() => {
      expect(screen.getByTestId("history-empty-card")).toBeInTheDocument();
    });

    const startBtn = screen.getByRole("button", {
      name: /เริ่มบันทึกอาการวันนี้/,
    });
    expect(startBtn).toHaveClass("min-h-[64px]");
    fireEvent.click(startBtn);
    expect(onNavigate).toHaveBeenCalledWith("daily-checkin");
  });

  it("renders 7-day visual pain bar chart and reverse-chronological cards with zones, status, and exercise completion", async () => {
    const repo = createTestRepo();
    renderDailyHistory(repo, {
      activePatientId: "pat_somchai_01",
      language: "th",
      fontScale: "xlarge",
    });

    await waitFor(() => {
      expect(screen.getByTestId("history-7d-pain-chart")).toBeInTheDocument();
    });

    const root = screen.getByTestId("daily-history-module");
    expect(root).toHaveStyle({ fontSize: "22px" });

    const today = getLocalDateString();
    const yesterday = getRelativeLocalDateString(-1);
    const sixDaysAgo = getRelativeLocalDateString(-6);

    // 7-day chart bars with formatted Buddhist dates and NPRS values
    const todayBar = screen.getByTestId(`pain-bar-${today}`);
    expect(todayBar).toHaveAttribute("data-nprs", "3");
    expect(todayBar).toHaveTextContent(
      formatDisplayDate(today, "th", { style: "short" })
    );

    const oldestBar = screen.getByTestId(`pain-bar-${sixDaysAgo}`);
    expect(oldestBar).toHaveAttribute("data-nprs", "5");

    // Reverse-chronological order verification
    const cards = screen.getAllByTestId(/^history-log-card-/);
    expect(cards).toHaveLength(7);
    expect(cards[0]).toHaveAttribute(
      "data-testid",
      `history-log-card-${today}`
    );
    expect(cards[1]).toHaveAttribute(
      "data-testid",
      `history-log-card-${yesterday}`
    );
    expect(cards[6]).toHaveAttribute(
      "data-testid",
      `history-log-card-${sixDaysAgo}`
    );

    // Today's card content
    expect(cards[0]).toHaveTextContent(
      formatDisplayDate(today, "th", { style: "long" })
    );
    expect(cards[0]).toHaveTextContent("ความปวด 3/10");
    expect(cards[0]).toHaveTextContent("ด้านในเข่า");
    expect(cards[0]).toHaveTextContent("ด้านหน้าเข่า");
    expect(cards[0]).toHaveTextContent("วันนี้สามารถออกกำลังกายได้ตามแผน");
    expect(cards[0]).toHaveTextContent("0 / 2 ท่า");

    // Yesterday's card has all 2 exercises completed
    expect(cards[1]).toHaveTextContent("2 / 2 ท่า");

    // Live update when toggling today's exercise completion
    await repo.toggleExerciseCompletion("pat_somchai_01", today, "ex_knee_slr");

    await waitFor(() => {
      expect(
        screen.getByTestId(`history-exercises-${today}`)
      ).toHaveTextContent("1 / 2 ท่า");
    });
  });

  it("displays LOCK_HEP and REFER_PT_REASSESS days accurately in English and Thai", async () => {
    const repo = createTestRepo();
    const today = getLocalDateString();

    renderDailyHistory(repo, {
      activePatientId: "pat_pranee_02",
      language: "en",
    });

    await waitFor(() => {
      expect(
        screen.getByTestId(`history-log-card-${today}`)
      ).toBeInTheDocument();
    });

    const praneeTodayCard = screen.getByTestId(`history-log-card-${today}`);
    expect(praneeTodayCard).toHaveAttribute("data-status", "LOCK_HEP");
    expect(praneeTodayCard).toHaveTextContent("Pain 8/10");
    expect(praneeTodayCard).toHaveTextContent("Pause exercises today");
    expect(praneeTodayCard).toHaveTextContent("Diffuse (All Over)");
    expect(praneeTodayCard).toHaveTextContent("0 / 0 (Paused for safety)");
    expect(praneeTodayCard).toHaveTextContent(
      formatDisplayDate(today, "en", { style: "long" })
    );

    cleanup();

    renderDailyHistory(repo, {
      activePatientId: "pat_wichai_03",
      language: "th",
    });

    await waitFor(() => {
      expect(
        screen.getByTestId(`history-log-card-${today}`)
      ).toBeInTheDocument();
    });

    const wichaiTodayCard = screen.getByTestId(`history-log-card-${today}`);
    expect(wichaiTodayCard).toHaveAttribute("data-status", "REFER_PT_REASSESS");
    expect(wichaiTodayCard).toHaveTextContent(
      "รอปรึกษานักกายภาพบำบัดก่อนฝึก"
    );
    expect(wichaiTodayCard).toHaveTextContent("มีอาการชา, ปวดร้าวลงขา");
    expect(wichaiTodayCard).toHaveTextContent("0 / 0 ท่า");
  });

  it("computes consistency over completed prescribed ratio, renders dynamic trend icons, and preserves intact EN date aria-labels", async () => {
    const repo = createTestRepo();
    const created = await repo.createPatient({
      full_name_th: "คุณทดลอง วินัย",
      full_name_en: "Trial Consistency",
      age: 70,
    });

    const today = getLocalDateString();
    await repo.submitDailyCheckIn({
      patient_id: created.patient_id,
      date: today,
      pain_zones: ["medial"],
      nprs: 3,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
    });
    await repo.toggleExerciseCompletion(
      created.patient_id,
      today,
      "ex_knee_iso_quad",
      true
    );

    renderDailyHistory(repo, {
      activePatientId: created.patient_id,
      language: "en",
    });

    await waitFor(() => {
      expect(screen.getByTestId("history-7d-pain-chart")).toBeInTheDocument();
    });

    // 1 of 2 prescribed drills completed = 50% (>= 40% and < 70%) -> flat trend icon
    expect(screen.getByTestId("history-summary-strip")).toHaveTextContent("50%");
    expect(screen.getByTestId("adherence-trend-flat")).toBeInTheDocument();

    const todayBar = screen.getByTestId(`pain-bar-${today}`);
    expect(todayBar).toHaveAttribute("role", "listitem");
    const aria = todayBar.getAttribute("aria-label") ?? "";
    expect(aria).toMatch(/[A-Z][a-z]{2} \d{1,2} \d{4}: Pain 3 of 10/);

    cleanup();

    // Somchai has 79% >= 70% consistency -> upward trend icon
    renderDailyHistory(repo, {
      activePatientId: "pat_somchai_01",
      language: "en",
    });
    await waitFor(() => {
      expect(screen.getByTestId("adherence-trend-up")).toBeInTheDocument();
    });
  });
});
