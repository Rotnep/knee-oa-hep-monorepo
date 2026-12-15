import * as React from "react";
import {
  ChevronDown,
  ChevronUp,
  FileText,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import type { ExerciseTier } from "@knee-oa/core-engine";
import { TIER_DESCRIPTIONS, type Language } from "@knee-oa/ui-tokens";

export interface ExamExtraDraft {
  effusion_grade: string;
  crepitus: string;
  gait_pattern: string;
  special_tests: string;
}

export interface SafetyCeilingSectionProps {
  maxAllowedTier: ExerciseTier | null;
  tierRationale: string;
  clinicalNotes: string;
  examExtra: ExamExtraDraft;
  language: Language;
  onChangeTier: (tier: ExerciseTier | null) => void;
  onChangeTierRationale: (val: string) => void;
  onChangeClinicalNotes: (val: string) => void;
  onChangeExamExtra: (next: ExamExtraDraft) => void;
}

const TIERS: ExerciseTier[] = [1, 2, 3, 4];

export function SafetyCeilingSection({
  maxAllowedTier,
  tierRationale,
  clinicalNotes,
  examExtra,
  language,
  onChangeTier,
  onChangeTierRationale,
  onChangeClinicalNotes,
  onChangeExamExtra,
}: SafetyCeilingSectionProps): React.ReactElement {
  const [showExtraFields, setShowExtraFields] = React.useState<boolean>(false);

  return (
    <section
      data-testid="safety-ceiling-section"
      className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4.5 w-4.5 text-[#0F766E]" />
          <h2 className="text-base font-bold text-[#0F172A]">
            {language === "th"
              ? "เพดานความหนักท่าฝึกที่ปลอดภัยและบันทึกทางคลินิก"
              : "Exercise Intensity Ceiling & Clinical Notes"}
          </h2>
        </div>

        {maxAllowedTier !== null && (
          <button
            type="button"
            id="btn-clear-max-allowed-tier"
            onClick={() => onChangeTier(null)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>
              {language === "th" ? "ล้างค่า / ยังไม่กำหนด" : "Clear ceiling"}
            </span>
          </button>
        )}
      </div>

      {/* Clinician Safety Ceiling */}
      <div className="space-y-2.5">
        <div
          role="radiogroup"
          aria-label={
            language === "th"
              ? "เพดานระดับความหนักท่าฝึก"
              : "Exercise Intensity Ceiling"
          }
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        >
          {TIERS.map((tier) => {
            const meta = TIER_DESCRIPTIONS[tier];
            const selected = maxAllowedTier === tier;
            return (
              <button
                key={tier}
                type="button"
                role="radio"
                id={`tier-card-${tier}`}
                aria-checked={selected}
                onClick={() => onChangeTier(tier)}
                className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                  selected
                    ? "border-[#0D9488] bg-[#F0FDFA] ring-1 ring-[#0D9488]"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="text-xs font-bold text-[#0F172A]">
                  {language === "th" ? meta.short_th : meta.short_en}
                </div>
                <div className="mt-1 text-[11px] text-[#475569] leading-relaxed">
                  {language === "th"
                    ? meta.description_th
                    : meta.description_en}
                </div>
              </button>
            );
          })}
        </div>

        {maxAllowedTier === null && (
          <div
            data-testid="unassigned-tier-note"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-[#475569]"
          >
            {language === "th"
              ? "ยังไม่ได้กำหนดเพดานความหนัก — ระบบจะใช้ระดับ 1 ที่ปลอดภัยที่สุดชั่วคราวจนกว่าจะกำหนด"
              : "No ceiling set — system temporarily keeps exercises at safe Tier 1 until specified."}
          </div>
        )}
      </div>

      {/* Rationale & Clinical Notes */}
      <div className="space-y-3">
        <div>
          <label
            htmlFor="input-tier_rationale"
            className="mb-1 block text-xs font-semibold text-[#334155]"
          >
            {language === "th"
              ? "เหตุผลประกอบการกำหนดระดับความหนัก"
              : "Rationale for Safety Ceiling"}
          </label>
          <input
            id="input-tier_rationale"
            type="text"
            value={tierRationale}
            onChange={(e) => onChangeTierRationale(e.target.value)}
            placeholder={
              language === "th"
                ? "เช่น ข้อเข่ายังมีอาการบวมเล็กน้อย จึงจำกัดไม่เกินระดับ 2"
                : "e.g. Capped at Tier 2 while joint irritation settles"
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0F172A] focus:border-[#0D9488] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="input-clinical-notes"
            className="mb-1 block text-xs font-semibold text-[#334155]"
          >
            {language === "th"
              ? "บันทึกเพิ่มเติมสำหรับนักกายภาพบำบัด"
              : "Clinician Notes"}
          </label>
          <textarea
            id="input-clinical-notes"
            rows={2}
            value={clinicalNotes}
            onChange={(e) => onChangeClinicalNotes(e.target.value)}
            placeholder={
              language === "th"
                ? "บันทึกข้อควรระวังหรือแผนติดตามอาการครั้งถัดไป..."
                : "Precautions or follow-up plan..."
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0F172A] focus:border-[#0D9488] focus:outline-none"
          />
        </div>
      </div>

      {/* Collapsible Structured Exam Extra */}
      <div className="border-t border-slate-100 pt-3">
        <button
          type="button"
          id="btn-toggle-exam-extra"
          aria-expanded={showExtraFields}
          onClick={() => setShowExtraFields((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
        >
          <FileText className="h-3.5 w-3.5" />
          <span>
            {language === "th"
              ? "รายละเอียดการตรวจร่างกายเพิ่มเติม (บวม / เสียงกรอบแกรบ / ท่าเดิน / การทดสอบเฉพาะ)"
              : "Additional Structured Exam Fields (Effusion / Crepitus / Gait / Special Tests)"}
          </span>
          {showExtraFields ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {showExtraFields && (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="input-extra-effusion_grade"
                className="mb-1 block text-xs font-semibold text-[#334155]"
              >
                {language === "th" ? "ภาวะข้อบวม/น้ำในข้อ" : "Joint Effusion"}
              </label>
              <input
                id="input-extra-effusion_grade"
                type="text"
                value={examExtra.effusion_grade}
                onChange={(e) =>
                  onChangeExamExtra({
                    ...examExtra,
                    effusion_grade: e.target.value,
                  })
                }
                placeholder={language === "th" ? "เช่น ไม่มี / น้อย" : "none / mild"}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="input-extra-crepitus"
                className="mb-1 block text-xs font-semibold text-[#334155]"
              >
                {language === "th" ? "เสียงกรอบแกรบในข้อ" : "Crepitus"}
              </label>
              <input
                id="input-extra-crepitus"
                type="text"
                value={examExtra.crepitus}
                onChange={(e) =>
                  onChangeExamExtra({
                    ...examExtra,
                    crepitus: e.target.value,
                  })
                }
                placeholder={language === "th" ? "เช่น น้อย" : "none / mild"}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="input-extra-gait_pattern"
                className="mb-1 block text-xs font-semibold text-[#334155]"
              >
                {language === "th" ? "ลักษณะการเดิน" : "Gait Pattern"}
              </label>
              <input
                id="input-extra-gait_pattern"
                type="text"
                value={examExtra.gait_pattern}
                onChange={(e) =>
                  onChangeExamExtra({
                    ...examExtra,
                    gait_pattern: e.target.value,
                  })
                }
                placeholder={
                  language === "th" ? "เช่น เดินกะเผลกเลี่ยงลงน้ำหนัก" : "e.g. Antalgic gait"
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>

            <div>
              <label
                htmlFor="input-extra-special_tests"
                className="mb-1 block text-xs font-semibold text-[#334155]"
              >
                {language === "th" ? "การทดสอบเฉพาะทาง" : "Special Tests"}
              </label>
              <input
                id="input-extra-special_tests"
                type="text"
                value={examExtra.special_tests}
                onChange={(e) =>
                  onChangeExamExtra({
                    ...examExtra,
                    special_tests: e.target.value,
                  })
                }
                placeholder={
                  language === "th" ? "เช่น Patellar grind" : "e.g. Patellar grind"
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
