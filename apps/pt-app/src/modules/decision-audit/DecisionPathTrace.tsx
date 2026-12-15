import * as React from "react";
import {
  CheckCircle2,
  Dumbbell,
  GitBranch,
  Layers,
  Pin,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { getExerciseById, type InferenceResult } from "@knee-oa/core-engine";
import { TIER_DESCRIPTIONS, type Language } from "@knee-oa/ui-tokens";
import {
  formatDecisionStepHuman,
  formatKineticChain,
  formatMovementRestriction,
  formatMovementType,
} from "../../utils/clinicalFormatters";

export interface DecisionPathTraceProps {
  result: InferenceResult;
  language: Language;
}

export function DecisionPathTrace({
  result,
  language,
}: DecisionPathTraceProps): React.ReactElement {
  if (!result.safety_gate.passed) {
    return (
      <section
        data-testid="stage2-halted-panel"
        className="rounded-xl border border-rose-200 bg-rose-50/40 p-5 text-xs text-rose-900 space-y-2"
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <ShieldAlert className="h-5 w-5 text-rose-700" />
          <span>
            {language === "th"
              ? "2. ขั้นตอนคัดเลือกท่าออกกำลังกายถูกระงับชั่วคราว"
              : "2. Exercise Selection Halted by Safety Gate"}
          </span>
        </div>
        <p className="text-[#475569]">
          {language === "th"
            ? "เนื่องจากพบสัญญาณเตือนในขั้นตอนคัดกรองความปลอดภัย ระบบจึงงดจ่ายท่าออกกำลังกายทั้งหมดจนกว่าจะได้รับการประเมินซ้ำ"
            : "Safety screening triggered a clinical hold; exercise tree selection is skipped until clinician clearance."}
        </p>
      </section>
    );
  }

  const ceilingDisplay =
    result.pt_max_allowed_tier !== null
      ? language === "th"
        ? `เพดานที่นักกายภาพฯ กำหนด: ระดับ ${result.pt_max_allowed_tier} · เพดานที่ใช้วันนี้: ระดับ ${result.effective_max_tier}`
        : `Clinician Ceiling: Tier ${result.pt_max_allowed_tier} · Active Today: Tier ${result.effective_max_tier}`
      : language === "th"
        ? `ยังไม่ได้กำหนดเพดาน (ตั้งต้นปลอดภัยระดับ 1) · เพดานที่ใช้วันนี้: ระดับ ${result.effective_max_tier}`
        : `Ceiling Not Set (Safe Default Tier 1) · Active Today: Tier ${result.effective_max_tier}`;

  const abs = result.resolved_baseline?.pt_absolute;
  const ptPinnedIds = result.pt_pinned_ids ?? [];
  const ptExcludedIds = result.pt_excluded_ids ?? [];
  const cappedOutExercises = result.capped_out_exercises ?? [];
  const decisionSteps = result.decision_path ?? [];
  const recommendedList = result.recommended_exercises ?? [];

  return (
    <div data-testid="decision-path-trace" className="space-y-5">
      {/* Stage 2: Missing-Aware Reasoning Steps */}
      <section
        data-testid="stage2-decision-path-panel"
        className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2">
          <GitBranch className="h-4.5 w-4.5 text-[#0F766E]" />
          <h2 className="text-base font-bold text-[#0F172A]">
            {language === "th"
              ? "2. ลำดับเหตุผลทางคลินิกในการเลือกท่าฝึก"
              : "2. Clinical Reasoning Path"}
          </h2>
        </div>

        <ol className="space-y-2.5">
          {decisionSteps.map((step, idx) => {
            const formatted = formatDecisionStepHuman(step, language);
            return (
              <li
                key={step.node_id}
                data-testid={`decision-step-${step.node_id}`}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0D9488] text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-[#0F172A]">
                      {formatted.title}
                    </span>
                  </div>

                  <span
                    data-testid={`decision-branch-${step.node_id}`}
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                      step.was_missing
                        ? "border-slate-300 bg-white text-slate-600"
                        : "border-teal-200 bg-teal-50 text-teal-900"
                    }`}
                  >
                    {formatted.observed}
                  </span>
                </div>

                {step.was_missing && (
                  <div className="inline-flex items-center rounded-md bg-slate-200/70 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    {language === "th"
                      ? "ยังไม่ได้ตรวจวัด · ใช้เส้นทางปลอดภัย"
                      : "Not measured · Safe branch"}
                  </div>
                )}

                <p className="text-[#475569] leading-relaxed">
                  {formatted.rationale}
                </p>
              </li>
            );
          })}
        </ol>

        {/* Clinical Summary Leaf */}
        <div
          data-testid={`decision-leaf-${result.leaf_node_id ?? "none"}`}
          className="rounded-xl border border-teal-200 bg-[#F0FDFA] p-3.5 text-xs space-y-1"
        >
          <div className="flex items-center gap-1.5 font-bold text-[#0F766E]">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {language === "th"
                ? "สรุปกลุ่มอาการและแนวทางท่าฝึก"
                : "Matched Clinical Profile"}
            </span>
          </div>
          <p className="text-[#134E4A] leading-relaxed">
            {language === "th"
              ? result.leaf_clinical_summary_th ??
                "คัดเลือกท่าออกกำลังกายที่เหมาะสมกับระดับอาการวันนี้แล้ว"
              : result.leaf_clinical_summary_en ??
                "Matched exercise group based on today's clinical presentation."}
          </p>
        </div>
      </section>

      {/* Stage 3: Active Prescription & PT Absolute Enforcement */}
      <section
        data-testid="prescribed-exercises-audit-panel"
        className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Dumbbell className="h-4.5 w-4.5 text-[#0F766E]" />
            <h2 className="text-base font-bold text-[#0F172A]">
              {language === "th"
                ? "3. ท่าออกกำลังกายที่แนะนำวันนี้และการคุมเพดาน"
                : "3. Active Prescribed Exercises & Ceiling Control"}
            </h2>
          </div>

          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-[#0F172A]">
            {ceilingDisplay}
          </span>
        </div>

        {/* Ceiling Status Banner */}
        {result.was_tier_capped ? (
          <div
            data-testid="ceiling-capped-banner"
            className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 space-y-2"
          >
            <div>
              <span className="font-bold mr-1">
                {language === "th"
                  ? "มีการปรับลดระดับความหนักอัตโนมัติ:"
                  : "Intensity Ceiling Applied:"}
              </span>
              <span>
                {language === "th"
                  ? `ท่าที่หนักเกินระดับ ${result.effective_max_tier} ถูกเปลี่ยนเป็นท่าทางเลือกที่ปลอดภัยกว่าแล้ว`
                  : `Exercises above Tier ${result.effective_max_tier} were stepped down to safer alternatives.`}
              </span>
            </div>
            {cappedOutExercises.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {cappedOutExercises.map((cappedEx) => (
                  <span
                    key={cappedEx.id}
                    data-testid={`capped-exercise-${cappedEx.id}`}
                    className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 line-through"
                  >
                    <span>
                      {language === "th" ? cappedEx.name_th : cappedEx.name_en}
                    </span>
                    <span className="no-underline text-amber-700">
                      (
                      {language === "th"
                        ? `ระดับ ${cappedEx.tier}`
                        : `Tier ${cappedEx.tier}`}
                      )
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div
            data-testid="ceiling-uncapped-banner"
            className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900"
          >
            <span>
              {language === "th"
                ? `ท่าฝึกทั้งหมดอยู่ภายในเพดานความปลอดภัยระดับ ${result.effective_max_tier}`
                : `All prescribed exercises are within safe Tier ${result.effective_max_tier}.`}
            </span>
          </div>
        )}

        {/* Active PT Absolute Override Banner */}
        {result.pt_override_active && (
          <div
            data-testid="pt-override-active-banner"
            className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-950 space-y-1"
          >
            <div className="flex items-center gap-1.5 font-bold">
              <SlidersHorizontal className="h-4 w-4 text-indigo-700" />
              <span>
                {language === "th"
                  ? "เปิดใช้คำสั่งเฉพาะของนักกายภาพบำบัด"
                  : "PT Absolute Orders Active"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px]">
              {abs?.movement_restriction && abs.movement_restriction !== "none" && (
                <span>
                  • {formatMovementRestriction(abs.movement_restriction, language)}
                </span>
              )}
              {abs?.use_pinned_only && (
                <span>
                  •{" "}
                  {language === "th"
                    ? "โหมดใช้เฉพาะท่าที่ปักหมุดเท่านั้น"
                    : "Pinned-Exercises-Only Mode"}
                </span>
              )}
              {ptPinnedIds.length > 0 && (
                <span>
                  •{" "}
                  {language === "th"
                    ? `ปักหมุด ${ptPinnedIds.length} ท่า`
                    : `${ptPinnedIds.length} Pinned`}
                </span>
              )}
              {ptExcludedIds.length > 0 && (
                <span>
                  •{" "}
                  {language === "th"
                    ? `สั่งงด ${ptExcludedIds.length} ท่า`
                    : `${ptExcludedIds.length} Excluded`}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Recommended Exercises List */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {recommendedList.map((ex, idx) => {
            const tierMeta = TIER_DESCRIPTIONS[ex.tier];
            const catalogEx = getExerciseById(ex.id);
            const movementType =
              ex.movement_type ??
              catalogEx?.movement_type ??
              (ex.tier >= 3 ? "compound" : "isolated");
            const kineticChain =
              ex.kinetic_chain ??
              catalogEx?.kinetic_chain ??
              (ex.tier >= 3 ? "ckc" : "okc");
            const badges = ex.dosage_badges ?? catalogEx?.dosage_badges;
            const precaution =
              language === "th"
                ? (ex.precaution_th ?? catalogEx?.precaution_th ?? ex.precaution)
                : (ex.precaution ?? catalogEx?.precaution ?? "");
            return (
              <div
                key={ex.id}
                data-testid={`recommended-exercise-${ex.id}`}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs space-y-2"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-[#0F766E]">
                      {language === "th" ? `ท่าที่ ${idx + 1}` : `#${idx + 1}`}
                    </span>
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {language === "th" ? tierMeta.short_th : tierMeta.short_en}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                        movementType === "isolated"
                          ? "border-sky-200 bg-sky-50 text-sky-900"
                          : "border-violet-200 bg-violet-50 text-violet-900"
                      }`}
                    >
                      <Layers className="h-3 w-3" />
                      <span>{formatMovementType(movementType, language)}</span>
                    </span>
                    {ex.pt_pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        <Pin className="h-2.5 w-2.5" />
                        <span>
                          {language === "th" ? "ปักหมุดโดย PT" : "PT Pinned"}
                        </span>
                      </span>
                    )}
                    {ex.pt_custom_dosage_applied && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        <span>
                          {language === "th"
                            ? "ปรับขนาดฝึกโดย PT"
                            : "Custom Dosage"}
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-bold text-[#0F172A]">
                    {language === "th" ? ex.name_th : ex.name_en}
                  </div>
                  <div className="text-[11px] text-[#475569]">
                    {formatKineticChain(kineticChain, language)} ·{" "}
                    {badges
                      ? language === "th"
                        ? `${badges.reps_th} · ${badges.sets_th}`
                        : `${badges.reps_en} · ${badges.sets_en}`
                      : ex.dosage}
                  </div>
                </div>

                <div className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-[#475569]">
                  {precaution}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
