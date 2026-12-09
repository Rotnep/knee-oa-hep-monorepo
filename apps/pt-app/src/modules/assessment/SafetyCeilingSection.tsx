import * as React from "react";
import { Check, ChevronDown, ChevronRight, ShieldAlert, Stethoscope } from "lucide-react";
import type { ExerciseTier } from "@knee-oa/core-engine";
import { TIER_DESCRIPTIONS, t, type Language } from "@knee-oa/ui-tokens";

export interface ExamExtraDraft {
  effusion_grade: string;
  crepitus: string;
  gait_pattern: string;
  special_tests: string;
}

export interface SafetyCeilingSectionProps {
  maxAllowedTier: ExerciseTier;
  onMaxAllowedTierChange: (tier: ExerciseTier) => void;
  tierRationale: string;
  onTierRationaleChange: (value: string) => void;
  clinicalNotes: string;
  onClinicalNotesChange: (value: string) => void;
  examExtra: ExamExtraDraft;
  onExamExtraChange: (next: ExamExtraDraft) => void;
  preservedExtraEntries: Array<[string, unknown]>;
  language: Language;
}

const TIERS: readonly ExerciseTier[] = [1, 2, 3, 4];

const GRADE_OPTIONS: Array<{ value: string; label_en: string; label_th: string }> = [
  { value: "", label_en: "Not assessed", label_th: "ไม่ได้ประเมิน" },
  { value: "none", label_en: "None", label_th: "ไม่พบ" },
  { value: "mild", label_en: "Mild", label_th: "เล็กน้อย" },
  { value: "moderate", label_en: "Moderate", label_th: "ปานกลาง" },
  { value: "severe", label_en: "Severe", label_th: "มาก" },
];

