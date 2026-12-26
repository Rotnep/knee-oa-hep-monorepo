import {
  BODY_POSITIONS,
  EXERCISE_EQUIPMENT,
  PAINFUL_ROM_RANGES,
  type AffectedSide,
  type AppliedDefault,
  type AssessmentPriority,
  type BodyPosition,
  type DeformityType,
  type ExerciseEquipment,
  type ExerciseTier,
  type FindingSeverity,
  type MuscleTightnessLevel,
  type PTAbsoluteOrders,
  type PTBaselineAssessment,
  type PTLegLengthAssessment,
  type PTSurgicalHistory,
  type PTVitalSigns,
  type PainfulRomRange,
  type ResolvedPTBaseline,
  type VitalSignFlag,
  type VitalSignsEvaluation,
} from "./schemas";

/**
 * Legacy reference thresholds (no longer injected into ResolvedPTBaseline when blank).
 */
export const CONSERVATIVE_DEFAULTS = {
  condition_id: "knee_oa",
  affected_side: null,
  pt_mmt_quad: null,
  pt_arom_flex: null,
  pt_prom_flex: null,
  pt_muscle_tight: null,
  pt_func_pain_stairs: null,
  max_allowed_tier: null,
} as const;

export function normalizeMuscleTightnessScore(
  value: MuscleTightnessLevel | null | undefined
): number | null {
  if (value === undefined || value === null) return null;
  if (value === false || value === "none") return 0;
  if (value === "mild") return 1;
  if (value === true || value === "moderate") return 2;
  if (value === "severe") return 3;
  return null;
}

export function normalizeStairPainScore(
  value: number | boolean | null | undefined
): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value === "boolean") {
    return value ? 5 : 0;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.min(10, Math.max(0, value));
  }
  return null;
}

function isMissingValue(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "number" && Number.isNaN(value)) return true;
  if (typeof value === "string" && value.trim() === "") return true;
  return false;
}

function clampOptionalMmt(value: unknown): number | null {
  if (isMissingValue(value) || typeof value !== "number") return null;
  return Math.min(5, Math.max(0, value));
}

function normalizeLld(raw: PTLegLengthAssessment | null | undefined): PTLegLengthAssessment | null {
  if (!raw || typeof raw !== "object") return null;
  const rightCm =
    typeof raw.right_cm === "number" && Number.isFinite(raw.right_cm)
      ? raw.right_cm
      : null;
  const leftCm =
    typeof raw.left_cm === "number" && Number.isFinite(raw.left_cm)
      ? raw.left_cm
      : null;

  let diffCm =
    typeof raw.diff_cm === "number" && Number.isFinite(raw.diff_cm)
      ? Math.max(0, Math.round(raw.diff_cm * 10) / 10)
      : null;
  let shorterSide = raw.shorter_side ?? null;

  if (rightCm !== null && leftCm !== null) {
    const computedDiff = Math.round(Math.abs(rightCm - leftCm) * 10) / 10;
    if (diffCm === null) {
      diffCm = computedDiff;
    }
    if (!shorterSide) {
      shorterSide =
        Math.abs(rightCm - leftCm) < 0.1
          ? "none"
          : leftCm < rightCm
            ? "left"
            : "right";
    }
  }

  const note = typeof raw.note === "string" ? raw.note.trim() : undefined;
  const type = raw.type ?? null;
  if (
    type === null &&
    rightCm === null &&
    leftCm === null &&
    diffCm === null &&
    !note
  ) {
    return null;
  }

  return {
    ...(type ? { type } : {}),
    ...(rightCm !== null ? { right_cm: rightCm } : {}),
    ...(leftCm !== null ? { left_cm: leftCm } : {}),
    ...(diffCm !== null ? { diff_cm: diffCm } : {}),
    ...(shorterSide ? { shorter_side: shorterSide } : {}),
    ...(note ? { note } : {}),
  };
}

