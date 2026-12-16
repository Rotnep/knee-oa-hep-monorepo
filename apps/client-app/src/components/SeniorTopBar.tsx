import * as React from "react";
import {
  ALargeSmall,
  HeartPulse,
  Languages,
  Monitor,
  Moon,
  Sun,
  UserRound,
} from "lucide-react";
import type { PatientOverview } from "@knee-oa/shared-storage";
import {
  t,
  type FontScale,
  type Language,
  type ThemeMode,
} from "@knee-oa/ui-tokens";

import { getBottomNavModules } from "../registry/moduleRegistry";
import type { ClientModuleId } from "../types";

export interface SeniorTopBarProps {
  language: Language;
  fontScale: FontScale;
  themeMode?: ThemeMode;
  activePatientId: string;
  overviews: PatientOverview[];
  isLoadingOverviews: boolean;
  activeModuleId?: ClientModuleId;
  onNavigate?: (moduleId: ClientModuleId) => void;
  onToggleFontScale: () => void;
  onToggleLanguage: () => void;
  onChangeThemeMode?: (mode: ThemeMode) => void;
  onSelectPatient: (patientId: string) => void;
  onGoHome: () => void;
}

export function SeniorTopBar({
  language,
  fontScale,
  themeMode,
  activePatientId,
  overviews,
  isLoadingOverviews,
  activeModuleId = "home",
  onNavigate,
  onToggleFontScale,
  onToggleLanguage,
  onChangeThemeMode,
  onSelectPatient,
  onGoHome,
}: SeniorTopBarProps): React.ReactElement {
  const isXLarge = fontScale === "xlarge";
  const currentThemeMode: ThemeMode = themeMode ?? "system";
  const navModules = React.useMemo(() => getBottomNavModules(), []);
  const [isScrolledCompact, setIsScrolledCompact] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const handleScroll = (): void => {
      setIsScrolledCompact(window.scrollY > 40);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const fontScaleLabel =
    language === "th"
      ? isXLarge
        ? "ใหญ่พิเศษ A+ (22px)"
        : "ปกติ (18px)"
      : isXLarge
        ? "Large A+"
        : "Normal";

  return (
    <header
      data-compact={isScrolledCompact ? "true" : "false"}
      className={`sticky top-0 z-20 w-full border-b-2 border-[#D1D5DB] bg-white/95 backdrop-blur-md shadow-sm transition-all ${
        isScrolledCompact ? "sm:shadow-md" : ""
      }`}
    >
      <div className="mx-auto flex w-full max-w-xl flex-col gap-1.5 px-2.5 py-1.5 sm:gap-2.5 sm:px-5 sm:py-2.5 md:max-w-2xl lg:max-w-5xl lg:px-8">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
          {!isScrolledCompact && (
            <div className="flex h-7 min-w-0 items-center gap-2 px-0.5 sm:hidden">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#115E59] text-white shadow-sm">
                <HeartPulse className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 truncate text-[16px] font-bold leading-tight text-[#111827]">
                {t(language, "app.client.title")}
              </span>
            </div>
          )}

          <button
            type="button"
            id="btn-header-home"
            onClick={onGoHome}
            className="hidden sm:flex min-h-[48px] min-w-0 items-center gap-2.5 rounded-xl px-1.5 py-0.5 text-left hover:bg-[#F0FDFA] cursor-pointer"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#115E59] text-white shadow-sm">
              <HeartPulse className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[18px] font-bold leading-tight text-[#111827] truncate">
                {t(language, "app.client.title")}
              </span>
              <span className="hidden text-[13px] font-medium leading-tight text-[#475569] truncate xl:block">
                {t(language, "app.client.subtitle")}
              </span>
            </span>
          </button>

          <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2">
            <div className="grid grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] items-stretch gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
              <button
                type="button"
                id="btn-font-scale"
                onClick={onToggleFontScale}
                aria-pressed={isXLarge}
                aria-label={
                  language === "th"
                    ? "สลับขนาดตัวอักษร ปกติ หรือ ใหญ่พิเศษ"
                    : "Toggle text size between Normal and Large"
                }
                className={`inline-flex min-h-[56px] sm:min-h-[48px] min-w-0 items-center justify-center gap-1 rounded-xl border-2 px-2 py-1 text-[14px] sm:text-[15px] font-bold leading-tight cursor-pointer sm:gap-1.5 sm:px-3 ${
                  isXLarge
                    ? "border-[#115E59] bg-[#115E59] text-white hover:bg-[#0F4C47]"
                    : "border-[#374151] bg-white text-[#111827] hover:border-[#115E59] hover:bg-[#F0FDFA]"
                }`}
              >
                <ALargeSmall className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap truncate">{fontScaleLabel}</span>
                {!isXLarge && (
                  <span className="shrink-0 rounded-md border border-[#9CA3AF] bg-[#F3F4F6] px-1.5 py-0.5 text-[12px] font-extrabold text-[#111827]">
                    A+
                  </span>
                )}
              </button>

              <button
                type="button"
                id="btn-client-lang"
                onClick={onToggleLanguage}
                aria-label={
                  language === "th"
                    ? "สลับภาษา ไทย หรือ อังกฤษ"
                    : "Switch language between Thai and English"
                }
                className="inline-flex min-h-[56px] sm:min-h-[48px] min-w-0 items-center justify-center gap-1 rounded-xl border-2 border-[#374151] bg-white px-2 py-1 text-[14px] sm:text-[15px] font-bold leading-tight text-[#111827] hover:border-[#115E59] hover:bg-[#F0FDFA] cursor-pointer sm:gap-1.5 sm:px-3"
              >
                <Languages className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#115E59]" aria-hidden="true" />
                <span className="whitespace-nowrap">
                  <span
                    className={
                      language === "th"
                        ? "underline decoration-2 underline-offset-4"
                        : "text-[#374151]"
                    }
                  >
                    ไทย
                  </span>
                  <span> / </span>
                  <span
                    className={
                      language === "en"
                        ? "underline decoration-2 underline-offset-4"
                        : "text-[#374151]"
                    }
                  >
                    EN
                  </span>
                </span>
              </button>
            </div>

            {/* 3-way Senior-Friendly Theme Switcher (Light / Dark / System) */}
            {!isScrolledCompact && (
              <div
                data-testid="client-theme-switcher"
                role="group"
                aria-label={t(language, "common.theme.label")}
                className="grid grid-cols-3 gap-1 rounded-xl border-2 border-[#9CA3AF] bg-[#F3F4F6] p-0.5 sm:p-1"
              >
                {(
                  [
                    { mode: "light", Icon: Sun, key: "common.theme.light" },
                    { mode: "dark", Icon: Moon, key: "common.theme.dark" },
                    { mode: "system", Icon: Monitor, key: "common.theme.system" },
                  ] as const
                ).map(({ mode, Icon, key }) => {
                  const active = currentThemeMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      id={`btn-client-theme-${mode}`}
                      data-testid={`btn-client-theme-${mode}`}
                      aria-pressed={active}
                      onClick={() => onChangeThemeMode?.(mode)}
                      className={`inline-flex min-h-[38px] sm:min-h-[40px] min-w-0 items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-[13px] sm:text-[14px] font-bold leading-tight cursor-pointer sm:px-2 ${
                        active
                          ? "bg-[#115E59] text-white shadow-xs"
                          : "text-[#111827] hover:bg-white"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
                      <span className="whitespace-nowrap">{t(language, key)}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 items-center gap-2 sm:gap-3 min-w-0">
            <label
              htmlFor="client-patient-select"
              className="flex shrink-0 items-center gap-1.5 text-[15px] font-bold text-[#111827]"
            >
              <UserRound className="h-5 w-5 shrink-0 text-[#115E59]" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">
                {t(language, "common.activeProfile")}:
              </span>
            </label>

            <select
              id="client-patient-select"
              aria-label={language === "th" ? "เลือกผู้ป่วย" : "Select patient"}
              value={activePatientId}
              onChange={(event) => onSelectPatient(event.target.value)}
              disabled={isLoadingOverviews && overviews.length === 0}
              className="min-h-[56px] sm:min-h-[48px] w-full min-w-0 flex-1 rounded-xl border-2 border-[#374151] bg-white px-3 py-1.5 text-[15px] sm:text-[16px] font-bold text-[#111827] focus:border-[#115E59] cursor-pointer sm:max-w-md sm:px-3.5"
            >
              {overviews.length === 0 ? (
                <option value="">
                  {isLoadingOverviews
                    ? t(language, "common.loading")
                    : language === "th"
                      ? "ไม่พบข้อมูลผู้ใช้งาน"
                      : "No profiles found"}
                </option>
              ) : (
                overviews.map((overview) => {
                  const name =
                    language === "th"
                      ? overview.patient.full_name_th
                      : overview.patient.full_name_en;
                  const ageText = t(language, "common.ageYears", {
                    age: overview.patient.age,
                  });
                  return (
                    <option
                      key={overview.patient.patient_id}
                      value={overview.patient.patient_id}
                    >
                      {`${name} (${ageText})`}
                    </option>
                  );
                })
              )}
            </select>
          </div>

          {onNavigate && (
            <nav
              aria-label={
                language === "th" ? "เมนูหลักด้านบน" : "Desktop navigation"
              }
              className="hidden lg:flex items-center gap-1.5 shrink-0"
            >
              {navModules.map((mod) => {
                const isActive = activeModuleId === mod.id;
                const label = language === "th" ? mod.label_th : mod.label_en;
                return (
                  <button
                    key={mod.id}
                    id={`desktop-nav-tab-${mod.id}`}
                    type="button"
                    onClick={() => onNavigate(mod.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex min-h-[46px] items-center justify-center rounded-xl border-2 px-4 py-2 text-[15px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? "border-[#115E59] bg-[#115E59] text-white shadow-xs"
                        : "border-[#CBD5E1] bg-[#FAFBF9] text-[#111827] hover:border-[#115E59] hover:bg-[#F0FDFA]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
