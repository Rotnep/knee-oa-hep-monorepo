import * as React from "react";
import {
  Calendar,
  Menu,
  Monitor,
  Moon,
  Pencil,
  Sun,
  UserPlus,
} from "lucide-react";
import { getConditionPlugin } from "@knee-oa/body-chart";
import type { PatientOverview } from "@knee-oa/shared-storage";
import {
  formatDisplayDate,
  t,
  type Language,
  type ThemeMode,
} from "@knee-oa/ui-tokens";
import type { AppModuleConfig, PTModuleId } from "../types";
import { formatPatientChartCode } from "../utils/clinicalFormatters";
import { PatientSearchCombobox } from "./PatientSearchCombobox";
import {
  AcuteSwellingBadge,
  ClinicalBaselineBadges,
  StatusBadge,
  TierBadge,
} from "./StatusBadge";

export interface PatientContextHeaderProps {
  activeOverview: PatientOverview | null;
  overviews?: PatientOverview[];
  isLoadingOverviews?: boolean;
  activeModule: AppModuleConfig;
  language: Language;
  themeMode?: ThemeMode;
  onChangeThemeMode?: (mode: ThemeMode) => void;
  onSelectPatient?: (patientId: string) => void;
  onOpenNewPatient: () => void;
  onEditPatient?: () => void;
  onOpenMobileMenu: () => void;
  onToggleLanguage?: () => void;
  onNavigate: (moduleId: PTModuleId, patientId?: string) => void;
}

function getConditionLabel(conditionId: string, language: Language): string {
  try {
    const plugin = getConditionPlugin(conditionId);
    return language === "th" ? plugin.name_th : plugin.name_en;
  } catch {
    return conditionId || "knee_oa";
  }
}

function getPatientInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "PT";
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function PatientContextHeader({
  activeOverview,
  overviews,
  isLoadingOverviews: _isLoadingOverviews = false,
  activeModule,
  language,
  themeMode,
  onChangeThemeMode,
  onSelectPatient,
  onOpenNewPatient,
  onEditPatient,
  onOpenMobileMenu,
  onToggleLanguage,
  onNavigate,
}: PatientContextHeaderProps): React.ReactElement {
  const currentThemeMode: ThemeMode = themeMode ?? "system";
  const handleCycleTheme = React.useCallback(() => {
    if (!onChangeThemeMode) return;
    const next: ThemeMode =
      currentThemeMode === "light"
        ? "dark"
        : currentThemeMode === "dark"
          ? "system"
          : "light";
    onChangeThemeMode(next);
  }, [currentThemeMode, onChangeThemeMode]);

  const patient = activeOverview?.patient ?? null;
  const baseline = activeOverview?.baseline ?? null;
  const latestLog = activeOverview?.latestLog ?? null;

  const comboboxOverviews = React.useMemo(() => {
    if (overviews && overviews.length > 0) return overviews;
    return activeOverview ? [activeOverview] : [];
  }, [overviews, activeOverview]);

  const primaryName = patient
    ? language === "th"
      ? patient.full_name_th
      : patient.full_name_en
    : "";
  const secondaryName = patient
    ? language === "th"
      ? patient.full_name_en
      : patient.full_name_th
    : "";

  const conditionName = patient
    ? getConditionLabel(patient.condition_id || "knee_oa", language)
    : "";

  const hasAcuteSwelling = Boolean(latestLog?.checkin.acute_swelling_warmth);
  const headerDateLabel = latestLog
    ? `${language === "th" ? "เช็กอาการล่าสุด:" : "Last check-in:"} ${formatDisplayDate(latestLog.checkin.date, language)}`
    : baseline?.assessed_at
      ? `${language === "th" ? "ตรวจประเมินล่าสุด:" : "Last assessment:"} ${formatDisplayDate(baseline.assessed_at, language)}`
      : null;

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-3.5 py-3 sm:px-6 lg:px-8">
        {/* Top Row: Mobile Drawer Trigger + Mobile/Tablet Patient Combobox + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label={language === "th" ? "เปิดเมนู" : "Open menu"}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0 flex-1 sm:max-w-sm lg:hidden">
              <PatientSearchCombobox
                overviews={comboboxOverviews}
                activePatientId={patient?.patient_id ?? ""}
                onSelectPatient={(pid) => onSelectPatient?.(pid)}
                language={language}
                mode="switcher"
                inputId="pt-header-patient-search"
                inputTestId="pt-header-patient-search"
                toggleTestId="pt-header-patient-dropdown-btn"
                listboxTestId="pt-header-patient-listbox"
                optionTestIdPrefix="pt-header-option"
                placeholder={
                  language === "th"
                    ? "ค้นหาหรือเลือกชื่อผู้ป่วย..."
                    : "Search or select patient..."
                }
              />
            </div>

            <div className="hidden lg:flex items-center gap-2 min-w-0">
              <span className="text-sm font-semibold text-[#0F172A] truncate">
                {language === "th"
                  ? activeModule.label_th
                  : activeModule.label_en}
              </span>
              <span className="text-xs text-[#64748B] truncate">
                —{" "}
                {language === "th"
                  ? activeModule.description_th
                  : activeModule.description_en}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onChangeThemeMode && (
              <button
                type="button"
                id="pt-header-theme-toggle"
                data-testid="pt-header-theme-toggle"
                onClick={handleCycleTheme}
                aria-label={`${t(language, "common.theme.label")}: ${t(language, `common.theme.${currentThemeMode}`)}`}
                title={`${t(language, "common.theme.label")}: ${t(language, `common.theme.${currentThemeMode}`)}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white h-9 shrink-0 px-2.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-slate-50 lg:hidden cursor-pointer"
              >
                {currentThemeMode === "dark" ? (
                  <Moon className="h-3.5 w-3.5 text-[#0D9488]" />
                ) : currentThemeMode === "light" ? (
                  <Sun className="h-3.5 w-3.5 text-[#0D9488]" />
                ) : (
                  <Monitor className="h-3.5 w-3.5 text-[#0D9488]" />
                )}
                <span className="hidden sm:inline">
                  {t(language, `common.theme.${currentThemeMode}`)}
                </span>
              </button>
            )}

            {onToggleLanguage && (
              <button
                type="button"
                data-testid="pt-header-lang-toggle"
                onClick={onToggleLanguage}
                aria-label={
                  language === "th"
                    ? "Switch language to English"
                    : "เปลี่ยนภาษาเป็นภาษาไทย"
                }
                className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-white h-9 shrink-0 px-2.5 py-2 text-xs font-bold text-[#0F172A] hover:bg-slate-50 lg:hidden cursor-pointer"
              >
                {language === "th" ? "TH / EN" : "EN / TH"}
              </button>
            )}

            {patient && activeModule.id === "dashboard" && (
              <button
                type="button"
                data-testid="pt-header-open-summary-btn"
                onClick={() => onNavigate("patient-summary", patient.patient_id)}
                className="hidden sm:inline-flex items-center rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[13px] font-medium text-[#0F172A] hover:bg-slate-50 cursor-pointer"
              >
                {language === "th" ? "ดูข้อมูลผู้ป่วย" : "View Summary"}
              </button>
            )}

            <button
              id="pt-new-patient-btn"
              data-testid="pt-new-patient-btn"
              type="button"
              onClick={onOpenNewPatient}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#0D9488] px-2.5 py-2 sm:px-3.5 text-[13px] font-semibold text-white shadow-xs hover:bg-[#0F766E] active:scale-[0.99]"
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              <span className="sr-only sm:not-sr-only">
                {language === "th" ? "+ เพิ่มผู้ป่วยใหม่" : "+ New Patient"}
              </span>
            </button>
          </div>
        </div>

        {/* Active Patient Identity + Paired Clinical Status Summary */}
        {patient && activeOverview ? (
          <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0D9488]/10 text-xs font-bold text-[#0F766E] ring-1 ring-[#0D9488]/20">
                {getPatientInitials(patient.full_name_en || patient.full_name_th)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    data-testid="pt-header-patient-name"
                    className="truncate text-[14.5px] font-semibold text-[#0F172A]"
                  >
                    {primaryName}
                  </span>
                  {secondaryName && secondaryName !== primaryName && (
                    <span className="hidden md:inline text-xs text-[#475569]">
                      ({secondaryName})
                    </span>
                  )}
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-[#475569]">
                    {formatPatientChartCode(patient.patient_id)}
                  </span>
                  {onEditPatient && (
                    <button
                      id="pt-edit-patient-btn"
                      data-testid="pt-edit-patient-btn"
                      type="button"
                      onClick={onEditPatient}
                      aria-label={
                        language === "th"
                          ? "แก้ไขโปรไฟล์ผู้ป่วย"
                          : "Edit patient profile"
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
                    >
                      <Pencil className="h-3 w-3 text-[#0D9488]" />
                      <span>
                        {language === "th" ? "แก้ไขโปรไฟล์" : "Edit Profile"}
                      </span>
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#475569]">
                  <span>
                    {t(language, "common.ageYears", { age: patient.age })}
                  </span>
                  <span className="text-slate-300">•</span>
                  <span
                    data-testid="pt-header-condition"
                    className="font-medium text-[#0F172A]"
                  >
                    {conditionName}
                  </span>
                  {headerDateLabel && (
                    <>
                      <span className="text-slate-300 hidden sm:inline">•</span>
                      <span
                        data-testid="pt-header-date-label"
                        className="hidden sm:inline-flex items-center gap-1 text-[#475569]"
                      >
                        <Calendar className="h-3 w-3 text-slate-400" />
                        <span>{headerDateLabel}</span>
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <TierBadge
                tier={baseline?.max_allowed_tier}
                language={language}
                size="md"
              />
              <StatusBadge
                status={activeOverview.latestStatus}
                language={language}
                size="md"
              />
              <ClinicalBaselineBadges
                baseline={baseline}
                language={language}
              />
              {hasAcuteSwelling && <AcuteSwellingBadge language={language} />}
            </div>
          </div>
        ) : (
          <div className="min-w-0 border-t border-slate-100 pt-2">
            <div className="text-[14.5px] font-semibold text-[#0F172A]">
              {language === "th"
                ? activeModule.label_th
                : activeModule.label_en}
            </div>
            <div className="text-xs text-[#475569]">
              {language === "th"
                ? "ยังไม่ได้เลือกผู้ป่วย"
                : "No active patient selected"}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