function normalizeSurgicalHistory(
  raw: PTSurgicalHistory | null | undefined
): PTSurgicalHistory | null {
  if (!raw || typeof raw !== "object") return null;
  const procedure = raw.procedure ?? null;
  const postOpPhase = raw.post_op_phase ?? null;
  const months =
    typeof raw.months_post_op === "number" && Number.isFinite(raw.months_post_op)
      ? raw.months_post_op
      : null;
  const woundOrDvt = Boolean(raw.wound_or_dvt_flag);
  const note = typeof raw.note === "string" ? raw.note.trim() : undefined;

  if (
    !procedure &&
    !postOpPhase &&
    months === null &&
    !woundOrDvt &&
    !note
  ) {
    return null;
  }

  return {
    ...(procedure ? { procedure } : {}),
    ...(postOpPhase ? { post_op_phase: postOpPhase } : {}),
    ...(months !== null ? { months_post_op: months } : {}),
    wound_or_dvt_flag: woundOrDvt,
    ...(note ? { note } : {}),
  };
}

export function normalizeVitalSigns(
  raw: PTVitalSigns | null | undefined
): PTVitalSigns | null {
  if (!raw || typeof raw !== "object") return null;
  const sbp =
    typeof raw.bp_systolic === "number" && Number.isFinite(raw.bp_systolic)
      ? Math.round(raw.bp_systolic)
      : null;
  const dbp =
    typeof raw.bp_diastolic === "number" && Number.isFinite(raw.bp_diastolic)
      ? Math.round(raw.bp_diastolic)
      : null;
  const hr =
    typeof raw.heart_rate_bpm === "number" && Number.isFinite(raw.heart_rate_bpm)
      ? Math.round(raw.heart_rate_bpm)
      : null;
  const temp =
    typeof raw.temp_c === "number" && Number.isFinite(raw.temp_c)
      ? Math.round(raw.temp_c * 10) / 10
      : null;
  const spo2 =
    typeof raw.spo2_pct === "number" && Number.isFinite(raw.spo2_pct)
      ? Math.round(raw.spo2_pct)
      : null;
  const rr =
    typeof raw.resp_rate_bpm === "number" && Number.isFinite(raw.resp_rate_bpm)
      ? Math.round(raw.resp_rate_bpm)
      : null;

  if (
    sbp === null &&
    dbp === null &&
    hr === null &&
    temp === null &&
    spo2 === null &&
    rr === null
  ) {
    return null;
  }

  return {
    ...(sbp !== null ? { bp_systolic: sbp } : {}),
    ...(dbp !== null ? { bp_diastolic: dbp } : {}),
    ...(hr !== null ? { heart_rate_bpm: hr } : {}),
    ...(temp !== null ? { temp_c: temp } : {}),
    ...(spo2 !== null ? { spo2_pct: spo2 } : {}),
    ...(rr !== null ? { resp_rate_bpm: rr } : {}),
    ...(typeof raw.measured_at === "string" && raw.measured_at.trim()
      ? { measured_at: raw.measured_at.trim() }
      : {}),
  };
}

function normalizeAbsoluteOrders(
  raw: PTAbsoluteOrders | null | undefined
): PTAbsoluteOrders | null {
  if (!raw || typeof raw !== "object") return null;
  const pinned = Array.isArray(raw.pinned_exercise_ids)
    ? Array.from(
        new Set(raw.pinned_exercise_ids.filter((id) => typeof id === "string" && id.trim()))
      )
    : [];
  const excluded = Array.isArray(raw.excluded_exercise_ids)
    ? Array.from(
        new Set(
          raw.excluded_exercise_ids.filter(
            (id) => typeof id === "string" && id.trim() && !pinned.includes(id)
          )
        )
      )
    : [];
  const customDosage =
    raw.custom_dosage_by_exercise &&
    typeof raw.custom_dosage_by_exercise === "object"
      ? raw.custom_dosage_by_exercise
      : undefined;

  const clinicalHold = Boolean(raw.clinical_hold);
  const holdReason =
    typeof raw.clinical_hold_reason === "string"
      ? raw.clinical_hold_reason.trim()
      : "";
  const restriction = raw.movement_restriction ?? "none";
  const usePinnedOnly = Boolean(raw.use_pinned_only);

  if (
    !clinicalHold &&
    !holdReason &&
    restriction === "none" &&
    pinned.length === 0 &&
    excluded.length === 0 &&
    !usePinnedOnly &&
    (!customDosage || Object.keys(customDosage).length === 0)
  ) {
    return null;
  }

  return {
    clinical_hold: clinicalHold,
    ...(holdReason ? { clinical_hold_reason: holdReason } : {}),
    movement_restriction: restriction,
    pinned_exercise_ids: pinned,
    excluded_exercise_ids: excluded,
    use_pinned_only: usePinnedOnly,
    ...(customDosage && Object.keys(customDosage).length > 0
      ? { custom_dosage_by_exercise: customDosage }
      : {}),
  };
}

