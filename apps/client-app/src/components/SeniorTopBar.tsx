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

export interface SeniorTopBarProps {
  language: Language;
  fontScale: FontScale;
  themeMode?: ThemeMode;
  activePatientId: string;
  overviews: PatientOverview[];
  isLoadingOverviews: boolean;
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
  onToggleFontScale,
  onToggleLanguage,
  onChangeThemeMode,
  onSelectPatient,
  onGoHome,
}: SeniorTopBarProps): React.ReactElement {
  const isXLarge = fontScale === "xlarge";
  const currentThemeMode: ThemeMode = themeMode ?? "system";

  const fontScaleLabel =
    language === "th"
      ? isXLarge
        ? "ใหญ่พิเศษ A+ (22px)"
        : "ปกติ (18px)"
      : isXLarge
        ? "Large A+"
        : "Normal";

  return (
    <header className="sm:sticky sm:top-0 z-20 w-full border-b-2 border-[#D1D5DB] bg-white shadow-sm">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-2 px-3 py-2 sm:gap-3.5 sm:px-5 sm:py-3.5 md:max-w-2xl lg:max-w-5xl lg:px-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex h-8 min-w-0 items-center gap-2.5 px-1 sm:hidden">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#115E59] text-white shadow-sm">
              <HeartPulse className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 truncate text-[1.1rem] font-bold leading-tight text-[#111827]">
              {t(language, "app.client.title")}
            </span>
          </div>

          <button
            type="button"
            id="btn-header-home"
            onClick={onGoHome}
            className="hidden sm:flex min-h-[56px] min-w-0 items-center gap-3 rounded-xl px-2 py-1 text-left hover:bg-[#F0FDFA] cursor-pointer"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#115E59] text-white shadow-sm">
              <HeartPulse className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[1.2rem] font-bold leading-snug text-[#111827] break-words">
                {t(language, "app.client.title")}
              </span>
              <span className="hidden text-[1rem] font-medium leading-snug text-[#1F2937] break-words sm:block">
                {t(language, "app.client.subtitle")}
              </span>
            </span>
          </button>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <div className="grid grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)] items-stretch gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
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
                className={`inline-flex min-h-[56px] min-w-0 items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-2 text-[1rem] font-bold leading-tight cursor-pointer sm:gap-2 sm:px-4 ${
                  isXLarge
                    ? "border-[#115E59] bg-[#115E59] text-white hover:bg-[#0F4C47]"
                    : "border-[#374151] bg-white text-[#111827] hover:border-[#115E59] hover:bg-[#F0FDFA]"
                }`}
              >
                <ALargeSmall className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="text-center break-words">{fontScaleLabel}</span>
                {!isXLarge && (
                  <span className="shrink-0 rounded-md border border-[#9CA3AF] bg-[#F3F4F6] px-1.5 py-0.5 font-extrabold text-[#111827] sm:px-2">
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
                className="inline-flex min-h-[56px] min-w-0 items-center justify-center gap-1.5 rounded-xl border-2 border-[#374151] bg-white px-2 py-2 text-[1rem] font-bold leading-tight text-[#111827] hover:border-[#115E59] hover:bg-[#F0FDFA] cursor-pointer sm:gap-2 sm:px-4"
              >
                <Languages className="h-5 w-5 shrink-0 text-[#115E59]" aria-hidden="true" />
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
            <div
              data-testid="client-theme-switcher"
              role="group"
              aria-label={t(language, "common.theme.label")}
              className="grid grid-cols-3 gap-1.5 rounded-xl border-2 border-[#9CA3AF] bg-[#F3F4F6] p-1"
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
                    className={`inline-flex min-h-[48px] min-w-0 items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-[0.85rem] font-bold leading-tight cursor-pointer sm:gap-1.5 sm:px-2 sm:text-[0.95rem] ${
                      active
                        ? "bg-[#115E59] text-white shadow-xs"
                        : "text-[#111827] hover:bg-white"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">{t(language, key)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <label
            htmlFor="client-patient-select"
            className="flex shrink-0 items-center gap-2 text-[1rem] font-bold text-[#111827]"
          >
            <UserRound className="h-5 w-5 shrink-0 text-[#115E59]" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">
              {t(language, "common.activeProfile")}:
            </span>
          </label>

          <select
            id="client-patient-select"
            value={activePatientId}
            onChange={(event) => onSelectPatient(event.target.value)}
            disabled={isLoadingOverviews && overviews.length === 0}
            className="min-h-[56px] w-full min-w-0 flex-1 rounded-xl border-2 border-[#374151] bg-white px-3 py-2 text-[1rem] font-bold text-[#111827] focus:border-[#115E59] cursor-pointer sm:px-4"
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
      </div>
    </header>
  );
}
