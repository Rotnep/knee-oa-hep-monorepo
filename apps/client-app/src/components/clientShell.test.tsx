import * as React from "react";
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
  useDataRepository,
} from "@knee-oa/shared-storage";
import {
  FONT_SCALE_STORAGE_KEY,
  LANG_STORAGE_KEY,
} from "@knee-oa/ui-tokens";
import { App } from "../App";
import {
  CLIENT_APP_MODULES,
  getBottomNavModules,
} from "../registry/moduleRegistry";
import { HomeModule } from "../modules/home";
import { BottomNav } from "./BottomNav";
import { SeniorTopBar } from "./SeniorTopBar";

afterEach(() => {
  cleanup();
  if (typeof window !== "undefined") {
    window.history.replaceState(null, "", "/");
    window.localStorage.removeItem(LANG_STORAGE_KEY);
    window.localStorage.removeItem(FONT_SCALE_STORAGE_KEY);
  }
  if (typeof document !== "undefined") {
    document.documentElement.style.fontSize = "";
    document.body.style.fontSize = "";
    document.documentElement.lang = "th";
  }
});

describe("moduleRegistry & BottomNav", () => {
  it("registers all 4 client modules and renders only the 3 inBottomNav tabs with >= 60px touch targets", () => {
    expect(CLIENT_APP_MODULES.map((m) => m.id)).toEqual([
      "home",
      "daily-checkin",
      "hep-plan",
      "daily-history",
    ]);

    const bottomTabs = getBottomNavModules();
    expect(bottomTabs.map((m) => m.id)).toEqual([
      "home",
      "hep-plan",
      "daily-history",
    ]);

    const onNavigate = vi.fn();
    render(
      <BottomNav
        activeModuleId="home"
        language="th"
        onNavigate={onNavigate}
      />
    );

    const homeTab = document.getElementById("nav-tab-home")!;
    const hepTab = document.getElementById("nav-tab-hep-plan")!;
    const historyTab = document.getElementById("nav-tab-daily-history")!;

    expect(homeTab.textContent).toContain("หน้าหลัก");
    expect(hepTab.textContent).toContain("ท่าออกกำลังกาย");
    expect(historyTab.textContent).toContain("ประวัติรายวัน");
    expect(document.getElementById("nav-tab-daily-checkin")).toBeNull();

    for (const tab of [homeTab, hepTab, historyTab]) {
      expect(tab.className).toContain("min-h-[60px]");
    }

    fireEvent.click(hepTab);
    expect(onNavigate).toHaveBeenCalledWith("hep-plan");

    fireEvent.click(historyTab);
    expect(onNavigate).toHaveBeenCalledWith("daily-history");
  });
});