/**
 * Evaluates Vital Signs against ACSM / PT clinical safety screening thresholds.
 * Any missing vital sign is simply skipped (never fabricated).
 */
export function evaluateVitalSigns(
  vitals?: PTVitalSigns | null
): VitalSignsEvaluation {
  const normalized = normalizeVitalSigns(vitals);
  if (!normalized) {
    return { status: "not_measured", danger_flags: [], caution_flags: [] };
  }

  const dangerFlags: VitalSignFlag[] = [];
  const cautionFlags: VitalSignFlag[] = [];

  const sbp = normalized.bp_systolic ?? null;
  const dbp = normalized.bp_diastolic ?? null;
  if (sbp !== null || dbp !== null) {
    const bpDisplay = `${sbp ?? "—"}/${dbp ?? "—"} mmHg`;
    if ((sbp !== null && sbp >= 180) || (dbp !== null && dbp >= 110)) {
      dangerFlags.push({
        code: "vs_hypertensive_crisis",
        metric: "bp",
        severity: "danger",
        value_display: bpDisplay,
        message_th: `ความดันโลหิตสูงวิกฤต (${bpDisplay}) — ห้ามออกกำลังกายและปรึกษาแพทย์ก่อน`,
        message_en: `Severe hypertension (${bpDisplay}) — exercise contraindicated until cleared by physician.`,
      });
    } else if (sbp !== null && sbp < 90) {
      dangerFlags.push({
        code: "vs_hypotension",
        metric: "bp",
        severity: "danger",
        value_display: bpDisplay,
        message_th: `ความดันโลหิตต่ำ (${bpDisplay}) — เสี่ยงหน้ามืดเป็นลม ควรงดออกกำลังกาย`,
        message_en: `Hypotension (${bpDisplay}) — syncope risk; hold exercise program.`,
      });
    } else if ((sbp !== null && sbp >= 160) || (dbp !== null && dbp >= 100)) {
      cautionFlags.push({
        code: "vs_bp_elevated_caution",
        metric: "bp",
        severity: "caution",
        value_display: bpDisplay,
        message_th: `ความดันโลหิตค่อนข้างสูง (${bpDisplay}) — เลี่ยงท่าที่เกร็งกลั้นหายใจและจำกัดท่าไม่เกินระดับ 2`,
        message_en: `Elevated blood pressure (${bpDisplay}) — avoid breath-holding and limit intensity to Tier 2.`,
      });
    }
  }

  const hr = normalized.heart_rate_bpm ?? null;
  if (hr !== null) {
    const hrDisplay = `${hr} bpm`;
    if (hr > 120 || hr < 45) {
      dangerFlags.push({
        code: hr > 120 ? "vs_tachycardia_danger" : "vs_bradycardia_danger",
        metric: "heart_rate",
        severity: "danger",
        value_display: hrDisplay,
        message_th: `ชีพจรขณะพักผิดปกติชัดเจน (${hr} ครั้ง/นาที) — ควรงดออกกำลังกายและส่งประเมินเพิ่มเติม`,
        message_en: `Abnormal resting heart rate (${hr} bpm) — hold exercise and refer for medical review.`,
      });
    } else if (hr > 100 || hr <= 50) {
      cautionFlags.push({
        code: "vs_hr_caution",
        metric: "heart_rate",
        severity: "caution",
        value_display: hrDisplay,
        message_th: `ชีพจรขณะพักอยู่นอกช่วงปกติ (${hr} ครั้ง/นาที) — ควรสังเกตอาการเหนื่อยและจำกัดไม่เกินระดับ 2`,
        message_en: `Borderline resting heart rate (${hr} bpm) — monitor fatigue closely and cap at Tier 2.`,
      });
    }
  }

  const temp = normalized.temp_c ?? null;
  if (temp !== null) {
    const tempDisplay = `${temp.toFixed(1)} °C`;
    if (temp >= 38.0) {
      dangerFlags.push({
        code: "vs_fever_danger",
        metric: "temp",
        severity: "danger",
        value_display: tempDisplay,
        message_th: `ตรวจพบไข้สูง (${tempDisplay}) — สงสัยภาวะติดเชื้อหรืออักเสบรุนแรง ควรงดออกกำลังกาย`,
        message_en: `Fever detected (${tempDisplay}) — possible infection or acute flare; hold exercises.`,
      });
    } else if (temp >= 37.5) {
      cautionFlags.push({
        code: "vs_temp_mild_elevation",
        metric: "temp",
        severity: "caution",
        value_display: tempDisplay,
        message_th: `อุณหภูมิร่างกายสูงเล็กน้อย (${tempDisplay}) — ฝึกเฉพาะท่าเบาไม่เกินระดับ 2 และติดตามอาการ`,
        message_en: `Low-grade temperature elevation (${tempDisplay}) — limit to gentle Tier 2 exercises.`,
      });
    }
  }

  const spo2 = normalized.spo2_pct ?? null;
  if (spo2 !== null) {
    const spo2Display = `${spo2}%`;
    if (spo2 < 92) {
      dangerFlags.push({
        code: "vs_hypoxia_danger",
        metric: "spo2",
        severity: "danger",
        value_display: spo2Display,
        message_th: `ค่าออกซิเจนปลายนิ้วต่ำ (${spo2Display}) — ห้ามออกกำลังกายและควรประเมินระบบหายใจทันที`,
        message_en: `Low oxygen saturation (${spo2Display}) — exercise contraindicated; evaluate promptly.`,
      });
    } else if (spo2 <= 94) {
      cautionFlags.push({
        code: "vs_spo2_borderline",
        metric: "spo2",
        severity: "caution",
        value_display: spo2Display,
        message_th: `ค่าออกซิเจนปลายนิ้วค่อนข้างต่ำ (${spo2Display}) — พักระหว่างเซตมากขึ้นและจำกัดไม่เกินระดับ 2`,
        message_en: `Borderline oxygen saturation (${spo2Display}) — take extra rest and cap at Tier 2.`,
      });
    }
  }

  const rr = normalized.resp_rate_bpm ?? null;
  if (rr !== null) {
    const rrDisplay = `${rr} /นาที`;
    if (rr > 24 || rr < 10) {
      dangerFlags.push({
        code: "vs_resp_rate_danger",
        metric: "resp_rate",
        severity: "danger",
        value_display: `${rr}/min`,
        message_th: `อัตราการหายใจขณะพักผิดปกติ (${rrDisplay}) — ควรงดออกกำลังกายชั่วคราว`,
        message_en: `Abnormal resting respiratory rate (${rr} breaths/min) — pause exercise today.`,
      });
    } else if (rr >= 21) {
      cautionFlags.push({
        code: "vs_resp_rate_caution",
        metric: "resp_rate",
        severity: "caution",
        value_display: `${rr}/min`,
        message_th: `หายใจค่อนข้างเร็ว (${rrDisplay}) — ฝึกช้าๆ ไม่หักโหม`,
        message_en: `Slightly elevated respiratory rate (${rr}/min) — pace exercises gently.`,
      });
    }
  }

  if (dangerFlags.length > 0) {
    return { status: "danger", danger_flags: dangerFlags, caution_flags: cautionFlags };
  }
  if (cautionFlags.length > 0) {
    return { status: "caution", danger_flags: dangerFlags, caution_flags: cautionFlags };
  }
  return { status: "normal", danger_flags: [], caution_flags: [] };
}

