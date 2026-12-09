export const KNEE_ZONES = [
  "anterior",
  "medial",
  "lateral",
  "posterior",
  "diffuse",
] as const;

export type KneeZone = (typeof KNEE_ZONES)[number];

export const SYMPTOM_QUALITIES = [
  "sharp",
  "dull",
  "tight",
  "numb",
  "radiating",
] as const;

export type SymptomQuality = (typeof SYMPTOM_QUALITIES)[number];

export const AFFECTED_SIDES = ["left", "right", "bilateral"] as const;

export type AffectedSide = (typeof AFFECTED_SIDES)[number];

export type MuscleTightnessLevel =
  | boolean
  | "none"
  | "mild"
  | "moderate"
  | "severe";

export type ExerciseTier = 1 | 2 | 3 | 4;

export const CLINICAL_FINDING_TYPES = [
  "pain",
  "tenderness",
  "swelling",
  "tightness",
  "numbness",
] as const;

export type ClinicalFindingType = (typeof CLINICAL_FINDING_TYPES)[number];

export type FindingSeverity = "mild" | "moderate" | "severe";

export type SafetyStatus = "CLEARED" | "LOCK_HEP" | "REFER_PT_REASSESS";

export interface ClinicalZoneFinding {
  id?: string;
  zone: KneeZone;
  side?: AffectedSide;
  finding_type: ClinicalFindingType;
  severity?: FindingSeverity;
  note?: string;
}

export interface PTBaselineAssessment {
  patient_id: string;
  assessed_at?: string;
  condition_id?: string;
  affected_side?: AffectedSide | null;
  pt_mmt_quad?: number | null;
  pt_arom_flex?: number | null;
  pt_prom_flex?: number | null;
  pt_muscle_tight?: MuscleTightnessLevel | null;
  pt_func_pain_stairs?: number | boolean | null;
  max_allowed_tier?: ExerciseTier | null;
  tier_rationale?: string;
  pt_body_chart_findings?: ClinicalZoneFinding[];
  pt_symptom_summary?: string;
  pt_exam_extra?: Record<string, unknown>;
  clinical_notes?: string;
}

export interface ClientDailyCheckIn {
  log_id: string;
  patient_id: string;
  date: string;
  pain_zones: KneeZone[];
  nprs: number;
  symptom_qualities: SymptomQuality[];
  red_flag_fever: boolean;
  red_flag_severe_night_pain: boolean;
  acute_swelling_warmth: boolean;
  completed_exercise_ids: string[];
  daily_note?: string;
  created_at?: string;
  updated_at?: string;
}

export interface DosageBadges {
  reps_th: string;
  reps_en: string;
  sets_th: string;
  sets_en: string;
  hold_th: string;
  hold_en: string;
  freq_th: string;
  freq_en: string;
}

export interface ExerciseDetail {
  precaution_th: string;
  steps_th: string[];
  steps_en: string[];
  dosage_badges: DosageBadges;
}

export interface Exercise {
  id: string;
  tier: ExerciseTier;
  category: string;
  name_th: string;
  name_en: string;
  dosage: string;
  max_nprs: number;
  precaution: string;
  precaution_th: string;
  image_url: string;
  image_alt_th: string;
  image_alt_en: string;
  steps_th: string[];
  steps_en: string[];
  dosage_badges: DosageBadges;
}

export interface AppliedDefault {
  field: string;
  default_value: unknown;
  display_value: string;
  reason_en: string;
  reason_th: string;
}

export interface DecisionPathStep {
  node_id: string;
  feature: string;
  feature_label_en: string;
  feature_label_th: string;
  operator: "<=";
  threshold: number;
  actual_value: number;
  branch: "left" | "right";
  rationale_en: string;
  rationale_th: string;
}

export interface SafetyGateAudit {
  passed: boolean;
  status: SafetyStatus;
  rule_triggered: "red_flag" | "neuro_out_of_scope" | "none";
  urgency: "URGENT" | "MODERATE" | "LOW";
  triggered_factors: string[];
  triggers_th: string[];
  triggers_en: string[];
  guidance_th: string;
  guidance_en: string;
  precaution_acute_swelling: boolean;
  precaution_message_th: string | null;
  precaution_message_en: string | null;
}

