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
  useDataRepository,
} from "@knee-oa/shared-storage";
import { LANG_STORAGE_KEY } from "@knee-oa/ui-tokens";
import { DashboardModule } from "../modules/dashboard";
import type { AppModuleConfig } from "../types";
import { NewPatientModal } from "./NewPatientModal";
import { PatientContextHeader } from "./PatientContextHeader";
import { buildPathForRoute, parseLocationToRoute } from "./routing";
import { Sidebar } from "./Sidebar";

afterEach(() => {
  cleanup();
  if (typeof window !== "undefined") {
    window.history.replaceState(null, "", "/");
    window.localStorage.removeItem(LANG_STORAGE_KEY);
  }
  if (typeof document !== "undefined") {
    document.documentElement.lang = "th";
  }
});

describe("PT App URL routing helpers", () => {
  it("parses dashboard, patient sub-routes, and ?patient= fallback cleanly", () => {
    expect(parseLocationToRoute("/", "")).toEqual({
      moduleId: "dashboard",
      patientIdFromUrl: null,
    });
    expect(parseLocationToRoute("/dashboard", "?patient=pat_pranee_02")).toEqual({
      moduleId: "dashboard",
      patientIdFromUrl: "pat_pranee_02",
    });
    expect(
      parseLocationToRoute("/patients/pat_somchai_01/assessment", "")
    ).toEqual({
      moduleId: "assessment",
      patientIdFromUrl: "pat_somchai_01",
    });
    expect(parseLocationToRoute("/patients/pat_somchai_01", "")).toEqual({
      moduleId: "patient-summary",
      patientIdFromUrl: "pat_somchai_01",
    });
    expect(
      parseLocationToRoute("/patients/pat_pranee_02/monitor", "")
    ).toEqual({
      moduleId: "patient-summary",
      patientIdFromUrl: "pat_pranee_02",
    });
    expect(parseLocationToRoute("/patients/pat_wichai_03/audit", "")).toEqual({
      moduleId: "patient-summary",
      patientIdFromUrl: "pat_wichai_03",
    });
  });

  it("builds canonical URL paths for every module", () => {
    expect(buildPathForRoute("dashboard", "pat_somchai_01")).toBe("/dashboard");
    expect(buildPathForRoute("patient-summary", "pat_somchai_01")).toBe(
      "/patients/pat_somchai_01"
    );
    expect(buildPathForRoute("assessment", "pat_somchai_01")).toBe(
      "/patients/pat_somchai_01/assessment"
    );
    expect(buildPathForRoute("patient-monitor", "pat_somchai_01")).toBe(
      "/patients/pat_somchai_01"
    );
    expect(buildPathForRoute("decision-audit", "pat_somchai_01")).toBe(
      "/patients/pat_somchai_01"
    );
  });
});