/**
 * Resolves a PTBaselineAssessment while keeping ALL omitted / unmeasured exam
 * inputs strictly blank (`null`) instead of fabricating dummy numeric values.
 */
export function resolveBaselineWithDefaults(
  baseline?: Partial<PTBaselineAssessment> | null
): {
  resolved: ResolvedPTBaseline;
  applied_defaults: AppliedDefault[];
  unmeasured_fields: string[];
} {
  const input = baseline ?? {};
  const unmeasured_fields: string[] = [];

  const condition_id = isMissingValue(input.condition_id)
    ? "knee_oa"
    : String(input.condition_id).trim();

  const affected_side: AffectedSide | null =
    !isMissingValue(input.affected_side) &&
    ["left", "right", "bilateral"].includes(String(input.affected_side))
      ? (input.affected_side as AffectedSide)
      : null;
  if (affected_side === null) unmeasured_fields.push("affected_side");

  const pt_mmt_quad = clampOptionalMmt(input.pt_mmt_quad);
  if (pt_mmt_quad === null) unmeasured_fields.push("pt_mmt_quad");

  const pt_mmt_hamstring = clampOptionalMmt(input.pt_mmt_hamstring);
  if (pt_mmt_hamstring === null) unmeasured_fields.push("pt_mmt_hamstring");

  const pt_mmt_hip_abd = clampOptionalMmt(input.pt_mmt_hip_abd);
  if (pt_mmt_hip_abd === null) unmeasured_fields.push("pt_mmt_hip_abd");

  const pt_mmt_hip_ext = clampOptionalMmt(input.pt_mmt_hip_ext);
  if (pt_mmt_hip_ext === null) unmeasured_fields.push("pt_mmt_hip_ext");

  const pt_mmt_calf = clampOptionalMmt(input.pt_mmt_calf);
  if (pt_mmt_calf === null) unmeasured_fields.push("pt_mmt_calf");

  const pt_arom_flex =
    !isMissingValue(input.pt_arom_flex) && typeof input.pt_arom_flex === "number"
      ? Math.min(145, Math.max(0, input.pt_arom_flex))
      : null;
  if (pt_arom_flex === null) unmeasured_fields.push("pt_arom_flex");

  const pt_prom_flex =
    !isMissingValue(input.pt_prom_flex) && typeof input.pt_prom_flex === "number"
      ? Math.min(150, Math.max(0, input.pt_prom_flex))
      : null;
  if (pt_prom_flex === null) unmeasured_fields.push("pt_prom_flex");

  const pt_muscle_tight = !isMissingValue(input.pt_muscle_tight)
    ? (input.pt_muscle_tight as MuscleTightnessLevel)
    : null;
  if (pt_muscle_tight === null) unmeasured_fields.push("pt_muscle_tight");

  const pt_func_pain_stairs = !isMissingValue(input.pt_func_pain_stairs)
    ? (input.pt_func_pain_stairs as number | boolean)
    : null;
  if (pt_func_pain_stairs === null) unmeasured_fields.push("pt_func_pain_stairs");

  const max_allowed_tier =
    !isMissingValue(input.max_allowed_tier) &&
    [1, 2, 3, 4].includes(Number(input.max_allowed_tier))
      ? (Number(input.max_allowed_tier) as ExerciseTier)
      : null;
  if (max_allowed_tier === null) unmeasured_fields.push("max_allowed_tier");

  const pt_deformity = !isMissingValue(input.pt_deformity)
    ? (input.pt_deformity as DeformityType)
    : null;

  const pt_deformity_severity = !isMissingValue(input.pt_deformity_severity)
    ? (input.pt_deformity_severity as FindingSeverity)
    : null;

  const pt_lld = normalizeLld(input.pt_lld);
  const pt_surgical_history = normalizeSurgicalHistory(input.pt_surgical_history);
  const pt_vital_signs = normalizeVitalSigns(input.pt_vital_signs);
  const pt_absolute = normalizeAbsoluteOrders(input.pt_absolute);

  const pt_primary_priority = !isMissingValue(input.pt_primary_priority)
    ? (input.pt_primary_priority as AssessmentPriority)
    : null;

  const pt_secondary_priority = !isMissingValue(input.pt_secondary_priority)
    ? (input.pt_secondary_priority as AssessmentPriority)
    : null;

  const pt_movement_preference = !isMissingValue(input.pt_movement_preference)
    ? (input.pt_movement_preference as "auto" | "isolated" | "compound")
    : null;

  const validPainfulRanges = new Set<string>(PAINFUL_ROM_RANGES);
  const pt_painful_ranges: PainfulRomRange[] = Array.isArray(
    input.pt_painful_ranges
  )
    ? Array.from(
        new Set(
          input.pt_painful_ranges.filter(
            (r): r is PainfulRomRange =>
              typeof r === "string" && validPainfulRanges.has(r)
          )
        )
      )
    : [];

  const pt_pain_free_flex_max_deg =
    !isMissingValue(input.pt_pain_free_flex_max_deg) &&
    typeof input.pt_pain_free_flex_max_deg === "number" &&
    Number.isFinite(input.pt_pain_free_flex_max_deg)
      ? Math.min(145, Math.max(0, input.pt_pain_free_flex_max_deg))
      : null;

  const validEquipment = new Set<string>(EXERCISE_EQUIPMENT);
  const normalizedEquipment: ExerciseEquipment[] = Array.isArray(
    input.pt_available_equipment
  )
    ? Array.from(
        new Set(
          input.pt_available_equipment.filter(
            (eq): eq is ExerciseEquipment =>
              typeof eq === "string" && validEquipment.has(eq)
          )
        )
      )
    : [];
  const pt_available_equipment: ExerciseEquipment[] | null =
    normalizedEquipment.length > 0 ? normalizedEquipment : null;

  const validPositions = new Set<string>(BODY_POSITIONS);
  const pt_position_restrictions: BodyPosition[] = Array.isArray(
    input.pt_position_restrictions
  )
    ? Array.from(
        new Set(
          input.pt_position_restrictions.filter(
            (p): p is BodyPosition =>
              typeof p === "string" && validPositions.has(p)
          )
        )
      )
    : [];

  const resolved: ResolvedPTBaseline = {
    patient_id:
      typeof input.patient_id === "string" && input.patient_id.trim() !== ""
        ? input.patient_id
        : "unknown_patient",
    assessed_at:
      typeof input.assessed_at === "string" && input.assessed_at.trim() !== ""
        ? input.assessed_at
        : new Date().toISOString(),
    condition_id,
    affected_side,
    pt_mmt_quad,
    pt_mmt_hamstring,
    pt_mmt_hip_abd,
    pt_mmt_hip_ext,
    pt_mmt_calf,
    pt_arom_flex,
    pt_prom_flex,
    pt_muscle_tight,
    pt_muscle_tight_score: normalizeMuscleTightnessScore(pt_muscle_tight),
    pt_func_pain_stairs,
    pt_func_pain_stairs_score: normalizeStairPainScore(pt_func_pain_stairs),
    max_allowed_tier,
    tier_rationale:
      typeof input.tier_rationale === "string" ? input.tier_rationale : "",
    pt_deformity,
    pt_deformity_severity,
    pt_deformity_note:
      typeof input.pt_deformity_note === "string" ? input.pt_deformity_note : "",
    pt_lld,
    pt_surgical_history,
    pt_vital_signs,
    pt_primary_priority,
    pt_secondary_priority,
    pt_movement_preference,
    pt_painful_ranges,
    pt_pain_free_flex_max_deg,
    pt_available_equipment,
    pt_position_restrictions,
    pt_absolute,
    pt_body_chart_findings: Array.isArray(input.pt_body_chart_findings)
      ? input.pt_body_chart_findings
      : [],
    pt_symptom_summary:
      typeof input.pt_symptom_summary === "string" ? input.pt_symptom_summary : "",
    pt_exam_extra:
      typeof input.pt_exam_extra === "object" &&
      input.pt_exam_extra !== null &&
      !Array.isArray(input.pt_exam_extra)
        ? input.pt_exam_extra
        : {},
    clinical_notes:
      typeof input.clinical_notes === "string" ? input.clinical_notes : "",
  };

  return { resolved, applied_defaults: [], unmeasured_fields };
}