export interface ResolvedPTBaseline {
  patient_id: string;
  assessed_at: string;
  condition_id: string;
  affected_side: AffectedSide;
  pt_mmt_quad: number;
  pt_arom_flex: number;
  pt_prom_flex: number;
  pt_muscle_tight: MuscleTightnessLevel;
  pt_muscle_tight_score: number;
  pt_func_pain_stairs: number | boolean;
  pt_func_pain_stairs_score: number;
  max_allowed_tier: ExerciseTier;
  tier_rationale: string;
  pt_body_chart_findings: ClinicalZoneFinding[];
  pt_symptom_summary: string;
  pt_exam_extra: Record<string, unknown>;
  clinical_notes: string;
}

export interface InferenceResult {
  status: SafetyStatus;
  condition_id: string;
  evaluated_at: string;
  safety_gate: SafetyGateAudit;
  resolved_baseline: ResolvedPTBaseline;
  applied_defaults: AppliedDefault[];
  pt_max_allowed_tier: ExerciseTier;
  effective_max_tier: ExerciseTier;
  was_tier_capped: boolean;
  uncapped_exercises: Exercise[];
  capped_out_exercises: Exercise[];
  recommended_exercises: Exercise[];
  leaf_node_id: string | null;
  leaf_clinical_summary_en: string | null;
  leaf_clinical_summary_th: string | null;
  decision_path: DecisionPathStep[];
  feature_vector: Record<string, number>;
}

export interface DecisionTreeSplitNode {
  node_id: string;
  type: "split";
  feature: string;
  feature_label_en: string;
  feature_label_th: string;
  operator: "<=";
  threshold: number;
  left: string;
  right: string;
  sample_count?: number;
  gini_impurity?: number;
  impurity_gain?: number;
  rationale_left_en: string;
  rationale_left_th: string;
  rationale_right_en: string;
  rationale_right_th: string;
}

export interface DecisionTreeLeafNode {
  node_id: string;
  type: "leaf";
  sample_count?: number;
  sample_patient_ids?: number[];
  gini_impurity?: number;
  clinical_summary_en: string;
  clinical_summary_th: string;
  primary_exercise_ids: string[];
  fallback_exercise_ids: string[];
}

export type DecisionTreeNode = DecisionTreeSplitNode | DecisionTreeLeafNode;

export interface DecisionTreeModel {
  model_id: string;
  condition: string;
  version: string;
  trained_from?: string;
  algorithm?: string;
  total_dataset_rows?: number;
  cleared_training_samples?: number;
  description_en: string;
  description_th: string;
  features: string[];
  root_node_id: string;
  nodes: Record<string, DecisionTreeNode>;
}

export interface ValidationResult<T> {
  valid: boolean;
  errors: string[];
  data?: T;
}