describe("DashboardModule live triage queue", () => {
  function LiveMutationHarness(): React.ReactElement {
    const { submitDailyCheckIn } = useDataRepository();
    const [activeId, setActiveId] = React.useState("pat_somchai_01");

    return (
      <div>
        <button
          type="button"
          data-testid="simulate-client-flare"
          onClick={() => {
            void submitDailyCheckIn({
              patient_id: "pat_somchai_01",
              pain_zones: ["anterior", "medial"],
              nprs: 8,
              symptom_qualities: ["sharp"],
              red_flag_fever: false,
              red_flag_severe_night_pain: false,
              acute_swelling_warmth: true,
            });
          }}
        >
          Trigger Client Flare
        </button>
        <DashboardModule
          activePatientId={activeId}
          onSelectPatient={setActiveId}
          onNavigate={vi.fn()}
          language="en"
        />
      </div>
    );
  }

  it("renders KPI cards, filters by status & search, and refreshes live on revision", async () => {
    const repo = createLocalDataRepository({
      storageKey: `test_pt_dash_${Date.now()}_1`,
      channelName: `test_pt_dash_ch_${Date.now()}_1`,
      enableDevBridge: false,
    });

    render(
      <DataRepositoryProvider repository={repo}>
        <LiveMutationHarness />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("pt-triage-row-pat_somchai_01")).toBeTruthy();
    });

    expect(screen.getByTestId("pt-kpi-total").textContent).toContain("3");
    expect(screen.getByTestId("pt-kpi-lock").textContent).toContain("1");
    expect(screen.getByTestId("pt-kpi-refer").textContent).toContain("1");
    expect(screen.getByTestId("pt-kpi-pending").textContent).toContain("0");
    expect(screen.getByTestId("pt-kpi-cleared").textContent).toContain("1");
    expect(screen.getByTestId("pt-filter-PENDING_CHECKIN")).toBeTruthy();
    expect(
      screen.getByTestId("pt-triage-row-pat_pranee_02").textContent
    ).toContain("Acute Swelling");

    // Filter by LOCK_HEP
    fireEvent.click(screen.getByTestId("pt-filter-LOCK_HEP"));
    expect(screen.queryByTestId("pt-triage-row-pat_somchai_01")).toBeNull();
    expect(screen.getByTestId("pt-triage-row-pat_pranee_02")).toBeTruthy();

    // Reset filter and search by patient name
    fireEvent.click(screen.getByTestId("pt-filter-ALL"));
    fireEvent.change(screen.getByTestId("pt-dashboard-search"), {
      target: { value: "Wichai" },
    });
    expect(screen.queryByTestId("pt-triage-row-pat_somchai_01")).toBeNull();
    expect(screen.getByTestId("pt-triage-row-pat_wichai_03")).toBeTruthy();

    // Clear search and simulate live Client App check-in mutation
    fireEvent.change(screen.getByTestId("pt-dashboard-search"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByTestId("simulate-client-flare"));

    await waitFor(() => {
      expect(screen.getByTestId("pt-kpi-lock").textContent).toContain("2");
      expect(screen.getByTestId("pt-kpi-cleared").textContent).toContain("0");
    });

    repo.dispose();
  });

  it("opens unified patient summary on card click and navigates to assessment from Record Exam", async () => {
    const repo = createLocalDataRepository({
      storageKey: `test_pt_dash_${Date.now()}_2`,
      channelName: `test_pt_dash_ch_${Date.now()}_2`,
      enableDevBridge: false,
    });
    const onSelectPatient = vi.fn();
    const onNavigate = vi.fn();

    render(
      <DataRepositoryProvider repository={repo}>
        <DashboardModule
          activePatientId="pat_somchai_01"
          onSelectPatient={onSelectPatient}
          onNavigate={onNavigate}
          language="en"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("pt-triage-row-pat_pranee_02")).toBeTruthy();
    });

    // Clicking anywhere on the patient card opens unified summary immediately
    fireEvent.click(screen.getByTestId("pt-triage-row-pat_pranee_02"));
    expect(onSelectPatient).toHaveBeenCalledWith("pat_pranee_02", {
      stayOnCurrentModule: true,
    });
    expect(onNavigate).toHaveBeenCalledWith("patient-summary", "pat_pranee_02");

    // Primary View Summary button opens patient-summary
    fireEvent.click(screen.getByTestId("btn-summary-pat_wichai_03"));
    expect(onNavigate).toHaveBeenCalledWith("patient-summary", "pat_wichai_03");

    // Record Exam button opens assessment
    fireEvent.click(screen.getByTestId("btn-assess-pat_somchai_01"));
    expect(onNavigate).toHaveBeenCalledWith("assessment", "pat_somchai_01");

    repo.dispose();
  });
});

