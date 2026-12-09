import type {
  AffectedSide,
  AppliedDefault,
  ExerciseTier,
  MuscleTightnessLevel,
  PTBaselineAssessment,
  ResolvedPTBaseline,
} from "./schemas";

export const CONSERVATIVE_DEFAULTS = {
  condition_id: "knee_oa",
  affected_side: "right",
  pt_mmt_quad: 3,
  pt_arom_flex: 95,
  pt_prom_flex: 100,
  pt_muscle_tight: "moderate",
  pt_func_pain_stairs: 5,
  max_allowed_tier: 1,
} as const;

export function normalizeMuscleTightnessScore(
  value: MuscleTightnessLevel
): number {
  if (value === false || value === "none") return 0;
  if (value === "mild") return 1;
  if (value === true || value === "moderate") return 2;
  if (value === "severe") return 3;
  return 2;
}

export function normalizeStairPainScore(value: number | boolean): number {
  if (typeof value === "boolean") {
    return value ? CONSERVATIVE_DEFAULTS.pt_func_pain_stairs : 0;
  }
  if (Number.isFinite(value)) {
    return Math.min(10, Math.max(0, value));
  }
  return CONSERVATIVE_DEFAULTS.pt_func_pain_stairs;
}

function isMissingValue(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === "number" && Number.isNaN(value)) return true;
  if (typeof value === "string" && value.trim() === "") return true;
  return false;
}

