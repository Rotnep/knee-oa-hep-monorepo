import * as React from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import {
  useDataRepository,
  type PatientOverview,
} from "@knee-oa/shared-storage";
import {
  applyThemeToDocument,
  getStoredThemeMode,
  setStoredThemeMode,
  subscribeToSystemThemeChange,
  type Language,
  type ThemeMode,
} from "@knee-oa/ui-tokens";
import { NewPatientModal } from "./components/NewPatientModal";
import { PatientContextHeader } from "./components/PatientContextHeader";
import { Sidebar } from "./components/Sidebar";
import { buildPathForRoute, parseLocationToRoute } from "./components/routing";
import { getPTModuleById, PT_APP_MODULES } from "./registry/moduleRegistry";
import type { PTModuleId } from "./types";

function getInitialLanguage(): Language {
  if (typeof window !== "undefined") {
    const langParam = new URLSearchParams(window.location.search).get("lang");
    if (langParam === "th" || langParam === "en") {
      return langParam;
    }
  }
  return "th";
}

export function App(): React.ReactElement {
  const {
    listPatientOverviews,
    revision,
    importedPatientId,
    importError,
    clearImportedPatientId,
  } = useDataRepository();

  const initialRoute = React.useMemo(() => {
    if (typeof window === "undefined") {
      return { moduleId: "dashboard" as PTModuleId, patientIdFromUrl: null };
    }
    return parseLocationToRoute(
      window.location.pathname,
      window.location.search
    );
  }, []);

  const [language, setLanguage] = React.useState<Language>(getInitialLanguage);
  const [themeMode, setThemeMode] = React.useState<ThemeMode>(() =>
    getStoredThemeMode()
  );
  const [activeModuleId, setActiveModuleId] = React.useState<PTModuleId>(
    initialRoute.moduleId
  );
  const [activePatientId, setActivePatientId] = React.useState<string>(
    initialRoute.patientIdFromUrl ?? "pat_somchai_01"
  );
  const [overviews, setOverviews] = React.useState<PatientOverview[]>([]);
  const [isLoadingOverviews, setIsLoadingOverviews] =
    React.useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState<boolean>(false);
  const [newPatientModalOpen, setNewPatientModalOpen] =
    React.useState<boolean>(false);
  const [syncNotice, setSyncNotice] = React.useState<string | null>(null);

  // Sync <html lang="..."> with active toggle
  React.useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
  }, [language]);

  const handleChangeThemeMode = React.useCallback((nextMode: ThemeMode) => {
    setThemeMode(nextMode);
    setStoredThemeMode(nextMode);
    applyThemeToDocument(nextMode);
  }, []);

  React.useEffect(() => {
    applyThemeToDocument(themeMode);
    return subscribeToSystemThemeChange(() => {
      if (themeMode === "system") {
        applyThemeToDocument("system");
      }
    });
  }, [themeMode]);

  // Load & live-refresh patient overviews whenever repository revision increments
  React.useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      try {
        const list = await listPatientOverviews();
        if (cancelled) return;
        setOverviews(list);
        setIsLoadingOverviews(false);

        if (list.length > 0) {
          setActivePatientId((currentId) => {
            if (
              currentId &&
              list.some((ov) => ov.patient.patient_id === currentId)
            ) {
              return currentId;
            }
            const defaultSomchai = list.find(
              (ov) => ov.patient.patient_id === "pat_somchai_01"
            );
            return (defaultSomchai ?? list[0]).patient.patient_id;
          });
        } else {
          setActivePatientId("");
        }
      } catch {
        if (!cancelled) {
          setIsLoadingOverviews(false);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [listPatientOverviews, revision]);

  // Handle #sync= import notifications from DataRepositoryProvider
  React.useEffect(() => {
    if (importedPatientId) {
      setActivePatientId(importedPatientId);
      setSyncNotice(
        language === "th"
          ? `นำเข้าข้อมูลซิงก์ของผู้ป่วย ${importedPatientId} เรียบร้อยแล้ว`
          : `Imported synced record for patient ${importedPatientId}.`
      );
      clearImportedPatientId();
    }
  }, [importedPatientId, clearImportedPatientId, language]);

  // Browser back/forward popstate support
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePopState = (): void => {
      const parsed = parseLocationToRoute(
        window.location.pathname,
        window.location.search
      );
      setActiveModuleId(parsed.moduleId);
      if (parsed.patientIdFromUrl) {
        setActivePatientId(parsed.patientIdFromUrl);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const pushRouteUrl = React.useCallback(
    (moduleId: PTModuleId, patientId: string) => {
      if (typeof window === "undefined") return;
      const nextPath = buildPathForRoute(moduleId, patientId);
      if (window.location.pathname !== nextPath || window.location.search) {
        window.history.pushState({ moduleId, patientId }, "", nextPath);
      }
    },
    []
  );

  const handleNavigate = React.useCallback(
    (moduleId: PTModuleId, patientId?: string) => {
      const targetPatientId = patientId?.trim() || activePatientId;
      if (patientId?.trim()) {
        setActivePatientId(patientId.trim());
      }
      setActiveModuleId(moduleId);
      pushRouteUrl(moduleId, targetPatientId);
    },
    [activePatientId, pushRouteUrl]
  );

  const handleSelectPatient = React.useCallback(
    (patientId: string) => {
      const trimmed = patientId.trim();
      if (!trimmed) return;
      setActivePatientId(trimmed);
      if (activeModuleId !== "dashboard") {
        pushRouteUrl(activeModuleId, trimmed);
      }
    },
    [activeModuleId, pushRouteUrl]
  );

  const handleToggleLanguage = React.useCallback(() => {
    setLanguage((prev) => (prev === "th" ? "en" : "th"));
  }, []);

  const handleNewPatientCreated = React.useCallback(
    (newPatientId: string) => {
      setNewPatientModalOpen(false);
      setActivePatientId(newPatientId);
      setActiveModuleId("assessment");
      pushRouteUrl("assessment", newPatientId);
    },
    [pushRouteUrl]
  );

  const activeModule = getPTModuleById(activeModuleId);
  const ActiveModuleComponent = activeModule.component;

  const activeOverview = React.useMemo(() => {
    if (!activePatientId || overviews.length === 0) return null;
    return (
      overviews.find((ov) => ov.patient.patient_id === activePatientId) ?? null
    );
  }, [overviews, activePatientId]);

  const effectivePatientId =
    activePatientId || overviews[0]?.patient.patient_id || "";

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      <Sidebar
        modules={PT_APP_MODULES}
        activeModuleId={activeModule.id}
        activePatientId={effectivePatientId}
        overviews={overviews}
        language={language}
        themeMode={themeMode}
        onChangeThemeMode={handleChangeThemeMode}
        onSelectPatient={handleSelectPatient}
        onNavigate={handleNavigate}
        onToggleLanguage={handleToggleLanguage}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <PatientContextHeader
          activeOverview={activeOverview}
          overviews={overviews}
          activeModule={activeModule}
          language={language}
          themeMode={themeMode}
          onChangeThemeMode={handleChangeThemeMode}
          onSelectPatient={handleSelectPatient}
          onOpenNewPatient={() => setNewPatientModalOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onToggleLanguage={handleToggleLanguage}
          onNavigate={handleNavigate}
        />

        <main className="flex-1">
          <div className="mx-auto w-full max-w-7xl px-3.5 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6 space-y-5">
            {importError && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-[#DC2626]">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{importError}</span>
                </div>
                <button
                  type="button"
                  onClick={clearImportedPatientId}
                  className="rounded p-1 hover:bg-red-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {syncNotice && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-[#6EE7B7] bg-[#ECFDF5] px-4 py-2.5 text-xs font-medium text-[#059669]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{syncNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSyncNotice(null)}
                  className="rounded p-1 hover:bg-emerald-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {activeModule.requiresPatient &&
            !isLoadingOverviews &&
            !effectivePatientId ? (
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center space-y-3">
                <p className="text-sm font-medium text-[#0F172A]">
                  {language === "th"
                    ? "กรุณาเลือกหรือสร้างผู้ป่วยก่อนเข้าใช้งานโมดูลนี้"
                    : "Please select or register a patient before opening this module."}
                </p>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleNavigate("dashboard")}
                    className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                  >
                    {language === "th"
                      ? "กลับหน้าภาพรวมผู้ป่วย"
                      : "Back to Triage Dashboard"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewPatientModalOpen(true)}
                    className="rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
                  >
                    {language === "th" ? "+ เพิ่มผู้ป่วยใหม่" : "+ New Patient"}
                  </button>
                </div>
              </div>
            ) : (
              <ActiveModuleComponent
                activePatientId={effectivePatientId}
                onSelectPatient={handleSelectPatient}
                onNavigate={handleNavigate}
                language={language}
              />
            )}
          </div>
        </main>
      </div>

      <NewPatientModal
        open={newPatientModalOpen}
        language={language}
        onClose={() => setNewPatientModalOpen(false)}
        onCreated={handleNewPatientCreated}
      />
    </div>
  );
}

export default App;
