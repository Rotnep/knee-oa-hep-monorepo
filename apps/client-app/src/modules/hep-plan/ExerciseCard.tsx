import * as React from "react";
import { AlertCircle, CheckCircle2, Circle } from "lucide-react";
import {
  getExerciseById,
  type Exercise,
  type ResolvedPTBaseline,
} from "@knee-oa/core-engine";
import { TIER_DESCRIPTIONS, t, type Language } from "@knee-oa/ui-tokens";
import { ExerciseHoldTimer } from "./ExerciseHoldTimer";

export interface ExerciseCardProps {
  exercise: Exercise;
  index: number;
  isCompleted: boolean;
  isToggling: boolean;
  language: Language;
  baseline?: ResolvedPTBaseline | null;
  onToggleComplete: (exerciseId: string) => void;
}

export function ExerciseCard({
  exercise,
  index,
  isCompleted,
  isToggling,
  language,
  baseline = null,
  onToggleComplete,
}: ExerciseCardProps): React.ReactElement {
  const tierMeta = TIER_DESCRIPTIONS[exercise.tier];
  const primaryTitle = language === "th" ? exercise.name_th : exercise.name_en;
  const secondaryTitle = language === "th" ? exercise.name_en : "";
  const steps = language === "th" ? exercise.steps_th : exercise.steps_en;
  const precautionText =
    language === "th" ? exercise.precaution_th : exercise.precaution;

  const catalogExercise = React.useMemo(
    () => getExerciseById(exercise.id),
    [exercise.id]
  );
  const imageUrl = exercise.image_url || catalogExercise?.image_url || "";
  const imageAlt =
    language === "th"
      ? exercise.image_alt_th || catalogExercise?.image_alt_th || primaryTitle
      : exercise.image_alt_en || catalogExercise?.image_alt_en || primaryTitle;

  const dosageItems = [
    {
      key: "reps",
      label: t(language, "client.hep.dosage.reps"),
      value:
        language === "th"
          ? exercise.dosage_badges.reps_th
          : exercise.dosage_badges.reps_en,
    },
    {
      key: "sets",
      label: t(language, "client.hep.dosage.sets"),
      value:
        language === "th"
          ? exercise.dosage_badges.sets_th
          : exercise.dosage_badges.sets_en,
    },
    {
      key: "hold",
      label: t(language, "client.hep.dosage.hold"),
      value:
        language === "th"
          ? exercise.dosage_badges.hold_th
          : exercise.dosage_badges.hold_en,
    },
    {
      key: "freq",
      label: t(language, "client.hep.dosage.freq"),
      value:
        language === "th"
          ? exercise.dosage_badges.freq_th
          : exercise.dosage_badges.freq_en,
    },
  ];

  const holdLabelText =
    language === "th"
      ? exercise.dosage_badges.hold_th
      : exercise.dosage_badges.hold_en;

  return (
    <article
      data-testid={`exercise-card-${exercise.id}`}
      data-exercise-tier={exercise.tier}
      data-completed={isCompleted ? "true" : "false"}
      className={`flex h-full flex-col justify-between gap-5 rounded-2xl border-2 bg-white p-5 sm:p-6 shadow-xs transition-colors ${
        isCompleted ? "border-[#047857]" : "border-[#D1D5DB]"
      }`}
    >
      <div className="space-y-5">
        {/* Header: Exercise Number, Tier Pill, Title & Subtitle */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center rounded-full border-2 border-[#0F766E] bg-[#F0FDFA] px-4 py-1.5 font-bold text-[#115E59] text-[1em]">
              {language === "th"
                ? `ท่าที่ ${index + 1}`
                : `Exercise ${index + 1}`}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {(exercise.pt_pinned || exercise.pt_custom_dosage_applied) && (
                <span
                  data-testid={`pt-customized-pill-${exercise.id}`}
                  className="inline-flex items-center rounded-full border-2 border-[#0F766E] bg-[#0F766E] px-3.5 py-1.5 font-bold text-white text-[0.95em]"
                >
                  {language === "th"
                    ? "ปรับเฉพาะคุณโดยนักกายภาพฯ"
                    : "Customized by Your PT"}
                </span>
              )}
              <span
                data-testid={`exercise-tier-pill-${exercise.id}`}
                className="inline-flex items-center rounded-full border-2 border-[#CBD5E1] bg-[#F8FAFC] px-4 py-1.5 font-bold text-[#111827] text-[1em]"
              >
                {language === "th" ? tierMeta.short_th : tierMeta.short_en}
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="font-bold text-[#111827] text-[1.3em] leading-[1.35] break-words">
              {primaryTitle}
            </h3>
            {secondaryTitle && (
              <p className="font-medium text-[#374151] text-[1em] leading-[1.4] break-words">
                {secondaryTitle}
              </p>
            )}
          </div>
        </div>

        {/* Compact 2-Item Paired Dosage Badges */}
        <div
          className="grid grid-cols-2 gap-3"
          aria-label={language === "th" ? "ขนาดการฝึก" : "Exercise Dosage"}
        >
          {dosageItems.map((item) => (
            <div
              key={item.key}
              data-testid={`dosage-${exercise.id}-${item.key}`}
              className="min-w-0 rounded-xl border-2 border-[#E5E7EB] bg-[#FAFBF9] p-3.5 space-y-1"
            >
              <div className="font-semibold text-[#374151] text-[0.95em] leading-[1.3]">
                {item.label}
              </div>
              <div className="font-bold text-[#111827] text-[1.05em] leading-[1.35] break-words">
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {/* High-Visibility Anatomical Exercise Illustration */}
        {imageUrl && (
          <div
            data-testid={`exercise-illustration-${exercise.id}`}
            className="overflow-hidden rounded-2xl border-2 border-[#99F6E4] bg-[#F8FAFC] p-3"
          >
            <img
              data-testid={`exercise-image-${exercise.id}`}
              src={imageUrl}
              alt={imageAlt}
              className="mx-auto block h-auto w-full max-w-[380px] rounded-xl object-contain"
            />
          </div>
        )}

        {/* Pain-Free / Comfort-Guided Movement Cue */}
        {(() => {
          const extraCues: string[] = [];
          if (baseline?.pt_deformity === "recurvatum") {
            extraCues.push(
              language === "th"
                ? "ระวังพิเศษ: เหยียดเข่าให้ตรงพอดี ไม่ดันเข่าแอ่นไปด้านหลัง"
                : "Caution: straighten comfortably without locking or pushing the knee backward."
            );
          }
          if (baseline?.pt_pain_free_flex_max_deg != null) {
            extraCues.push(
              language === "th"
                ? `คำแนะนำนักกายภาพฯ: งอเข่าเบาๆ ไม่เกินช่วงที่สบาย (${baseline.pt_pain_free_flex_max_deg}°)`
                : `PT note: keep knee bending gentle within your comfortable limit (${baseline.pt_pain_free_flex_max_deg}°).`
            );
          }
          if (
            baseline?.pt_surgical_history?.post_op_phase === "acute_early" ||
            baseline?.pt_surgical_history?.post_op_phase === "subacute"
          ) {
            extraCues.push(
              language === "th"
                ? "ระยะฟื้นฟูหลังผ่าตัด: ขยับช้าๆ เบาๆ เฉพาะช่วงที่สบายตามคำแนะนำ"
                : "Post-op recovery: move slowly within your comfortable advised range."
            );
          }
          return (
            <div
              data-testid="exercise-rom-comfort-cue"
              className="rounded-xl border-2 border-[#0F766E] bg-[#F0FDFA] px-4 py-3.5 space-y-1.5"
            >
              <p className="text-[1em] font-semibold leading-[1.55] text-[#115E59] break-words">
                {language === "th"
                  ? "ขยับเท่าที่ไหวโดยไม่เจ็บ — ตึงกล้ามเนื้อเบาๆ ทำต่อได้ แต่หากเจ็บแปล๊บหรือเสียวในข้อให้ลดระยะลง"
                  : "Move within your comfortable, pain-free range — mild muscle effort is fine; ease off if you feel sharp joint pain."}
              </p>
              {extraCues.map((cue, cueIdx) => (
                <p
                  key={cueIdx}
                  className="text-[0.95em] font-bold leading-[1.5] text-[#78350F] break-words"
                >
                  {cue}
                </p>
              ))}
            </div>
          );
        })()}

        {/* Numbered Step-by-Step Instructions */}
        <div className="space-y-3">
          <h4 className="font-bold text-[#111827] text-[1.05em]">
            {t(language, "client.hep.stepsTitle")}
          </h4>
          <ol className="space-y-4">
            {steps.map((step, stepIdx) => (
              <li key={stepIdx} className="flex items-start gap-3.5">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0F766E] font-bold text-white text-[1em]"
                >
                  {stepIdx + 1}
                </span>
                <span className="min-w-0 pt-0.5 text-[#111827] text-[1em] leading-[1.6] break-words">
                  {step}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="space-y-4">
        {/* Hold Countdown Timer */}
        <ExerciseHoldTimer
          exerciseId={exercise.id}
          dosageText={holdLabelText || exercise.dosage}
          language={language}
        />

        {/* Clear Precaution Box */}
        <div className="rounded-xl border-2 border-[#B45309] bg-[#FFFBEB] p-4 space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-[#78350F] text-[1em]">
            <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t(language, "client.hep.precautionTitle")}</span>
          </div>
          <p className="text-[#111827] text-[1em] leading-[1.6] break-words">
            {precautionText}
          </p>
        </div>

        {/* Giant Completion Toggle Button (min-h-[62px]) */}
        <button
          id={`btn-toggle-ex-${exercise.id}`}
          type="button"
          disabled={isToggling}
          aria-pressed={isCompleted}
          onClick={() => onToggleComplete(exercise.id)}
          className={`flex min-h-[62px] w-full items-center justify-center gap-3 rounded-2xl border-2 px-5 py-3.5 font-bold text-[1.08em] transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#111827] cursor-pointer disabled:opacity-70 ${
            isCompleted
              ? "border-[#047857] bg-[#047857] text-white hover:bg-[#065F46]"
              : "border-[#111827] bg-white text-[#111827] hover:bg-[#F3F4F6]"
          }`}
        >
          {isCompleted ? (
            <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
          ) : (
            <Circle className="h-6 w-6 shrink-0" aria-hidden="true" />
          )}
          <span>
            {isCompleted
              ? t(language, "client.hep.markedDone")
              : t(language, "client.hep.markDone")}
          </span>
        </button>
      </div>
    </article>
  );
}
