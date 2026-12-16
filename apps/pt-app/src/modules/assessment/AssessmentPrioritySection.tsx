import * as React from "react";
import { RotateCcw, Target } from "lucide-react";
import {
  ASSESSMENT_PRIORITIES,
  type AssessmentPriority,
} from "@knee-oa/core-engine";
import { t, type Language } from "@knee-oa/ui-tokens";

export type MovementPreference = "auto" | "isolated" | "compound";

export interface AssessmentPrioritySectionProps {
  primaryPriority: AssessmentPriority | null;
  secondaryPriority: AssessmentPriority | null;
  movementPreference: MovementPreference | null;
  language: Language;
  onChangePrimary: (next: AssessmentPriority | null) => void;
  onChangeSecondary: (next: AssessmentPriority | null) => void;
  onChangeMovementPreference: (next: MovementPreference | null) => void;
}

export function AssessmentPrioritySection({
  primaryPriority,
  secondaryPriority,
  movementPreference,
  language,
  onChangePrimary,
  onChangeSecondary,
  onChangeMovementPreference,
}: AssessmentPrioritySectionProps): React.ReactElement {
  return (
    <section
      data-testid="assessment-priority-section"
      className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Target className="h-4.5 w-4.5 text-[#0F766E]" />
          <h2 className="text-base font-bold text-[#0F172A]">
            {t(language, "pt.priority.title")}
          </h2>
        </div>

        {(primaryPriority !== null ||
          secondaryPriority !== null ||
          movementPreference !== null) && (
          <button
            type="button"
            id="btn-clear-priority"
            onClick={() => {
              onChangePrimary(null);
              onChangeSecondary(null);
              onChangeMovementPreference(null);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{language === "th" ? "ล้างค่าทั้งหมด" : "Clear"}</span>
          </button>
        )}
      </div>

      {/* Primary Priority Cards */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-[#334155]">
          {language === "th"
            ? "เป้าหมายหลักอันดับ 1 (ใช้คัดเลือกกลุ่มท่าฝึกที่เจาะจงขึ้น)"
            : "Primary Rehabilitation Priority"}
        </label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ASSESSMENT_PRIORITIES.map((priority) => {
            const active = primaryPriority === priority;
            return (
              <button
                key={priority}
                type="button"
                id={`priority-primary-${priority}`}
                onClick={() => {
                  const next = active ? null : priority;
                  onChangePrimary(next);
                  if (next && secondaryPriority === next) {
                    onChangeSecondary(null);
                  }
                }}
                className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "border-[#0D9488] bg-[#F0FDFA] text-[#0F766E] ring-1 ring-[#0D9488]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {t(language, `pt.priority.${priority}`)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Secondary Priority + Movement Preference */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
        <div>
          <label
            htmlFor="select-secondary-priority"
            className="mb-1.5 block text-xs font-semibold text-[#334155]"
          >
            {language === "th"
              ? "เป้าหมายรองอันดับ 2 (ไม่บังคับ)"
              : "Secondary Priority (Optional)"}
          </label>
          <select
            id="select-secondary-priority"
            value={secondaryPriority ?? ""}
            onChange={(e) =>
              onChangeSecondary(
                (e.target.value || null) as AssessmentPriority | null
              )
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F172A]"
          >
            <option value="">
              {language === "th" ? "ไม่ได้กำหนด" : "Not specified"}
            </option>
            {ASSESSMENT_PRIORITIES.filter((p) => p !== primaryPriority).map(
              (p) => (
                <option key={p} value={p}>
                  {t(language, `pt.priority.${p}`)}
                </option>
              )
            )}
          </select>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#334155]">
            {language === "th"
              ? "รูปแบบท่าออกกำลังกายที่ต้องการเน้น"
              : "Preferred Movement Pattern"}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(["auto", "isolated", "compound"] as const).map((pref) => {
              const active = movementPreference === pref;
              return (
                <button
                  key={pref}
                  type="button"
                  id={`pref-movement-${pref}`}
                  onClick={() =>
                    onChangeMovementPreference(active ? null : pref)
                  }
                  className={`flex-1 min-w-[96px] rounded-lg border px-2.5 py-2 text-center text-xs leading-snug font-semibold whitespace-normal break-words cursor-pointer ${
                    active
                      ? "border-[#0F172A] bg-[#0F172A] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {t(language, `pt.priority.movement.${pref}`)}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