describe("SeniorTopBar geriatric controls", () => {
  it("renders >= 56px touch targets, toggles font scale & language, and switches patients", async () => {
    const repo = createLocalDataRepository({
      storageKey: `test_client_topbar_${Date.now()}`,
      channelName: `test_client_topbar_ch_${Date.now()}`,
      enableDevBridge: false,
    });
    const overviews = await repo.listPatientOverviews();

    const onToggleFontScale = vi.fn();
    const onToggleLanguage = vi.fn();
    const onSelectPatient = vi.fn();
    const onGoHome = vi.fn();

    render(
      <SeniorTopBar
        language="th"
        fontScale="normal"
        activePatientId="pat_somchai_01"
        overviews={overviews}
        isLoadingOverviews={false}
        onToggleFontScale={onToggleFontScale}
        onToggleLanguage={onToggleLanguage}
        onSelectPatient={onSelectPatient}
        onGoHome={onGoHome}
      />
    );

    const fontBtn = document.getElementById("btn-font-scale")!;
    const langBtn = document.getElementById("btn-client-lang")!;
    const selectEl = document.getElementById(
      "client-patient-select"
    ) as HTMLSelectElement;

    expect(fontBtn).toBeTruthy();
    expect(fontBtn.className).toContain("min-h-[56px]");
    expect(fontBtn.textContent).toContain("ปกติ (18px)");

    expect(langBtn).toBeTruthy();
    expect(langBtn.className).toContain("min-h-[56px]");
    expect(langBtn.textContent).toContain("ไทย / EN");

    expect(selectEl).toBeTruthy();
    expect(selectEl.className).toContain("min-h-[56px]");
    expect(selectEl.value).toBe("pat_somchai_01");

    fireEvent.click(fontBtn);
    expect(onToggleFontScale).toHaveBeenCalledTimes(1);

    fireEvent.click(langBtn);
    expect(onToggleLanguage).toHaveBeenCalledTimes(1);

    fireEvent.change(selectEl, { target: { value: "pat_pranee_02" } });
    expect(onSelectPatient).toHaveBeenCalledWith("pat_pranee_02");

    repo.dispose();
  });

  it("displays xlarge Thai & English labels when fontScale is xlarge", async () => {
    const repo = createLocalDataRepository({
      storageKey: `test_client_topbar_xl_${Date.now()}`,
      channelName: `test_client_topbar_xl_ch_${Date.now()}`,
      enableDevBridge: false,
    });
    const overviews = await repo.listPatientOverviews();

    const { rerender } = render(
      <SeniorTopBar
        language="th"
        fontScale="xlarge"
        activePatientId="pat_somchai_01"
        overviews={overviews}
        isLoadingOverviews={false}
        onToggleFontScale={vi.fn()}
        onToggleLanguage={vi.fn()}
        onSelectPatient={vi.fn()}
        onGoHome={vi.fn()}
      />
    );

    expect(document.getElementById("btn-font-scale")?.textContent).toContain(
      "ใหญ่พิเศษ A+ (22px)"
    );

    rerender(
      <SeniorTopBar
        language="en"
        fontScale="xlarge"
        activePatientId="pat_somchai_01"
        overviews={overviews}
        isLoadingOverviews={false}
        onToggleFontScale={vi.fn()}
        onToggleLanguage={vi.fn()}
        onSelectPatient={vi.fn()}
        onGoHome={vi.fn()}
      />
    );

    expect(document.getElementById("btn-font-scale")?.textContent).toContain(
      "Large A+"
    );

    repo.dispose();
  });
});