export function resolveBaselineWithDefaults(
  baseline?: Partial<PTBaselineAssessment> | null
): { resolved: ResolvedPTBaseline; applied_defaults: AppliedDefault[] } {
  const input = baseline ?? {};
  const applied_defaults: AppliedDefault[] = [];

  let condition_id: string = CONSERVATIVE_DEFAULTS.condition_id;
  if (isMissingValue(input.condition_id)) {
    applied_defaults.push({
      field: "condition_id",
      default_value: CONSERVATIVE_DEFAULTS.condition_id,
      display_value: "ข้อเข่าเสื่อม (Knee OA)",
      reason_en:
        "Not specified yet — using the Knee Osteoarthritis care plan by default.",
      reason_th:
        "ยังไม่ได้ระบุกลุ่มอาการ — ใช้แนวทางดูแลข้อเข่าเสื่อมเป็นค่าเริ่มต้น",
    });
  } else {
    condition_id = String(input.condition_id).trim();
  }

  let affected_side: AffectedSide = CONSERVATIVE_DEFAULTS.affected_side;
  if (
    isMissingValue(input.affected_side) ||
    !["left", "right", "bilateral"].includes(String(input.affected_side))
  ) {
    applied_defaults.push({
      field: "affected_side",
      default_value: CONSERVATIVE_DEFAULTS.affected_side,
      display_value: "เข่าขวา",
      reason_en: "Side not selected yet — temporarily set to Right Knee.",
      reason_th:
        "ยังไม่ได้เลือกข้างที่มีอาการ — ตั้งค่าเบื้องต้นเป็นเข่าขวาชั่วคราว",
    });
  } else {
    affected_side = input.affected_side as AffectedSide;
  }

  let pt_mmt_quad: number = CONSERVATIVE_DEFAULTS.pt_mmt_quad;
  if (isMissingValue(input.pt_mmt_quad) || typeof input.pt_mmt_quad !== "number") {
    applied_defaults.push({
      field: "pt_mmt_quad",
      default_value: CONSERVATIVE_DEFAULTS.pt_mmt_quad,
      display_value: "เกรด 3/5",
      reason_en:
        "Not recorded yet — using Grade 3/5 (fair antigravity strength) so exercises stay gentle.",
      reason_th:
        "ยังไม่ได้ระบุผลตรวจ — ใช้เกรด 3/5 (พอต้านแรงโน้มถ่วงได้) ไปก่อนเพื่อไม่ให้ท่าฝึกหนักเกินไป",
    });
  } else {
    pt_mmt_quad = Math.min(5, Math.max(0, input.pt_mmt_quad));
  }

  let pt_arom_flex: number = CONSERVATIVE_DEFAULTS.pt_arom_flex;
  if (isMissingValue(input.pt_arom_flex) || typeof input.pt_arom_flex !== "number") {
    applied_defaults.push({
      field: "pt_arom_flex",
      default_value: CONSERVATIVE_DEFAULTS.pt_arom_flex,
      display_value: "95°",
      reason_en:
        "Not measured yet — using 95° temporarily to avoid deep knee-bending exercises.",
      reason_th:
        "ยังไม่ได้วัดองศา — ประเมินไว้ที่ 95° ชั่วคราว เพื่อหลีกเลี่ยงท่าที่ต้องงอเข่าลึก",
    });
  } else {
    pt_arom_flex = Math.min(145, Math.max(0, input.pt_arom_flex));
  }

  let pt_prom_flex: number = CONSERVATIVE_DEFAULTS.pt_prom_flex;
  if (isMissingValue(input.pt_prom_flex) || typeof input.pt_prom_flex !== "number") {
    applied_defaults.push({
      field: "pt_prom_flex",
      default_value: CONSERVATIVE_DEFAULTS.pt_prom_flex,
      display_value: "100°",
      reason_en:
        "Not measured yet — using 100° temporarily to protect joint comfort.",
      reason_th:
        "ยังไม่ได้วัดองศา — ประเมินไว้ที่ 100° ชั่วคราว เพื่อถนอมข้อเข่า",
    });
  } else {
    pt_prom_flex = Math.min(150, Math.max(0, input.pt_prom_flex));
  }

  let pt_muscle_tight: MuscleTightnessLevel = CONSERVATIVE_DEFAULTS.pt_muscle_tight;
  if (isMissingValue(input.pt_muscle_tight)) {
    applied_defaults.push({
      field: "pt_muscle_tight",
      default_value: CONSERVATIVE_DEFAULTS.pt_muscle_tight,
      display_value: "ตึงปานกลาง",
      reason_en:
        "Not assessed yet — assuming moderate tightness so gentle stretching is included safely.",
      reason_th:
        "ยังไม่ได้ประเมิน — สมมติว่าตึงระดับปานกลางไว้ก่อน เพื่อจัดท่ายืดคลายกล้ามเนื้อเบาๆ อย่างปลอดภัย",
    });
  } else {
    pt_muscle_tight = input.pt_muscle_tight as MuscleTightnessLevel;
  }

  let pt_func_pain_stairs: number | boolean = CONSERVATIVE_DEFAULTS.pt_func_pain_stairs;
  if (isMissingValue(input.pt_func_pain_stairs)) {
    applied_defaults.push({
      field: "pt_func_pain_stairs",
      default_value: CONSERVATIVE_DEFAULTS.pt_func_pain_stairs,
      display_value: "5/10",
      reason_en:
        "Not recorded yet — assuming moderate stair pain (5/10) to avoid heavy step-loading.",
      reason_th:
        "ยังไม่ได้ประเมิน — ใช้ระดับปวดปานกลาง (5/10) ไว้ก่อน เพื่อเลี่ยงท่าขึ้นลงน้ำหนักที่กดข้อเข่ามาก",
    });
  } else {
    pt_func_pain_stairs = input.pt_func_pain_stairs as number | boolean;
  }

  let max_allowed_tier: ExerciseTier = CONSERVATIVE_DEFAULTS.max_allowed_tier;
  if (
    isMissingValue(input.max_allowed_tier) ||
    ![1, 2, 3, 4].includes(Number(input.max_allowed_tier))
  ) {
    applied_defaults.push({
      field: "max_allowed_tier",
      default_value: CONSERVATIVE_DEFAULTS.max_allowed_tier,
      display_value: "ระดับ 1",
      reason_en:
        "Not set yet — starting at gentle Level 1 unloaded exercises for safety.",
      reason_th:
        "ยังไม่ได้กำหนดระดับความหนัก — เริ่มที่ท่าเบาระดับ 1 (ไม่ลงน้ำหนัก) เพื่อความปลอดภัย",
    });
  } else {
    max_allowed_tier = Number(input.max_allowed_tier) as ExerciseTier;
  }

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
    pt_arom_flex,
    pt_prom_flex,
    pt_muscle_tight,
    pt_muscle_tight_score: normalizeMuscleTightnessScore(pt_muscle_tight),
    pt_func_pain_stairs,
    pt_func_pain_stairs_score: normalizeStairPainScore(pt_func_pain_stairs),
    max_allowed_tier,
    tier_rationale:
      typeof input.tier_rationale === "string" ? input.tier_rationale : "",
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

  return { resolved, applied_defaults };
}
