import exercisesRaw from "./exercises.json" with { type: "json" };
import decisionTreeRaw from "./decision_tree_model.json" with { type: "json" };
import { resolveBaselineWithDefaults } from "./defaults.ts";
import { EXERCISE_DETAILS } from "./exerciseDetails.ts";

const ACUTE_SWELLING_PRECAUTION_TH =
  "วันนี้พบอาการเข่าบวม แดง หรืออุ่นร้อน: กรุณาพักข้อเข่า ประคบเย็น 15–20 นาที และหยุดออกกำลังกายทันทีหากรู้สึกปวดมากขึ้น ระบบได้ปรับท่าฝึกวันนี้เป็นท่าระดับเบาที่สุด (ระดับ 1) เพื่อความปลอดภัย และแจ้งให้นักกายภาพบำบัดทราบแล้ว";

const ACUTE_SWELLING_PRECAUTION_EN =
  "Knee swelling or warmth detected today: rest the joint, apply a cold pack for 15–20 min, and stop immediately if pain worsens. Today's plan is kept at gentle Tier 1 exercises and flagged for PT review.";

const DEFAULT_FALLBACK_DETAIL = {
  precaution_th: "หยุดทำทันทีหากมีอาการปวดเฉียบพลันหรือบวมมากขึ้น",
  steps_th: ["ปฏิบัติตามคำแนะนำของนักกายภาพบำบัดอย่างช้าๆ และปลอดภัย"],
  steps_en: ["Perform slowly and safely as instructed by your physical therapist."],
  dosage_badges: {
    reps_th: "10 ครั้ง",
    reps_en: "10 reps",
    sets_th: "2 เซต",
    sets_en: "2 sets",
    hold_th: "ควบคุมจังหวะ",
    hold_en: "Controlled",
    freq_th: "วันละ 2 รอบ",
    freq_en: "2x/day",
  },
};

function enrichExercise(rawExercise) {
  const detail = EXERCISE_DETAILS[rawExercise.id] ?? DEFAULT_FALLBACK_DETAIL;
  return {
    ...rawExercise,
    image_url: rawExercise.image_url ?? "",
    image_alt_th: rawExercise.image_alt_th ?? rawExercise.name_th ?? "",
    image_alt_en: rawExercise.image_alt_en ?? rawExercise.name_en ?? "",
    precaution_th: detail.precaution_th,
    steps_th: [...detail.steps_th],
    steps_en: [...detail.steps_en],
    dosage_badges: { ...detail.dosage_badges },
  };
}

const ENRICHED_EXERCISES = exercisesRaw.exercises.map(enrichExercise);
const EXERCISE_BY_ID = new Map(ENRICHED_EXERCISES.map((ex) => [ex.id, ex]));

export function getAllExercises() {
  return ENRICHED_EXERCISES.map((ex) => ({
    ...ex,
    steps_th: [...ex.steps_th],
    steps_en: [...ex.steps_en],
    dosage_badges: { ...ex.dosage_badges },
  }));
}

export function getExerciseById(id) {
  const found = EXERCISE_BY_ID.get(id);
  if (!found) return undefined;
  return {
    ...found,
    steps_th: [...found.steps_th],
    steps_en: [...found.steps_en],
    dosage_badges: { ...found.dosage_badges },
  };
}

export function getDecisionTreeModel() {
  return decisionTreeRaw;
}