const VALID_TIGHTNESS_STRINGS = new Set(["none", "mild", "moderate", "severe"]);
const VALID_SEVERITIES = new Set(["mild", "moderate", "severe"]);
const VALID_ZONES = new Set<string>(KNEE_ZONES);
const VALID_SYMPTOMS = new Set<string>(SYMPTOM_QUALITIES);
const VALID_SIDES = new Set<string>(AFFECTED_SIDES);
const VALID_FINDINGS = new Set<string>(CLINICAL_FINDING_TYPES);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function validatePTBaseline(
  input: unknown
): ValidationResult<PTBaselineAssessment> {
  const errors: string[] = [];

  if (!isRecord(input)) {
    return {
      valid: false,
      errors: ["PTBaselineAssessment must be a non-null object."],
    };
  }

  if (typeof input.patient_id !== "string" || input.patient_id.trim() === "") {
    errors.push("patient_id must be a non-empty string.");
  }

  if (
    input.assessed_at !== undefined &&
    input.assessed_at !== null &&
    typeof input.assessed_at !== "string"
  ) {
    errors.push("assessed_at must be an ISO date string when provided.");
  }

  if (
    input.condition_id !== undefined &&
    input.condition_id !== null &&
    (typeof input.condition_id !== "string" || input.condition_id.trim() === "")
  ) {
    errors.push("condition_id must be a non-empty string when provided.");
  }

  if (
    input.affected_side !== undefined &&
    input.affected_side !== null &&
    (typeof input.affected_side !== "string" ||
      !VALID_SIDES.has(input.affected_side))
  ) {
    errors.push('affected_side must be "left", "right", or "bilateral".');
  }

  if (input.pt_mmt_quad !== undefined && input.pt_mmt_quad !== null) {
    if (
      !isFiniteNumber(input.pt_mmt_quad) ||
      input.pt_mmt_quad < 0 ||
      input.pt_mmt_quad > 5
    ) {
      errors.push("pt_mmt_quad must be a number between 0 and 5.");
    }
  }

  if (input.pt_arom_flex !== undefined && input.pt_arom_flex !== null) {
    if (
      !isFiniteNumber(input.pt_arom_flex) ||
      input.pt_arom_flex < 0 ||
      input.pt_arom_flex > 145
    ) {
      errors.push("pt_arom_flex must be a number between 0 and 145 degrees.");
    }
  }

  if (input.pt_prom_flex !== undefined && input.pt_prom_flex !== null) {
    if (
      !isFiniteNumber(input.pt_prom_flex) ||
      input.pt_prom_flex < 0 ||
      input.pt_prom_flex > 150
    ) {
      errors.push("pt_prom_flex must be a number between 0 and 150 degrees.");
    }
  }

  if (input.pt_muscle_tight !== undefined && input.pt_muscle_tight !== null) {
    const validBool = typeof input.pt_muscle_tight === "boolean";
    const validEnum =
      typeof input.pt_muscle_tight === "string" &&
      VALID_TIGHTNESS_STRINGS.has(input.pt_muscle_tight);
    if (!validBool && !validEnum) {
      errors.push(
        'pt_muscle_tight must be a boolean or "none" | "mild" | "moderate" | "severe".'
      );
    }
  }

  if (
    input.pt_func_pain_stairs !== undefined &&
    input.pt_func_pain_stairs !== null
  ) {
    const validBool = typeof input.pt_func_pain_stairs === "boolean";
    const validNum =
      isFiniteNumber(input.pt_func_pain_stairs) &&
      input.pt_func_pain_stairs >= 0 &&
      input.pt_func_pain_stairs <= 10;
    if (!validBool && !validNum) {
      errors.push(
        "pt_func_pain_stairs must be a boolean or a number between 0 and 10."
      );
    }
  }

  if (
    input.max_allowed_tier !== undefined &&
    input.max_allowed_tier !== null
  ) {
    if (
      !isFiniteNumber(input.max_allowed_tier) ||
      ![1, 2, 3, 4].includes(input.max_allowed_tier)
    ) {
      errors.push("max_allowed_tier must be 1, 2, 3, or 4.");
    }
  }

  if (
    input.tier_rationale !== undefined &&
    input.tier_rationale !== null &&
    typeof input.tier_rationale !== "string"
  ) {
    errors.push("tier_rationale must be a string.");
  }

  if (
    input.pt_body_chart_findings !== undefined &&
    input.pt_body_chart_findings !== null
  ) {
    if (!Array.isArray(input.pt_body_chart_findings)) {
      errors.push("pt_body_chart_findings must be an array.");
    } else {
      input.pt_body_chart_findings.forEach((finding, idx) => {
        if (!isRecord(finding)) {
          errors.push(`pt_body_chart_findings[${idx}] must be an object.`);
          return;
        }
        if (finding.id !== undefined && typeof finding.id !== "string") {
          errors.push(`pt_body_chart_findings[${idx}].id must be a string.`);
        }
        if (typeof finding.zone !== "string" || !VALID_ZONES.has(finding.zone)) {
          errors.push(
            `pt_body_chart_findings[${idx}].zone must be a valid KneeZone.`
          );
        }
        if (
          typeof finding.finding_type !== "string" ||
          !VALID_FINDINGS.has(finding.finding_type)
        ) {
          errors.push(
            `pt_body_chart_findings[${idx}].finding_type must be a valid ClinicalFindingType.`
          );
        }
        if (
          finding.side !== undefined &&
          (typeof finding.side !== "string" || !VALID_SIDES.has(finding.side))
        ) {
          errors.push(
            `pt_body_chart_findings[${idx}].side must be "left", "right", or "bilateral".`
          );
        }
        if (
          finding.severity !== undefined &&
          (typeof finding.severity !== "string" ||
            !VALID_SEVERITIES.has(finding.severity))
        ) {
          errors.push(
            `pt_body_chart_findings[${idx}].severity must be "mild", "moderate", or "severe".`
          );
        }
        if (finding.note !== undefined && typeof finding.note !== "string") {
          errors.push(`pt_body_chart_findings[${idx}].note must be a string.`);
        }
      });
    }
  }

  if (
    input.pt_symptom_summary !== undefined &&
    input.pt_symptom_summary !== null &&
    typeof input.pt_symptom_summary !== "string"
  ) {
    errors.push("pt_symptom_summary must be a string.");
  }

  if (
    input.pt_exam_extra !== undefined &&
    input.pt_exam_extra !== null &&
    !isRecord(input.pt_exam_extra)
  ) {
    errors.push("pt_exam_extra must be a plain object.");
  }

  if (
    input.clinical_notes !== undefined &&
    input.clinical_notes !== null &&
    typeof input.clinical_notes !== "string"
  ) {
    errors.push("clinical_notes must be a string.");
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    data: input as unknown as PTBaselineAssessment,
  };
}

