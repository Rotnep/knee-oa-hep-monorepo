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
    muscle_work_range: rawExercise.muscle_work_range ?? "mid_range",
    knee_flexion_arc_deg:
      Array.isArray(rawExercise.knee_flexion_arc_deg) &&
      rawExercise.knee_flexion_arc_deg.length === 2
        ? [rawExercise.knee_flexion_arc_deg[0], rawExercise.knee_flexion_arc_deg[1]]
        : [0, 45],
    equipment: rawExercise.equipment ?? "none",
    body_position: rawExercise.body_position ?? "supine",
    contraction_type: rawExercise.contraction_type ?? "concentric",
    pfj_load: rawExercise.pfj_load ?? "low",
    wb_load: rawExercise.wb_load ?? "unloaded",
    ...(Array.isArray(rawExercise.progression_to)
      ? { progression_to: [...rawExercise.progression_to] }
      : {}),
    ...(Array.isArray(rawExercise.regression_to)
      ? { regression_to: [...rawExercise.regression_to] }
      : {}),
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
    knee_flexion_arc_deg: [ex.knee_flexion_arc_deg[0], ex.knee_flexion_arc_deg[1]],
    ...(ex.progression_to ? { progression_to: [...ex.progression_to] } : {}),
    ...(ex.regression_to ? { regression_to: [...ex.regression_to] } : {}),
    steps_th: [...ex.steps_th],
    steps_en: [...ex.steps_en],
    dosage_badges: { ...ex.dosage_badges },
  };
}

const ROM_RANGE_LABEL_TH = {
  isometric: "เกร็งค้าง",
  outer_range: "ช่วงยืดยาว",
  mid_range: "ช่วงกลาง",
  inner_range: "ช่วงเหยียดใกล้สุด",
  full_range: "เต็มช่วงการเคลื่อนไหว",
  deep_flexion: "ช่วงงอเข่าลึก (>90°)",
};

const ROM_RANGE_LABEL_EN = {
  isometric: "isometric hold",
  outer_range: "outer range",
  mid_range: "mid-range",
  inner_range: "inner range",
  full_range: "full range",
  deep_flexion: "deep flexion (>90°)",
};

const EQUIPMENT_LABEL_TH = {
  none: "ไม่ใช้อุปกรณ์",
  chair: "เก้าอี้",
  wall: "กำแพง",
  towel_pillow: "ผ้าขนหนู/หมอน",
  step: "แท่นก้าว",
  band: "ยางยืด",
};

const EQUIPMENT_LABEL_EN = {
  none: "bodyweight",
  chair: "chair",
  wall: "wall",
  towel_pillow: "towel/pillow",
  step: "low step",
  band: "resistance band",
};

const POSITION_LABEL_TH = {
  supine: "ท่านอนหงาย",
  side_lying: "ท่านอนตะแคง",
  prone: "ท่านอนคว่ำ",
  seated: "ท่านั่ง",
  standing: "ท่ายืน",
};

const POSITION_LABEL_EN = {
  supine: "supine",
  side_lying: "side-lying",
  prone: "prone",
  seated: "seated",
  standing: "standing",
};

const MUSCLE_LABEL_TH = {
  quadriceps: "หน้าขา",
  hamstrings: "หลังขา",
  hip_abductors: "สะโพกด้านข้าง",
  hip_adductors: "ต้นขาด้านใน/หุบสะโพก",
  hip_extensors: "สะโพกด้านหลัง",
  calves: "น่อง",
  mobility: "การเคลื่อนไหวข้อ",
  balance: "การทรงตัว",
};

const MUSCLE_LABEL_EN = {
  quadriceps: "quadriceps",
  hamstrings: "hamstrings",
  hip_abductors: "hip abductors",
  hip_adductors: "hip adductors",
  hip_extensors: "hip extensors",
  calves: "calves",
  mobility: "mobility",
  balance: "balance",
};

const HOME_EQUIPMENT_SET = new Set(["none", "chair", "wall", "towel_pillow"]);
const VALID_PAINFUL_RANGE_SET = new Set([
  "outer_range",
  "mid_range",
  "inner_range",
  "deep_flexion",
]);

