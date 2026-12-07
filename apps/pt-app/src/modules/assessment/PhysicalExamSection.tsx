import * as React from "react";
import { AlertCircle, CheckCircle2, Info, RotateCcw } from "lucide-react";
import type {
  AppliedDefault,
  MuscleTightnessLevel,
  ResolvedPTBaseline,
} from "@knee-oa/core-engine";
import { getPainLevelMeta, t, type Language } from "@knee-oa/ui-tokens";

export const MMT_QUAD_GRADES: readonly number[] = [
  0, 1, 2, 2.5, 3, 3.5, 4, 4.5, 5,
];

export const TIGHTNESS_OPTIONS: readonly ("none" | "mild" | "moderate" | "severe")[] = [
  "none",
  "mild",
  "moderate",
  "severe",
];

export const STAIRS_PAIN_SCORES: readonly number[] = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
];

export interface PhysicalExamValidationErrors {
  pt_arom_flex?: string;
  pt_prom_flex?: string;
}

export interface PhysicalExamSectionProps {
  mmtQuad: number | null;
  onMmtQuadChange: (val: number | null) => void;
  aromFlexInput: string;
  onAromFlexInputChange: (val: string) => void;
  promFlexInput: string;
  onPromFlexInputChange: (val: string) => void;
  muscleTight: "none" | "mild" | "moderate" | "severe" | null;
  onMuscleTightChange: (
    val: "none" | "mild" | "moderate" | "severe" | null
  ) => void;
  funcPainStairs: number | null;
  onFuncPainStairsChange: (val: number | null) => void;
  validationErrors: PhysicalExamValidationErrors;
  resolvedPreview: {
    resolved: ResolvedPTBaseline;
    applied_defaults: AppliedDefault[];
  };
  language: Language;
}

function DefaultInfoPill({
  field,
  appliedDefault,
  language,
}: {
  field: string;
  appliedDefault: AppliedDefault | undefined;
  language: Language;
}): React.JSX.Element | null {
  if (!appliedDefault) return null;
  return (
    <span
      data-testid={`default-pill-${field}`}
      title={language === "th" ? appliedDefault.reason_th : appliedDefault.reason_en}
      className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800"
    >
      <Info size={12} className="shrink-0 text-amber-600" />
      <span>
        {t(language, "pt.assess.conservativeDefaultBadge", {
          value: appliedDefault.display_value,
        })}
      </span>
    </span>
  );
}

function formatTightnessDisplay(
  value: MuscleTightnessLevel,
  language: Language
): string {
  if (value === false || value === "none") {
    return language === "th" ? "ไม่ตึง (None)" : "None";
  }
  if (value === "mild") {
    return language === "th" ? "เล็กน้อย (Mild)" : "Mild";
  }
  if (value === "severe") {
    return language === "th" ? "ตึงมาก (Severe)" : "Severe";
  }
  return language === "th" ? "ปานกลาง (Moderate)" : "Moderate";
}