describe("Sidebar, PatientContextHeader, and NewPatientModal", () => {
  it("renders modules dynamically, displays condition plugin name, and creates a new patient with conservative baseline", async () => {
    const repo = createLocalDataRepository({
      storageKey: `test_pt_shell_${Date.now()}`,
      channelName: `test_pt_shell_ch_${Date.now()}`,
      enableDevBridge: false,
    });
    const overviews = await repo.listPatientOverviews();
    const somchai = overviews.find(
      (o) => o.patient.patient_id === "pat_somchai_01"
    )!;

    const DummyComp = () => <div />;
    const mockModules: AppModuleConfig[] = [
      {
        id: "dashboard",
        label_en: "Patient Triage",
        label_th: "ภาพรวมผู้ป่วย",
        description_en: "Triage",
        description_th: "ภาพรวม",
        requiresPatient: false,
        iconName: "LayoutDashboard",
        component: DummyComp,
      },
      {
        id: "assessment",
        label_en: "Clinical Assessment",
        label_th: "ประเมินร่างกาย",
        description_en: "Assess",
        description_th: "ประเมิน",
        requiresPatient: true,
        iconName: "ClipboardCheck",
        component: DummyComp,
      },
    ];

    const onCreated = vi.fn();
    const onOpenNewPatient = vi.fn();
    const onToggleLanguage = vi.fn();

    render(
      <DataRepositoryProvider repository={repo}>
        <Sidebar
          modules={mockModules}
          activeModuleId="dashboard"
          activePatientId="pat_somchai_01"
          overviews={overviews}
          language="en"
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          onToggleLanguage={onToggleLanguage}
          mobileOpen={false}
          onCloseMobile={vi.fn()}
        />
        <PatientContextHeader
          activeOverview={somchai}
          activeModule={mockModules[0]}
          language="en"
          onOpenNewPatient={onOpenNewPatient}
          onOpenMobileMenu={vi.fn()}
          onNavigate={vi.fn()}
        />
        <NewPatientModal
          open
          language="en"
          onClose={vi.fn()}
          onCreated={onCreated}
        />
      </DataRepositoryProvider>
    );

    expect(screen.getByTestId("pt-nav-dashboard")).toBeTruthy();
    expect(screen.getByTestId("pt-nav-assessment")).toBeTruthy();
    expect(screen.getByTestId("pt-lang-toggle")).toBeTruthy();
    expect(
      screen.getByTestId("pt-client-app-link").getAttribute("href")
    ).toBe("http://localhost:5173/?patient=pat_somchai_01");

    expect(screen.getByTestId("pt-header-patient-name").textContent).toContain(
      "Somchai Jaidee"
    );
    expect(screen.getByTestId("pt-header-condition").textContent).toContain(
      "Knee Osteoarthritis (Knee OA)"
    );

    fireEvent.click(screen.getByTestId("pt-lang-toggle"));
    expect(onToggleLanguage).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId("pt-new-patient-btn"));
    expect(onOpenNewPatient).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText(/Full Name \(Thai\)/i), {
      target: { value: "คุณสมศรี ใจสงบ" },
    });
    fireEvent.change(screen.getByLabelText(/Full Name \(English\)/i), {
      target: { value: "Somsri Jaisangob" },
    });
    fireEvent.click(screen.getByTestId("pt-modal-create-submit"));

    await waitFor(() => {
      expect(onCreated).toHaveBeenCalledTimes(1);
    });

    const createdId = onCreated.mock.calls[0][0] as string;
    const savedBaseline = await repo.getPTBaseline(createdId);
    expect(savedBaseline).not.toBeNull();
    expect(savedBaseline?.max_allowed_tier).toBe(1);
    expect(savedBaseline?.affected_side).toBe("right");

    repo.dispose();
  });
});

import { App } from "../App";