function rankTargetMuscles(resolved) {
  const scores = new Map();
  const addScore = (muscle, pts) => {
    scores.set(muscle, (scores.get(muscle) ?? 0) + pts);
  };

  const mmtPairs = [
    ["quadriceps", resolved.pt_mmt_quad],
    ["hamstrings", resolved.pt_mmt_hamstring],
    ["hip_abductors", resolved.pt_mmt_hip_abd],
    ["hip_extensors", resolved.pt_mmt_hip_ext],
    ["calves", resolved.pt_mmt_calf],
  ];
  for (const [muscle, grade] of mmtPairs) {
    if (grade !== null && grade !== undefined) {
      if (grade <= 3.5) addScore(muscle, 4);
      else if (grade <= 4.0) addScore(muscle, 2);
    }
  }

  const priorityToMuscles = (priority, pts) => {
    if (priority === "quad_strength") addScore("quadriceps", pts);
    else if (priority === "hip_hamstring_strength") {
      addScore("hip_abductors", pts);
      addScore("hip_adductors", Math.max(1, pts - 1));
      addScore("hip_extensors", pts);
      addScore("hamstrings", pts);
    } else if (priority === "rom_mobility") addScore("mobility", pts);
    else if (priority === "balance_stability") addScore("balance", pts);
    else if (priority === "functional_ckc") {
      addScore("quadriceps", pts);
      addScore("hip_extensors", pts);
    }
  };
  if (resolved.pt_primary_priority) {
    priorityToMuscles(resolved.pt_primary_priority, 3);
  }
  if (resolved.pt_secondary_priority) {
    priorityToMuscles(resolved.pt_secondary_priority, 1);
  }

  return Array.from(scores.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([muscle]) => muscle);
}

function buildPrescriptionProfile(resolved, checkIn, effectiveMaxTier) {
  const clientRanges = Array.isArray(checkIn?.painful_rom_ranges)
    ? checkIn.painful_rom_ranges.filter((r) => VALID_PAINFUL_RANGE_SET.has(r))
    : [];
  const avoidedRomRanges = Array.from(
    new Set([...(resolved.pt_painful_ranges ?? []), ...clientRanges])
  );

  let maxSafeFlexionDeg =
    resolved.pt_pain_free_flex_max_deg !== null &&
    resolved.pt_pain_free_flex_max_deg !== undefined
      ? resolved.pt_pain_free_flex_max_deg
      : null;
  if (avoidedRomRanges.includes("deep_flexion")) {
    maxSafeFlexionDeg =
      maxSafeFlexionDeg !== null ? Math.min(maxSafeFlexionDeg, 80) : 80;
  }

  const allowedEquipment =
    Array.isArray(resolved.pt_available_equipment) &&
    resolved.pt_available_equipment.length > 0
      ? [...resolved.pt_available_equipment]
      : null;
  const avoidedPositions = Array.isArray(resolved.pt_position_restrictions)
    ? [...resolved.pt_position_restrictions]
    : [];

  const targetMusclesRanked = rankTargetMuscles(resolved);

  const summaryPartsTh = [];
  const summaryPartsEn = [];
  if (avoidedRomRanges.length > 0) {
    summaryPartsTh.push(
      `เลี่ยง${avoidedRomRanges.map((r) => ROM_RANGE_LABEL_TH[r] ?? r).join(", ")}`
    );
    summaryPartsEn.push(
      `Avoiding ${avoidedRomRanges.map((r) => ROM_RANGE_LABEL_EN[r] ?? r).join(", ")}`
    );
  }
  if (maxSafeFlexionDeg !== null) {
    summaryPartsTh.push(`จำกัดมุมงอเข่าไม่เกิน ${maxSafeFlexionDeg}°`);
    summaryPartsEn.push(`Max knee flexion ${maxSafeFlexionDeg}°`);
  }
  if (allowedEquipment !== null) {
    summaryPartsTh.push(
      `อุปกรณ์ที่มี: ${allowedEquipment.map((eq) => EQUIPMENT_LABEL_TH[eq] ?? eq).join(", ")}`
    );
    summaryPartsEn.push(
      `Equipment: ${allowedEquipment.map((eq) => EQUIPMENT_LABEL_EN[eq] ?? eq).join(", ")}`
    );
  }
  if (avoidedPositions.length > 0) {
    summaryPartsTh.push(
      `เลี่ยง${avoidedPositions.map((p) => POSITION_LABEL_TH[p] ?? p).join(", ")}`
    );
    summaryPartsEn.push(
      `Avoiding ${avoidedPositions.map((p) => POSITION_LABEL_EN[p] ?? p).join(", ")}`
    );
  }

  return {
    effective_max_tier: effectiveMaxTier,
    avoided_rom_ranges: avoidedRomRanges,
    max_safe_flexion_deg: maxSafeFlexionDeg,
    allowed_equipment: allowedEquipment,
    avoided_positions: avoidedPositions,
    target_muscles_ranked: targetMusclesRanked,
    bodyweight_priority: true,
    adapted_by_constraints: false,
    summary_th:
      summaryPartsTh.length > 0
        ? summaryPartsTh.join(" · ")
        : "ไม่มีข้อจำกัดช่วงมุมข้อ อุปกรณ์ หรือท่าทางเพิ่มเติม (เน้นท่าไม่ใช้อุปกรณ์ก่อน)",
    summary_en:
      summaryPartsEn.length > 0
        ? summaryPartsEn.join(" · ")
        : "No extra range, equipment, or position limits (bodyweight-first priority)",
  };
}