export function PhysicalExamSection({
  mmtQuad,
  onMmtQuadChange,
  aromFlexInput,
  onAromFlexInputChange,
  promFlexInput,
  onPromFlexInputChange,
  muscleTight,
  onMuscleTightChange,
  funcPainStairs,
  onFuncPainStairsChange,
  validationErrors,
  resolvedPreview,
  language,
}: PhysicalExamSectionProps): React.JSX.Element {
  const defaultMap = React.useMemo(
    () => new Map(resolvedPreview.applied_defaults.map((d) => [d.field, d])),
    [resolvedPreview.applied_defaults]
  );

  const examDefaultKeys = [
    "pt_mmt_quad",
    "pt_arom_flex",
    "pt_prom_flex",
    "pt_muscle_tight",
    "pt_func_pain_stairs",
  ] as const;

  const activeExamDefaults = resolvedPreview.applied_defaults.filter((d) =>
    (examDefaultKeys as readonly string[]).includes(d.field)
  );

  const mmtHasCustomValue =
    mmtQuad !== null && !MMT_QUAD_GRADES.includes(mmtQuad);

  return (
    <div className="flex flex-col gap-5">
      {/* 1. Quadriceps MMT (0-5 with 0.5 half-grades) */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-sm font-semibold text-slate-900">
              {t(language, "pt.assess.mmtQuad")}
            </label>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
              0–5
            </span>
            <DefaultInfoPill
              field="pt_mmt_quad"
              appliedDefault={defaultMap.get("pt_mmt_quad")}
              language={language}
            />
          </div>

          <button
            id="btn-clear-pt_mmt_quad"
            type="button"
            onClick={() => onMmtQuadChange(null)}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
              mmtQuad === null
                ? "border-amber-300 bg-amber-50 text-amber-800"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
            }`}
          >
            <RotateCcw size={12} />
            <span>
              {language === "th"
                ? "เว้นว่าง / ใช้ค่าตั้งต้น"
                : "Leave Blank / Default"}
            </span>
          </button>
        </div>

        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label={t(language, "pt.assess.mmtQuad")}
        >
          {MMT_QUAD_GRADES.map((grade) => {
            const active = mmtQuad === grade;
            return (
              <button
                key={grade}
                id={`mmt-grade-${String(grade).replace(".", "_")}`}
                type="button"
                aria-pressed={active}
                onClick={() => onMmtQuadChange(grade)}
                className={`min-w-[46px] rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-teal-600 bg-teal-600 text-white shadow-2xs"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:bg-teal-50/60"
                }`}
              >
                {grade}/5
              </button>
            );
          })}
          {mmtHasCustomValue ? (
            <span className="inline-flex items-center rounded-lg border border-teal-600 bg-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white">
              {mmtQuad}/5
            </span>
          ) : null}
        </div>
      </div>

      {/* 2 & 3. Active & Passive Knee Flexion ROM */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* pt_arom_flex */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <label
              htmlFor="input-pt_arom_flex"
              className="text-sm font-semibold text-slate-900"
            >
              {t(language, "pt.assess.aromFlex")}
              <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                0–145°
              </span>
            </label>
            <button
              id="btn-clear-pt_arom_flex"
              type="button"
              onClick={() => onAromFlexInputChange("")}
              className="shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100"
            >
              {language === "th" ? "ล้างค่า" : "Clear"}
            </button>
          </div>

          <div className="relative flex items-center">
            <input
              id="input-pt_arom_flex"
              type="number"
              min={0}
              max={145}
              step={1}
              inputMode="numeric"
              value={aromFlexInput}
              onChange={(e) => onAromFlexInputChange(e.target.value)}
              placeholder={language === "th" ? "เว้นว่าง = 95°" : "Blank = 95°"}
              className={`w-full rounded-lg border bg-slate-50 py-2 pl-3 pr-9 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:outline-none ${
                validationErrors.pt_arom_flex
                  ? "border-red-500 focus:border-red-600"
                  : "border-slate-300 focus:border-teal-600"
              }`}
            />
            <span className="pointer-events-none absolute right-3 text-sm font-semibold text-slate-500">
              °
            </span>
          </div>

          {validationErrors.pt_arom_flex ? (
            <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600">
              <AlertCircle size={13} />
              <span>{validationErrors.pt_arom_flex}</span>
            </p>
          ) : null}

          <div className="mt-2 min-h-[22px]">
            <DefaultInfoPill
              field="pt_arom_flex"
              appliedDefault={defaultMap.get("pt_arom_flex")}
              language={language}
            />
          </div>
        </div>

        {/* pt_prom_flex */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="mb-2 flex items-start justify-between gap-2">
            <label
              htmlFor="input-pt_prom_flex"
              className="text-sm font-semibold text-slate-900"
            >
              {t(language, "pt.assess.promFlex")}
              <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                0–150°
              </span>
            </label>
            <button
              id="btn-clear-pt_prom_flex"
              type="button"
              onClick={() => onPromFlexInputChange("")}
              className="shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100"
            >
              {language === "th" ? "ล้างค่า" : "Clear"}
            </button>
          </div>

          <div className="relative flex items-center">
            <input
              id="input-pt_prom_flex"
              type="number"
              min={0}
              max={150}
              step={1}
              inputMode="numeric"
              value={promFlexInput}
              onChange={(e) => onPromFlexInputChange(e.target.value)}
              placeholder={language === "th" ? "เว้นว่าง = 100°" : "Blank = 100°"}
              className={`w-full rounded-lg border bg-slate-50 py-2 pl-3 pr-9 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:bg-white focus:outline-none ${
                validationErrors.pt_prom_flex
                  ? "border-red-500 focus:border-red-600"
                  : "border-slate-300 focus:border-teal-600"
              }`}
            />
            <span className="pointer-events-none absolute right-3 text-sm font-semibold text-slate-500">
              °
            </span>
          </div>

          {validationErrors.pt_prom_flex ? (
            <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600">
              <AlertCircle size={13} />
              <span>{validationErrors.pt_prom_flex}</span>
            </p>
          ) : null}

          <div className="mt-2 min-h-[22px]">
            <DefaultInfoPill
              field="pt_prom_flex"
              appliedDefault={defaultMap.get("pt_prom_flex")}
              language={language}
            />
          </div>
        </div>
      </div>

      {/* 4. Periarticular Muscle Tightness */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">
              {t(language, "pt.assess.muscleTight")}
            </span>
            <DefaultInfoPill
              field="pt_muscle_tight"
              appliedDefault={defaultMap.get("pt_muscle_tight")}
              language={language}
            />
          </div>

          <button
            id="btn-clear-pt_muscle_tight"
            type="button"
            onClick={() => onMuscleTightChange(null)}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100"
          >
            {language === "th" ? "ล้างค่า" : "Clear"}
          </button>
        </div>

        <div
          className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
          role="group"
          aria-label={t(language, "pt.assess.muscleTight")}
        >
          {TIGHTNESS_OPTIONS.map((opt) => {
            const active = muscleTight === opt;
            return (
              <button
                key={opt}
                id={`tightness-${opt}`}
                type="button"
                aria-pressed={active}
                onClick={() => onMuscleTightChange(opt)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "border-teal-600 bg-teal-600 text-white shadow-2xs"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:bg-teal-50/60"
                }`}
              >
                {t(language, `pt.assess.tight.${opt}`)}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Functional Pain During Stairs (0-10) */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-slate-900">
              {t(language, "pt.assess.funcStairs")}
            </span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
              0–10
            </span>
            <DefaultInfoPill
              field="pt_func_pain_stairs"
              appliedDefault={defaultMap.get("pt_func_pain_stairs")}
              language={language}
            />
          </div>

          <button
            id="btn-clear-pt_func_pain_stairs"
            type="button"
            onClick={() => onFuncPainStairsChange(null)}
            className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100"
          >
            {language === "th" ? "ล้างค่า" : "Clear"}
          </button>
        </div>

        <div
          className="grid grid-cols-6 gap-1.5 sm:grid-cols-11"
          role="group"
          aria-label={t(language, "pt.assess.funcStairs")}
        >
          {STAIRS_PAIN_SCORES.map((score) => {
            const active = funcPainStairs === score;
            const meta = getPainLevelMeta(score);
            return (
              <button
                key={score}
                id={`stairs-pain-${score}`}
                type="button"
                aria-pressed={active}
                onClick={() => onFuncPainStairsChange(score)}
                className="rounded-lg py-1.5 text-xs font-bold transition-colors"
                style={{
                  backgroundColor: active ? meta.text : "#F8FAFC",
                  color: active ? "#FFFFFF" : "#334155",
                  border: active
                    ? `1.5px solid ${meta.text}`
                    : "1px solid #E2E8F0",
                }}
              >
                {score}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live resolveBaselineWithDefaults(draftBaseline) Engine Preview */}
      <div
        data-testid="resolved-baseline-preview"
        className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
            <CheckCircle2 size={14} className="text-teal-600" />
            <span>
              {language === "th"
                ? "สรุปค่าที่ส่งเข้า Inference Engine แบบเรียลไทม์"
                : "Live Resolved Engine Inputs"}
            </span>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              activeExamDefaults.length > 0
                ? "border border-amber-200 bg-amber-50 text-amber-800"
                : "border border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {activeExamDefaults.length > 0
              ? language === "th"
                ? `ใช้ค่าตั้งต้นเชิงปลอดภัย ${activeExamDefaults.length} รายการ`
                : `${activeExamDefaults.length} conservative default(s) active`
              : language === "th"
                ? "กรอกค่าตรวจครบทุกช่อง"
                : "All exam fields clinician-measured"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[
            {
              key: "pt_mmt_quad",
              label: "Quad MMT",
              value: `${resolvedPreview.resolved.pt_mmt_quad}/5`,
            },
            {
              key: "pt_arom_flex",
              label: "AROM Flex",
              value: `${resolvedPreview.resolved.pt_arom_flex}°`,
            },
            {
              key: "pt_prom_flex",
              label: "PROM Flex",
              value: `${resolvedPreview.resolved.pt_prom_flex}°`,
            },
            {
              key: "pt_muscle_tight",
              label: "Tightness",
              value: formatTightnessDisplay(
                resolvedPreview.resolved.pt_muscle_tight,
                language
              ),
            },
            {
              key: "pt_func_pain_stairs",
              label: "Stairs Pain",
              value: `${resolvedPreview.resolved.pt_func_pain_stairs_score}/10`,
            },
            {
              key: "max_allowed_tier",
              label: "Max Ceiling",
              value: `Tier ${resolvedPreview.resolved.max_allowed_tier}`,
            },
          ].map((item) => {
            const isDefault = defaultMap.has(item.key);
            return (
              <div
                key={item.key}
                className="flex flex-col rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-slate-500">
                    {item.label}
                  </span>
                  <span
                    className={`rounded px-1 py-0.2 text-[10px] font-semibold ${
                      isDefault
                        ? "bg-amber-100 text-amber-800"
                        : "bg-teal-50 text-teal-700"
                    }`}
                  >
                    {isDefault
                      ? language === "th"
                        ? "ค่าตั้งต้น"
                        : "Default"
                      : language === "th"
                        ? "ตรวจจริง"
                        : "Measured"}
                  </span>
                </div>
                <span className="mt-0.5 text-xs font-bold text-slate-900">
                  {item.value}
                </span>
              </div>
            );
          })}
        </div>

        {activeExamDefaults.length > 0 ? (
          <ul className="mt-2.5 flex flex-col gap-1 border-t border-slate-200 pt-2">
            {activeExamDefaults.map((def) => (
              <li
                key={def.field}
                className="flex items-start gap-1.5 text-[11px] text-slate-600"
              >
                <span className="mt-0.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                <span>
                  <strong className="font-semibold text-slate-800">
                    {def.field}:
                  </strong>{" "}
                  {language === "th" ? def.reason_th : def.reason_en}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