describe("Full App shell integration", () => {
  it("supports ?patient= fallback, History pushState/popstate across all 5 modules, TH/EN toggle, and New Patient onboarding", async () => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/dashboard?patient=pat_pranee_02");

    const repo = createLocalDataRepository({
      storageKey: `test_pt_full_app_${Date.now()}`,
      channelName: `test_pt_full_app_ch_${Date.now()}`,
      enableDevBridge: false,
    });

    render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    // Wait for Pranee selected via ?patient= fallback (app opens in Thai by default)
    await waitFor(() => {
      expect(screen.getByTestId("pt-header-patient-name").textContent).toContain(
        "คุณปราณี รักษ์เข่า"
      );
      expect(document.documentElement.lang).toBe("th");
    });

    // Navigate via dynamic sidebar slots across unified patient-summary and assessment
    fireEvent.click(screen.getByTestId("pt-nav-assessment"));
    await waitFor(() => {
      expect(window.location.pathname).toBe(
        "/patients/pat_pranee_02/assessment"
      );
      expect(document.getElementById("btn-save-baseline")).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId("pt-nav-patient-summary"));
    await waitFor(() => {
      expect(window.location.pathname).toBe("/patients/pat_pranee_02");
      expect(screen.getByTestId("patient-summary-module")).toBeTruthy();
    });

    // Verify Sync & Handoff menu was removed from PT App
    expect(screen.queryByTestId("pt-nav-sync-handoff")).toBeNull();

    // Switch patient via sidebar combobox while on patient-summary module
    fireEvent.change(screen.getByTestId("pt-patient-selector"), {
      target: { value: "pat_wichai_03" },
    });
    await waitFor(() => {
      expect(window.location.pathname).toBe("/patients/pat_wichai_03");
      expect(screen.getByTestId("pt-header-patient-name").textContent).toContain(
        "คุณวิชัย มั่นคง"
      );
    });

    // Simulate browser popstate back to dashboard
    window.history.replaceState(null, "", "/dashboard");
    fireEvent(window, new PopStateEvent("popstate"));
    await waitFor(() => {
      expect(screen.getByTestId("pt-dashboard-search")).toBeTruthy();
    });

    // Toggle language from Thai to English, then back to Thai
    fireEvent.click(screen.getByTestId("pt-lang-toggle"));
    await waitFor(() => {
      expect(screen.getByTestId("pt-header-patient-name").textContent).toContain(
        "Wichai Mankong"
      );
      expect(document.documentElement.lang).toBe("en");
    });
    fireEvent.click(screen.getByTestId("pt-lang-toggle"));
    await waitFor(() => {
      expect(document.documentElement.lang).toBe("th");
    });

    // Create new patient and confirm navigation straight to their Assessment screen
    fireEvent.click(screen.getByTestId("pt-new-patient-btn"));
    fireEvent.change(document.getElementById("new-patient-name-th")!, {
      target: { value: "คุณมาลี ใจงาม" },
    });
    fireEvent.change(document.getElementById("new-patient-name-en")!, {
      target: { value: "Malee Jaingam" },
    });
    fireEvent.click(screen.getByTestId("pt-modal-create-submit"));

    await waitFor(() => {
      expect(window.location.pathname).toMatch(/^\/patients\/pat_.*\/assessment$/);
      expect(screen.getByTestId("pt-header-patient-name").textContent).toContain(
        "คุณมาลี ใจงาม"
      );
      expect(document.getElementById("btn-save-baseline")).toBeTruthy();
    });

    repo.dispose();
  });

  it("allows PT to delete a patient under care with confirmation modal", async () => {
    const repo = createLocalDataRepository({
      storageKey: `test_pt_delete_${Date.now()}`,
      channelName: `test_pt_delete_ch_${Date.now()}`,
      enableDevBridge: false,
    });

    window.history.replaceState(null, "", "/dashboard");

    render(
      <DataRepositoryProvider repository={repo}>
        <DashboardModule
          activePatientId="pat_wichai_03"
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="th"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("btn-delete-pat_wichai_03")).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId("btn-delete-pat_wichai_03"));
    await waitFor(() => {
      expect(screen.getByTestId("pt-delete-patient-modal")).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId("btn-confirm-delete-patient"));
    await waitFor(() => {
      expect(screen.queryByTestId("pt-delete-patient-modal")).toBeNull();
      expect(screen.queryByTestId("btn-delete-pat_wichai_03")).toBeNull();
    });

    const remaining = await repo.listPatients();
    expect(remaining.some((p) => p.patient_id === "pat_wichai_03")).toBe(false);
    repo.dispose();
  });

  it("supports typing Thai/English names and browsing via dropdown in both header and dashboard Searchable Comboboxes", async () => {
    const repo = createLocalDataRepository({
      storageKey: `test_pt_combobox_${Date.now()}`,
      channelName: `test_pt_combobox_ch_${Date.now()}`,
      enableDevBridge: false,
    });

    window.history.replaceState(null, "", "/dashboard");

    render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    // Wait for dashboard & initial patient Somchai
    await waitFor(() => {
      expect(screen.getByTestId("pt-header-patient-search")).toBeTruthy();
      expect(screen.getByTestId("pt-dashboard-search")).toBeTruthy();
    });

    // 1. Type Thai name into Top Header Combobox & select filtered option
    const headerInput = screen.getByTestId("pt-header-patient-search");
    fireEvent.focus(headerInput);
    fireEvent.change(headerInput, { target: { value: "ปราณี" } });
    await waitFor(() => {
      expect(screen.getByTestId("pt-header-patient-listbox")).toBeTruthy();
      expect(screen.getByTestId("pt-header-option-pat_pranee_02")).toBeTruthy();
    });
    expect(screen.queryByTestId("pt-header-option-pat_somchai_01")).toBeNull();
    fireEvent.click(screen.getByTestId("pt-header-option-pat_pranee_02"));

    await waitFor(() => {
      expect(screen.getByTestId("pt-header-patient-name").textContent).toContain(
        "คุณปราณี รักษ์เข่า"
      );
      expect(window.location.pathname).toBe("/patients/pat_pranee_02");
      expect(screen.getByTestId("patient-summary-module")).toBeTruthy();
    });

    // 2. Open Top Header Combobox via Dropdown toggle button and select Somchai
    fireEvent.click(screen.getByTestId("pt-header-patient-dropdown-btn"));
    await waitFor(() => {
      expect(screen.getByTestId("pt-header-option-pat_somchai_01")).toBeTruthy();
    });
    fireEvent.click(screen.getByTestId("pt-header-option-pat_somchai_01"));
    await waitFor(() => {
      expect(screen.getByTestId("pt-header-patient-name").textContent).toContain(
        "คุณสมชาย ใจดี"
      );
      expect(window.location.pathname).toBe("/patients/pat_somchai_01");
    });

    // Return to Dashboard to test roster search and Edit button
    fireEvent.click(screen.getByTestId("pt-nav-dashboard"));
    await waitFor(() => {
      expect(screen.getByTestId("pt-dashboard-search")).toBeTruthy();
    });

    // 3. Dashboard has direct roster search input (without duplicate patient-switcher dropdown) & Edit row button
    expect(screen.queryByTestId("pt-dashboard-patient-dropdown-btn")).toBeNull();
    fireEvent.click(screen.getByTestId("btn-edit-pat_somchai_01"));
    await waitFor(() => {
      expect(screen.getByTestId("pt-patient-modal")).toBeTruthy();
    });
    fireEvent.click(screen.getByRole("button", { name: /^(ปิด|Close)$/i }));
    await waitFor(() => {
      expect(screen.queryByTestId("pt-patient-modal")).toBeNull();
    });

    // 4. Dashboard direct input typing English or Thai name filters roster cards
    fireEvent.change(screen.getByTestId("pt-dashboard-search"), {
      target: { value: "Somchai" },
    });
    expect(screen.getByTestId("pt-triage-row-pat_somchai_01")).toBeTruthy();
    expect(screen.queryByTestId("pt-triage-row-pat_pranee_02")).toBeNull();

    repo.dispose();
  });

  it("navigates to /exercises Exercise Library, filters Isolated vs Compound, toggles mobile filters, and pins exercise for active patient", async () => {
    expect(parseLocationToRoute("/exercises", "").moduleId).toBe(
      "exercise-library"
    );
    expect(buildPathForRoute("exercise-library")).toBe("/exercises");

    window.history.replaceState(null, "", "/exercises?patient=pat_somchai_01");
    const repo = createLocalDataRepository({
      storageKey: `test_exercises_${Date.now()}_${Math.random()}`,
      enableDevBridge: false,
    });

    const { container } = render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("exercise-library-module")).toBeTruthy();
      expect(screen.getByTestId("btn-toggle-library-filters")).toBeTruthy();
    });

    fireEvent.click(screen.getByTestId("btn-toggle-library-filters"));
    expect(
      screen
        .getByTestId("btn-toggle-library-filters")
        .getAttribute("aria-expanded")
    ).toBe("true");

    // All 41 exercises render initially
    expect(
      container.querySelectorAll('[data-testid^="library-card-"]').length
    ).toBe(41);

    // Filter to Isolated movements only
    fireEvent.click(screen.getByTestId("filter-movement-isolated"));
    const isoCount = container.querySelectorAll(
      '[data-testid^="library-card-"]'
    ).length;
    expect(isoCount).toBeGreaterThanOrEqual(20);
    expect(isoCount).toBeLessThan(41);

    // Filter to Compound movements only
    fireEvent.click(screen.getByTestId("filter-movement-compound"));
    const compCount = container.querySelectorAll(
      '[data-testid^="library-card-"]'
    ).length;
    expect(compCount).toBeGreaterThanOrEqual(8);
    expect(isoCount + compCount).toBe(41);

    // Reset movement filter & verify ROM Range, Target Muscle, and Equipment filters
    fireEvent.click(screen.getByTestId("filter-movement-all"));
    fireEvent.change(screen.getByTestId("select-library-equipment"), {
      target: { value: "bodyweight_home" },
    });
    expect(
      container.querySelectorAll('[data-testid^="library-card-"]').length
    ).toBe(38);

    fireEvent.change(screen.getByTestId("select-library-equipment"), {
      target: { value: "band" },
    });
    expect(
      container.querySelectorAll('[data-testid^="library-card-"]').length
    ).toBe(2);

    fireEvent.change(screen.getByTestId("select-library-equipment"), {
      target: { value: "all" },
    });
    fireEvent.change(document.getElementById("select-library-muscle")!, {
      target: { value: "hip_adductors" },
    });
    expect(
      container.querySelectorAll('[data-testid^="library-card-"]').length
    ).toBeGreaterThanOrEqual(4);

    fireEvent.change(document.getElementById("select-library-muscle")!, {
      target: { value: "all" },
    });
    fireEvent.change(screen.getByTestId("select-library-rom-range"), {
      target: { value: "mid_range" },
    });
    const midCount = container.querySelectorAll(
      '[data-testid^="library-card-"]'
    ).length;
    expect(midCount).toBeGreaterThanOrEqual(6);
    expect(midCount).toBeLessThan(41);

    // Reset ROM range filter & Pin ex_knee_iso_quad for active patient Somchai
    fireEvent.change(screen.getByTestId("select-library-rom-range"), {
      target: { value: "all" },
    });
    fireEvent.click(screen.getByTestId("btn-pin-ex_knee_iso_quad"));

    await waitFor(async () => {
      const saved = await repo.getPTBaseline("pat_somchai_01");
      expect(saved?.pt_absolute?.pinned_exercise_ids).toContain(
        "ex_knee_iso_quad"
      );
    });

    repo.dispose();
  });

  it("supports Light / Dark / System Theme Switcher across Sidebar and mobile header toggle with persistence", async () => {
    window.localStorage.removeItem("knee_oa_hep_theme_v1");
    document.documentElement.classList.remove("dark");
    window.history.replaceState(null, "", "/dashboard");

    const repo = createLocalDataRepository({
      storageKey: `test_theme_${Date.now()}_${Math.random()}`,
      enableDevBridge: false,
    });

    render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("pt-theme-switcher")).toBeTruthy();
    });

    // Switch to Dark mode via Sidebar
    fireEvent.click(screen.getByTestId("pt-theme-dark"));
    await waitFor(() => {
      expect(document.documentElement.classList.contains("dark")).toBe(true);
      expect(window.localStorage.getItem("knee_oa_hep_theme_v1")).toBe("dark");
      expect(
        screen.getByTestId("pt-theme-dark").getAttribute("aria-pressed")
      ).toBe("true");
    });

    // Switch back to Light mode via Sidebar
    fireEvent.click(screen.getByTestId("pt-theme-light"));
    await waitFor(() => {
      expect(document.documentElement.classList.contains("dark")).toBe(false);
      expect(window.localStorage.getItem("knee_oa_hep_theme_v1")).toBe("light");
    });

    // Mobile header button cycles light -> dark -> system
    fireEvent.click(screen.getByTestId("pt-header-theme-toggle"));
    await waitFor(() => {
      expect(document.documentElement.classList.contains("dark")).toBe(true);
      expect(window.localStorage.getItem("knee_oa_hep_theme_v1")).toBe("dark");
    });

    fireEvent.click(screen.getByTestId("pt-header-theme-toggle"));
    await waitFor(() => {
      expect(window.localStorage.getItem("knee_oa_hep_theme_v1")).toBe(
        "system"
      );
      expect(
        screen.getByTestId("pt-theme-system").getAttribute("aria-pressed")
      ).toBe("true");
    });

    document.documentElement.classList.remove("dark");
    window.localStorage.removeItem("knee_oa_hep_theme_v1");
    repo.dispose();
  });

  it("renders PT 404 view for unknown routes and returns cleanly to dashboard", async () => {
    window.history.replaceState(null, "", "/unknown/sub/path");
    const repo = createLocalDataRepository({
      storageKey: `test_pt_404_${Date.now()}_${Math.random()}`,
      enableDevBridge: false,
    });

    render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("pt-404-view")).toBeTruthy();
    });

    const backBtn = document.getElementById("btn-pt-404-dashboard");
    expect(backBtn).toBeTruthy();
    fireEvent.click(backBtn!);

    await waitFor(() => {
      expect(screen.queryByTestId("pt-404-view")).toBeNull();
      expect(window.location.pathname).toBe("/dashboard");
    });

    repo.dispose();
  });

  it("rewrites invalid patient URL via replaceState, shows fallback notice, and keeps search enabled", async () => {
    window.history.replaceState(null, "", "/patients/does_not_exist_999/audit");
    const repo = createLocalDataRepository({
      storageKey: `test_pt_invalid_pid_${Date.now()}_${Math.random()}`,
      enableDevBridge: false,
    });

    render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("pt-invalid-patient-notice")).toBeTruthy();
      expect(window.location.pathname).toBe("/patients/pat_somchai_01");
    });

    const headerSearch = screen.getByTestId(
      "pt-header-patient-search"
    ) as HTMLInputElement;
    expect(headerSearch.disabled).toBe(false);

    repo.dispose();
  });

  it("persists PT language toggle in localStorage and syncs document.title", async () => {
    window.localStorage.removeItem(LANG_STORAGE_KEY);
    window.history.replaceState(null, "", "/dashboard");
    const repo = createLocalDataRepository({
      storageKey: `test_pt_lang_persist_${Date.now()}_${Math.random()}`,
      enableDevBridge: false,
    });

    const { unmount } = render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("pt-lang-toggle")).toBeTruthy();
      expect(document.title).toBe("ระบบนักกายภาพบำบัด | Knee OA HEP");
    });

    fireEvent.click(screen.getByTestId("pt-lang-toggle"));
    await waitFor(() => {
      expect(window.localStorage.getItem(LANG_STORAGE_KEY)).toBe("en");
      expect(document.documentElement.lang).toBe("en");
      expect(document.title).toBe("PT Clinical Portal — Knee OA HEP");
    });

    unmount();

    render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(document.documentElement.lang).toBe("en");
      expect(document.title).toBe("PT Clinical Portal — Knee OA HEP");
    });

    repo.dispose();
  });

  it("validates NewPatientModal (age 150, bad phone, malformed Thai), clears error on change, supports custom HN, and edits profile via header button", async () => {
    window.history.replaceState(null, "", "/dashboard");
    const repo = createLocalDataRepository({
      storageKey: `test_pt_modal_val_edit_${Date.now()}_${Math.random()}`,
      enableDevBridge: false,
    });

    render(
      <DataRepositoryProvider repository={repo}>
        <App />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(document.getElementById("pt-edit-patient-btn")).toBeTruthy();
    });

    // 1. Open Edit Profile modal via #pt-edit-patient-btn and update name
    fireEvent.click(document.getElementById("pt-edit-patient-btn")!);
    await waitFor(() => {
      expect(screen.getByTestId("pt-patient-modal")).toBeTruthy();
    });

    const nameThEditInput = document.getElementById(
      "new-patient-name-th"
    ) as HTMLInputElement;
    const nameEnEditInput = document.getElementById(
      "new-patient-name-en"
    ) as HTMLInputElement;
    fireEvent.change(nameThEditInput, {
      target: { value: "คุณสมชาย แก้ไขแล้ว" },
    });
    fireEvent.change(nameEnEditInput, {
      target: { value: "Somchai Updated" },
    });
    fireEvent.click(screen.getByTestId("pt-modal-create-submit"));

    await waitFor(async () => {
      expect(screen.queryByTestId("pt-patient-modal")).toBeNull();
      expect(screen.getByTestId("pt-header-patient-name").textContent).toContain(
        "คุณสมชาย แก้ไขแล้ว"
      );
      const updatedList = await repo.listPatients();
      const updated = updatedList.find((p) => p.patient_id === "pat_somchai_01");
      expect(updated?.full_name_en).toBe("Somchai Updated");
    });

    // 2. Open Create Patient modal and verify validation guards + custom HN
    fireEvent.click(screen.getByTestId("pt-new-patient-btn"));
    await waitFor(() => {
      expect(screen.getByTestId("pt-patient-modal")).toBeTruthy();
    });

    const nameThInput = document.getElementById(
      "new-patient-name-th"
    ) as HTMLInputElement;
    const ageInput = document.getElementById(
      "new-patient-age"
    ) as HTMLInputElement;
    const phoneInput = document.getElementById(
      "new-patient-phone"
    ) as HTMLInputElement;
    const hnInput = document.getElementById(
      "new-patient-hn"
    ) as HTMLInputElement;

    // Reject malformed Thai marks "ฺฺBB"
    fireEvent.change(nameThInput, { target: { value: "ฺฺBB" } });
    fireEvent.click(screen.getByTestId("pt-modal-create-submit"));
    await waitFor(() => {
      expect(screen.getByTestId("pt-modal-error-alert")).toBeTruthy();
    });

    // Editing any field clears the alert
    fireEvent.change(nameThInput, { target: { value: "คุณอารี ดีมาก" } });
    expect(screen.queryByTestId("pt-modal-error-alert")).toBeNull();

    // Reject age 150
    fireEvent.change(ageInput, { target: { value: "150" } });
    fireEvent.click(screen.getByTestId("pt-modal-create-submit"));
    await waitFor(() => {
      expect(screen.getByTestId("pt-modal-error-alert")).toBeTruthy();
    });

    // Fix age and enter invalid phone "123"
    fireEvent.change(ageInput, { target: { value: "66" } });
    expect(screen.queryByTestId("pt-modal-error-alert")).toBeNull();
    fireEvent.change(phoneInput, { target: { value: "123" } });
    fireEvent.click(screen.getByTestId("pt-modal-create-submit"));
    await waitFor(() => {
      expect(screen.getByTestId("pt-modal-error-alert")).toBeTruthy();
    });

    // Fix phone, provide custom HN "HN-2026-88", and submit cleanly
    fireEvent.change(phoneInput, { target: { value: "089-111-2222" } });
    fireEvent.change(hnInput, { target: { value: "HN-2026-88" } });
    fireEvent.click(screen.getByTestId("pt-modal-create-submit"));

    await waitFor(async () => {
      expect(screen.queryByTestId("pt-patient-modal")).toBeNull();
      const patients = await repo.listPatients();
      expect(patients.some((p) => p.patient_id === "HN-2026-88")).toBe(true);
    });

    repo.dispose();
  });
});



