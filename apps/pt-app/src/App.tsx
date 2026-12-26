import * as React from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import {
  useDataRepository,
  type PatientOverview,
  type PatientProfile,
} from "@knee-oa/shared-storage";
import {
  applyThemeToDocument,
  getStoredLanguage,
  getStoredThemeMode,
  setStoredLanguage,
  setStoredThemeMode,
  subscribeToSystemThemeChange,
  type Language,
  type ThemeMode,
} from "@knee-oa/ui-tokens";
import { NewPatientModal } from "./components/NewPatientModal";
import { PatientContextHeader } from "./components/PatientContextHeader";
import { Sidebar } from "./components/Sidebar";
import {
  buildPathForRoute,
  normalizePTModuleId,
  parseLocationToRoute,
} from "./components/routing";
import { getPTModuleById, PT_APP_MODULES } from "./registry/moduleRegistry";
import type { PTModuleId } from "./types";

function getInitialLanguage(): Language {
  if (typeof window !== "undefined") {
    const langParam = new URLSearchParams(window.location.search).get("lang");
    if (langParam === "th" || langParam === "en") {
      return langParam;
    }
  }
  return getStoredLanguage() ?? "th";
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
      return {
        moduleId: "dashboard" as PTModuleId,
        patientIdFromUrl: null,
        isNotFound: false,
      };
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
  const [isNotFound, setIsNotFound] = React.useState<boolean>(
    Boolean(initialRoute.isNotFound)
  );
  const [activePatientId, setActivePatientId] = React.useState<string>(
    initialRoute.patientIdFromUrl ?? "pat_somchai_01"
  );
  const [overviews, setOverviews] = React.useState<PatientOverview[]>([]);
  const [isLoadingOverviews, setIsLoadingOverviews] =
    React.useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState<boolean>(false);
  const [patientModalState, setPatientModalState] = React.useState<{
    open: boolean;
    mode: "create" | "edit";
    patient: PatientProfile | null;
  }>({ open: false, mode: "create", patient: null });
  const [syncNotice, setSyncNotice] = React.useState<string | null>(null);
  const [invalidPatientNotice, setInvalidPatientNotice] =
    React.useState<boolean>(false);

  // Sync <html lang="..."> and <title> with active toggle
  React.useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
      document.title =
        language === "th"
          ? "ระบบนักกายภาพบำบัด | Knee OA HEP"
          : "PT Clinical Portal — Knee OA HEP";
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
          const defaultSomchai = list.find(
            (ov) => ov.patient.patient_id === "pat_somchai_01"
          );
          const fallbackId = (defaultSomchai ?? list[0]).patient.patient_id;

          if (typeof window !== "undefined") {
            const parsed = parseLocationToRoute(
              window.location.pathname,
              window.location.search
            );
            const urlPid = parsed.patientIdFromUrl;
            if (urlPid && !list.some((ov) => ov.patient.patient_id === urlPid)) {
              const targetModule = parsed.isNotFound
                ? ("dashboard" as PTModuleId)
                : parsed.moduleId;
              const nextUrl = buildPathForRoute(targetModule, fallbackId);
              window.history.replaceState(
                { moduleId: targetModule, patientId: fallbackId },
                "",
                nextUrl
              );
              setInvalidPatientNotice(true);
            }
          }

          setActivePatientId((currentId) => {
            if (
              currentId &&
              list.some((ov) => ov.patient.patient_id === currentId)
            ) {
              return currentId;
            }
            return fallbackId;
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
      setInvalidPatientNotice(false);
      setActiveModuleId("patient-summary");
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
      setActiveModuleId(normalizePTModuleId(parsed.moduleId));
      setIsNotFound(Boolean(parsed.isNotFound));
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
      const normalized = normalizePTModuleId(moduleId);
      const nextPath = buildPathForRoute(normalized, patientId);
      if (window.location.pathname !== nextPath || window.location.search) {
        window.history.pushState(
          { moduleId: normalized, patientId },
          "",
          nextPath
        );
      }
    },
    []
  );

  const handleNavigate = React.useCallback(
    (moduleId: PTModuleId, patientId?: string) => {
      setIsNotFound(false);
      const normalized = normalizePTModuleId(moduleId);
      const targetPatientId = patientId?.trim() || activePatientId;
      if (patientId?.trim()) {
        setActivePatientId(patientId.trim());
        setInvalidPatientNotice(false);
      }
      setActiveModuleId(normalized);
      pushRouteUrl(normalized, targetPatientId);
    },
    [activePatientId, pushRouteUrl]
  );

  const handleSelectPatient = React.useCallback(
    (patientId: string, options?: { stayOnCurrentModule?: boolean }) => {
      const trimmed = patientId.trim();
      if (!trimmed) {
        setActivePatientId("");
        return;
      }
      setIsNotFound(false);
      setInvalidPatientNotice(false);
      setActivePatientId(trimmed);
      if (options?.stayOnCurrentModule) {
        return;
      }
      if (activeModuleId === "dashboard") {
        setActiveModuleId("patient-summary");
        pushRouteUrl("patient-summary", trimmed);
      } else {
        pushRouteUrl(activeModuleId, trimmed);
      }
    },
    [activeModuleId, pushRouteUrl]
  );

  const handleToggleLanguage = React.useCallback(() => {
    setLanguage((prev) => {
      const next: Language = prev === "th" ? "en" : "th";
      setStoredLanguage(next);
      return next;
    });
  }, []);

  const handleNewPatientCreated = React.useCallback(
    (newPatientId: string) => {
      setPatientModalState({ open: false, mode: "create", patient: null });
      setIsNotFound(false);
      setInvalidPatientNotice(false);
      setActivePatientId(newPatientId);
      setActiveModuleId("assessment");
      pushRouteUrl("assessment", newPatientId);
    },
    [pushRouteUrl]
  );

  const handlePatientUpdated = React.useCallback(
    (updatedPatientId: string) => {
      setPatientModalState({ open: false, mode: "edit", patient: null });
      setSyncNotice(
        language === "th"
          ? `บันทึกการแก้ไขข้อมูลผู้ป่วย (${updatedPatientId}) เรียบร้อยแล้ว`
          : `Updated patient profile (${updatedPatientId}).`
      );
    },
    [language]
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

  const openCreateModal = React.useCallback(() => {
    setPatientModalState({ open: true, mode: "create", patient: null });
  }, []);

  const openEditModal = React.useCallback((patient: PatientProfile) => {
    setPatientModalState({ open: true, mode: "edit", patient });
  }, []);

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
          isLoadingOverviews={isLoadingOverviews}
          activeModule={activeModule}
          language={language}
          themeMode={themeMode}
          onChangeThemeMode={handleChangeThemeMode}
          onSelectPatient={handleSelectPatient}
          onOpenNewPatient={openCreateModal}
          onEditPatient={
            activeOverview?.patient
              ? () => openEditModal(activeOverview.patient)
              : undefined
          }
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onToggleLanguage={handleToggleLanguage}
          onNavigate={handleNavigate}
        />

        <main className="flex-1">
          <div className="mx-auto w-full max-w-7xl px-3.5 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6 space-y-5">
            {invalidPatientNotice && (
              <div
                role="alert"
                data-testid="pt-invalid-patient-notice"
                className="flex items-center justify-between gap-3 rounded-lg border border-[#F59E0B] bg-[#FFFBEB] px-4 py-2.5 text-xs font-medium text-[#92400E]"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>
                    {language === "th"
                      ? "ไม่พบรหัสผู้ป่วยจากลิงก์ที่ระบุ ระบบจึงเปลี่ยนไปแสดงแฟ้มผู้ป่วยเริ่มต้นแทน"
                      : "Requested patient ID in URL was not found; switched to default patient."}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setInvalidPatientNotice(false)}
                  aria-label={language === "th" ? "ปิดแจ้งเตือน" : "Close notice"}
                  className="rounded p-1 hover:bg-amber-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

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
              <div
                role="status"
                className="flex items-center justify-between gap-3 rounded-lg border border-[#6EE7B7] bg-[#ECFDF5] px-4 py-2.5 text-xs font-medium text-[#059669]"
              >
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

            {isNotFound ? (
              <section
                data-testid="pt-404-view"
                className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center space-y-3"
              >
                <h2 className="text-base font-bold text-[#0F172A]">
                  {language === "th"
                    ? "ไม่พบหน้าที่ต้องการ (404)"
                    : "Page Not Found (404)"}
                </h2>
                <p className="text-xs text-[#475569]">
                  {language === "th"
                    ? "เส้นทาง URL นี้ไม่มีอยู่ในระบบคลินิก สามารถกลับไปหน้าภาพรวมผู้ป่วยเพื่อทำงานต่อได้ทันที"
                    : "This route does not exist in the clinical portal. Return to the Patient Triage Dashboard."}
                </p>
                <button
                  id="btn-pt-404-dashboard"
                  type="button"
                  onClick={() => handleNavigate("dashboard")}
                  className="rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F766E]"
                >
                  {language === "th"
                    ? "กลับหน้าแดชบอร์ด"
                    : "Back to Dashboard"}
                </button>
              </section>
            ) : activeModule.requiresPatient &&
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
                    onClick={openCreateModal}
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
                onEditPatient={openEditModal}
                language={language}
              />
            )}
          </div>
        </main>
      </div>

      <NewPatientModal
        open={patientModalState.open}
        mode={patientModalState.mode}
        initialPatient={patientModalState.patient}
        language={language}
        onClose={() =>
          setPatientModalState((prev) => ({ ...prev, open: false }))
        }
        onCreated={handleNewPatientCreated}
        onUpdated={handlePatientUpdated}
      />
    </div>
  );
}

export default App;
