import * as React from "react";
import { Calendar, Menu, UserPlus } from "lucide-react";
import { getConditionPlugin } from "@knee-oa/body-chart";
import type { PatientOverview } from "@knee-oa/shared-storage";
import { formatDisplayDate, t, type Language } from "@knee-oa/ui-tokens";
import type { AppModuleConfig, PTModuleId } from "../types";
import { AcuteSwellingBadge, StatusBadge, TierBadge } from "./StatusBadge";

export interface PatientContextHeaderProps {
  activeOverview: PatientOverview | null;
  activeModule: AppModuleConfig;
  language: Language;
  onOpenNewPatient: () => void;
  onOpenMobileMenu: () => void;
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
  activeModule,
  language,
  onOpenNewPatient,
  onOpenMobileMenu,
  onNavigate,
}: PatientContextHeaderProps): React.ReactElement {
  const patient = activeOverview?.patient ?? null;
  const baseline = activeOverview?.baseline ?? null;
  const latestLog = activeOverview?.latestLog ?? null;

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

  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Left: Mobile trigger + Active Patient Context */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label={language === "th" ? "เปิดเมนู" : "Open menu"}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:bg-slate-50 lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          {patient && activeOverview ? (
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
              {/* Patient Identity */}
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
                      <span className="hidden xl:inline text-xs text-[#475569]">
                        ({secondaryName})
                      </span>
                    )}
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#475569]">
                      {patient.patient_id}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[#475569]">
                    <span>
                      {t(language, "common.ageYears", { age: patient.age })}
                      {patient.sex ? ` · ${patient.sex}` : ""}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span
                      data-testid="pt-header-condition"
                      className="font-medium text-[#0F172A]"
                    >
                      {conditionName}
                    </span>
                    {latestLog && (
                      <>
                        <span className="text-slate-300 hidden sm:inline">•</span>
                        <span className="hidden sm:inline-flex items-center gap-1 text-[#475569]">
                          <Calendar className="h-3 w-3 text-slate-400" />
                          <span>
                            {formatDisplayDate(latestLog.checkin.date, language)}
                          </span>
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Clinical Badges: Tier Ceiling & Safety Status */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="hidden md:inline text-[11px] font-medium text-[#475569]">
                    {t(language, "pt.header.safetyCeiling")}:
                  </span>
                  <TierBadge
                    tier={baseline?.max_allowed_tier}
                    language={language}
                    size="md"
                  />
                </div>

                <StatusBadge
                  status={activeOverview.latestStatus}
                  language={language}
                  size="md"
                />

                {hasAcuteSwelling && <AcuteSwellingBadge language={language} />}
              </div>
            </div>
          ) : (
            <div className="min-w-0">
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

        {/* Right: Quick Module Shortcut + New Patient CTA */}
        <div className="flex items-center gap-2">
          {patient && activeModule.id === "dashboard" && (
            <button
              type="button"
              onClick={() => onNavigate("assessment", patient.patient_id)}
              className="hidden md:inline-flex items-center rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-[13px] font-medium text-[#0F172A] hover:bg-slate-50"
            >
              {t(language, "pt.dashboard.action.assess")}
            </button>
          )}

          <button
            id="pt-new-patient-btn"
            data-testid="pt-new-patient-btn"
            type="button"
            onClick={onOpenNewPatient}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-[13px] font-semibold text-white shadow-xs hover:bg-[#0F766E] active:scale-[0.99]"
          >
            <UserPlus className="h-4 w-4 shrink-0" />
            <span>
              {language === "th" ? "+ เพิ่มผู้ป่วยใหม่" : "+ New Patient"}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