function hasActiveProfileConstraints(profile) {
  return (
    profile.avoided_rom_ranges.length > 0 ||
    profile.max_safe_flexion_deg !== null ||
    profile.allowed_equipment !== null ||
    profile.avoided_positions.length > 0
  );
}

function passesRangeAndContextFilters(ex, profile) {
  if (profile.avoided_rom_ranges.includes(ex.muscle_work_range)) {
    return false;
  }
  if (
    profile.avoided_rom_ranges.includes("deep_flexion") &&
    ex.knee_flexion_arc_deg[1] > 80
  ) {
    return false;
  }
  if (
    profile.max_safe_flexion_deg !== null &&
    ex.knee_flexion_arc_deg[1] > profile.max_safe_flexion_deg
  ) {
    return false;
  }
  if (
    profile.allowed_equipment !== null &&
    !profile.allowed_equipment.includes(ex.equipment)
  ) {
    return false;
  }
  if (profile.avoided_positions.includes(ex.body_position)) {
    return false;
  }
  return true;
}

function scoreLibraryCandidate(ex, ctx) {
  let score = 0;

  // Lineage bonus from any filtered-out primary exercises
  for (const dropped of ctx.filteredOutPrimaries ?? []) {
    if (
      dropped.regression_to?.includes(ex.id) ||
      dropped.progression_to?.includes(ex.id) ||
      ex.regression_to?.includes(dropped.id) ||
      ex.progression_to?.includes(dropped.id)
    ) {
      score += 6;
    }
    for (const m of dropped.target_muscles ?? []) {
      if (ex.target_muscles.includes(m)) {
        score += 5;
      }
    }
  }

  // Clinical priorities
  if (
    ctx.resolved.pt_primary_priority &&
    ex.clinical_priorities.includes(ctx.resolved.pt_primary_priority)
  ) {
    score += 4;
  }
  if (
    ctx.resolved.pt_secondary_priority &&
    ex.clinical_priorities.includes(ctx.resolved.pt_secondary_priority)
  ) {
    score += 2;
  }

  // Weak MMT / ranked muscles match
  const ranked = ctx.profile.target_muscles_ranked ?? [];
  for (let i = 0; i < ranked.length; i += 1) {
    if (ex.target_muscles.includes(ranked[i])) {
      score += i === 0 ? 3 : 1;
    }
  }

  // Bodyweight-first bonus
  if (ex.equipment === "none") score += 3;
  else if (HOME_EQUIPMENT_SET.has(ex.equipment)) score += 2;

  // Anterior knee pain PFJ protection
  if (ctx.hasAnteriorPain && ex.pfj_load === "low") {
    score += 2;
  }

  // Muscle diversity vs already selected exercises
  const hasNewMuscle = ex.target_muscles.some(
    (m) => !ctx.selectedMuscles.has(m)
  );
  if (hasNewMuscle) score += 2;

  // Slightly favor closer tier to effective max tier without exceeding it
  if (ex.tier <= ctx.profile.effective_max_tier) {
    score += ex.tier * 0.1;
  }

  return score;
}

function buildSelectionReason(ex, profile, origin, replacedEx) {
  const rangeTh = ROM_RANGE_LABEL_TH[ex.muscle_work_range] ?? ex.muscle_work_range;
  const rangeEn = ROM_RANGE_LABEL_EN[ex.muscle_work_range] ?? ex.muscle_work_range;
  const equipTh =
    ex.equipment === "none"
      ? "ไม่ใช้อุปกรณ์"
      : `ใช้${EQUIPMENT_LABEL_TH[ex.equipment] ?? ex.equipment}`;
  const equipEn =
    ex.equipment === "none"
      ? "no equipment"
      : `uses ${EQUIPMENT_LABEL_EN[ex.equipment] ?? ex.equipment}`;
  const arcText = `${ex.knee_flexion_arc_deg[0]}°–${ex.knee_flexion_arc_deg[1]}°`;

  if (origin === "pinned") {
    return {
      th: `ปักหมุดโดยนักกายภาพฯ (${rangeTh} · ${arcText} · ${equipTh})`,
      en: `Pinned by PT (${rangeEn} · ${arcText} · ${equipEn})`,
    };
  }
  if (origin === "replacement" && replacedEx) {
    return {
      th: `ปรับแทน "${replacedEx.name_th}" เพื่อให้พ้นช่วงมุมที่เจ็บ/เหมาะกับอุปกรณ์ (${rangeTh} · ${arcText} · ${equipTh})`,
      en: `Adapted from "${replacedEx.name_en}" to respect range/equipment limits (${rangeEn} · ${arcText} · ${equipEn})`,
    };
  }
  if (origin === "adapted") {
    return {
      th: `คัดเลือกจากคลังท่าให้เหมาะกับช่วงมุมข้อที่ปลอดภัยและอุปกรณ์ (${rangeTh} · ${arcText} · ${equipTh})`,
      en: `Selected from library for pain-free range and available gear (${rangeEn} · ${arcText} · ${equipEn})`,
    };
  }
  const hasAvoided = profile.avoided_rom_ranges.length > 0;
  return {
    th: hasAvoided
      ? `ตรงกับแผนหลักและพ้นช่วงมุมข้อที่เจ็บ (${rangeTh} · ${arcText} · ${equipTh})`
      : `ตรงกับแผนหลักทางคลินิก (${rangeTh} · ${arcText} · ${equipTh})`,
    en: hasAvoided
      ? `Matches core clinical plan and avoids painful range (${rangeEn} · ${arcText} · ${equipEn})`
      : `Matches core clinical profile (${rangeEn} · ${arcText} · ${equipEn})`,
  };
}

