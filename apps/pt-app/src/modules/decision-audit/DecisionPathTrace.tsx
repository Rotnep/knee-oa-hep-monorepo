import * as React from "react";
import {
  ArrowDown,
  CheckCircle2,
  Dumbbell,
  GitBranch,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type {
  DecisionTreeLeafNode,
  DecisionTreeModel,
  DecisionTreeSplitNode,
  Exercise,
  InferenceResult,
} from "@knee-oa/core-engine";
import { TIER_DESCRIPTIONS, t, type ExerciseTierKey, type Language } from "@knee-oa/ui-tokens";

export interface DecisionPathTraceProps {
  result: InferenceResult;
  treeModel: DecisionTreeModel;
  language: Language;
}

function getTierBadgeStyle(tier: number): string {
  switch (tier) {
    case 1:
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case 2:
      return "border-teal-200 bg-teal-50 text-teal-800";
    case 3:
      return "border-sky-200 bg-sky-50 text-sky-800";
    case 4:
      return "border-indigo-200 bg-indigo-50 text-indigo-800";
    default:
      return "border-slate-200 bg-slate-100 text-slate-700";
  }
}

function ExerciseAuditCard({
  exercise,
  language,
  variant = "recommended",
  effectiveMaxTier,
}: {
  exercise: Exercise;
  language: Language;
  variant?: "recommended" | "capped";
  effectiveMaxTier: number;
}): React.ReactElement {
  const isCapped = variant === "capped";
  const tierMeta = TIER_DESCRIPTIONS[exercise.tier as ExerciseTierKey];

  return (
    <div
      data-testid={
        isCapped
          ? `capped-exercise-${exercise.id}`
          : `recommended-exercise-${exercise.id}`
      }
      className={`rounded-xl border p-4 ${
        isCapped
          ? "border-amber-300 bg-amber-50/50"
          : "border-slate-200 bg-white shadow-2xs"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold ${getTierBadgeStyle(
              exercise.tier
            )}`}
          >
            Tier {exercise.tier}
          </span>
          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
            {exercise.id}
          </span>
          {isCapped ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-red-300 bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700">
              <Lock className="h-3 w-3" />
              {language === "th"
                ? `ถูกตัดออก (> เพดาน Tier ${effectiveMaxTier})`
                : `Capped Out (> Tier ${effectiveMaxTier} ceiling)`}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              {language === "th" ? "จ่ายท่านี้" : "Prescribed"}
            </span>
          )}
        </div>
        <span className="text-[11px] text-slate-500">
          max_nprs ≤ {exercise.max_nprs}
        </span>
      </div>

      <div className="mt-2.5">
        <h5
          className={`text-sm font-bold ${
            isCapped ? "text-slate-700 line-through decoration-amber-600" : "text-slate-900"
          }`}
        >
          {language === "th" ? exercise.name_th : exercise.name_en}
        </h5>
        <p className="text-xs text-slate-500">
          {language === "th" ? exercise.name_en : exercise.name_th}
        </p>
      </div>

      {!isCapped && (
        <>
          <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-700">
              {language === "th" ? exercise.dosage_badges.reps_th : exercise.dosage_badges.reps_en}
            </span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-700">
              {language === "th" ? exercise.dosage_badges.sets_th : exercise.dosage_badges.sets_en}
            </span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-700">
              {language === "th" ? exercise.dosage_badges.hold_th : exercise.dosage_badges.hold_en}
            </span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-700">
              {language === "th" ? exercise.dosage_badges.freq_th : exercise.dosage_badges.freq_en}
            </span>
          </div>

          <div className="mt-2.5 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
            <strong className="text-slate-700">
              {language === "th" ? "ข้อควรระวัง: " : "Precaution: "}
            </strong>
            {language === "th" ? exercise.precaution_th : exercise.precaution}
          </div>
        </>
      )}

      {tierMeta && isCapped && (
        <p className="mt-1.5 text-[11px] text-amber-900">
          {language === "th" ? tierMeta.short_th : tierMeta.short_en}
        </p>
      )}
    </div>
  );
}

