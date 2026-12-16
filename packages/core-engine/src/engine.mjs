import exercisesRaw from "./exercises.json" with { type: "json" };
import decisionTreeRaw from "./decision_tree_model.json" with { type: "json" };
import {
  evaluateVitalSigns,
  normalizeVitalSigns,
  resolveBaselineWithDefaults,
} from "./defaults.ts";
import { EXERCISE_DETAILS } from "./exerciseDetails.ts";

const ACUTE_SWELLING_PRECAUTION_TH =
  "วันนี้พบอาการเข่าบวม แดง หรืออุ่นร้อน: กรุณาพักข้อเข่า ประคบเย็น 15–20 นาที และหยุดออกกำลังกายทันทีหากรู้สึกปวดมากขึ้น ระบบได้ปรับท่าฝึกวันนี้เป็นท่าระดับเบาที่สุด (ระดับ 1) เพื่อความปลอดภัย และแจ้งให้นักกายภาพบำบัดทราบแล้ว";

const ACUTE_SWELLING_PRECAUTION_EN =
  "Knee swelling or warmth detected today: rest the joint, apply a cold pack for 15–20 min, and stop immediately if pain worsens. Today's plan is kept at gentle Tier 1 exercises and flagged for PT review.";

const DEFAULT_FALLBACK_DETAIL = {
  precaution_th: "หยุดทำทันทีหากมีอาการปวดเฉียบพลันหรือบวมมากขึ้น",
  steps_th: ["ปฏิบัติตามคำแนะนำของนักกายภาพบำบัดอย่างช้าๆ และปลอดภัย"],
  steps_en: [
    "Perform slowly and safely as instructed by your physical therapist.",
  ],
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
    movement_type: rawExercise.movement_type ?? (rawExercise.tier >= 3 ? "compound" : "isolated"),
    kinetic_chain: rawExercise.kinetic_chain ?? (rawExercise.tier >= 3 ? "ckc" : "okc"),
    target_muscles: Array.isArray(rawExercise.target_muscles)
      ? [...rawExercise.target_muscles]
      : ["quadriceps"],
    clinical_priorities: Array.isArray(rawExercise.clinical_priorities)
      ? [...rawExercise.clinical_priorities]
      : [],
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

function cloneExercise(ex) {
  return {
    ...ex,
    target_muscles: [...ex.target_muscles],
    clinical_priorities: [...ex.clinical_priorities],
    steps_th: [...ex.steps_th],
    steps_en: [...ex.steps_en],
    dosage_badges: { ...ex.dosage_badges },
  };
}

export function getAllExercises() {
  return ENRICHED_EXERCISES.map(cloneExercise);
}

export function getExerciseById(id) {
  const found = EXERCISE_BY_ID.get(id);
  if (!found) return undefined;
  return cloneExercise(found);
}

export function getDecisionTreeModel() {
  return decisionTreeRaw;
}

function passesMovementFilter(ex, restriction, movementPreference) {
  if (restriction === "isolated_only") {
    return ex.movement_type === "isolated";
  }
  if (restriction === "non_weight_bearing") {
    return ex.kinetic_chain !== "ckc";
  }
  if (restriction === "compound_only") {
    return ex.movement_type === "compound";
  }
  if (movementPreference === "isolated") {
    return ex.movement_type === "isolated";
  }
  if (movementPreference === "compound") {
    return ex.movement_type === "compound";
  }
  return true;
}

function formatCustomDosageForEn(text) {
  const replacements = [
    ["ครั้ง/วัน", "times/day"],
    ["เซต/วัน", "sets/day"],
    ["วัน/สัปดาห์", "days/week"],
    ["ครั้ง/ข้าง", "reps/side"],
    ["PT กำหนด", "PT prescribed"],
    ["ค้างท่า", "hold"],
    ["ค้าง", "hold"],
    ["วินาที", "sec"],
    ["นาที", "min"],
    ["ครั้ง", "reps"],
    ["เซต", "sets"],
    ["ข้าง", "side"],
    ["วันละ", "daily"],
    ["วัน", "day"],
  ];
  let out = String(text ?? "");
  for (const [thToken, enToken] of replacements) {
    out = out.split(thToken).join(enToken);
  }
  return out.replace(/\s+/g, " ").trim();
}

function applyCustomDosage(exercise, override) {
  if (!override || typeof override !== "object") return exercise;
  const copy = cloneExercise(exercise);
  let modified = false;

  if (typeof override.reps === "string" && override.reps.trim()) {
    const val = override.reps.trim();
    copy.dosage_badges.reps_th = val;
    copy.dosage_badges.reps_en = formatCustomDosageForEn(val);
    modified = true;
  }
  if (typeof override.sets === "string" && override.sets.trim()) {
    const val = override.sets.trim();
    copy.dosage_badges.sets_th = val;
    copy.dosage_badges.sets_en = formatCustomDosageForEn(val);
    modified = true;
  }
  if (typeof override.hold === "string" && override.hold.trim()) {
    const val = override.hold.trim();
    copy.dosage_badges.hold_th = val;
    copy.dosage_badges.hold_en = formatCustomDosageForEn(val);
    modified = true;
  }
  if (typeof override.freq === "string" && override.freq.trim()) {
    const val = override.freq.trim();
    copy.dosage_badges.freq_th = val;
    copy.dosage_badges.freq_en = formatCustomDosageForEn(val);
    modified = true;
  }
  if (
    typeof override.precaution_note === "string" &&
    override.precaution_note.trim()
  ) {
    const note = override.precaution_note.trim();
    copy.precaution_th = `${note} (${copy.precaution_th})`;
    copy.precaution = `${note} (${copy.precaution})`;
    modified = true;
  }

  if (modified) {
    copy.pt_custom_dosage_applied = true;
  }
  return copy;
}

function buildFeatureVector(resolved, checkIn, nprs) {
  const painZones = Array.isArray(checkIn?.pain_zones)
    ? checkIn.pain_zones
    : [];
  const symptomQualities = Array.isArray(checkIn?.symptom_qualities)
    ? checkIn.symptom_qualities
    : [];

  const effectivePainZones =
    painZones.length > 0
      ? painZones
      : resolved.pt_body_chart_findings.map((finding) => finding.zone);

  const lldDiff = resolved.pt_lld?.diff_cm ?? null;
  const lldType = resolved.pt_lld?.type ?? "none";
  const hasSignificantLld =
    lldDiff !== null
      ? lldDiff >= 1.5 || (lldType !== "none" && lldDiff >= 1.0)
      : false;

  const postOpPhase = resolved.pt_surgical_history?.post_op_phase ?? null;
  const isRecentPostOp =
    postOpPhase === "acute_early" || postOpPhase === "subacute";

  const hasPriority = (p) =>
    resolved.pt_primary_priority === p || resolved.pt_secondary_priority === p
      ? 1
      : 0;

  return {
    pt_nprs: nprs,
    pt_mmt_quad: resolved.pt_mmt_quad,
    pt_mmt_hamstring: resolved.pt_mmt_hamstring,
    pt_mmt_hip_abd: resolved.pt_mmt_hip_abd,
    pt_mmt_hip_ext: resolved.pt_mmt_hip_ext,
    pt_mmt_calf: resolved.pt_mmt_calf,
    pt_arom_flex: resolved.pt_arom_flex,
    pt_prom_flex: resolved.pt_prom_flex,
    pt_muscle_tight:
      resolved.pt_muscle_tight_score === null
        ? null
        : resolved.pt_muscle_tight_score > 0
          ? 1
          : 0,
    pt_func_pain_stairs:
      resolved.pt_func_pain_stairs_score === null
        ? null
        : resolved.pt_func_pain_stairs_score > 0
          ? 1
          : 0,
    pat_feel_sharp: symptomQualities.includes("sharp") ? 1 : 0,
    pat_feel_dull: symptomQualities.includes("dull") ? 1 : 0,
    pat_feel_tight: symptomQualities.includes("tight") ? 1 : 0,
    pt_pain_area_anterior: effectivePainZones.includes("anterior") ? 1 : 0,
    pt_pain_area_medial: effectivePainZones.includes("medial") ? 1 : 0,
    pt_pain_area_lateral: effectivePainZones.includes("lateral") ? 1 : 0,
    pt_pain_area_posterior: effectivePainZones.includes("posterior") ? 1 : 0,
    pt_pain_area_diffuse: effectivePainZones.includes("diffuse") ? 1 : 0,
    pt_deformity_varus_valgus:
      resolved.pt_deformity === "varus" || resolved.pt_deformity === "valgus"
        ? 1
        : 0,
    pt_deformity_flex_contracture:
      resolved.pt_deformity === "flexion_contracture" ? 1 : 0,
    pt_deformity_recurvatum:
      resolved.pt_deformity === "recurvatum" ? 1 : 0,
    pt_lld_significant: hasSignificantLld ? 1 : 0,
    pt_post_op_recent: isRecentPostOp ? 1 : 0,
    pt_priority_pain_relief: hasPriority("pain_relief"),
    pt_priority_rom_mobility: hasPriority("rom_mobility"),
    pt_priority_quad_strength: hasPriority("quad_strength"),
    pt_priority_hip_hamstring: hasPriority("hip_hamstring_strength"),
    pt_priority_functional_ckc: hasPriority("functional_ckc"),
    pt_priority_balance: hasPriority("balance_stability"),
  };
}

function mergeEffectiveVitalSigns(baselineVitals, checkInVitals) {
  const base =
    baselineVitals && typeof baselineVitals === "object"
      ? baselineVitals
      : null;
  const daily = normalizeVitalSigns(checkInVitals);
  if (!daily) return base;
  if (!base) return daily;
  return {
    ...(daily.bp_systolic !== undefined
      ? { bp_systolic: daily.bp_systolic }
      : base.bp_systolic !== undefined
        ? { bp_systolic: base.bp_systolic }
        : {}),
    ...(daily.bp_diastolic !== undefined
      ? { bp_diastolic: daily.bp_diastolic }
      : base.bp_diastolic !== undefined
        ? { bp_diastolic: base.bp_diastolic }
        : {}),
    ...(daily.heart_rate_bpm !== undefined
      ? { heart_rate_bpm: daily.heart_rate_bpm }
      : base.heart_rate_bpm !== undefined
        ? { heart_rate_bpm: base.heart_rate_bpm }
        : {}),
    ...(daily.temp_c !== undefined
      ? { temp_c: daily.temp_c }
      : base.temp_c !== undefined
        ? { temp_c: base.temp_c }
        : {}),
    ...(daily.spo2_pct !== undefined
      ? { spo2_pct: daily.spo2_pct }
      : base.spo2_pct !== undefined
        ? { spo2_pct: base.spo2_pct }
        : {}),
    ...(daily.resp_rate_bpm !== undefined
      ? { resp_rate_bpm: daily.resp_rate_bpm }
      : base.resp_rate_bpm !== undefined
        ? { resp_rate_bpm: base.resp_rate_bpm }
        : {}),
    ...(daily.measured_at
      ? { measured_at: daily.measured_at }
      : base.measured_at
        ? { measured_at: base.measured_at }
        : {}),
  };
}

export function evaluateKneeOAHEP(baseline, checkIn) {
  const evaluatedAt = new Date().toISOString();
  const { resolved, applied_defaults, unmeasured_fields } =
    resolveBaselineWithDefaults(baseline);
  const effectiveVitalSigns = mergeEffectiveVitalSigns(
    resolved.pt_vital_signs,
    checkIn?.vital_signs
  );
  const vitalSignsEval = evaluateVitalSigns(effectiveVitalSigns);

  const symptomQualities = Array.isArray(checkIn?.symptom_qualities)
    ? checkIn.symptom_qualities
    : [];

  const hasRecordedNprs =
    checkIn != null &&
    checkIn.nprs !== null &&
    checkIn.nprs !== undefined &&
    Number.isFinite(Number(checkIn.nprs));
  const nprs = hasRecordedNprs
    ? Math.min(10, Math.max(0, Math.round(Number(checkIn.nprs))))
    : null;

  const redFlagFever = checkIn?.red_flag_fever === true;
  const redFlagNightPain = checkIn?.red_flag_severe_night_pain === true;
  const acuteSwellingWarmth = checkIn?.acute_swelling_warmth === true;

  const ptMaxAllowedTier = resolved.max_allowed_tier;
  const abs = resolved.pt_absolute;
  const pinnedIds = abs?.pinned_exercise_ids ? [...abs.pinned_exercise_ids] : [];
  const excludedIds = abs?.excluded_exercise_ids
    ? [...abs.excluded_exercise_ids]
    : [];
  const excludedSet = new Set(excludedIds);
  const restriction = abs?.movement_restriction ?? "none";
  const customDosageMap = abs?.custom_dosage_by_exercise ?? {};
  const hasPtOverride = Boolean(
    abs?.clinical_hold ||
      (abs?.movement_restriction && abs.movement_restriction !== "none") ||
      pinnedIds.length > 0 ||
      excludedIds.length > 0 ||
      abs?.use_pinned_only ||
      Object.keys(customDosageMap).length > 0
  );

  // Compute active clinical safety ceiling (always <= ptMaxAllowedTier or Tier 1 if unset)
  let effectiveMaxTier = ptMaxAllowedTier ?? 1;
  if (acuteSwellingWarmth) {
    effectiveMaxTier = Math.min(effectiveMaxTier, 1);
  }
  if (resolved.pt_surgical_history?.post_op_phase === "acute_early") {
    effectiveMaxTier = Math.min(effectiveMaxTier, 1);
  } else if (resolved.pt_surgical_history?.post_op_phase === "subacute") {
    effectiveMaxTier = Math.min(effectiveMaxTier, 2);
  }
  if (vitalSignsEval.status === "caution") {
    effectiveMaxTier = Math.min(effectiveMaxTier, 2);
  }
  if (resolved.pt_deformity_severity === "severe") {
    effectiveMaxTier = Math.min(effectiveMaxTier, 2);
  }

  // Non-locking clinical precautions
  const clinicalPrecautionsTh = [];
  const clinicalPrecautionsEn = [];
  if (acuteSwellingWarmth) {
    clinicalPrecautionsTh.push(ACUTE_SWELLING_PRECAUTION_TH);
    clinicalPrecautionsEn.push(ACUTE_SWELLING_PRECAUTION_EN);
  }
  for (const cf of vitalSignsEval.caution_flags) {
    clinicalPrecautionsTh.push(cf.message_th);
    clinicalPrecautionsEn.push(cf.message_en);
  }
  if (resolved.pt_surgical_history?.post_op_phase === "acute_early") {
    clinicalPrecautionsTh.push(
      "อยู่ระยะพักฟื้นหลังผ่าตัดช่วงแรก: จำกัดเฉพาะท่าเบาระดับ 1 และห้ามลงน้ำหนักเกินคำสั่งแพทย์"
    );
    clinicalPrecautionsEn.push(
      "Early post-operative phase: restricted to gentle Tier 1 drills strictly within surgical precautions."
    );
  } else if (resolved.pt_surgical_history?.post_op_phase === "subacute") {
    clinicalPrecautionsTh.push(
      "อยู่ระยะฟื้นฟูหลังผ่าตัดช่วงกลาง: จำกัดความหนักไม่เกินระดับ 2 และสังเกตอาการบวมอุ่นหลังฝึก"
    );
    clinicalPrecautionsEn.push(
      "Subacute post-operative phase: capped at Tier 2 exercises; monitor for post-exercise swelling."
    );
  }
  if (resolved.pt_deformity && resolved.pt_deformity !== "none") {
    if (resolved.pt_deformity === "recurvatum") {
      clinicalPrecautionsTh.push(
        "พบภาวะเข่าแอ่น (Genu Recurvatum): หลีกเลี่ยงการกระแทกหรือล็อกเข่าแอ่นสุดตอนยืน"
      );
      clinicalPrecautionsEn.push(
        "Genu recurvatum noted: avoid forceful terminal knee locking or snapping during standing drills."
      );
    } else if (resolved.pt_deformity === "flexion_contracture") {
      clinicalPrecautionsTh.push(
        "พบภาวะข้อเข่ายึดงอ (Flexion Contracture): เน้นยืดคลายและเหยียดเข่าอย่างนุ่มนวล"
      );
      clinicalPrecautionsEn.push(
        "Knee flexion contracture noted: prioritize gentle progressive extension and hamstring flexibility."
      );
    } else if (resolved.pt_deformity === "other") {
      const note = resolved.pt_deformity_note?.trim();
      if (resolved.pt_deformity_severity === "severe") {
        clinicalPrecautionsTh.push(
          note
            ? `พบลักษณะแนวกระดูก/ข้อเข่าอื่นๆ ระดับมาก (${note}): จำกัดท่าไม่เกินระดับ 2 และระมัดระวังแนวข้อเข่าระหว่างฝึก`
            : "พบลักษณะแนวกระดูก/ข้อเข่าอื่นๆ ระดับมาก: จำกัดความหนักไม่เกินระดับ 2 และระมัดระวังแนวข้อเข่าระหว่างฝึก"
        );
        clinicalPrecautionsEn.push(
          note
            ? `Severe other alignment finding (${note}): capping intensity to Tier 2 and protecting joint alignment.`
            : "Severe other alignment finding noted: capping intensity to Tier 2 and protecting joint alignment."
        );
      } else if (note) {
        clinicalPrecautionsTh.push(
          `ข้อควรระวังลักษณะข้อเข่าอื่นๆ (${note}): ฝึกด้วยความระมัดระวังตามแนวข้อที่นักกายภาพบำบัดระบุ`
        );
        clinicalPrecautionsEn.push(
          `Other joint alignment note (${note}): maintain careful alignment during exercise.`
        );
      }
    } else if (resolved.pt_deformity_severity === "severe") {
      clinicalPrecautionsTh.push(
        "พบแนวข้อเข่าผิดรูประดับมาก: จำกัดท่าลงน้ำหนักและเสริมกล้ามเนื้อสะโพกเพื่อลดแรงบิดข้อเข่า"
      );
      clinicalPrecautionsEn.push(
        "Severe alignment deformity noted: capping intensity to Tier 2 and emphasizing proximal hip control."
      );
    }
  }
  if ((resolved.pt_lld?.diff_cm ?? 0) >= 1.5) {
    clinicalPrecautionsTh.push(
      `พบความยาวขาต่างกัน ${resolved.pt_lld.diff_cm} ซม.: ใช้ท่าฝึกสมมาตรสองข้างและเลี่ยงการก้าวขึ้นแท่นสูงข้างเดียว`
    );
    clinicalPrecautionsEn.push(
      `Leg length discrepancy (${resolved.pt_lld.diff_cm} cm): prefer symmetrical bilateral loading; avoid unilateral high step-ups.`
    );
  }

  const featureVector = buildFeatureVector(resolved, checkIn, nprs);

  const buildHaltedResult = ({
    status,
    ruleTriggered,
    urgency,
    triggeredFactors,
    triggersTh,
    triggersEn,
    guidanceTh,
    guidanceEn,
  }) => ({
    status,
    condition_id: resolved.condition_id,
    evaluated_at: evaluatedAt,
    safety_gate: {
      passed: false,
      status,
      rule_triggered: ruleTriggered,
      urgency,
      triggered_factors: triggeredFactors,
      triggers_th: triggersTh,
      triggers_en: triggersEn,
      guidance_th: guidanceTh,
      guidance_en: guidanceEn,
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
    unmeasured_fields,
    vital_signs_eval: vitalSignsEval,
    clinical_precautions_th: clinicalPrecautionsTh,
    clinical_precautions_en: clinicalPrecautionsEn,
    pt_max_allowed_tier: ptMaxAllowedTier,
    effective_max_tier: effectiveMaxTier,
    was_tier_capped: false,
    pt_override_active: hasPtOverride,
    pt_pinned_ids: pinnedIds,
    pt_excluded_ids: excludedIds,
    uncapped_exercises: [],
    capped_out_exercises: [],
    recommended_exercises: [],
    leaf_node_id: null,
    leaf_clinical_summary_en: null,
    leaf_clinical_summary_th: null,
    decision_path: [],
    feature_vector: featureVector,
  });

  // =========================================================================
  // STAGE 1: Deterministic Rule-Based Safety Gate (PT Hold, Vitals, Surgical, Red Flags, Neuro)
  // =========================================================================

  // 1A. PT Absolute Clinical Hold (Clinician overrides everything safely)
  if (abs?.clinical_hold === true) {
    const customReason = abs.clinical_hold_reason?.trim();
    return buildHaltedResult({
      status: "LOCK_HEP",
      ruleTriggered: "pt_clinical_hold",
      urgency: "URGENT",
      triggeredFactors: ["pt_clinical_hold"],
      triggersTh: [
        customReason
          ? `คำสั่งนักกายภาพบำบัด: งดฝึกชั่วคราว (${customReason})`
          : "คำสั่งนักกายภาพบำบัด: ให้งดออกกำลังกายที่บ้านชั่วคราว",
      ],
      triggersEn: [
        customReason
          ? `Clinician Hold Order: Pause exercises (${customReason})`
          : "Clinician Hold Order: Home exercises paused by Physical Therapist",
      ],
      guidanceTh: customReason
        ? `นักกายภาพบำบัดสั่งงดออกกำลังกายชั่วคราว (${customReason}) กรุณาพักเข่าและรอคำแนะนำในนัดครั้งถัดไป`
        : "นักกายภาพบำบัดสั่งพักการออกกำลังกายที่บ้านชั่วคราว กรุณาปฏิบัติตามคำแนะนำของผู้ดูแลและมาตรวจประเมินตามนัด",
      guidanceEn: customReason
        ? `Your physical therapist placed a temporary hold on home exercises (${customReason}). Please rest and follow up as scheduled.`
        : "Your physical therapist placed a temporary hold on home exercises. Please rest and follow up before resuming.",
    });
  }

  // 1B. Critical Vital Signs Red Flag + Symptomatic / Surgical Red Flags -> LOCK_HEP
  const hasVitalDanger = vitalSignsEval.status === "danger";
  const hasSurgicalDanger = Boolean(resolved.pt_surgical_history?.wound_or_dvt_flag);
  const hasSymptomRedFlag =
    redFlagFever || redFlagNightPain || (nprs !== null && nprs >= 7);

  if (hasVitalDanger || hasSurgicalDanger || hasSymptomRedFlag) {
    const triggeredFactors = [];
    const triggersTh = [];
    const triggersEn = [];

    for (const vf of vitalSignsEval.danger_flags) {
      triggeredFactors.push(vf.code);
      triggersTh.push(vf.message_th);
      triggersEn.push(vf.message_en);
    }
    if (hasSurgicalDanger) {
      triggeredFactors.push("surgical_wound_or_dvt_flag");
      triggersTh.push("พบสัญญาณเตือนแผลผ่าตัดติดเชื้อหรือสงสัยลิ่มเลือดอุดตันหลังผ่าตัด");
      triggersEn.push("Post-surgical wound complication or suspected DVT sign flagged");
    }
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
    if (nprs !== null && nprs >= 7) {
      triggeredFactors.push("nprs >= 7");
      triggersTh.push(`ระดับความปวดวันนี้สูง (${nprs} จาก 10 คะแนน)`);
      triggersEn.push(`High pain intensity today (${nprs} out of 10)`);
    }

    const ruleTriggered = hasVitalDanger
      ? "vital_sign_red_flag"
      : hasSurgicalDanger
        ? "surgical_red_flag"
        : "red_flag";

    const redFlagGate = exercisesRaw.safety_gates.red_flag;
    const guidanceTh = hasVitalDanger
      ? "ตรวจพบสัญญาณชีพอยู่ในเกณฑ์อันตราย กรุณางดออกกำลังกายทันที นั่งพักนิ่งๆ และติดต่อแพทย์หรือพยาบาลผู้ดูแลก่อนเริ่มฝึกอีกครั้ง"
      : hasSurgicalDanger
        ? "พบสัญญาณเตือนหลังผ่าตัดบริเวณแผลหรือน่องบวมร้อน กรุณางดออกกำลังกายทันทีและติดต่อศัลยแพทย์หรือนักกายภาพบำบัดโดยด่วน"
        : redFlagGate.guidance_th;
    const guidanceEn = hasVitalDanger
      ? "Dangerous vital sign readings detected. Stop exercising immediately, rest quietly, and notify your physician before resuming activity."
      : hasSurgicalDanger
        ? "Post-surgical wound or circulation warning sign detected. Stop exercising immediately and contact your surgical care team."
        : redFlagGate.guidance_en;

    return buildHaltedResult({
      status: "LOCK_HEP",
      ruleTriggered,
      urgency: "URGENT",
      triggeredFactors,
      triggersTh,
      triggersEn,
      guidanceTh,
      guidanceEn,
    });
  }

  // 1C. REFER_PT_REASSESS (Neurological / Out-of-Scope Screen)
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
    return buildHaltedResult({
      status: "REFER_PT_REASSESS",
      ruleTriggered: "neuro_out_of_scope",
      urgency: neuroGate.urgency,
      triggeredFactors,
      triggersTh,
      triggersEn,
      guidanceTh: neuroGate.guidance_th,
      guidanceEn: neuroGate.guidance_en,
    });
  }

  // =========================================================================
  // STAGE 2: Missing-Aware Explainable CART Multi-Label Decision Tree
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

    const rawVal = featureVector[node.feature];
    const wasMissing = rawVal === null || rawVal === undefined;
    const goLeft = wasMissing
      ? (node.missing_branch ?? "left") === "left"
      : Number(rawVal) <= node.threshold;
    const branch = goLeft ? "left" : "right";

    decisionPath.push({
      node_id: node.node_id,
      feature: node.feature,
      feature_label_en: node.feature_label_en,
      feature_label_th: node.feature_label_th,
      operator: "<=",
      threshold: node.threshold,
      actual_value: wasMissing ? null : Number(rawVal),
      was_missing: wasMissing,
      branch,
      rationale_en: wasMissing
        ? "Not recorded by clinician — routed through safer clinical branch without assuming synthetic numbers."
        : goLeft
          ? node.rationale_left_en
          : node.rationale_right_en,
      rationale_th: wasMissing
        ? "ยังไม่ได้บันทึกผลตรวจ — ระบบเลือกเส้นทางที่ปลอดภัยโดยไม่สมมติตัวเลขแทน"
        : goLeft
          ? node.rationale_left_th
          : node.rationale_right_th,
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

  // =========================================================================
  // STAGE 3: Ceiling, Movement Restriction, Priority & PT Absolute Orders
  // =========================================================================

  const movementPref = resolved.pt_movement_preference ?? "auto";
  const selectedIds = new Set();
  let recommendedExercises = [];
  let acuteSwellingRemovedPrimary = false;
  let restrictedOutAny = false;

  const isEligible = (ex, respectPreference) => {
    if (excludedSet.has(ex.id)) {
      restrictedOutAny = true;
      return false;
    }
    if (ex.tier > effectiveMaxTier) return false;
    if (acuteSwellingWarmth && ex.id === "ex_knee_heel_slide") {
      acuteSwellingRemovedPrimary = true;
      return false;
    }
    if (
      resolved.pt_deformity === "recurvatum" &&
      ex.id === "ex_knee_terminal_ext_band"
    ) {
      restrictedOutAny = true;
      return false;
    }
    if (
      (resolved.pt_lld?.diff_cm ?? 0) >= 1.5 &&
      (ex.id === "ex_ckc_step_up_low" || ex.id === "ex_ckc_split_squat_assisted")
    ) {
      restrictedOutAny = true;
      return false;
    }
    if (!passesMovementFilter(ex, restriction, respectPreference ? movementPref : "auto")) {
      restrictedOutAny = true;
      return false;
    }
    return true;
  };

  // Mode A: Pure PT Manual Override ("Use Pinned Exercises Only")
  if (abs?.use_pinned_only && pinnedIds.length > 0) {
    for (const pid of pinnedIds) {
      if (excludedSet.has(pid) || selectedIds.has(pid)) continue;
      const ex = getExerciseById(pid);
      if (!ex) continue;
      ex.pt_pinned = true;
      selectedIds.add(ex.id);
      recommendedExercises.push(applyCustomDosage(ex, customDosageMap[ex.id]));
    }
  } else {
    // Include any PT-pinned exercises first (always honoring clinician direct choice)
    for (const pid of pinnedIds) {
      if (excludedSet.has(pid) || selectedIds.has(pid)) continue;
      const ex = getExerciseById(pid);
      if (!ex) continue;
      ex.pt_pinned = true;
      selectedIds.add(ex.id);
      recommendedExercises.push(applyCustomDosage(ex, customDosageMap[ex.id]));
    }

    // Add Decision Tree leaf exercises that pass ceiling & restrictions
    for (const ex of uncappedExercises) {
      if (selectedIds.has(ex.id)) continue;
      if (!isEligible(ex, true)) continue;
      selectedIds.add(ex.id);
      recommendedExercises.push(applyCustomDosage(ex, customDosageMap[ex.id]));
    }

    // Fill 2–3 exercises from fallback / safe pool when capped, restricted, swelling-excluded, or pinned-blended
    if (
      wasTierCapped ||
      acuteSwellingRemovedPrimary ||
      restrictedOutAny ||
      pinnedIds.length > 0 ||
      recommendedExercises.length < 2
    ) {
      const targetCount = Math.max(
        pinnedIds.length > 0 ? Math.max(2, recommendedExercises.length) : 0,
        Math.min(3, Math.max(2, uncappedExercises.length))
      );

      for (const fallbackId of leafNode.fallback_exercise_ids ?? []) {
        if (recommendedExercises.length >= targetCount) break;
        const ex = getExerciseById(fallbackId);
        if (!ex || selectedIds.has(ex.id)) continue;
        if (!isEligible(ex, true)) continue;
        selectedIds.add(ex.id);
        recommendedExercises.push(applyCustomDosage(ex, customDosageMap[ex.id]));
      }

      // If strict preference ("isolated" or "compound") left < 2 exercises, search entire catalog sorted by priority match then tier
      if (recommendedExercises.length < targetCount) {
        const orderedPool = [...ENRICHED_EXERCISES].sort((a, b) => {
          const aPri =
            (resolved.pt_primary_priority &&
            a.clinical_priorities.includes(resolved.pt_primary_priority)
              ? 2
              : 0) +
            (resolved.pt_secondary_priority &&
            a.clinical_priorities.includes(resolved.pt_secondary_priority)
              ? 1
              : 0);
          const bPri =
            (resolved.pt_primary_priority &&
            b.clinical_priorities.includes(resolved.pt_primary_priority)
              ? 2
              : 0) +
            (resolved.pt_secondary_priority &&
            b.clinical_priorities.includes(resolved.pt_secondary_priority)
              ? 1
              : 0);
          if (bPri !== aPri) return bPri - aPri;
          return a.tier - b.tier;
        });

        for (const rawEx of orderedPool) {
          if (recommendedExercises.length >= targetCount) break;
          if (selectedIds.has(rawEx.id)) continue;
          if (!isEligible(rawEx, true)) continue;
          selectedIds.add(rawEx.id);
          recommendedExercises.push(
            applyCustomDosage(cloneExercise(rawEx), customDosageMap[rawEx.id])
          );
        }
      }

      // Ultimate fallback ignoring soft preference if hard restriction left < 1 exercise
      if (recommendedExercises.length === 0) {
        for (const rawEx of ENRICHED_EXERCISES) {
          if (recommendedExercises.length >= 2) break;
          if (selectedIds.has(rawEx.id)) continue;
          if (!isEligible(rawEx, false)) continue;
          selectedIds.add(rawEx.id);
          recommendedExercises.push(
            applyCustomDosage(cloneExercise(rawEx), customDosageMap[rawEx.id])
          );
        }
      }
    }
  }

  const clearedGuidanceTh = acuteSwellingWarmth
    ? ACUTE_SWELLING_PRECAUTION_TH
    : clinicalPrecautionsTh.length > 0
      ? `ผ่านการคัดกรองเบื้องต้น แต่มีข้อควรระวังพิเศษ: ${clinicalPrecautionsTh[0]}`
      : "ผ่านการคัดกรองความปลอดภัยเบื้องต้น สามารถฝึกท่าออกกำลังกายที่แนะนำวันนี้ได้โดยหยุดทันทีหากปวดเฉียบพลันหรือบวมมากขึ้น";

  const clearedGuidanceEn = acuteSwellingWarmth
    ? ACUTE_SWELLING_PRECAUTION_EN
    : clinicalPrecautionsEn.length > 0
      ? `Cleared with clinical precautions: ${clinicalPrecautionsEn[0]}`
      : "Cleared safety screen. Proceed with today's prescribed exercises and stop immediately if acute pain or swelling increases.";

  return {
    status: "CLEARED",
    condition_id: resolved.condition_id,
    evaluated_at: evaluatedAt,
    safety_gate: {
      passed: true,
      status: "CLEARED",
      rule_triggered: "none",
      urgency:
        acuteSwellingWarmth || vitalSignsEval.status === "caution"
          ? "MODERATE"
          : "LOW",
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
    unmeasured_fields,
    vital_signs_eval: vitalSignsEval,
    clinical_precautions_th: clinicalPrecautionsTh,
    clinical_precautions_en: clinicalPrecautionsEn,
    pt_max_allowed_tier: ptMaxAllowedTier,
    effective_max_tier: effectiveMaxTier,
    was_tier_capped: wasTierCapped,
    pt_override_active: hasPtOverride,
    pt_pinned_ids: pinnedIds,
    pt_excluded_ids: excludedIds,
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