export function evaluateKneeOAHEP(baseline, checkIn) {
  const evaluatedAt = new Date().toISOString();
  const { resolved, applied_defaults } = resolveBaselineWithDefaults(baseline);

  const painZones = Array.isArray(checkIn?.pain_zones)
    ? checkIn.pain_zones
    : [];
  const symptomQualities = Array.isArray(checkIn?.symptom_qualities)
    ? checkIn.symptom_qualities
    : [];

  const rawNprs = Number(checkIn?.nprs);
  const nprs = Number.isFinite(rawNprs)
    ? Math.min(10, Math.max(0, Math.round(rawNprs)))
    : 0;

  const redFlagFever = checkIn?.red_flag_fever === true;
  const redFlagNightPain = checkIn?.red_flag_severe_night_pain === true;
  const acuteSwellingWarmth = checkIn?.acute_swelling_warmth === true;

  const ptMaxAllowedTier = resolved.max_allowed_tier;
  const effectiveMaxTier = acuteSwellingWarmth ? 1 : ptMaxAllowedTier;

  const effectivePainZones =
    painZones.length > 0
      ? painZones
      : resolved.pt_body_chart_findings.map((finding) => finding.zone);

  const featureVector = {
    pt_nprs: nprs,
    pt_mmt_quad: resolved.pt_mmt_quad,
    pt_arom_flex: resolved.pt_arom_flex,
    pt_prom_flex: resolved.pt_prom_flex,
    pt_muscle_tight:
      resolved.pt_muscle_tight === false || resolved.pt_muscle_tight === "none"
        ? 0
        : 1,
    pt_func_pain_stairs: resolved.pt_func_pain_stairs_score > 0 ? 1 : 0,
    pat_feel_sharp: symptomQualities.includes("sharp") ? 1 : 0,
    pat_feel_dull: symptomQualities.includes("dull") ? 1 : 0,
    pat_feel_tight: symptomQualities.includes("tight") ? 1 : 0,
    pt_pain_area_anterior: effectivePainZones.includes("anterior") ? 1 : 0,
    pt_pain_area_medial: effectivePainZones.includes("medial") ? 1 : 0,
    pt_pain_area_lateral: effectivePainZones.includes("lateral") ? 1 : 0,
    pt_pain_area_posterior: effectivePainZones.includes("posterior") ? 1 : 0,
    pt_pain_area_diffuse: effectivePainZones.includes("diffuse") ? 1 : 0,
  };

  // =========================================================================
  // STAGE 1: Deterministic Rule-Based Safety Gate (Runs BEFORE Decision Tree)
  // =========================================================================

  // Rule A: LOCK_HEP (Red flags: fever, severe night pain, or NPRS >= 7)
  if (redFlagFever || redFlagNightPain || nprs >= 7) {
    const triggeredFactors = [];
    const triggersTh = [];
    const triggersEn = [];

    if (redFlagFever) {
      triggeredFactors.push("red_flag_fever");
      triggersTh.push("มีไข้หรือตัวร้อนร่วมกับอาการปวดเข่า");
      triggersEn.push("Fever present");
    }
    if (redFlagNightPain) {
      triggeredFactors.push("red_flag_severe_night_pain");
      triggersTh.push("ปวดเข่ามากตอนกลางคืนจนรบกวนการนอน");
      triggersEn.push("Severe night pain disrupting sleep");
    }
    if (nprs >= 7) {
      triggeredFactors.push("nprs >= 7");
      triggersTh.push(`ระดับความปวดวันนี้สูง (${nprs} จาก 10 คะแนน)`);
      triggersEn.push(`High pain intensity today (${nprs} out of 10)`);
    }

    const redFlagGate = exercisesRaw.safety_gates.red_flag;

    return {
      status: "LOCK_HEP",
      condition_id: resolved.condition_id,
      evaluated_at: evaluatedAt,
      safety_gate: {
        passed: false,
        status: "LOCK_HEP",
        rule_triggered: "red_flag",
        urgency: redFlagGate.urgency,
        triggered_factors: triggeredFactors,
        triggers_th: triggersTh,
        triggers_en: triggersEn,
        guidance_th: redFlagGate.guidance_th,
        guidance_en: redFlagGate.guidance_en,
        precaution_acute_swelling: acuteSwellingWarmth,
        precaution_message_th: acuteSwellingWarmth
          ? ACUTE_SWELLING_PRECAUTION_TH
          : null,
        precaution_message_en: acuteSwellingWarmth
          ? ACUTE_SWELLING_PRECAUTION_EN
          : null,
      },
      resolved_baseline: resolved,
      applied_defaults,
      pt_max_allowed_tier: ptMaxAllowedTier,
      effective_max_tier: effectiveMaxTier,
      was_tier_capped: false,
      uncapped_exercises: [],
      capped_out_exercises: [],
      recommended_exercises: [],
      leaf_node_id: null,
      leaf_clinical_summary_en: null,
      leaf_clinical_summary_th: null,
      decision_path: [],
      feature_vector: featureVector,
    };
  }

  // Rule B: REFER_PT_REASSESS (Neurological / Out-of-Scope Screen)
  const hasNumb = symptomQualities.includes("numb");
  const hasRadiating = symptomQualities.includes("radiating");

  if (hasNumb || hasRadiating) {
    const triggeredFactors = [];
    const triggersTh = [];
    const triggersEn = [];

    if (hasNumb) {
      triggeredFactors.push("symptom_numb");
      triggersTh.push("มีอาการชาบริเวณข้อเข่าหรือขา");
      triggersEn.push("Numbness reported");
    }
    if (hasRadiating) {
      triggeredFactors.push("symptom_radiating");
      triggersTh.push("มีอาการปวดร้าวลงขาหรือน่อง");
      triggersEn.push("Radiating pain down the leg reported");
    }

    const neuroGate = exercisesRaw.safety_gates.neuro_out_of_scope;

    return {
      status: "REFER_PT_REASSESS",
      condition_id: resolved.condition_id,
      evaluated_at: evaluatedAt,
      safety_gate: {
        passed: false,
        status: "REFER_PT_REASSESS",
        rule_triggered: "neuro_out_of_scope",
        urgency: neuroGate.urgency,
        triggered_factors: triggeredFactors,
        triggers_th: triggersTh,
        triggers_en: triggersEn,
        guidance_th: neuroGate.guidance_th,
        guidance_en: neuroGate.guidance_en,
        precaution_acute_swelling: acuteSwellingWarmth,
        precaution_message_th: acuteSwellingWarmth
          ? ACUTE_SWELLING_PRECAUTION_TH
          : null,
        precaution_message_en: acuteSwellingWarmth
          ? ACUTE_SWELLING_PRECAUTION_EN
          : null,
      },
      resolved_baseline: resolved,
      applied_defaults,
      pt_max_allowed_tier: ptMaxAllowedTier,
      effective_max_tier: effectiveMaxTier,
      was_tier_capped: false,
      uncapped_exercises: [],
      capped_out_exercises: [],
      recommended_exercises: [],
      leaf_node_id: null,
      leaf_clinical_summary_en: null,
      leaf_clinical_summary_th: null,
      decision_path: [],
      feature_vector: featureVector,
    };
  }

  // =========================================================================
  // STAGE 2: Explainable CART Multi-Label Decision Tree (Cleared Cases Only)
  // =========================================================================

  const decisionPath = [];
  let currentNodeId = decisionTreeRaw.root_node_id;
  let leafNode = null;

  for (let depth = 0; depth < 50; depth += 1) {
    const node = decisionTreeRaw.nodes[currentNodeId];
    if (!node) {
      throw new Error(`Decision tree node not found: ${currentNodeId}`);
    }
    if (node.type === "leaf") {
      leafNode = node;
      break;
    }

    const actualValue = Number(featureVector[node.feature] ?? 0);
    const goLeft = actualValue <= node.threshold;
    const branch = goLeft ? "left" : "right";

    decisionPath.push({
      node_id: node.node_id,
      feature: node.feature,
      feature_label_en: node.feature_label_en,
      feature_label_th: node.feature_label_th,
      operator: "<=",
      threshold: node.threshold,
      actual_value: actualValue,
      branch,
      rationale_en: goLeft ? node.rationale_left_en : node.rationale_right_en,
      rationale_th: goLeft ? node.rationale_left_th : node.rationale_right_th,
    });

    currentNodeId = goLeft ? node.left : node.right;
  }

  if (!leafNode) {
    throw new Error(
      "Decision tree traversal exceeded maximum depth without reaching a leaf."
    );
  }

  const uncappedExercises = leafNode.primary_exercise_ids
    .map((id) => getExerciseById(id))
    .filter(Boolean);

  const cappedOutExercises = uncappedExercises.filter(
    (ex) => ex.tier > effectiveMaxTier
  );
  const wasTierCapped = cappedOutExercises.length > 0;

  const selectedIds = new Set();
  const recommendedExercises = [];
  let acuteSwellingRemovedPrimary = false;

  // Accept primary leaf predictions strictly within effectiveMaxTier
  // (excluding ex_knee_heel_slide when acute_swelling_warmth is true per effusion precaution)
  for (const ex of uncappedExercises) {
    if (ex.tier > effectiveMaxTier) continue;
    if (acuteSwellingWarmth && ex.id === "ex_knee_heel_slide") {
      acuteSwellingRemovedPrimary = true;
      continue;
    }
    if (!selectedIds.has(ex.id)) {
      selectedIds.add(ex.id);
      recommendedExercises.push(ex);
    }
  }

  // Only fill from lower-tier fallback / Tier 1 unloaded pool when ceiling capping
  // or acute_swelling_warmth removed primary exercises (preserving exact 2- or 3-exercise CSV leaves)
  if (
    wasTierCapped ||
    acuteSwellingRemovedPrimary ||
    recommendedExercises.length === 0
  ) {
    const targetCount = Math.min(3, Math.max(2, uncappedExercises.length));

    for (const fallbackId of leafNode.fallback_exercise_ids ?? []) {
      if (recommendedExercises.length >= targetCount) break;
      const ex = getExerciseById(fallbackId);
      if (!ex || selectedIds.has(ex.id)) continue;
      if (ex.tier > effectiveMaxTier) continue;
      if (acuteSwellingWarmth && ex.id === "ex_knee_heel_slide") continue;
      selectedIds.add(ex.id);
      recommendedExercises.push(ex);
    }

    if (recommendedExercises.length < 2) {
      const tier1SafePool = acuteSwellingWarmth
        ? ["ex_knee_iso_quad", "ex_hip_iso_abd", "ex_knee_seated_dangle"]
        : [
            "ex_knee_iso_quad",
            "ex_hip_iso_abd",
            "ex_knee_seated_dangle",
            "ex_knee_heel_slide",
          ];

      for (const safeId of tier1SafePool) {
        if (recommendedExercises.length >= targetCount) break;
        const ex = getExerciseById(safeId);
        if (!ex || selectedIds.has(ex.id)) continue;
        if (ex.tier > effectiveMaxTier) continue;
        selectedIds.add(ex.id);
        recommendedExercises.push(ex);
      }
    }
  }

  const clearedGuidanceTh = acuteSwellingWarmth
    ? ACUTE_SWELLING_PRECAUTION_TH
    : "ผ่านการคัดกรองความปลอดภัยเบื้องต้น สามารถฝึกท่าออกกำลังกายที่แนะนำวันนี้ได้โดยหยุดทันทีหากปวดเฉียบพลันหรือบวมมากขึ้น";

  const clearedGuidanceEn = acuteSwellingWarmth
    ? ACUTE_SWELLING_PRECAUTION_EN
    : "Cleared safety screen. Proceed with today's prescribed exercises and stop immediately if acute pain or swelling increases.";

  return {
    status: "CLEARED",
    condition_id: resolved.condition_id,
    evaluated_at: evaluatedAt,
    safety_gate: {
      passed: true,
      status: "CLEARED",
      rule_triggered: "none",
      urgency: acuteSwellingWarmth ? "MODERATE" : "LOW",
      triggered_factors: [],
      triggers_th: [],
      triggers_en: [],
      guidance_th: clearedGuidanceTh,
      guidance_en: clearedGuidanceEn,
      precaution_acute_swelling: acuteSwellingWarmth,
      precaution_message_th: acuteSwellingWarmth
        ? ACUTE_SWELLING_PRECAUTION_TH
        : null,
      precaution_message_en: acuteSwellingWarmth
        ? ACUTE_SWELLING_PRECAUTION_EN
        : null,
    },
    resolved_baseline: resolved,
    applied_defaults,
    pt_max_allowed_tier: ptMaxAllowedTier,
    effective_max_tier: effectiveMaxTier,
    was_tier_capped: wasTierCapped,
    uncapped_exercises: uncappedExercises,
    capped_out_exercises: cappedOutExercises,
    recommended_exercises: recommendedExercises,
    leaf_node_id: leafNode.node_id,
    leaf_clinical_summary_en: leafNode.clinical_summary_en,
    leaf_clinical_summary_th: leafNode.clinical_summary_th,
    decision_path: decisionPath,
    feature_vector: featureVector,
  };
}
