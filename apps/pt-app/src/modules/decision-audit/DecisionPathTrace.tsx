import * as React from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  Compass,
  Dumbbell,
  GitBranch,
  Layers,
  Pencil,
  Pin,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import {
  getAlternativeExercises,
  getExerciseById,
  type ClientDailyCheckIn,
  type InferenceResult,
  type PTBaselineAssessment,
  type PTExerciseDosageOverride,
} from "@knee-oa/core-engine";
import { TIER_DESCRIPTIONS, type Language } from "@knee-oa/ui-tokens";
import {
  formatBodyPosition,
  formatDecisionStepHuman,
  formatExerciseEquipment,
  formatKineticChain,
  formatMovementRestriction,
  formatMovementType,
  formatMuscleWorkRange,
} from "../../utils/clinicalFormatters";

export interface DecisionPathTraceProps {
  result: InferenceResult;
  language: Language;
  customDosageMap?: Record<string, PTExerciseDosageOverride>;
  canEditDosage?: boolean;
  onSaveDosage?: (
    exerciseId: string,
    override: PTExerciseDosageOverride | null
  ) => Promise<void>;
  swapBaseline?: Partial<PTBaselineAssessment> | null;
  swapCheckIn?: ClientDailyCheckIn | null;
  canSwapExercise?: boolean;
  onSwapExercise?: (oldId: string, newId: string) => Promise<void>;
}

