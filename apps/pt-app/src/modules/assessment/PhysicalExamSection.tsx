import * as React from "react";
import { Activity, AlertCircle, RotateCcw } from "lucide-react";
import type {
  AppliedDefault,
  ExerciseTier,
  ResolvedPTBaseline,
} from "@knee-oa/core-engine";
import { t, type Language } from "@knee-oa/ui-tokens";
import {
  MMT_QUAD_GRADE_OPTIONS,
  formatNullableMmtGrade,
  getMmtGradeOption,
} from "../../utils/clinicalFormatters";

export type MmtFieldKey =
  | "pt_mmt_quad"
  | "pt_mmt_hamstring"
  | "pt_mmt_hip_abd"
  | "pt_mmt_hip_ext"
  | "pt_mmt_calf";

export interface PhysicalExamValidationErrors {
  arom?: string;
  prom?: string;
}

export interface PhysicalExamSectionProps {
  mmtValues: Record<MmtFieldKey, number | null>;
  aromFlexInput: string;
  promFlexInput: string;
  muscleTight: "none" | "mild" | "moderate" | "severe" | null;
  funcPainStairs: number | null;
  maxAllowedTier: ExerciseTier | null;
  errors: PhysicalExamValidationErrors;
  resolvedPreview: {
    resolved: ResolvedPTBaseline;
    applied_defaults: AppliedDefault[];
    unmeasured_fields: string[];
  };
  language: Language;
  onChangeMmt: (field: MmtFieldKey, val: number | null) => void;
  onChangeAromFlex: (val: string) => void;
  onChangePromFlex: (val: string) => void;
  onChangeMuscleTight: (
    val: "none" | "mild" | "moderate" | "severe" | null
  ) => void;
  onChangeFuncPainStairs: (val: number | null) => void;
}

const MUSCLE_GROUPS: Array<{
  field: MmtFieldKey;
  i18nKey: string;
  isPrimary?: boolean;
}> = [
  { field: "pt_mmt_quad", i18nKey: "pt.mmt.quad", isPrimary: true },
  { field: "pt_mmt_hamstring", i18nKey: "pt.mmt.hamstring" },
  { field: "pt_mmt_hip_abd", i18nKey: "pt.mmt.hipAbd" },
  { field: "pt_mmt_hip_ext", i18nKey: "pt.mmt.hipExt" },
  { field: "pt_mmt_calf", i18nKey: "pt.mmt.calf" },
];

export { MMT_QUAD_GRADE_OPTIONS };
export const MMT_QUAD_GRADES = MMT_QUAD_GRADE_OPTIONS;
export const STAIRS_PAIN_SCORES: readonly number[] = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
];

export const TIGHTNESS_OPTIONS: Array<{
  value: "none" | "mild" | "moderate" | "severe";
  label_th: string;
  label_en: string;
}> = [
  { value: "none", label_th: "ไม่ตึงตัว", label_en: "None" },
  { value: "mild", label_th: "ตึงเล็กน้อย", label_en: "Mild" },
  { value: "moderate", label_th: "ตึงปานกลาง", label_en: "Moderate" },
  { value: "severe", label_th: "ตึงมาก", label_en: "Severe" },
];

