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
      display_value: "knee_oa",
      reason_en: "Omitted condition_id defaulted conservatively to Knee OA.",
      reason_th: "ไม่ได้ระบุกลุ่มอาการ จึงใช้ค่ามาตรฐานเริ่มต้นเป็นข้อเข่าเสื่อม (knee_oa)",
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
      display_value: "right",
      reason_en: "Omitted affected_side defaulted to right knee.",
      reason_th: "ไม่ได้ระบุข้างที่มีอาการ จึงตั้งค่าเริ่มต้นเป็นเข่าขวา",
    });
  } else {
    affected_side = input.affected_side as AffectedSide;
  }

  let pt_mmt_quad: number = CONSERVATIVE_DEFAULTS.pt_mmt_quad;
  if (isMissingValue(input.pt_mmt_quad) || typeof input.pt_mmt_quad !== "number") {
    applied_defaults.push({
      field: "pt_mmt_quad",
      default_value: CONSERVATIVE_DEFAULTS.pt_mmt_quad,
      display_value: "3/5",
      reason_en:
        "Missing quadriceps MMT grade defaulted conservatively to 3/5 (moderate weakness).",
      reason_th:
        "ไม่ได้ระบุกำลังกล้ามเนื้อต้นขา (MMT) จึงใช้ค่าเริ่มต้นเชิงปลอดภัย 3/5",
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
        "Missing active knee flexion ROM defaulted conservatively to 95° (limited ROM).",
      reason_th:
        "ไม่ได้ระบุองศางอเข่าด้วยตัวเอง (AROM) จึงใช้ค่าเริ่มต้นเชิงปลอดภัย 95°",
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
        "Missing passive knee flexion ROM defaulted conservatively to 100°.",
      reason_th:
        "ไม่ได้ระบุองศางอเข่าแบบผู้ตรวจช่วยขยับ (PROM) จึงใช้ค่าเริ่มต้นเชิงปลอดภัย 100°",
    });
  } else {
    pt_prom_flex = Math.min(150, Math.max(0, input.pt_prom_flex));
  }

  let pt_muscle_tight: MuscleTightnessLevel = CONSERVATIVE_DEFAULTS.pt_muscle_tight;
  if (isMissingValue(input.pt_muscle_tight)) {
    applied_defaults.push({
      field: "pt_muscle_tight",
      default_value: CONSERVATIVE_DEFAULTS.pt_muscle_tight,
      display_value: "moderate",
      reason_en:
        'Missing muscle tightness status defaulted conservatively to "moderate".',
      reason_th:
        "ไม่ได้ระบุความตึงตัวของกล้ามเนื้อรอบเข่า จึงใช้ค่าเริ่มต้นเชิงปลอดภัยระดับปานกลาง",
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
        "Missing stair-climbing pain score defaulted conservatively to 5/10.",
      reason_th:
        "ไม่ได้ระบุระดับความปวดขณะขึ้น-ลงบันได จึงใช้ค่าเริ่มต้นเชิงปลอดภัย 5/10",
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
      display_value: "Tier 1",
      reason_en:
        "Missing clinician safety ceiling defaulted conservatively to Tier 1 (safest level).",
      reason_th:
        "ไม่ได้กำหนดเพดานความปลอดภัยของระดับท่า จึงจำกัดไว้ที่ระดับ 1 เพื่อความปลอดภัยสูงสุด",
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