describe("HomeModule daily flow & live revision sync", () => {
  it("shows start check-in CTA when today has not been logged yet", async () => {
    const repo = createLocalDataRepository({
      storageKey: `test_home_pending_${Date.now()}`,
      channelName: `test_home_pending_ch_${Date.now()}`,
      enableDevBridge: false,
    });

    const created = await repo.createPatient({
      full_name_th: "คุณมานี สุขใจ",
      full_name_en: "Manee Sukjai",
      age: 70,
    });
    await repo.savePTBaseline({
      patient_id: created.patient_id,
      max_allowed_tier: 2,
    });

    const onNavigate = vi.fn();

    render(
      <DataRepositoryProvider repository={repo}>
        <HomeModule
          activePatientId={created.patient_id}
          language="th"
          fontScale="normal"
          onNavigate={onNavigate}
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(document.getElementById("btn-start-checkin")).toBeTruthy();
    });

    expect(screen.getByTestId("home-greeting").textContent).toContain(
      "สวัสดีค่ะ/ครับ คุณมานี สุขใจ"
    );
    expect(screen.getByTestId("home-today-date").textContent).toContain("พ.ศ.");
    expect(screen.getByTestId("home-pain-summary").textContent).toContain(
      "ยังไม่ได้บันทึกวันนี้"
    );

    const startBtn = document.getElementById("btn-start-checkin")!;
    expect(startBtn.className).toContain("min-h-[64px]");
    expect(startBtn.textContent).toContain("บันทึกอาการวันนี้");

    fireEvent.click(startBtn);
    expect(onNavigate).toHaveBeenCalledWith("daily-checkin");

    repo.dispose();
  });

  it("shows CLEARED summary, updates live on exercise toggle, and supports edit CTA", async () => {
    const repo = createLocalDataRepository({
      storageKey: `test_home_cleared_${Date.now()}`,
      channelName: `test_home_cleared_ch_${Date.now()}`,
      enableDevBridge: false,
    });
    const onNavigate = vi.fn();

    function ToggleExerciseHarness(): React.ReactElement {
      const { toggleExerciseCompletion } = useDataRepository();
      return (
        <div>
          <button
            type="button"
            data-testid="btn-sim-complete"
            onClick={() => {
              void toggleExerciseCompletion(
                "pat_somchai_01",
                getLocalDateString(),
                "ex_knee_slr",
                true
              );
            }}
          >
            Complete 1
          </button>
          <HomeModule
            activePatientId="pat_somchai_01"
            language="th"
            fontScale="normal"
            onNavigate={onNavigate}
          />
        </div>
      );
    }

    render(
      <DataRepositoryProvider repository={repo}>
        <ToggleExerciseHarness />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(document.getElementById("btn-view-today-hep")).toBeTruthy();
    });

    expect(
      screen.getByTestId("home-primary-card").getAttribute("data-status")
    ).toBe("CLEARED");
    expect(screen.getByTestId("home-pain-summary").textContent).toContain(
      "ระดับความปวดวันนี้"
    );
    expect(screen.getByTestId("home-pain-summary").textContent).toContain(
      "3 / 10"
    );
    expect(screen.getByTestId("home-exercise-summary").textContent).toContain(
      "ทำแล้ว 0 จาก 2 ท่า"
    );

    fireEvent.click(screen.getByTestId("btn-sim-complete"));

    await waitFor(() => {
      expect(screen.getByTestId("home-exercise-summary").textContent).toContain(
        "ทำแล้ว 1 จาก 2 ท่า"
      );
    });

    fireEvent.click(document.getElementById("btn-view-today-hep")!);
    expect(onNavigate).toHaveBeenCalledWith("hep-plan");

    fireEvent.click(document.getElementById("btn-edit-today-checkin")!);
    expect(onNavigate).toHaveBeenCalledWith("daily-checkin");

    repo.dispose();
  });

  it("renders LOCK_HEP and REFER_PT_REASSESS alert cards clearly", async () => {
    const repo = createLocalDataRepository({
      storageKey: `test_home_alerts_${Date.now()}`,
      channelName: `test_home_alerts_ch_${Date.now()}`,
      enableDevBridge: false,
    });
    const onNavigate = vi.fn();

    const { rerender } = render(
      <DataRepositoryProvider repository={repo}>
        <HomeModule
          activePatientId="pat_pranee_02"
          language="th"
          fontScale="normal"
          onNavigate={onNavigate}
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("home-primary-card").getAttribute("data-status")
      ).toBe("LOCK_HEP");
    });
    expect(screen.getByTestId("home-primary-card").textContent).toContain(
      "งดออกกำลังกายชั่วคราว"
    );

    rerender(
      <DataRepositoryProvider repository={repo}>
        <HomeModule
          activePatientId="pat_wichai_03"
          language="th"
          fontScale="normal"
          onNavigate={onNavigate}
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("home-primary-card").getAttribute("data-status")
      ).toBe("REFER_PT_REASSESS");
    });
    expect(screen.getByTestId("home-status-summary").textContent).toContain(
      "รอปรึกษานักกายภาพบำบัดก่อนฝึก"
    );

    repo.dispose();
  });
});