export function PhysicalExamSection({
  mmtValues,
  aromFlexInput,
  promFlexInput,
  muscleTight,
  funcPainStairs,
  maxAllowedTier,
  errors,
  resolvedPreview,
  language,
  onChangeMmt,
  onChangeAromFlex,
  onChangePromFlex,
  onChangeMuscleTight,
  onChangeFuncPainStairs,
}: PhysicalExamSectionProps): React.ReactElement {
  const notRecordedLabel = t(language, "pt.common.notRecorded");

  const quadValue = mmtValues.pt_mmt_quad;
  const quadSelectedOpt =
    quadValue !== null ? getMmtGradeOption(quadValue) : null;

  const tightnessLabel = React.useMemo(() => {
    const val = resolvedPreview.resolved.pt_muscle_tight;
    if (val === null || val === undefined) return notRecordedLabel;
    const found = TIGHTNESS_OPTIONS.find((opt) => opt.value === val);
    if (!found) return String(val);
    return language === "th" ? found.label_th : found.label_en;
  }, [resolvedPreview.resolved.pt_muscle_tight, language, notRecordedLabel]);

  return (
    <section
      data-testid="physical-exam-section"
      className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-5"
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Activity className="h-4.5 w-4.5 text-[#0F766E]" />
          <h2 className="text-base font-bold text-[#0F172A]">
            {language === "th"
              ? "ผลการตรวจร่างกายและกำลังกล้ามเนื้อ (5 กลุ่มกล้ามเนื้อหลัก)"
              : "Physical Exam & Multi-Muscle MMT Matrix"}
          </h2>
        </div>
        <p className="text-xs text-[#475569]">
          {language === "th"
            ? "ประเมินเฉพาะรายการที่ได้ตรวจจริง หากรายการใดยังไม่ได้ตรวจให้เว้นว่างไว้ ระบบจะคงเป็นค่าว่างและใช้เส้นทางคัดกรองที่ปลอดภัย"
            : "Record only assessments actually tested. Untested fields remain blank cleanly with zero synthetic defaults."}
        </p>
      </div>

      {/* 1. Multi-Muscle MMT Matrix */}
      <div className="space-y-3">
        <div className="text-xs font-bold uppercase tracking-wide text-[#334155]">
          {language === "th"
            ? "กำลังกล้ามเนื้อรยางค์ล่าง (MMT 0–5 แบบมีขั้ว +/-)"
            : "Lower-Limb Manual Muscle Testing (0–5 with +/- scale)"}
        </div>

        <div className="space-y-3">
          {MUSCLE_GROUPS.map((group) => {
            const val = mmtValues[group.field];
            const selectedOpt = val !== null ? getMmtGradeOption(val) : null;

            return (
              <div
                key={group.field}
                data-testid={`mmt-group-${group.field}`}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#0F172A]">
                      {t(language, group.i18nKey)}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        selectedOpt
                          ? "bg-teal-100 text-teal-900"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {selectedOpt ? `${selectedOpt.label}/5` : notRecordedLabel}
                    </span>
                  </div>

                  {val !== null && (
                    <button
                      type="button"
                      id={`btn-clear-${group.field}`}
                      onClick={() => onChangeMmt(group.field, null)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>{language === "th" ? "ล้างค่า" : "Clear"}</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {MMT_QUAD_GRADE_OPTIONS.map((opt) => {
                    const isSelected =
                      selectedOpt !== null && selectedOpt.id === opt.id;
                    const buttonId = group.isPrimary
                      ? `mmt-grade-${opt.id}`
                      : `${group.field}-grade-${opt.id}`;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        id={buttonId}
                        aria-pressed={isSelected}
                        onClick={() =>
                          onChangeMmt(
                            group.field,
                            isSelected ? null : opt.value
                          )
                        }
                        className={`min-w-[36px] rounded-lg border px-2 py-1 text-xs font-bold transition-colors cursor-pointer ${
                          isSelected
                            ? "border-[#0D9488] bg-[#0D9488] text-white shadow-xs"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {group.isPrimary && (
                  <div
                    data-testid="mmt-selected-description"
                    className="text-xs text-[#475569]"
                  >
                    {quadSelectedOpt
                      ? language === "th"
                        ? `ระดับ ${quadSelectedOpt.label}/5 — ${quadSelectedOpt.desc_th}`
                        : `Grade ${quadSelectedOpt.label}/5 — ${quadSelectedOpt.desc_en}`
                      : language === "th"
                        ? "ยังไม่ได้ระบุระดับ — สามารถเว้นว่างไว้ได้"
                        : "Not graded yet — leave blank if not tested."}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Paired AROM & PROM Flexion */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="input-pt_arom_flex"
              className="text-xs font-bold text-[#334155]"
            >
              {language === "th"
                ? "มุมงอเข่าทำเอง (AROM Flexion °)"
                : "Active Knee Flexion ROM (AROM °)"}
            </label>
            {aromFlexInput.trim() !== "" && (
              <button
                type="button"
                id="btn-clear-pt_arom_flex"
                onClick={() => onChangeAromFlex("")}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {language === "th" ? "ล้างค่า" : "Clear"}
              </button>
            )}
          </div>
          <input
            id="input-pt_arom_flex"
            type="number"
            inputMode="numeric"
            value={aromFlexInput}
            onChange={(e) => onChangeAromFlex(e.target.value)}
            placeholder={
              language === "th" ? "เช่น 115 (เว้นว่างได้)" : "e.g. 115 (optional)"
            }
            className={`w-full rounded-lg border px-3 py-2 text-sm text-[#0F172A] focus:outline-none ${
              errors.arom
                ? "border-rose-400 bg-rose-50"
                : "border-slate-300 bg-white focus:border-[#0D9488]"
            }`}
          />
          {errors.arom && (
            <p className="flex items-center gap-1 text-[11px] font-medium text-rose-700">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.arom}</span>
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="input-pt_prom_flex"
              className="text-xs font-bold text-[#334155]"
            >
              {language === "th"
                ? "มุมงอเข่าผู้ตรวจช่วย (PROM Flexion °)"
                : "Passive Knee Flexion ROM (PROM °)"}
            </label>
            {promFlexInput.trim() !== "" && (
              <button
                type="button"
                id="btn-clear-pt_prom_flex"
                onClick={() => onChangePromFlex("")}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {language === "th" ? "ล้างค่า" : "Clear"}
              </button>
            )}
          </div>
          <input
            id="input-pt_prom_flex"
            type="number"
            inputMode="numeric"
            value={promFlexInput}
            onChange={(e) => onChangePromFlex(e.target.value)}
            placeholder={
              language === "th" ? "เช่น 120 (เว้นว่างได้)" : "e.g. 120 (optional)"
            }
            className={`w-full rounded-lg border px-3 py-2 text-sm text-[#0F172A] focus:outline-none ${
              errors.prom
                ? "border-rose-400 bg-rose-50"
                : "border-slate-300 bg-white focus:border-[#0D9488]"
            }`}
          />
          {errors.prom && (
            <p className="flex items-center gap-1 text-[11px] font-medium text-rose-700">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.prom}</span>
            </p>
          )}
        </div>
      </div>

      {/* 3. Muscle Tightness */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#334155]">
            {language === "th"
              ? "ความตึงตัวกล้ามเนื้อรอบข้อเข่า / แฮมสตริง"
              : "Muscle Tightness Status"}
          </span>
          {muscleTight !== null && (
            <button
              type="button"
              id="btn-clear-pt_muscle_tight"
              onClick={() => onChangeMuscleTight(null)}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              {language === "th" ? "ล้างค่า" : "Clear"}
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TIGHTNESS_OPTIONS.map((opt) => {
            const active = muscleTight === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                id={`tightness-${opt.value}`}
                onClick={() => onChangeMuscleTight(active ? null : opt.value)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                  active
                    ? "border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {language === "th" ? opt.label_th : opt.label_en}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Functional Stair Pain Score */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#334155]">
            {language === "th"
              ? "ระดับความปวดขณะขึ้นลงบันได (0–10)"
              : "Stair-Climbing Functional Pain (0–10)"}
          </span>
          {funcPainStairs !== null && (
            <button
              type="button"
              id="btn-clear-pt_func_pain_stairs"
              onClick={() => onChangeFuncPainStairs(null)}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              {language === "th" ? "ล้างค่า" : "Clear"}
            </button>
          )}
        </div>
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-11">
          {Array.from({ length: 11 }, (_, score) => {
            const active = funcPainStairs === score;
            return (
              <button
                key={score}
                type="button"
                id={`stairs-pain-${score}`}
                onClick={() =>
                  onChangeFuncPainStairs(active ? null : score)
                }
                className={`rounded-lg border py-1.5 text-xs font-bold cursor-pointer ${
                  active
                    ? "border-[#0D9488] bg-[#0D9488] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {score}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Blank-Safe Clinical Summary Preview */}
      <div
        data-testid="resolved-baseline-preview"
        className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#0F172A]">
            {language === "th"
              ? "สรุปค่าที่บันทึกจริง (5 กลุ่มกล้ามเนื้อและการตรวจเข่า)"
              : "Recorded Assessment Summary (5 Muscle Groups & Knee Exam)"}
          </div>
          <span className="text-[11px] font-medium text-[#64748B]">
            {language === "th"
              ? "— = ยังไม่ได้บันทึก"
              : "— = Not recorded"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3 lg:grid-cols-5">
          {MUSCLE_GROUPS.map((group) => {
            const mmtVal = resolvedPreview.resolved[group.field];
            return (
              <div key={group.field} data-testid={`summary-${group.field}`}>
                <span className="text-[#64748B] block">
                  {t(language, group.i18nKey)}
                </span>
                <span className="font-semibold text-[#0F172A]">
                  {mmtVal !== null
                    ? formatNullableMmtGrade(mmtVal, language)
                    : "—"}
                </span>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2.5 border-t border-slate-200 pt-2 text-xs sm:grid-cols-4">
          <div>
            <span className="text-[#64748B] block">
              {language === "th" ? "งอเข่าทำเอง (AROM)" : "AROM Flexion"}
            </span>
            <span className="font-semibold text-[#0F172A]">
              {resolvedPreview.resolved.pt_arom_flex !== null
                ? `${resolvedPreview.resolved.pt_arom_flex}°`
                : "—"}
            </span>
          </div>
          <div>
            <span className="text-[#64748B] block">
              {language === "th" ? "งอเข่าช่วยทำ (PROM)" : "PROM Flexion"}
            </span>
            <span className="font-semibold text-[#0F172A]">
              {resolvedPreview.resolved.pt_prom_flex !== null
                ? `${resolvedPreview.resolved.pt_prom_flex}°`
                : "—"}
            </span>
          </div>
          <div>
            <span className="text-[#64748B] block">
              {language === "th" ? "ความตึงกล้ามเนื้อ" : "Muscle Tightness"}
            </span>
            <span className="font-semibold text-[#0F172A]">
              {resolvedPreview.resolved.pt_muscle_tight !== null &&
              resolvedPreview.resolved.pt_muscle_tight !== undefined
                ? tightnessLabel
                : "—"}
            </span>
          </div>
          <div>
            <span className="text-[#64748B] block">
              {language === "th" ? "ปวดขึ้นลงบันได" : "Stair Pain"}
            </span>
            <span className="font-semibold text-[#0F172A]">
              {resolvedPreview.resolved.pt_func_pain_stairs_score !== null
                ? `${resolvedPreview.resolved.pt_func_pain_stairs_score}/10`
                : "—"}
            </span>
          </div>
        </div>

        <div className="text-[11px] text-[#475569] border-t border-slate-200 pt-2">
          {language === "th" ? "เพดานความหนักที่ตั้งไว้: " : "Selected Ceiling: "}
          <span className="font-semibold text-[#0F172A]">
            {maxAllowedTier !== null
              ? language === "th"
                ? `ระดับ ${maxAllowedTier}`
                : `Tier ${maxAllowedTier}`
              : "—"}
          </span>
        </div>
      </div>
    </section>
  );
}