function isSafeForHighPainGentle(ex) {
  return (
    ex.tier === 1 &&
    ex.wb_load === "unloaded" &&
    ex.pfj_load === "low" &&
    ex.contraction_type !== "stretch" &&
    ex.knee_flexion_arc_deg[1] <= 90 &&
    (ex.muscle_work_range === "isometric" ||
      ex.muscle_work_range === "outer_range" ||
      ex.id === "ex_ankle_pumps" ||
      ex.id === "ex_knee_seated_dangle" ||
      ex.id === "ex_hip_supine_abd_slide")
  );
}

function hasInitialRangePainConstraint(profile) {
  return (
    profile.avoided_rom_ranges.includes("outer_range") ||
    (profile.max_safe_flexion_deg !== null &&
      profile.max_safe_flexion_deg <= 10)
  );
}

function computeEffectiveMaxTier(resolved, vitalSignsEval, acuteSwellingWarmth, nprs = null) {
  let effectiveMaxTier = resolved.max_allowed_tier ?? 1;
  if (nprs !== null && nprs >= 7) {
    effectiveMaxTier = 1;
  }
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
  return effectiveMaxTier;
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

export function getAlternativeExercises(exerciseId, baseline, checkIn) {
  const sourceEx = EXERCISE_BY_ID.get(exerciseId);
  if (!sourceEx) return [];

  const { resolved } = resolveBaselineWithDefaults(baseline);
  const mergedVitals =
    normalizeVitalSigns(checkIn?.vital_signs) ??
    normalizeVitalSigns(resolved.pt_vital_signs);
  const vitalSignsEval = evaluateVitalSigns(mergedVitals);
  const acuteSwellingWarmth = checkIn?.acute_swelling_warmth === true;
  const hasRecordedNprs =
    checkIn != null &&
    checkIn.nprs !== null &&
    checkIn.nprs !== undefined &&
    Number.isFinite(Number(checkIn.nprs));
  const nprs = hasRecordedNprs
    ? Math.min(10, Math.max(0, Math.round(Number(checkIn.nprs))))
    : null;
  const effectiveMaxTier = computeEffectiveMaxTier(
    resolved,
    vitalSignsEval,
    acuteSwellingWarmth,
    nprs
  );
  const profile = buildPrescriptionProfile(resolved, checkIn, effectiveMaxTier);
  const hasInitialRangePain = hasInitialRangePainConstraint(profile);
  if (nprs !== null && (nprs >= 9 || (nprs >= 7 && (hasInitialRangePain || acuteSwellingWarmth)))) {
    return [];
  }
  const highPainGentleMode = nprs !== null && nprs >= 7 && nprs <= 8;
  const abs = resolved.pt_absolute;
  const excludedSet = new Set(abs?.excluded_exercise_ids ?? []);
  const restriction = abs?.movement_restriction ?? "none";
  const movementPref = resolved.pt_movement_preference ?? "auto";
  const painZones = Array.isArray(checkIn?.pain_zones) ? checkIn.pain_zones : [];
  const hasAnteriorPain = painZones.includes("anterior");

  const candidates = [];
  for (const rawEx of ENRICHED_EXERCISES) {
    if (rawEx.id === sourceEx.id) continue;
    if (excludedSet.has(rawEx.id)) continue;
    if (rawEx.tier > effectiveMaxTier) continue;
    if (highPainGentleMode && !isSafeForHighPainGentle(rawEx)) continue;
    if (acuteSwellingWarmth && rawEx.id === "ex_knee_heel_slide") continue;
    if (
      resolved.pt_deformity === "recurvatum" &&
      rawEx.id === "ex_knee_terminal_ext_band"
    ) {
      continue;
    }
    if (
      (resolved.pt_lld?.diff_cm ?? 0) >= 1.5 &&
      (rawEx.id === "ex_ckc_step_up_low" ||
        rawEx.id === "ex_ckc_split_squat_assisted")
    ) {
      continue;
    }
    if (!passesMovementFilter(rawEx, restriction, movementPref)) continue;
    if (!passesRangeAndContextFilters(rawEx, profile)) continue;

    const isRegression = Boolean(
      sourceEx.regression_to?.includes(rawEx.id) ||
        rawEx.progression_to?.includes(sourceEx.id)
    );
    const isProgression = Boolean(
      sourceEx.progression_to?.includes(rawEx.id) ||
        rawEx.regression_to?.includes(sourceEx.id)
    );

    const sharedMuscles = rawEx.target_muscles.filter((m) =>
      sourceEx.target_muscles.includes(m)
    );
    let score = 0;
    if (isRegression || isProgression) score += 6;
    score += sharedMuscles.length * 5;
    if (rawEx.equipment === "none") score += 3;
    else if (HOME_EQUIPMENT_SET.has(rawEx.equipment)) score += 2;
    if (rawEx.muscle_work_range !== sourceEx.muscle_work_range) score += 1;
    if (hasAnteriorPain && rawEx.pfj_load === "low") score += 2;
    if (rawEx.tier === sourceEx.tier) score += 1;

    const rangeTh =
      ROM_RANGE_LABEL_TH[rawEx.muscle_work_range] ?? rawEx.muscle_work_range;
    const rangeEn =
      ROM_RANGE_LABEL_EN[rawEx.muscle_work_range] ?? rawEx.muscle_work_range;
    const equipTh = EQUIPMENT_LABEL_TH[rawEx.equipment] ?? rawEx.equipment;
    const equipEn = EQUIPMENT_LABEL_EN[rawEx.equipment] ?? rawEx.equipment;
    const sharedTh =
      sharedMuscles.length > 0
        ? `กล้ามเนื้อ${sharedMuscles.map((m) => MUSCLE_LABEL_TH[m] ?? m).join("/")}`
        : "เสริมข้อเข่าโดยรวม";
    const sharedEn =
      sharedMuscles.length > 0
        ? sharedMuscles.map((m) => MUSCLE_LABEL_EN[m] ?? m).join("/")
        : "general knee support";
    const arcText = `${rawEx.knee_flexion_arc_deg[0]}°–${rawEx.knee_flexion_arc_deg[1]}°`;
    const relTh = isRegression
      ? "ท่าเบาลง (ลดระดับ)"
      : isProgression
        ? "ท่าก้าวหน้าขึ้น"
        : "ท่าทดแทนกลุ่มใกล้เคียง";
    const relEn = isRegression
      ? "Regression"
      : isProgression
        ? "Progression"
        : "Alternative";

    candidates.push({
      exercise: cloneExercise(rawEx),
      match_score: Math.round(score * 10) / 10,
      is_progression: isProgression,
      is_regression: isRegression,
      reason_th: `${relTh} · ${sharedTh} · ${rangeTh} (${arcText}) · ${equipTh}`,
      reason_en: `${relEn} · ${sharedEn} · ${rangeEn} (${arcText}) · ${equipEn}`,
    });
  }

  return candidates
    .sort((a, b) => b.match_score - a.match_score || a.exercise.tier - b.exercise.tier)
    .slice(0, 5);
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

function buildFeatureVector(
  resolved,
  checkIn,
  nprs,
  prescriptionProfile = null,
  acuteSwellingWarmth = false
) {
  const painZones = Array.isArray(checkIn?.pain_zones)
    ? checkIn.pain_zones
    : [];
  const symptomQualities = Array.isArray(checkIn?.symptom_qualities)
    ? checkIn.symptom_qualities
    : [];

  const checkInFindingZones = Array.isArray(checkIn?.body_chart_findings)
    ? checkIn.body_chart_findings
        .map((finding) => finding?.zone)
        .filter((z) => typeof z === "string")
    : [];
  const effectivePainZones =
    painZones.length > 0
      ? painZones
      : checkInFindingZones.length > 0
        ? checkInFindingZones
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

  const avoidedRanges = prescriptionProfile?.avoided_rom_ranges ?? [];
  const avoidedPositions = prescriptionProfile?.avoided_positions ?? [];
  const allowedEquipment = prescriptionProfile?.allowed_equipment ?? null;
  const noBandOrStep =
    allowedEquipment !== null &&
    allowedEquipment.length > 0 &&
    !allowedEquipment.includes("band") &&
    !allowedEquipment.includes("step")
      ? 1
      : 0;
  const painFreeFlexLimited =
    prescriptionProfile?.max_safe_flexion_deg !== null &&
    prescriptionProfile?.max_safe_flexion_deg !== undefined &&
    prescriptionProfile.max_safe_flexion_deg <= 70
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
    rom_pain_outer_range: avoidedRanges.includes("outer_range") ? 1 : 0,
    rom_pain_mid_range: avoidedRanges.includes("mid_range") ? 1 : 0,
    rom_pain_inner_range: avoidedRanges.includes("inner_range") ? 1 : 0,
    rom_pain_deep_flexion: avoidedRanges.includes("deep_flexion") ? 1 : 0,
    pt_pain_free_flex_limited: painFreeFlexLimited,
    ctx_no_band_or_step: noBandOrStep,
    ctx_avoid_standing: avoidedPositions.includes("standing") ? 1 : 0,
    ctx_avoid_supine: avoidedPositions.includes("supine") ? 1 : 0,
    ctx_avoid_prone: avoidedPositions.includes("prone") ? 1 : 0,
    pat_acute_swelling: acuteSwellingWarmth ? 1 : 0,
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

  // Compute active clinical safety ceiling (always <= ptMaxAllowedTier or Tier 1 if unset; NPRS 7-8 caps at Tier 1)
  const effectiveMaxTier = computeEffectiveMaxTier(
    resolved,
    vitalSignsEval,
    acuteSwellingWarmth,
    nprs
  );
  const prescriptionProfile = buildPrescriptionProfile(
    resolved,
    checkIn,
    effectiveMaxTier
  );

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

  const featureVector = buildFeatureVector(
    resolved,
    checkIn,
    nprs,
    prescriptionProfile,
    acuteSwellingWarmth
  );

  const buildHaltedResult = ({
    status,
    ruleTriggered,
    urgency,
    triggeredFactors,
    triggersTh,
    triggersEn,
    guidanceTh,
    guidanceEn,
    leafNodeId = null,
    leafSummaryEn = null,
    leafSummaryTh = null,
    decisionPathSteps = [],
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
    prescription_profile: prescriptionProfile,
    leaf_node_id: leafNodeId,
    leaf_clinical_summary_en: leafSummaryEn,
    leaf_clinical_summary_th: leafSummaryTh,
    decision_path: decisionPathSteps,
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
  // Extreme pain (NPRS >= 9) always locks; NPRS 7-8 without fever/night pain proceeds to Stage 1D.
  const hasVitalDanger = vitalSignsEval.status === "danger";
  const hasSurgicalDanger = Boolean(resolved.pt_surgical_history?.wound_or_dvt_flag);
  const hasSymptomRedFlag =
    redFlagFever || redFlagNightPain || (nprs !== null && nprs >= 9);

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
      triggeredFactors.push(nprs >= 9 ? "nprs >= 9" : "nprs >= 7");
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
  const hasBodyChartNumbness =
    Array.isArray(checkIn?.body_chart_findings) &&
    checkIn.body_chart_findings.some((f) => f?.finding_type === "numbness");
  const hasNumb = symptomQualities.includes("numb") || hasBodyChartNumbness;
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

  // 1D. High Pain (NPRS 7-8) without systemic/neuro red flags:
  // Allow ultra-gentle Tier 1 unloaded trial ONLY if no initial-range pain and no acute swelling.
  const hasInitialRangePain = hasInitialRangePainConstraint(prescriptionProfile);
  let highPainGentleMode = false;
  if (nprs !== null && nprs >= 7 && nprs <= 8) {
    if (hasInitialRangePain || acuteSwellingWarmth) {
      const triggersTh = [
        `ระดับความปวดวันนี้สูง (${nprs} จาก 10 คะแนน)`,
      ];
      const triggersEn = [
        `High pain intensity today (${nprs} out of 10)`,
      ];
      if (hasInitialRangePain) {
        triggersTh.push("มีอาการเจ็บตั้งแต่ช่วงเริ่มขยับหรือช่วงองศาแรก");
        triggersEn.push("Pain reported during initial / outer-range movement");
      }
      if (acuteSwellingWarmth) {
        triggersTh.push("มีอาการเข่าบวม แดง หรืออุ่นร้อนร่วมด้วย");
        triggersEn.push("Acute knee swelling or warmth present");
      }
      return buildHaltedResult({
        status: "LOCK_HEP",
        ruleTriggered: "high_pain_no_safe_exercise",
        urgency: "URGENT",
        triggeredFactors: ["high_pain_initial_range_or_swelling"],
        triggersTh,
        triggersEn,
        guidanceTh:
          "วันนี้มีระดับความปวดสูงร่วมกับเจ็บช่วงเริ่มขยับหรือเข่าบวมอุ่น จึงยังไม่มีท่าฝึกที่เหมาะและปลอดภัย แนะนำให้พักเข่าก่อน ประคบเย็นหากมีบวม และปรึกษานักกายภาพบำบัด",
        guidanceEn:
          "High pain combined with initial-range pain or acute swelling means no exercise is safely suitable today. Please rest your knee and consult your physical therapist.",
      });
    }
    highPainGentleMode = true;
    clinicalPrecautionsTh.push(
      `วันนี้ปวดระดับสูง (${nprs}/10) แต่ไม่พบสัญญาณเตือนและไม่เจ็บช่วงเริ่มขยับ: ระบบคัดเฉพาะท่าเบาที่ไม่ลงน้ำหนัก (ระดับ 1) ให้ทำเท่าที่ไหวโดยไม่เจ็บ และหยุดพักทันทีหากปวดเพิ่มขึ้น`
    );
    clinicalPrecautionsEn.push(
      `High pain today (${nprs}/10) with no red flags or initial-range pain: limited to gentle unloaded Tier 1 exercises within your pain-free range. Stop immediately if pain rises.`
    );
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
  // STAGE 3: Ceiling, Movement Restriction, ROM/Equipment/Position & Tag Scoring
  // =========================================================================

  const movementPref = resolved.pt_movement_preference ?? "auto";
  const painZones = Array.isArray(checkIn?.pain_zones) ? checkIn.pain_zones : [];
  const hasAnteriorPain = painZones.includes("anterior");
  const selectedIds = new Set();
  const selectedMuscles = new Set();
  const filteredOutPrimaries = [];
  let recommendedExercises = [];
  let acuteSwellingRemovedPrimary = false;
  let restrictedOutAny = false;
  let profileAdaptedAny = false;

  const attachReasonAndPush = (ex, origin, replacedEx) => {
    const reason = buildSelectionReason(ex, prescriptionProfile, origin, replacedEx);
    ex.selection_reason_th = reason.th;
    ex.selection_reason_en = reason.en;
    selectedIds.add(ex.id);
    for (const m of ex.target_muscles ?? []) selectedMuscles.add(m);
    recommendedExercises.push(applyCustomDosage(ex, customDosageMap[ex.id]));
  };

  const isEligible = (ex, respectPreference, respectProfile = true) => {
    if (excludedSet.has(ex.id)) {
      restrictedOutAny = true;
      return false;
    }
    if (ex.tier > effectiveMaxTier) return false;
    if (highPainGentleMode && !isSafeForHighPainGentle(ex)) return false;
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
    if (respectProfile && !passesRangeAndContextFilters(ex, prescriptionProfile)) {
      profileAdaptedAny = true;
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
      attachReasonAndPush(ex, "pinned", null);
    }
  } else {
    // Include any PT-pinned exercises first (always honoring clinician direct choice)
    for (const pid of pinnedIds) {
      if (excludedSet.has(pid) || selectedIds.has(pid)) continue;
      const ex = getExerciseById(pid);
      if (!ex) continue;
      ex.pt_pinned = true;
      attachReasonAndPush(ex, "pinned", null);
    }

    // Add Decision Tree leaf exercises that pass ceiling, PT restrictions & ROM/equipment/position profile
    for (const ex of uncappedExercises) {
      if (selectedIds.has(ex.id)) continue;
      if (!isEligible(ex, true, true)) {
        if (!passesRangeAndContextFilters(ex, prescriptionProfile)) {
          filteredOutPrimaries.push(ex);
        } else if (ex.tier > effectiveMaxTier || excludedSet.has(ex.id) || (highPainGentleMode && !isSafeForHighPainGentle(ex))) {
          filteredOutPrimaries.push(ex);
        }
        continue;
      }
      attachReasonAndPush(ex, "primary", null);
    }

    if (profileAdaptedAny) {
      prescriptionProfile.adapted_by_constraints = true;
      clinicalPrecautionsTh.push(
        `ปรับแผนท่าออกกำลังกายอัตโนมัติตามช่วงมุมข้อ/อุปกรณ์/ท่าทาง: ${prescriptionProfile.summary_th}`
      );
      clinicalPrecautionsEn.push(
        `Exercise plan adapted to range, equipment, or position limits: ${prescriptionProfile.summary_en}`
      );
    }

    const activeConstraints = hasActiveProfileConstraints(prescriptionProfile);

    // Fill 2–3 exercises (max 2 in high-pain gentle mode) from fallback / scored 41-exercise library
    if (
      wasTierCapped ||
      acuteSwellingRemovedPrimary ||
      restrictedOutAny ||
      profileAdaptedAny ||
      highPainGentleMode ||
      pinnedIds.length > 0 ||
      recommendedExercises.length < 2
    ) {
      const baseTarget = Math.max(
        pinnedIds.length > 0 ? Math.max(2, recommendedExercises.length) : 0,
        Math.min(3, Math.max(2, uncappedExercises.length))
      );
      const targetCount = highPainGentleMode
        ? Math.min(2, baseTarget)
        : baseTarget;

      // When ROM/equipment/position constraints adapted a primary, use full tag-based scoring first
      // so regressions/bodyweight equivalents rank above generic fallbacks.
      if (!profileAdaptedAny) {
        for (const fallbackId of leafNode.fallback_exercise_ids ?? []) {
          if (recommendedExercises.length >= targetCount) break;
          const ex = getExerciseById(fallbackId);
          if (!ex || selectedIds.has(ex.id)) continue;
          if (!isEligible(ex, true, true)) continue;
          attachReasonAndPush(ex, activeConstraints || highPainGentleMode ? "adapted" : "primary", null);
        }
      }

      if (recommendedExercises.length < targetCount) {
        const remainingDropped = [...filteredOutPrimaries];
        const safetyGuard = ENRICHED_EXERCISES.length;
        for (let iter = 0; iter < safetyGuard && recommendedExercises.length < targetCount; iter += 1) {
          const ctx = {
            resolved,
            profile: prescriptionProfile,
            filteredOutPrimaries: remainingDropped,
            hasAnteriorPain,
            selectedMuscles,
          };
          const scored = ENRICHED_EXERCISES.filter(
            (rawEx) => !selectedIds.has(rawEx.id) && isEligible(rawEx, true, true)
          )
            .map((rawEx) => ({
              rawEx,
              score: scoreLibraryCandidate(rawEx, ctx),
            }))
            .sort((a, b) => b.score - a.score || a.rawEx.tier - b.rawEx.tier);

          if (scored.length === 0) break;
          const best = scored[0].rawEx;
          const matchedDropped = remainingDropped.find(
            (d) =>
              d.regression_to?.includes(best.id) ||
              d.progression_to?.includes(best.id) ||
              d.target_muscles?.some((m) => best.target_muscles.includes(m))
          );
          attachReasonAndPush(
            cloneExercise(best),
            matchedDropped && profileAdaptedAny ? "replacement" : activeConstraints || highPainGentleMode ? "adapted" : "primary",
            matchedDropped ?? null
          );
          if (matchedDropped) {
            const idx = remainingDropped.indexOf(matchedDropped);
            if (idx >= 0) remainingDropped.splice(idx, 1);
          }
        }
      }

      // Soft fallback ignoring movement preference ONLY (never bypasses safety, ROM, equipment, position, or exclusion constraints)
      if (recommendedExercises.length === 0) {
        for (const rawEx of ENRICHED_EXERCISES) {
          if (recommendedExercises.length >= (highPainGentleMode ? 2 : 2)) break;
          if (selectedIds.has(rawEx.id)) continue;
          if (!isEligible(rawEx, false, true)) continue;
          attachReasonAndPush(cloneExercise(rawEx), "adapted", filteredOutPrimaries[0] ?? null);
        }
      }
    }
  }

  // Auto-Lock safety fallback: if ZERO exercises safely match today's pain/range/equipment/position/exclusion constraints, pause safely.
  if (recommendedExercises.length === 0) {
    return buildHaltedResult({
      status: "LOCK_HEP",
      ruleTriggered: highPainGentleMode
        ? "high_pain_no_safe_exercise"
        : "no_suitable_exercise",
      urgency: highPainGentleMode ? "URGENT" : "MODERATE",
      triggeredFactors: [
        highPainGentleMode
          ? "high_pain_no_safe_exercise"
          : "no_suitable_exercise",
      ],
      triggersTh: highPainGentleMode
        ? [
            `ระดับความปวดวันนี้สูง (${nprs} จาก 10 คะแนน)`,
            "ไม่พบท่าฝึกเบาที่เหมาะและปลอดภัยภายใต้ข้อจำกัดวันนี้",
          ]
        : [
            "ไม่พบท่าออกกำลังกายที่เหมาะและปลอดภัยภายใต้ข้อจำกัดช่วงมุมข้อ ท่าทาง หรืออุปกรณ์ในวันนี้",
          ],
      triggersEn: highPainGentleMode
        ? [
            `High pain intensity today (${nprs} out of 10)`,
            "No gentle exercise safely matches today's restrictions",
          ]
        : [
            "No exercise safely matches today's range, position, equipment, or exclusion limits",
          ],
      guidanceTh: highPainGentleMode
        ? "วันนี้ระดับความปวดสูงและไม่มีท่าฝึกที่เหมาะภายใต้ข้อจำกัดของคุณ แนะนำให้พักข้อเข่าก่อนและปรึกษานักกายภาพบำบัด"
        : "ยังไม่มีท่าฝึกที่เหมาะและปลอดภัยภายใต้ข้อจำกัดปัจจุบัน แนะนำให้พักเข่าก่อนและแจ้งนักกายภาพบำบัดเพื่อปรับแผนเฉพาะบุคคล",
      guidanceEn: highPainGentleMode
        ? "Pain is high today and no gentle exercise safely matches your restrictions. Please rest and consult your physical therapist."
        : "No exercise safely matches your current limits. Please rest today and ask your physical therapist to tailor your plan.",
      leafNodeId: leafNode.node_id,
      leafSummaryEn: leafNode.clinical_summary_en,
      leafSummaryTh: leafNode.clinical_summary_th,
      decisionPathSteps: decisionPath,
    });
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
        acuteSwellingWarmth ||
        vitalSignsEval.status === "caution" ||
        highPainGentleMode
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
    prescription_profile: prescriptionProfile,
    leaf_node_id: leafNode.node_id,
    leaf_clinical_summary_en: leafNode.clinical_summary_en,
    leaf_clinical_summary_th: leafNode.clinical_summary_th,
    decision_path: decisionPath,
    feature_vector: featureVector,
  };
}
