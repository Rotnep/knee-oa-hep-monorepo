import * as React from "react";
import { CheckCircle2, Info } from "lucide-react";
import type { InferenceResult } from "@knee-oa/core-engine";
import { t, type Language } from "@knee-oa/ui-tokens";
import {
  formatAppliedDefaultReason,
  formatAppliedDefaultValue,
  formatBaselineFieldName,
  formatMmtGrade,
} from "../../utils/clinicalFormatters";

export interface AppliedDefaultsPanelProps {
  result: InferenceResult;
  language: Language;
}

function formatTightnessSummary(value: string, language: Language): string {
  const norm = value.trim().toLowerCase();
  if (norm === "mild" || norm === "none") {
    return language === "th" ? "น้อย" : "Mild";
  }
  if (norm === "severe") {
    return language === "th" ? "ตึงมาก" : "Severe";
  }
  return language === "th" ? "ปานกลาง" : "Moderate";
}

export function AppliedDefaultsPanel({
  result,
  language,
}: AppliedDefaultsPanelProps): React.ReactElement {
  const { applied_defaults: defaults, resolved_baseline: resolved } = result;

  return (
    <section
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      data-testid="applied-defaults-panel"
    >
      <div className="flex items-start gap-2.5">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
            defaults.length > 0
              ? "bg-amber-50 text-amber-700"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {defaults.length > 0 ? (
            <Info className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
        </span>
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            {t(language, "pt.audit.defaultsUsed")}
          </h3>
          <p className="text-xs text-slate-500">
            {defaults.length > 0
              ? language === "th"
                ? `ยังไม่ได้ระบุผลตรวจ ${defaults.length} รายการ ระบบจึงใช้ค่าปลอดภัยเบื้องต้นดังนี้`
                : `${defaults.length} unmeasured item(s) currently use safe preliminary values:`
              : language === "th"
                ? "บันทึกผลตรวจร่างกายครบทุกรายการแล้ว"
                : "All physical exam baseline items recorded by clinician"}
          </p>
        </div>
      </div>

      {defaults.length > 0 ? (
        <div
          className="mt-4 flex flex-col gap-2.5"
          data-testid="applied-defaults-list"
        >
          {defaults.map((item) => (
            <div
              key={item.field}
              data-testid={`audit-default-${item.field}`}
              className="rounded-lg border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-amber-950">
                  {formatBaselineFieldName(item.field, language)}
                </span>
                <span className="inline-flex items-center rounded-full border border-amber-300 bg-white px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                  {formatAppliedDefaultValue(item, language)}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-amber-900/90">
                {formatAppliedDefaultReason(item, language)}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
            <span className="text-slate-600">
              {language === "th"
                ? "กำลังกล้ามเนื้อหน้าขา (Quad MMT)"
                : "Quadriceps Strength (Quad MMT)"}
            </span>
            <strong className="tabular-nums text-slate-900">
              {formatMmtGrade(resolved.pt_mmt_quad)}/5
            </strong>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
            <span className="text-slate-600">
              {language === "th"
                ? "องศางอเข่า (AROM / PROM)"
                : "Knee Flexion (AROM / PROM)"}
            </span>
            <strong className="tabular-nums text-slate-900">
              {resolved.pt_arom_flex}° / {resolved.pt_prom_flex}°
            </strong>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
            <span className="text-slate-600">
              {language === "th"
                ? "ความตึงกล้ามเนื้อรอบเข่า"
                : "Muscle Tightness"}
            </span>
            <strong className="text-slate-900">
              {formatTightnessSummary(
                String(resolved.pt_muscle_tight),
                language
              )}
            </strong>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
            <span className="text-slate-600">
              {language === "th"
                ? "อาการปวดขณะขึ้น-ลงบันได"
                : "Pain When Using Stairs"}
            </span>
            <strong className="tabular-nums text-slate-900">
              {resolved.pt_func_pain_stairs_score}/10
            </strong>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-teal-900 sm:col-span-2">
            <span className="font-medium">
              {language === "th"
                ? "เพดานความหนักจากนักกายภาพบำบัด"
                : "Clinician Intensity Ceiling"}
            </span>
            <strong>
              {language === "th"
                ? `ระดับ ${resolved.max_allowed_tier}`
                : `Tier ${resolved.max_allowed_tier}`}
            </strong>
          </div>
        </div>
      )}
    </section>
  );
}