describe("Full Client App shell integration", () => {
  it("sets root & body font sizes (18px/22px), honors ?patient=, switches languages, and navigates modules", async () => {
    window.history.replaceState(null, "", "/?patient=pat_pranee_02");

    const repo = createLocalDataRepository({
      storageKey: `test_client_full_app_${Date.now()}`,
      channelName: `test_client_full_app_ch_${Date.now()}`,
      enableDevBridge: false,
    });

    render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    // Font size defaults to 18px on both html & body
    expect(document.documentElement.style.fontSize).toBe("18px");
    expect(document.body.style.fontSize).toBe("18px");
    expect(window.getComputedStyle(document.body).fontSize).toBe("18px");

    await waitFor(() => {
      expect(
        (document.getElementById("client-patient-select") as HTMLSelectElement)
          .value
      ).toBe("pat_pranee_02");
      expect(
        screen.getByTestId("home-primary-card").getAttribute("data-status")
      ).toBe("LOCK_HEP");
    });

    // Toggle font scale -> 22px on both html & body
    fireEvent.click(document.getElementById("btn-font-scale")!);
    expect(document.documentElement.style.fontSize).toBe("22px");
    expect(document.body.style.fontSize).toBe("22px");
    expect(window.getComputedStyle(document.body).fontSize).toBe("22px");

    // Toggle language to English
    fireEvent.click(document.getElementById("btn-client-lang")!);
    await waitFor(() => {
      expect(document.documentElement.lang).toBe("en");
      expect(screen.getByTestId("home-greeting").textContent).toContain(
        "Hello, Pranee Rakkhao"
      );
    });

    // Switch patient to Somchai via dropdown
    fireEvent.change(document.getElementById("client-patient-select")!, {
      target: { value: "pat_somchai_01" },
    });
    await waitFor(() => {
      expect(
        screen.getByTestId("home-primary-card").getAttribute("data-status")
      ).toBe("CLEARED");
    });

    // Navigate to HEP Plan, Daily History, and Edit Check-In
    fireEvent.click(document.getElementById("nav-tab-hep-plan")!);
    await waitFor(() => {
      expect(screen.getByTestId("exercise-card-ex_knee_slr")).toBeTruthy();
    });

    fireEvent.click(document.getElementById("nav-tab-daily-history")!);
    await waitFor(() => {
      expect(document.getElementById("nav-tab-daily-history")?.getAttribute("aria-current")).toBe("page");
    });

    fireEvent.click(document.getElementById("nav-tab-home")!);
    await waitFor(() => {
      expect(document.getElementById("btn-edit-today-checkin")).toBeTruthy();
    });

    fireEvent.click(document.getElementById("btn-edit-today-checkin")!);
    await waitFor(() => {
      expect(document.getElementById("btn-wizard-next")).toBeTruthy();
    });

    repo.dispose();
  });

  it("auto-selects patient and shows notice when #sync= payload is imported", async () => {
    const sourceRepo = createLocalDataRepository({
      storageKey: `test_client_sync_src_${Date.now()}`,
      channelName: `test_client_sync_src_ch_${Date.now()}`,
      enableDevBridge: false,
    });
    const newPatient = await sourceRepo.createPatient({
      full_name_th: "คุณสายใจ ยิ้มแย้ม",
      full_name_en: "Saijai Yimyam",
      age: 74,
    });
    await sourceRepo.savePTBaseline({
      patient_id: newPatient.patient_id,
      max_allowed_tier: 2,
    });
    const token = await sourceRepo.exportPatientSyncPayload(
      newPatient.patient_id
    );
    sourceRepo.dispose();

    window.history.replaceState(null, "", `/#sync=${token}`);

    const targetRepo = createLocalDataRepository({
      storageKey: `test_client_sync_tgt_${Date.now()}`,
      channelName: `test_client_sync_tgt_ch_${Date.now()}`,
      enableDevBridge: false,
    });

    render(
      <DataRepositoryProvider repository={targetRepo}>
        <App />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(
        (document.getElementById("client-patient-select") as HTMLSelectElement)
          .value
      ).toBe(newPatient.patient_id);
      expect(screen.getByRole("status").textContent).toContain("คุณสายใจ ยิ้มแย้ม");
    });

    targetRepo.dispose();
  });

  it("auto-opens Daily Check-In before exercise for a new patient without today's log and blocks hep-plan until logged", async () => {
    const repo = createLocalDataRepository({
      storageKey: `test_client_new_pat_${Date.now()}`,
      channelName: `test_client_new_pat_ch_${Date.now()}`,
      enableDevBridge: false,
    });
    const newPatient = await repo.createPatient({
      full_name_th: "คุณสมหญิง ใหม่เอี่ยม",
      full_name_en: "Somying Newuser",
      age: 68,
    });

    window.history.replaceState(
      null,
      "",
      `/?patient=${encodeURIComponent(newPatient.patient_id)}`
    );

    render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    // Automatically opens Daily Check-In wizard with reassuring banner
    await waitFor(() => {
      expect(screen.getByTestId("checkin-required-banner")).toBeTruthy();
      expect(screen.getByTestId("wizard-step-1")).toBeTruthy();
    });

    // User can still tap Home, then tapping HEP Plan routes straight back to Daily Check-In
    fireEvent.click(document.getElementById("nav-tab-home")!);
    await waitFor(() => {
      expect(screen.getByTestId("home-greeting")).toBeTruthy();
    });

    fireEvent.click(document.getElementById("nav-tab-hep-plan")!);
    await waitFor(() => {
      expect(screen.getByTestId("checkin-required-banner")).toBeTruthy();
      expect(screen.getByTestId("wizard-step-1")).toBeTruthy();
    });

    repo.dispose();
  });

  it("supports Light / Dark / System Theme Switcher in SeniorTopBar with .dark class and localStorage persistence", async () => {
    window.localStorage.removeItem("knee_oa_hep_theme_v1");
    document.documentElement.classList.remove("dark");

    const repo = createLocalDataRepository({
      storageKey: `test_client_theme_${Date.now()}`,
      channelName: `test_client_theme_ch_${Date.now()}`,
      enableDevBridge: false,
    });

    render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("client-theme-switcher")).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId("btn-client-theme-dark"));
    await waitFor(() => {
      expect(document.documentElement.classList.contains("dark")).toBe(true);
      expect(window.localStorage.getItem("knee_oa_hep_theme_v1")).toBe("dark");
      expect(
        screen.getByTestId("btn-client-theme-dark").getAttribute("aria-pressed")
      ).toBe("true");
    });

    fireEvent.click(screen.getByTestId("btn-client-theme-light"));
    await waitFor(() => {
      expect(document.documentElement.classList.contains("dark")).toBe(false);
      expect(window.localStorage.getItem("knee_oa_hep_theme_v1")).toBe("light");
    });

    fireEvent.click(screen.getByTestId("btn-client-theme-system"));
    await waitFor(() => {
      expect(window.localStorage.getItem("knee_oa_hep_theme_v1")).toBe(
        "system"
      );
      expect(
        screen
          .getByTestId("btn-client-theme-system")
          .getAttribute("aria-pressed")
      ).toBe("true");
    });

    document.documentElement.classList.remove("dark");
    window.localStorage.removeItem("knee_oa_hep_theme_v1");
    repo.dispose();
  });

  it("persists language & fontScale in localStorage, syncs document.title, rewrites invalid ?patient= URLs, renders 404 for unknown routes, and shows desktop nav with lg:hidden BottomNav", async () => {
    window.localStorage.setItem(LANG_STORAGE_KEY, "en");
    window.localStorage.setItem(FONT_SCALE_STORAGE_KEY, "xlarge");
    window.history.replaceState(null, "", "/?patient=does_not_exist_999");

    const repo = createLocalDataRepository({
      storageKey: `test_client_prefs_${Date.now()}`,
      channelName: `test_client_prefs_ch_${Date.now()}`,
      enableDevBridge: false,
    });

    const { container } = render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(document.documentElement.lang).toBe("en");
      expect(document.title).toBe("Knee OA Home Exercise Program");
      expect(document.documentElement.style.fontSize).toBe("22px");
      expect(window.location.search).toContain("patient=pat_somchai_01");
      expect(screen.getByTestId("invalid-patient-notice")).toBeTruthy();
    });

    expect(
      document.getElementById("client-patient-select")?.getAttribute("aria-label")
    ).toBe("Select patient");
    expect(container.querySelector("nav.lg\\:hidden")).toBeTruthy();
    expect(document.getElementById("desktop-nav-tab-home")).toBeTruthy();

    cleanup();

    window.history.replaceState(null, "", "/non-existent-client-subroute");
    render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    expect(await screen.findByTestId("client-404-view")).toBeTruthy();
    fireEvent.click(document.getElementById("btn-client-404-home")!);
    await waitFor(() => {
      expect(window.location.pathname).toBe("/");
      expect(screen.queryByTestId("client-404-view")).toBeNull();
    });

    repo.dispose();
  });
});
