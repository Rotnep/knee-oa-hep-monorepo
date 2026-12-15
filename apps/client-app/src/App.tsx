import * as React from "react";
import { AlertCircle, CheckCircle2, ClipboardList, X } from "lucide-react";
import {
  getLocalDateString,
  useDataRepository,
  type PatientOverview,
} from "@knee-oa/shared-storage";
import {
  applyThemeToDocument,
  getClientBodyFontSizePx,
  getStoredThemeMode,
  setStoredThemeMode,
  subscribeToSystemThemeChange,
  t,
  type FontScale,
  type Language,
  type ThemeMode,
} from "@knee-oa/ui-tokens";
import { BottomNav } from "./components/BottomNav";
import { SeniorTopBar } from "./components/SeniorTopBar";
import { getClientModuleById } from "./registry/moduleRegistry";
import type { ClientModuleId } from "./types";

const VALID_MODULE_IDS = new Set<ClientModuleId>([
  "home",
  "daily-checkin",
  "hep-plan",
  "daily-history",
]);

function getInitialLanguage(): Language {
  if (typeof window !== "undefined") {
    const langParam = new URLSearchParams(window.location.search).get("lang");
    if (langParam === "th" || langParam === "en") {
      return langParam;
    }
  }
  return "th";
}

function getInitialPatientIdFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  const param = new URLSearchParams(window.location.search).get("patient");
  const trimmed = param?.trim();
  return trimmed ? trimmed : null;
}

function getInitialModuleIdFromUrl(): ClientModuleId {
  if (typeof window === "undefined") return "home";
  const params = new URLSearchParams(window.location.search);
  const candidate = params.get("module") ?? params.get("tab");
  if (candidate && VALID_MODULE_IDS.has(candidate as ClientModuleId)) {
    return candidate as ClientModuleId;
  }
  return "home";
}