export function validateDailyCheckIn(
  input: unknown
): ValidationResult<ClientDailyCheckIn> {
  const errors: string[] = [];

  if (!isRecord(input)) {
    return {
      valid: false,
      errors: ["ClientDailyCheckIn must be a non-null object."],
    };
  }

  if (typeof input.log_id !== "string" || input.log_id.trim() === "") {
    errors.push("log_id must be a non-empty string.");
  }

  if (typeof input.patient_id !== "string" || input.patient_id.trim() === "") {
    errors.push("patient_id must be a non-empty string.");
  }

  if (
    typeof input.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(input.date)
  ) {
    errors.push("date must be a valid YYYY-MM-DD string.");
  } else {
    const [yearStr, monthStr, dayStr] = input.date.split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() + 1 !== month ||
      parsed.getUTCDate() !== day
    ) {
      errors.push("date must represent a valid calendar date.");
    }
  }

  if (!Array.isArray(input.pain_zones)) {
    errors.push("pain_zones must be an array.");
  } else {
    for (const zone of input.pain_zones) {
      if (typeof zone !== "string" || !VALID_ZONES.has(zone)) {
        errors.push(`Invalid pain_zone value: ${String(zone)}.`);
      }
    }
  }

  if (
    !isFiniteNumber(input.nprs) ||
    !Number.isInteger(input.nprs) ||
    input.nprs < 0 ||
    input.nprs > 10
  ) {
    errors.push("nprs must be an integer between 0 and 10.");
  }

  if (!Array.isArray(input.symptom_qualities)) {
    errors.push("symptom_qualities must be an array.");
  } else {
    for (const q of input.symptom_qualities) {
      if (typeof q !== "string" || !VALID_SYMPTOMS.has(q)) {
        errors.push(`Invalid symptom_quality value: ${String(q)}.`);
      }
    }
  }

  if (typeof input.red_flag_fever !== "boolean") {
    errors.push("red_flag_fever must be a boolean.");
  }

  if (typeof input.red_flag_severe_night_pain !== "boolean") {
    errors.push("red_flag_severe_night_pain must be a boolean.");
  }

  if (typeof input.acute_swelling_warmth !== "boolean") {
    errors.push("acute_swelling_warmth must be a boolean.");
  }

  if (!Array.isArray(input.completed_exercise_ids)) {
    errors.push("completed_exercise_ids must be an array of strings.");
  } else if (
    input.completed_exercise_ids.some((id) => typeof id !== "string")
  ) {
    errors.push("completed_exercise_ids must contain only strings.");
  }

  if (
    input.daily_note !== undefined &&
    input.daily_note !== null &&
    typeof input.daily_note !== "string"
  ) {
    errors.push("daily_note must be a string when provided.");
  }

  if (
    input.created_at !== undefined &&
    input.created_at !== null &&
    typeof input.created_at !== "string"
  ) {
    errors.push("created_at must be a string when provided.");
  }

  if (
    input.updated_at !== undefined &&
    input.updated_at !== null &&
    typeof input.updated_at !== "string"
  ) {
    errors.push("updated_at must be a string when provided.");
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    data: input as unknown as ClientDailyCheckIn,
  };
}