export function DecisionPathTrace({
  result,
  language,
  customDosageMap,
  canEditDosage = false,
  onSaveDosage,
  swapBaseline,
  swapCheckIn,
  canSwapExercise = false,
  onSwapExercise,
}: DecisionPathTraceProps): React.ReactElement {
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [swappingId, setSwappingId] = React.useState<string | null>(null);
  const [submittingSwapId, setSubmittingSwapId] = React.useState<string | null>(
    null
  );
  const [draft, setDraft] = React.useState<{
    reps: string;
    sets: string;
    hold: string;
    freq: string;
  }>({ reps: "", sets: "", hold: "", freq: "" });
  const [savingDosageId, setSavingDosageId] = React.useState<string | null>(null);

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
  const profile = result.prescription_profile;
  const hasProfileConstraints = Boolean(
    profile &&
      (profile.avoided_rom_ranges.length > 0 ||
        profile.max_safe_flexion_deg !== null ||
        (profile.allowed_equipment && profile.allowed_equipment.length > 0) ||
        profile.avoided_positions.length > 0)
  );

  const handleOpenInlineEdit = (exId: string): void => {
    if (editingId === exId) {
      setEditingId(null);
      return;
    }
    setSwappingId(null);
    const existing = customDosageMap?.[exId];
    setDraft({
      reps: existing?.reps ?? "",
      sets: existing?.sets ?? "",
      hold: existing?.hold ?? "",
      freq: existing?.freq ?? "",
    });
    setEditingId(exId);
  };

  const handleToggleSwapDrawer = (exId: string): void => {
    setEditingId(null);
    setSwappingId((prev) => (prev === exId ? null : exId));
  };

  const handleConfirmSwap = async (
    oldId: string,
    newId: string
  ): Promise<void> => {
    if (!onSwapExercise) return;
    setSubmittingSwapId(newId);
    try {
      await onSwapExercise(oldId, newId);
      setSwappingId(null);
    } finally {
      setSubmittingSwapId(null);
    }
  };

  const handleSaveInlineEdit = async (exId: string): Promise<void> => {
    if (!onSaveDosage) return;
    setSavingDosageId(exId);
    try {
      const existing = customDosageMap?.[exId];
      const next: PTExerciseDosageOverride = {};
      if (draft.reps.trim()) next.reps = draft.reps.trim();
      if (draft.sets.trim()) next.sets = draft.sets.trim();
      if (draft.hold.trim()) next.hold = draft.hold.trim();
      if (draft.freq.trim()) next.freq = draft.freq.trim();
      if (existing?.precaution_note?.trim()) {
        next.precaution_note = existing.precaution_note.trim();
      }
      await onSaveDosage(exId, Object.keys(next).length > 0 ? next : null);
      setEditingId(null);
    } finally {
      setSavingDosageId(null);
    }
  };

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

        {/* Active Prescription Profile Constraints Banner */}
        {profile && hasProfileConstraints && (
          <div
            data-testid="prescription-profile-banner"
            className="rounded-lg border border-teal-200 bg-teal-50/70 p-3 text-xs text-teal-950 space-y-1"
          >
            <div className="flex items-center gap-1.5 font-bold">
              <Compass className="h-4 w-4 text-[#0F766E]" />
              <span>
                {language === "th"
                  ? profile.adapted_by_constraints
                    ? "ปรับท่าออกกำลังกายอัตโนมัติตามช่วงมุมข้อและอุปกรณ์"
                    : "เงื่อนไขช่วงมุมข้อและอุปกรณ์ที่กำลังใช้งาน"
                  : profile.adapted_by_constraints
                    ? "Plan Automatically Adapted for Range & Equipment"
                    : "Active Range & Equipment Constraints"}
              </span>
            </div>
            <p className="text-[11px] text-[#134E4A]">
              {language === "th" ? profile.summary_th : profile.summary_en}
            </p>
          </div>
        )}

        {/* Recommended Exercises List */}
        <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2">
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
            const romRange =
              ex.muscle_work_range ?? catalogEx?.muscle_work_range;
            const arcDeg =
              ex.knee_flexion_arc_deg ?? catalogEx?.knee_flexion_arc_deg;
            const equipment = ex.equipment ?? catalogEx?.equipment;
            const bodyPos = ex.body_position ?? catalogEx?.body_position;
            const selectionReason =
              language === "th"
                ? ex.selection_reason_th
                : ex.selection_reason_en;
            const badges = ex.dosage_badges ?? catalogEx?.dosage_badges;
            const precaution =
              language === "th"
                ? (ex.precaution_th ?? catalogEx?.precaution_th ?? ex.precaution)
                : (ex.precaution ?? catalogEx?.precaution ?? "");
            const isEditing = editingId === ex.id;
            const isSwapping = swappingId === ex.id;
            const alternatives = isSwapping
              ? getAlternativeExercises(ex.id, swapBaseline, swapCheckIn).filter(
                  (opt) =>
                    !recommendedList.some((r) => r.id === opt.exercise.id)
                )
              : [];
            const dosageText = badges
              ? [
                  language === "th" ? badges.reps_th : badges.reps_en,
                  language === "th" ? badges.sets_th : badges.sets_en,
                  language === "th" ? badges.hold_th : badges.hold_en,
                  language === "th" ? badges.freq_th : badges.freq_en,
                ]
                  .map((s) => s?.trim())
                  .filter(Boolean)
                  .join(" · ")
              : ex.dosage;

            return (
              <div
                key={ex.id}
                data-testid={`recommended-exercise-${ex.id}`}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs space-y-2.5"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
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

                    <div className="no-print flex flex-wrap items-center gap-1.5">
                      {canSwapExercise && onSwapExercise && (
                        <button
                          type="button"
                          data-testid={`btn-swap-exercise-${ex.id}`}
                          aria-expanded={isSwapping}
                          onClick={() => handleToggleSwapDrawer(ex.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-teal-300 bg-teal-50 px-2 py-1 text-[11px] font-semibold text-[#0F766E] hover:bg-teal-100 cursor-pointer"
                        >
                          <ArrowLeftRight className="h-3 w-3" />
                          <span>
                            {language === "th" ? "เปลี่ยนท่าทดแทน" : "Swap"}
                          </span>
                        </button>
                      )}
                      {canEditDosage && onSaveDosage && (
                        <button
                          type="button"
                          data-testid={`btn-edit-dosage-${ex.id}`}
                          aria-expanded={isEditing}
                          onClick={() => handleOpenInlineEdit(ex.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-[#0F172A] hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3 text-[#0F766E]" />
                          <span>
                            {language === "th" ? "ปรับขนาดท่าฝึก" : "Edit Dosage"}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="text-sm font-bold text-[#0F172A]">
                    {language === "th" ? ex.name_th : ex.name_en}
                  </div>
                  <div className="text-[11px] text-[#475569]">
                    {formatKineticChain(kineticChain, language)} · {dosageText}
                  </div>

                  {/* Biomechanics Metadata Chips */}
                  {(romRange || equipment || bodyPos) && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {romRange && (
                        <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                          {formatMuscleWorkRange(romRange, language)}
                          {arcDeg ? ` · ${arcDeg[0]}°–${arcDeg[1]}°` : ""}
                        </span>
                      )}
                      {equipment && (
                        <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-900">
                          {formatExerciseEquipment(equipment, language)}
                        </span>
                      )}
                      {bodyPos && (
                        <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-700">
                          {formatBodyPosition(bodyPos, language)}
                        </span>
                      )}
                    </div>
                  )}

                  {selectionReason && (
                    <p
                      data-testid={`selection-reason-${ex.id}`}
                      className="text-[11px] font-medium text-[#0F766E] leading-snug"
                    >
                      {selectionReason}
                    </p>
                  )}
                </div>

                {/* Inline Alternative Exercise Swap Drawer */}
                {isSwapping && (
                  <div
                    data-testid={`swap-alternatives-panel-${ex.id}`}
                    className="no-print rounded-lg border border-teal-300 bg-white p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#0F172A]">
                        {language === "th"
                          ? "เลือกท่าทดแทนที่ปลอดภัยจากคลังท่า"
                          : "Safe Alternatives from Exercise Library"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSwappingId(null)}
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        {language === "th" ? "ปิด" : "Close"}
                      </button>
                    </div>
                    {alternatives.length === 0 ? (
                      <p className="text-[11px] text-slate-500">
                        {language === "th"
                          ? "ไม่พบท่าทดแทนเพิ่มเติมที่ตรงเงื่อนไขปัจจุบัน"
                          : "No additional safe alternatives match the current constraints."}
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {alternatives.map((opt) => (
                          <li
                            key={opt.exercise.id}
                            data-testid={`swap-option-${opt.exercise.id}`}
                            className="flex flex-col gap-1.5 rounded-md border border-slate-200 bg-slate-50 p-2 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-[#0F172A] text-[11px]">
                                  {language === "th"
                                    ? opt.exercise.name_th
                                    : opt.exercise.name_en}
                                </span>
                                {opt.is_regression && (
                                  <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-900">
                                    {language === "th" ? "ท่าเบาลง" : "Regression"}
                                  </span>
                                )}
                                {opt.is_progression && (
                                  <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-violet-900">
                                    {language === "th" ? "ท่าก้าวหน้า" : "Progression"}
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-[#475569]">
                                {language === "th" ? opt.reason_th : opt.reason_en}
                              </p>
                            </div>
                            <button
                              type="button"
                              data-testid={`btn-select-swap-${ex.id}-to-${opt.exercise.id}`}
                              disabled={submittingSwapId !== null}
                              onClick={() =>
                                void handleConfirmSwap(ex.id, opt.exercise.id)
                              }
                              className="shrink-0 rounded-md bg-[#0D9488] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0F766E] disabled:opacity-60 cursor-pointer"
                            >
                              {submittingSwapId === opt.exercise.id
                                ? language === "th"
                                  ? "กำลังสลับ..."
                                  : "Swapping..."
                                : language === "th"
                                  ? "เลือกท่านี้"
                                  : "Select"}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {isEditing && (
                  <div
                    data-testid={`inline-dosage-form-${ex.id}`}
                    className="no-print rounded-lg border border-teal-200 bg-white p-3 space-y-2.5"
                  >
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`inline-reps-${ex.id}`}
                          className="mb-1 block text-[11px] font-semibold text-[#334155]"
                        >
                          {language === "th" ? "จำนวนครั้ง (ครั้ง)" : "Reps"}
                        </label>
                        <input
                          id={`inline-reps-${ex.id}`}
                          type="text"
                          value={draft.reps}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, reps: e.target.value }))
                          }
                          placeholder={
                            language === "th" ? "เช่น 15 ครั้ง" : "e.g. 15 reps"
                          }
                          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`inline-sets-${ex.id}`}
                          className="mb-1 block text-[11px] font-semibold text-[#334155]"
                        >
                          {language === "th" ? "จำนวนเซต (เซต)" : "Sets"}
                        </label>
                        <input
                          id={`inline-sets-${ex.id}`}
                          type="text"
                          value={draft.sets}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, sets: e.target.value }))
                          }
                          placeholder={
                            language === "th" ? "เช่น 3 เซต" : "e.g. 3 sets"
                          }
                          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`inline-hold-${ex.id}`}
                          className="mb-1 block text-[11px] font-semibold text-[#334155]"
                        >
                          {language === "th" ? "ค้างท่า (วินาที)" : "Hold (sec)"}
                        </label>
                        <input
                          id={`inline-hold-${ex.id}`}
                          type="text"
                          value={draft.hold}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, hold: e.target.value }))
                          }
                          placeholder={
                            language === "th" ? "เช่น 5 วินาที" : "e.g. 5 sec"
                          }
                          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`inline-freq-${ex.id}`}
                          className="mb-1 block text-[11px] font-semibold text-[#334155]"
                        >
                          {language === "th" ? "ความถี่ (ต่อวัน)" : "Frequency"}
                        </label>
                        <input
                          id={`inline-freq-${ex.id}`}
                          type="text"
                          value={draft.freq}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, freq: e.target.value }))
                          }
                          placeholder={
                            language === "th" ? "เช่น วันละ 2 รอบ" : "e.g. 2x/day"
                          }
                          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        disabled={savingDosageId === ex.id}
                        className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        {language === "th" ? "ยกเลิก" : "Cancel"}
                      </button>
                      <button
                        type="button"
                        data-testid={`btn-save-dosage-${ex.id}`}
                        disabled={savingDosageId === ex.id}
                        onClick={() => void handleSaveInlineEdit(ex.id)}
                        className="rounded-md bg-[#0D9488] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#0F766E] disabled:opacity-60 cursor-pointer"
                      >
                        {savingDosageId === ex.id
                          ? language === "th"
                            ? "กำลังบันทึก..."
                            : "Saving..."
                          : language === "th"
                            ? "บันทึก"
                            : "Save"}
                      </button>
                    </div>
                  </div>
                )}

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