export function App(): React.ReactElement {
  const {
    listPatientOverviews,
    getPatient,
    getTodayLog,
    revision,
    importedPatientId,
    importError,
    clearImportedPatientId,
  } = useDataRepository();

  const initialPatientFromUrl = React.useMemo(
    () => getInitialPatientIdFromUrl(),
    []
  );

  const [language, setLanguage] = React.useState<Language>(getInitialLanguage);
  const [fontScale, setFontScale] = React.useState<FontScale>("normal");
  const [themeMode, setThemeMode] = React.useState<ThemeMode>(() =>
    getStoredThemeMode()
  );
  const [activeModuleId, setActiveModuleId] = React.useState<ClientModuleId>(
    getInitialModuleIdFromUrl
  );
  const [activePatientId, setActivePatientId] = React.useState<string>(
    initialPatientFromUrl ?? "pat_somchai_01"
  );
  const [overviews, setOverviews] = React.useState<PatientOverview[]>([]);
  const [isLoadingOverviews, setIsLoadingOverviews] =
    React.useState<boolean>(true);
  const [syncNotice, setSyncNotice] = React.useState<string | null>(null);
  const [checkInPromptBanner, setCheckInPromptBanner] =
    React.useState<boolean>(false);
  const autoPromptedKeyRef = React.useRef<string | null>(null);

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

  const todayYmd = getLocalDateString();
  const effectivePatientId =
    activePatientId || overviews[0]?.patient.patient_id || "";
  const activeOverview = React.useMemo(
    () =>
      overviews.find((ov) => ov.patient.patient_id === effectivePatientId) ??
      null,
    [overviews, effectivePatientId]
  );
  const hasLoggedToday = Boolean(
    activeOverview?.latestLog &&
      activeOverview.latestLog.checkin.date === todayYmd
  );

  // Auto-open Daily Check-In for new users or patients who have not logged today's symptoms yet
  React.useEffect(() => {
    if (isLoadingOverviews || !activeOverview || !effectivePatientId) return;

    if (hasLoggedToday) {
      setCheckInPromptBanner(false);
      return;
    }

    const promptKey = `${effectivePatientId}:${todayYmd}`;
    if (autoPromptedKeyRef.current !== promptKey) {
      autoPromptedKeyRef.current = promptKey;
      if (activeModuleId !== "daily-history") {
        setActiveModuleId("daily-checkin");
        setCheckInPromptBanner(true);
      }
    }
  }, [
    isLoadingOverviews,
    activeOverview,
    effectivePatientId,
    hasLoggedToday,
    todayYmd,
    activeModuleId,
  ]);

  // Explicitly sync root html & body fontSize so rem utilities and getComputedStyle(document.body).fontSize reflect 18px / 22px
  React.useEffect(() => {
    if (typeof document === "undefined") return;
    const sizePx = `${getClientBodyFontSizePx(fontScale)}px`;
    document.documentElement.style.fontSize = sizePx;
    document.body.style.fontSize = sizePx;
  }, [fontScale]);

  // Sync <html lang="..."> with active language toggle
  React.useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language;
    }
  }, [language]);

  // Load and live-refresh patient overviews whenever repository revision increments (including cross-tab/cross-origin sync)
  React.useEffect(() => {
    let cancelled = false;

    const loadOverviews = async (): Promise<void> => {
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

    void loadOverviews();
    return () => {
      cancelled = true;
    };
  }, [listPatientOverviews, revision]);

  // Handle incoming #sync= payload imported by DataRepositoryProvider
  React.useEffect(() => {
    if (!importedPatientId) return;
    let cancelled = false;

    const resolveImportedBanner = async (): Promise<void> => {
      setActivePatientId(importedPatientId);
      const matched =
        overviews.find((ov) => ov.patient.patient_id === importedPatientId)
          ?.patient ?? (await getPatient(importedPatientId));
      if (cancelled) return;
      const displayName = matched
        ? language === "th"
          ? matched.full_name_th
          : matched.full_name_en
        : importedPatientId;
      setSyncNotice(
        t(language, "client.home.banner.imported", { name: displayName })
      );
      clearImportedPatientId();
    };

    void resolveImportedBanner();
    return () => {
      cancelled = true;
    };
  }, [importedPatientId, overviews, getPatient, clearImportedPatientId, language]);

  // Support browser back/forward URL query changes
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePopState = (): void => {
      const patientFromUrl = getInitialPatientIdFromUrl();
      if (patientFromUrl) {
        setActivePatientId(patientFromUrl);
      }
      setActiveModuleId(getInitialModuleIdFromUrl());
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const handleNavigate = React.useCallback(
    (moduleId: ClientModuleId) => {
      const scrollTop = () => {
        if (
          typeof window !== "undefined" &&
          typeof window.scrollTo === "function" &&
          !(typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent))
        ) {
          try {
            window.scrollTo({ top: 0, behavior: "smooth" });
          } catch {
            // Ignore in headless environments
          }
        }
      };

      if (
        moduleId === "hep-plan" &&
        !isLoadingOverviews &&
        activeOverview &&
        !hasLoggedToday
      ) {
        void getTodayLog(effectivePatientId, todayYmd)
          .then((freshLog) => {
            if (freshLog) {
              setActiveModuleId("hep-plan");
              setCheckInPromptBanner(false);
            } else {
              setActiveModuleId("daily-checkin");
              setCheckInPromptBanner(true);
            }
            scrollTop();
          })
          .catch(() => {
            setActiveModuleId("daily-checkin");
            setCheckInPromptBanner(true);
            scrollTop();
          });
        return;
      }

      setActiveModuleId(moduleId);
      if (moduleId !== "daily-checkin") {
        setCheckInPromptBanner(false);
      }
      scrollTop();
    },
    [
      isLoadingOverviews,
      activeOverview,
      hasLoggedToday,
      getTodayLog,
      effectivePatientId,
      todayYmd,
    ]
  );

  const handleSelectPatient = React.useCallback((patientId: string) => {
    const trimmed = patientId.trim();
    if (!trimmed) return;
    setActivePatientId(trimmed);

    if (typeof window !== "undefined") {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("patient", trimmed);
        window.history.replaceState(
          null,
          "",
          `${url.pathname}${url.search}${url.hash}`
        );
      } catch {
        // Ignore invalid URL environments
      }
    }
  }, []);

  const handleToggleFontScale = React.useCallback(() => {
    setFontScale((prev) => (prev === "normal" ? "xlarge" : "normal"));
  }, []);

  const handleToggleLanguage = React.useCallback(() => {
    setLanguage((prev) => (prev === "th" ? "en" : "th"));
  }, []);

  const activeModule = getClientModuleById(activeModuleId);
  const ActiveModuleComponent = activeModule.component;

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-hidden bg-[#FAFBF9] text-[#111827]">
      <SeniorTopBar
        language={language}
        fontScale={fontScale}
        themeMode={themeMode}
        activePatientId={effectivePatientId}
        overviews={overviews}
        isLoadingOverviews={isLoadingOverviews}
        onToggleFontScale={handleToggleFontScale}
        onToggleLanguage={handleToggleLanguage}
        onChangeThemeMode={handleChangeThemeMode}
        onSelectPatient={handleSelectPatient}
        onGoHome={() => handleNavigate("home")}
      />

      <main className="mx-auto w-full max-w-xl flex-1 px-3 pt-3 pb-36 space-y-3 sm:px-5 sm:pt-6 sm:space-y-4 md:max-w-2xl lg:max-w-5xl lg:px-8 lg:pb-32 lg:space-y-5">
        {checkInPromptBanner && activeModule.id === "daily-checkin" && !hasLoggedToday && (
          <div
            role="region"
            aria-label={
              language === "th"
                ? "เช็กอาการสำคัญก่อนฝึก"
                : "Important safety check before exercise"
            }
            data-testid="checkin-required-banner"
            className="flex items-start gap-3 rounded-2xl border-2 border-[#0F766E] bg-[#F0FDFA] p-4 text-[#111827]"
          >
            <ClipboardList
              className="mt-0.5 h-6 w-6 shrink-0 text-[#0F766E]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-[1rem] font-bold text-[#0F766E]">
                {language === "th"
                  ? "เช็กอาการสำคัญก่อนฝึก"
                  : "Important Safety Check Before Exercise"}
              </p>
              <p className="text-[0.95rem] font-medium text-[#111827]">
                {language === "th"
                  ? "กรุณาบันทึกอาการวันนี้ก่อน เพื่อให้ระบบแนะนำท่าออกกำลังกายที่ปลอดภัยและช่วยนักกายภาพบำบัดติดตามอาการของคุณ"
                  : "Please log today's symptoms first so we can recommend safe exercises and help your physical therapist monitor your progress."}
              </p>
            </div>
          </div>
        )}
        {importError && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-2xl border-2 border-[#991B1B] bg-[#FEF2F2] p-4 text-[#111827] sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-6 w-6 shrink-0 text-[#991B1B]"
                aria-hidden="true"
              />
              <span className="text-[1rem] font-bold">{importError}</span>
            </div>
            <button
              type="button"
              onClick={clearImportedPatientId}
              className="inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-[#991B1B] bg-white px-4 py-2 text-[1rem] font-bold text-[#111827] hover:bg-[#FEE2E2] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
              <span>{t(language, "common.close")}</span>
            </button>
          </div>
        )}

        {syncNotice && (
          <div
            role="status"
            className="flex flex-col gap-3 rounded-2xl border-2 border-[#065F46] bg-[#ECFDF5] p-4 text-[#111827] sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-6 w-6 shrink-0 text-[#065F46]"
                aria-hidden="true"
              />
              <span className="text-[1rem] font-bold">{syncNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setSyncNotice(null)}
              className="inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-[#065F46] bg-white px-4 py-2 text-[1rem] font-bold text-[#111827] hover:bg-[#D1FAE5] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
              <span>{t(language, "common.close")}</span>
            </button>
          </div>
        )}

        <ActiveModuleComponent
          activePatientId={effectivePatientId}
          language={language}
          fontScale={fontScale}
          onNavigate={handleNavigate}
        />
      </main>

      <BottomNav
        activeModuleId={activeModule.id}
        language={language}
        onNavigate={handleNavigate}
      />
    </div>
  );
}

export default App;