export function DecisionPathTrace({
  result,
  treeModel,
  language,
}: DecisionPathTraceProps): React.ReactElement {
  const isCleared = result.status === "CLEARED";

  if (!isCleared) {
    return (
      <section
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        data-testid="stage2-halted-panel"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <Lock className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {t(language, "pt.audit.stage2Title")}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {language === "th"
                ? `Stage 2 Decision Tree ถูกระงับการทำงานอัตโนมัติเนื่องจาก Stage 1 Safety Gate ส่งสถานะ ${result.status} — ระบบจึงไม่ประมวลผลต้นไม้ตัดสินใจและจ่ายท่าออกกำลังกาย 0 ท่าเพื่อความปลอดภัยสูงสุด`
                : `Stage 2 CART Decision Tree traversal was halted because Stage 1 Safety Gate triggered ${result.status}. Zero exercises are prescribed when safety gates block automated HEP.`}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const leafTreeNode =
    result.leaf_node_id && treeModel.nodes[result.leaf_node_id]?.type === "leaf"
      ? (treeModel.nodes[result.leaf_node_id] as DecisionTreeLeafNode)
      : null;

  const leafSummary =
    language === "th"
      ? result.leaf_clinical_summary_th
      : result.leaf_clinical_summary_en;

  const swellingExcludedHeelSlide =
    result.safety_gate.precaution_acute_swelling &&
    result.uncapped_exercises.some((ex) => ex.id === "ex_knee_heel_slide") &&
    !result.recommended_exercises.some((ex) => ex.id === "ex_knee_heel_slide");

  return (
    <div className="space-y-5">
      {/* Stage 2 Decision Path Trace */}
      <section
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        data-testid="stage2-decision-path-panel"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <GitBranch className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {t(language, "pt.audit.stage2Title")}
              </h3>
              <p className="text-xs text-slate-500">
                {language === "th"
                  ? `เส้นทางตัดสินใจแบบตรวจสอบได้ทีละโหนด (${result.decision_path.length} ขั้นตอน → ${result.leaf_node_id})`
                  : `Step-by-step verifiable tree traversal (${result.decision_path.length} split step(s) → ${result.leaf_node_id})`}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 font-mono text-xs font-bold text-teal-800">
            {t(language, "pt.audit.leafNode")}: {result.leaf_node_id ?? "—"}
          </span>
        </div>

        {/* Vertical Decision Path Nodes */}
        <div className="space-y-2">
          {result.decision_path.map((step, idx) => {
            const rawNode = treeModel.nodes[step.node_id];
            const splitNode =
              rawNode && rawNode.type === "split"
                ? (rawNode as DecisionTreeSplitNode)
                : null;
            const isLeft = step.branch === "left";
            const featureLabel =
              language === "th" ? step.feature_label_th : step.feature_label_en;
            const rationale =
              language === "th" ? step.rationale_th : step.rationale_en;

            return (
              <React.Fragment key={`${step.node_id}-${idx}`}>
                <div
                  data-testid={`decision-step-${step.node_id}`}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-teal-200 hover:bg-white"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                        {idx + 1}
                      </span>
                      <span className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                        {step.node_id}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {featureLabel}
                      </span>
                    </div>

                    <span
                      data-testid={`decision-branch-${step.node_id}`}
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase ${
                        isLeft
                          ? "border-teal-300 bg-teal-50 text-teal-800"
                          : "border-indigo-300 bg-indigo-50 text-indigo-800"
                      }`}
                    >
                      {isLeft
                        ? language === "th"
                          ? "Left Branch (จริง ≤)"
                          : "Left Branch (True ≤)"
                        : language === "th"
                          ? "Right Branch (เท็จ >)"
                          : "Right Branch (False >)"}
                    </span>
                  </div>

                  {/* Condition Evaluation Pill */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-slate-600">
                      {step.feature}
                    </span>
                    <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono font-bold text-slate-900">
                      {step.actual_value} {isLeft ? "<=" : ">"} {step.threshold}
                    </span>
                    <span className="text-slate-500">
                      (threshold: <strong className="font-mono">{step.operator} {step.threshold}</strong>,{" "}
                      actual: <strong className="font-mono">{step.actual_value}</strong>)
                    </span>
                    {splitNode?.sample_count !== undefined && (
                      <span className="ml-auto text-[11px] text-slate-400">
                        n={splitNode.sample_count}
                        {splitNode.gini_impurity !== undefined
                          ? ` · gini=${splitNode.gini_impurity.toFixed(3)}`
                          : ""}
                      </span>
                    )}
                  </div>

                  {/* Clinical Rationale */}
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
                    {rationale}
                  </p>
                </div>

                <div className="flex justify-center py-0.5">
                  <ArrowDown className="h-4 w-4 text-slate-400" />
                </div>
              </React.Fragment>
            );
          })}

          {/* Culminating Leaf Node Card */}
          <div
            data-testid={`decision-leaf-${result.leaf_node_id ?? "none"}`}
            className="rounded-xl border-2 border-teal-500 bg-teal-50/50 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-teal-700 px-2.5 py-1 font-mono text-xs font-bold text-white">
                  {result.leaf_node_id ?? "LEAF"}
                </span>
                <span className="text-sm font-bold text-teal-950">
                  {language === "th"
                    ? "ข้อสรุปทางคลินิกจาก Leaf Node"
                    : "Terminal Leaf Clinical Summary"}
                </span>
              </div>
              {leafTreeNode?.sample_count !== undefined && (
                <span className="text-xs font-medium text-teal-800">
                  {language === "th"
                    ? `ตรงกับเคสฝึก ${leafTreeNode.sample_count} ราย`
                    : `${leafTreeNode.sample_count} training sample(s)`}
                </span>
              )}
            </div>
            {leafSummary && (
              <p className="mt-2 text-xs leading-relaxed text-teal-900">
                {leafSummary}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Safety Ceiling Enforcement & Prescribed Exercises */}
      <section
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        data-testid="prescribed-exercises-audit-panel"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Dumbbell className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {t(language, "pt.audit.tierCapTitle")}
              </h3>
              <p className="text-xs text-slate-500">
                {language === "th"
                  ? `เพดานจาก PT: Tier ${result.pt_max_allowed_tier} · เพดานที่มีผลจริงวันนี้: Tier ${result.effective_max_tier}`
                  : `PT Baseline Ceiling: Tier ${result.pt_max_allowed_tier} · Effective Max Tier Today: Tier ${result.effective_max_tier}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700">
              PT Max: Tier {result.pt_max_allowed_tier}
            </span>
            <span
              className={`rounded-md border px-2.5 py-1 font-bold ${
                result.effective_max_tier < result.pt_max_allowed_tier
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-teal-200 bg-teal-50 text-teal-800"
              }`}
            >
              Effective Max: Tier {result.effective_max_tier}
            </span>
          </div>
        </div>

        {/* Ceiling Enforcement Banner */}
        {result.was_tier_capped ? (
          <div
            data-testid="ceiling-capped-banner"
            className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <div>
                <div className="font-bold">
                  {t(language, "pt.audit.tierCappedBanner", {
                    tier: result.effective_max_tier,
                  })}
                </div>
                <p className="mt-1 text-amber-900">
                  {language === "th"
                    ? `Leaf ${result.leaf_node_id} เสนอท่าที่สูงกว่า Tier ${result.effective_max_tier} จำนวน ${result.capped_out_exercises.length} ท่า — ระบบ Safety Ceiling ได้ตัดออกและแทนที่ด้วยท่าปลอดภัยระดับ ≤ Tier ${result.effective_max_tier}`
                    : `Leaf ${result.leaf_node_id} suggested ${result.capped_out_exercises.length} exercise(s) above Tier ${result.effective_max_tier}. Strict ceiling enforcement blocked them and substituted safe Tier ≤ ${result.effective_max_tier} alternatives.`}
                </p>
              </div>
            </div>

            {result.capped_out_exercises.length > 0 && (
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {result.capped_out_exercises.map((ex) => (
                  <ExerciseAuditCard
                    key={`capped-${ex.id}`}
                    exercise={ex}
                    language={language}
                    variant="capped"
                    effectiveMaxTier={result.effective_max_tier}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div
            data-testid="ceiling-uncapped-banner"
            className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs font-medium text-emerald-800"
          >
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              {t(language, "pt.audit.uncappedBanner", {
                tier: result.effective_max_tier,
              })}
            </span>
          </div>
        )}

        {swellingExcludedHeelSlide && (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            {language === "th"
              ? "หมายเหตุบวมอุ่น: ท่า Supine Heel Slides (ex_knee_heel_slide) ถูกยกเว้นชั่วคราวเนื่องจากมีอาการเข่าบวมอุ่นเฉียบพลัน"
              : "Effusion Precaution: Supine Heel Slides (ex_knee_heel_slide) was swapped out due to acute_swelling_warmth = true."}
          </div>
        )}

        {/* Final Recommended Exercises */}
        <div className="mt-5">
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
            {language === "th"
              ? `ท่าออกกำลังกายที่จ่ายจริง (${result.recommended_exercises.length} ท่า)`
              : `Prescribed Exercises (${result.recommended_exercises.length})`}
          </h4>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {result.recommended_exercises.map((ex) => (
              <ExerciseAuditCard
                key={ex.id}
                exercise={ex}
                language={language}
                variant="recommended"
                effectiveMaxTier={result.effective_max_tier}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