export function SafetyCeilingSection({
  maxAllowedTier,
  onMaxAllowedTierChange,
  tierRationale,
  onTierRationaleChange,
  clinicalNotes,
  onClinicalNotesChange,
  examExtra,
  onExamExtraChange,
  preservedExtraEntries,
  language,
}: SafetyCeilingSectionProps): React.JSX.Element {
  const [isExtraOpen, setIsExtraOpen] = React.useState<boolean>(() =>
    Boolean(
      examExtra.effusion_grade ||
        examExtra.crepitus ||
        examExtra.gait_pattern ||
        examExtra.special_tests
    )
  );

  const filledExtraCount = [
    examExtra.effusion_grade,
    examExtra.crepitus,
    examExtra.gait_pattern,
    examExtra.special_tests,
  ].filter((v) => v.trim() !== "").length;

  return (
    <div className="flex flex-col gap-5">
      {/* Clinician Safety Ceiling (max_allowed_tier) */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <ShieldAlert size={17} className="text-teal-700" />
              <h3 className="text-sm font-bold text-slate-900">
                {t(language, "pt.assess.safetyCeilingTitle")}
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {t(language, "pt.assess.safetyCeilingHint")}
            </p>
          </div>
          <span className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">
            {language === "th"
              ? `ไม่เกินระดับ ${maxAllowedTier}`
              : `Up to Tier ${maxAllowedTier}`}
          </span>
        </div>

        <div
          className="grid grid-cols-1 gap-2.5 md:grid-cols-2"
          role="radiogroup"
          aria-label={t(language, "pt.assess.safetyCeilingTitle")}
        >
          {TIERS.map((tier) => {
            const desc = TIER_DESCRIPTIONS[tier];
            const selected = maxAllowedTier === tier;
            return (
              <button
                key={tier}
                id={`tier-card-${tier}`}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onMaxAllowedTierChange(tier)}
                className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                  selected
                    ? "border-2 border-teal-600 bg-teal-50/70 shadow-xs"
                    : "border border-slate-200 bg-slate-50/60 hover:border-teal-300 hover:bg-white"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold ${
                        selected
                          ? "bg-teal-600 text-white"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {language === "th" ? `ระดับ ${tier}` : `Tier ${tier}`}
                    </span>
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full border ${
                        selected
                          ? "border-teal-600 bg-teal-600 text-white"
                          : "border-slate-300 bg-white text-transparent"
                      }`}
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>
                  </div>

                  <div className="mt-2 text-xs font-bold text-slate-900">
                    {language === "th" ? desc.title_th : desc.title_en}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    {language === "th" ? desc.description_th : desc.description_en}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Tier Rationale & Clinical Notes */}
        <div className="mt-4 grid grid-cols-1 gap-3">
          <div>
            <label
              htmlFor="input-tier_rationale"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              {language === "th"
                ? "เหตุผลทางคลินิกในการกำหนดระดับความหนัก"
                : "Clinical Rationale for Intensity Ceiling"}
            </label>
            <input
              id="input-tier_rationale"
              type="text"
              value={tierRationale}
              onChange={(e) => onTierRationaleChange(e.target.value)}
              placeholder={
                language === "th"
                  ? "เช่น กำลังกล้ามเนื้อเกรด 3+/5 และยังกดเจ็บขอบข้อด้านใน จึงจำกัดไม่เกินระดับ 2..."
                  : "e.g. Quad MMT 3+/5 with medial joint line tenderness; limit to Tier 2..."
              }
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="input-clinical_notes"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              {t(language, "pt.assess.clinicalNotes")}
            </label>
            <textarea
              id="input-clinical_notes"
              rows={2}
              value={clinicalNotes}
              onChange={(e) => onClinicalNotesChange(e.target.value)}
              placeholder={
                language === "th"
                  ? "เป้าหมายการรักษา คำแนะนำเฉพาะราย หรือกำหนดนัดประเมินซ้ำ..."
                  : "Reassessment criteria, joint protection cues, and progression goals..."
              }
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Collapsible Extensible Exam Accordion */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <button
          id="btn-toggle-exam-extra"
          type="button"
          aria-expanded={isExtraOpen}
          onClick={() => setIsExtraOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 bg-slate-50/80 px-4 py-3 text-left transition-colors hover:bg-slate-100/80"
        >
          <div className="flex items-center gap-2">
            <Stethoscope size={15} className="text-slate-600" />
            <span className="text-xs font-bold uppercase tracking-wide text-slate-800">
              {t(language, "pt.assess.extraTitle")}
            </span>
            {filledExtraCount > 0 ? (
              <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                {filledExtraCount}
              </span>
            ) : null}
          </div>
          {isExtraOpen ? (
            <ChevronDown size={16} className="text-slate-500" />
          ) : (
            <ChevronRight size={16} className="text-slate-500" />
          )}
        </button>

        {isExtraOpen ? (
          <div
            data-testid="exam-extra-panel"
            className="grid grid-cols-1 gap-3 border-t border-slate-200 p-4"
          >
            <div>
              <label
                htmlFor="input-extra-effusion_grade"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                {t(language, "pt.assess.extraEffusion")}
              </label>
              <select
                id="input-extra-effusion_grade"
                value={examExtra.effusion_grade}
                onChange={(e) =>
                  onExamExtraChange({
                    ...examExtra,
                    effusion_grade: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {GRADE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {language === "th" ? opt.label_th : opt.label_en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="input-extra-crepitus"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                {t(language, "pt.assess.extraCrepitus")}
              </label>
              <select
                id="input-extra-crepitus"
                value={examExtra.crepitus}
                onChange={(e) =>
                  onExamExtraChange({
                    ...examExtra,
                    crepitus: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {GRADE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {language === "th" ? opt.label_th : opt.label_en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="input-extra-gait_pattern"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                {t(language, "pt.assess.extraGait")}
              </label>
              <input
                id="input-extra-gait_pattern"
                type="text"
                value={examExtra.gait_pattern}
                onChange={(e) =>
                  onExamExtraChange({
                    ...examExtra,
                    gait_pattern: e.target.value,
                  })
                }
                placeholder={
                  language === "th"
                    ? "เช่น เดินกะเผลกเล็กน้อย (Antalgic gait)"
                    : "e.g. Mild antalgic gait, reduced stance phase"
                }
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="input-extra-special_tests"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                {t(language, "pt.assess.extraSpecialTests")}
              </label>
              <input
                id="input-extra-special_tests"
                type="text"
                value={examExtra.special_tests}
                onChange={(e) =>
                  onExamExtraChange({
                    ...examExtra,
                    special_tests: e.target.value,
                  })
                }
                placeholder={
                  language === "th"
                    ? "เช่น Patellar grind (+), McMurray (-)"
                    : "e.g. Patellar grind (+), Lachman (-), McMurray (-)"
                }
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>

            {preservedExtraEntries.length > 0 ? (
              <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <span className="text-[11px] font-semibold text-slate-600">
                  {language === "th"
                    ? "ข้อมูลตรวจเพิ่มเติมอื่นๆ ที่บันทึกไว้:"
                    : "Additional Recorded Extra Fields:"}
                </span>
                <div className="mt-1 flex flex-wrap gap-2">
                  {preservedExtraEntries.map(([key, val]) => (
                    <span
                      key={key}
                      className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700"
                    >
                      <span className="font-semibold">{key}:</span>{" "}
                      {String(val)}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
