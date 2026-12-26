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

export const MOVEMENT_TYPES = ["isolated", "compound"] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

export const KINETIC_CHAINS = ["isometric", "okc", "ckc"] as const;
export type KineticChain = (typeof KINETIC_CHAINS)[number];

export const EXERCISE_TARGET_MUSCLES = [
  "quadriceps",
  "hamstrings",
  "hip_abductors",
  "hip_adductors",
  "hip_extensors",
  "calves",
  "mobility",
  "balance",
] as const;
export type ExerciseTargetMuscle = (typeof EXERCISE_TARGET_MUSCLES)[number];

export const ASSESSMENT_PRIORITIES = [
  "pain_relief",
  "rom_mobility",
  "quad_strength",
  "hip_hamstring_strength",
  "functional_ckc",
  "balance_stability",
] as const;
export type AssessmentPriority = (typeof ASSESSMENT_PRIORITIES)[number];

export const DEFORMITY_TYPES = [
  "none",
  "varus",
  "valgus",
  "flexion_contracture",
  "recurvatum",
  "other",
] as const;
export type DeformityType = (typeof DEFORMITY_TYPES)[number];

export const LLD_TYPES = [
  "none",
  "true_structural",
  "apparent_functional",
] as const;
export type LldType = (typeof LLD_TYPES)[number];

export const SURGICAL_PROCEDURES = [
  "none",
  "tka",
  "uka",
  "arthroscopy",
  "hto",
  "acl_ligament",
  "other",
] as const;
export type SurgicalProcedure = (typeof SURGICAL_PROCEDURES)[number];

export const POST_OP_PHASES = [
  "acute_early",
  "subacute",
  "chronic_healed",
] as const;
export type PostOpPhase = (typeof POST_OP_PHASES)[number];

export const MOVEMENT_RESTRICTIONS = [
  "none",
  "isolated_only",
  "non_weight_bearing",
  "compound_only",
] as const;
export type MovementRestriction = (typeof MOVEMENT_RESTRICTIONS)[number];

export const MUSCLE_WORK_RANGES = [
  "isometric",
  "outer_range",
  "mid_range",
  "inner_range",
  "full_range",
] as const;
export type MuscleWorkRange = (typeof MUSCLE_WORK_RANGES)[number];

export const PAINFUL_ROM_RANGES = [
  "outer_range",
  "mid_range",
  "inner_range",
  "deep_flexion",
] as const;
export type PainfulRomRange = (typeof PAINFUL_ROM_RANGES)[number];

export const EXERCISE_EQUIPMENT = [
  "none",
  "chair",
  "wall",
  "towel_pillow",
  "step",
  "band",
] as const;
export type ExerciseEquipment = (typeof EXERCISE_EQUIPMENT)[number];

export const BODY_POSITIONS = [
  "supine",
  "side_lying",
  "prone",
  "seated",
  "standing",
] as const;
export type BodyPosition = (typeof BODY_POSITIONS)[number];

export const CONTRACTION_TYPES = [
  "isometric",
  "concentric",
  "eccentric",
  "stretch",
] as const;
export type ContractionType = (typeof CONTRACTION_TYPES)[number];

export const JOINT_LOAD_LEVELS = ["low", "moderate", "high"] as const;
export type JointLoadLevel = (typeof JOINT_LOAD_LEVELS)[number];

export const WEIGHT_BEARING_LOADS = [
  "unloaded",
  "partial_wb",
  "full_wb",
] as const;
export type WeightBearingLoad = (typeof WEIGHT_BEARING_LOADS)[number];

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

export interface PTLegLengthAssessment {
  type?: LldType | null;
  right_cm?: number | null;
  left_cm?: number | null;
  diff_cm?: number | null;
  shorter_side?: "left" | "right" | "none" | null;
  note?: string;
}

export interface PTSurgicalHistory {
  procedure?: SurgicalProcedure | null;
  post_op_phase?: PostOpPhase | null;
  months_post_op?: number | null;
  wound_or_dvt_flag?: boolean;
  note?: string;
}

export interface PTVitalSigns {
  bp_systolic?: number | null;
  bp_diastolic?: number | null;
  heart_rate_bpm?: number | null;
  temp_c?: number | null;
  spo2_pct?: number | null;
  resp_rate_bpm?: number | null;
  measured_at?: string;
}

export interface VitalSignFlag {
  code: string;
  metric: "bp" | "heart_rate" | "temp" | "spo2" | "resp_rate";
  severity: "caution" | "danger";
  value_display: string;
  message_th: string;
  message_en: string;
}

export interface VitalSignsEvaluation {
  status: "not_measured" | "normal" | "caution" | "danger";
  danger_flags: VitalSignFlag[];
  caution_flags: VitalSignFlag[];
}

export interface PTExerciseDosageOverride {
  reps?: string;
  sets?: string;
  hold?: string;
  freq?: string;
  precaution_note?: string;
}

export interface PTAbsoluteOrders {
  clinical_hold?: boolean;
  clinical_hold_reason?: string;
  movement_restriction?: MovementRestriction;
  pinned_exercise_ids?: string[];
  excluded_exercise_ids?: string[];
  use_pinned_only?: boolean;
  custom_dosage_by_exercise?: Record<string, PTExerciseDosageOverride>;
}

export interface AssessmentHistoryEntry {
  assessed_at: string;
  pt_mmt_quad?: number | null;
  pt_mmt_hamstring?: number | null;
  pt_mmt_hip_abd?: number | null;
  pt_mmt_hip_ext?: number | null;
  pt_mmt_calf?: number | null;
  pt_arom_flex?: number | null;
  pt_prom_flex?: number | null;
  pt_func_pain_stairs?: number | boolean | null;
  max_allowed_tier?: ExerciseTier | null;
  pt_deformity?: DeformityType | null;
  pt_lld_diff_cm?: number | null;
  clinical_notes?: string;
}

export interface PTBaselineAssessment {
  patient_id: string;
  assessed_at?: string;
  condition_id?: string;
  affected_side?: AffectedSide | null;
  pt_mmt_quad?: number | null;
  pt_mmt_hamstring?: number | null;
  pt_mmt_hip_abd?: number | null;
  pt_mmt_hip_ext?: number | null;
  pt_mmt_calf?: number | null;
  pt_arom_flex?: number | null;
  pt_prom_flex?: number | null;
  pt_muscle_tight?: MuscleTightnessLevel | null;
  pt_func_pain_stairs?: number | boolean | null;
  max_allowed_tier?: ExerciseTier | null;
  tier_rationale?: string;
  pt_deformity?: DeformityType | null;
  pt_deformity_severity?: FindingSeverity | null;
  pt_deformity_note?: string;
  pt_lld?: PTLegLengthAssessment | null;
  pt_surgical_history?: PTSurgicalHistory | null;
  pt_vital_signs?: PTVitalSigns | null;
  pt_primary_priority?: AssessmentPriority | null;
  pt_secondary_priority?: AssessmentPriority | null;
  pt_movement_preference?: "auto" | "isolated" | "compound" | null;
  pt_painful_ranges?: PainfulRomRange[];
  pt_pain_free_flex_max_deg?: number | null;
  pt_available_equipment?: ExerciseEquipment[] | null;
  pt_position_restrictions?: BodyPosition[];
  pt_absolute?: PTAbsoluteOrders | null;
  pt_body_chart_findings?: ClinicalZoneFinding[];
  pt_symptom_summary?: string;
  pt_exam_extra?: Record<string, unknown>;
  clinical_notes?: string;
  assessment_history?: AssessmentHistoryEntry[];
}

export interface PainZonesBySide {
  left: KneeZone[];
  right: KneeZone[];
}

export interface ClientDailyCheckIn {
  log_id: string;
  patient_id: string;
  date: string;
  pain_zones: KneeZone[];
  pain_zones_by_side?: PainZonesBySide;
  body_chart_findings?: ClinicalZoneFinding[];
  painful_rom_ranges?: PainfulRomRange[];
  nprs: number;
  symptom_qualities: SymptomQuality[];
  red_flag_fever: boolean;
  red_flag_severe_night_pain: boolean;
  acute_swelling_warmth: boolean;
  vital_signs?: PTVitalSigns | null;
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
  movement_type: MovementType;
  kinetic_chain: KineticChain;
  target_muscles: ExerciseTargetMuscle[];
  clinical_priorities: AssessmentPriority[];
  muscle_work_range: MuscleWorkRange;
  knee_flexion_arc_deg: [number, number];
  equipment: ExerciseEquipment;
  body_position: BodyPosition;
  contraction_type: ContractionType;
  pfj_load: JointLoadLevel;
  wb_load: WeightBearingLoad;
  progression_to?: string[];
  regression_to?: string[];
  selection_reason_th?: string;
  selection_reason_en?: string;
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
  pt_custom_dosage_applied?: boolean;
  pt_pinned?: boolean;
}

export interface ClinicalPrescriptionProfile {
  effective_max_tier: ExerciseTier;
  avoided_rom_ranges: PainfulRomRange[];
  max_safe_flexion_deg: number | null;
  allowed_equipment: ExerciseEquipment[] | null;
  avoided_positions: BodyPosition[];
  target_muscles_ranked: ExerciseTargetMuscle[];
  bodyweight_priority: boolean;
  adapted_by_constraints: boolean;
  summary_th: string;
  summary_en: string;
}

export interface AlternativeExerciseOption {
  exercise: Exercise;
  reason_th: string;
  reason_en: string;
  match_score: number;
  is_progression: boolean;
  is_regression: boolean;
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
  actual_value: number | null;
  was_missing?: boolean;
  branch: "left" | "right";
  rationale_en: string;
  rationale_th: string;
}

export interface SafetyGateAudit {
  passed: boolean;
  status: SafetyStatus;
  rule_triggered:
    | "red_flag"
    | "vital_sign_red_flag"
    | "pt_clinical_hold"
    | "surgical_red_flag"
    | "neuro_out_of_scope"
    | "high_pain_no_safe_exercise"
    | "no_suitable_exercise"
    | "none";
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
  affected_side: AffectedSide | null;
  pt_mmt_quad: number | null;
  pt_mmt_hamstring: number | null;
  pt_mmt_hip_abd: number | null;
  pt_mmt_hip_ext: number | null;
  pt_mmt_calf: number | null;
  pt_arom_flex: number | null;
  pt_prom_flex: number | null;
  pt_muscle_tight: MuscleTightnessLevel | null;
  pt_muscle_tight_score: number | null;
  pt_func_pain_stairs: number | boolean | null;
  pt_func_pain_stairs_score: number | null;
  max_allowed_tier: ExerciseTier | null;
  tier_rationale: string;
  pt_deformity: DeformityType | null;
  pt_deformity_severity: FindingSeverity | null;
  pt_deformity_note: string;
  pt_lld: PTLegLengthAssessment | null;
  pt_surgical_history: PTSurgicalHistory | null;
  pt_vital_signs: PTVitalSigns | null;
  pt_primary_priority: AssessmentPriority | null;
  pt_secondary_priority: AssessmentPriority | null;
  pt_movement_preference: "auto" | "isolated" | "compound" | null;
  pt_painful_ranges: PainfulRomRange[];
  pt_pain_free_flex_max_deg: number | null;
  pt_available_equipment: ExerciseEquipment[] | null;
  pt_position_restrictions: BodyPosition[];
  pt_absolute: PTAbsoluteOrders | null;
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
  unmeasured_fields: string[];
  vital_signs_eval: VitalSignsEvaluation;
  clinical_precautions_th: string[];
  clinical_precautions_en: string[];
  pt_max_allowed_tier: ExerciseTier | null;
  effective_max_tier: ExerciseTier;
  was_tier_capped: boolean;
  pt_override_active: boolean;
  pt_pinned_ids: string[];
  pt_excluded_ids: string[];
  uncapped_exercises: Exercise[];
  capped_out_exercises: Exercise[];
  recommended_exercises: Exercise[];
  prescription_profile?: ClinicalPrescriptionProfile;
  leaf_node_id: string | null;
  leaf_clinical_summary_en: string | null;
  leaf_clinical_summary_th: string | null;
  decision_path: DecisionPathStep[];
  feature_vector: Record<string, number | null>;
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
  missing_branch?: "left" | "right";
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
const VALID_DEFORMITIES = new Set<string>(DEFORMITY_TYPES);
const VALID_LLD_TYPES = new Set<string>(LLD_TYPES);
const VALID_SURGICAL_PROCS = new Set<string>(SURGICAL_PROCEDURES);
const VALID_POST_OP_PHASES = new Set<string>(POST_OP_PHASES);
const VALID_PRIORITIES = new Set<string>(ASSESSMENT_PRIORITIES);
const VALID_RESTRICTIONS = new Set<string>(MOVEMENT_RESTRICTIONS);
const VALID_MOVEMENT_PREFS = new Set<string>(["auto", "isolated", "compound"]);
const VALID_PAINFUL_RANGES = new Set<string>(PAINFUL_ROM_RANGES);
const VALID_EQUIPMENT = new Set<string>(EXERCISE_EQUIPMENT);
const VALID_BODY_POSITIONS = new Set<string>(BODY_POSITIONS);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function validateMmtOptional(
  value: unknown,
  fieldName: string,
  errors: string[]
): void {
  if (value !== undefined && value !== null) {
    if (!isFiniteNumber(value) || value < 0 || value > 5) {
      errors.push(`${fieldName} must be a number between 0 and 5.`);
    }
  }
}

function validateVitalSignsObject(
  value: unknown,
  fieldPrefix: string,
  errors: string[]
): void {
  if (value === undefined || value === null) return;
  if (!isRecord(value)) {
    errors.push(`${fieldPrefix} must be an object.`);
    return;
  }
  if (
    value.bp_systolic !== undefined &&
    value.bp_systolic !== null &&
    (!isFiniteNumber(value.bp_systolic) || value.bp_systolic < 50 || value.bp_systolic > 260)
  ) {
    errors.push(`${fieldPrefix}.bp_systolic must be 50..260 mmHg.`);
  }
  if (
    value.bp_diastolic !== undefined &&
    value.bp_diastolic !== null &&
    (!isFiniteNumber(value.bp_diastolic) || value.bp_diastolic < 30 || value.bp_diastolic > 160)
  ) {
    errors.push(`${fieldPrefix}.bp_diastolic must be 30..160 mmHg.`);
  }
  if (
    value.heart_rate_bpm !== undefined &&
    value.heart_rate_bpm !== null &&
    (!isFiniteNumber(value.heart_rate_bpm) ||
      value.heart_rate_bpm < 25 ||
      value.heart_rate_bpm > 220)
  ) {
    errors.push(`${fieldPrefix}.heart_rate_bpm must be 25..220 bpm.`);
  }
  if (
    value.temp_c !== undefined &&
    value.temp_c !== null &&
    (!isFiniteNumber(value.temp_c) || value.temp_c < 34 || value.temp_c > 43)
  ) {
    errors.push(`${fieldPrefix}.temp_c must be 34..43 °C.`);
  }
  if (
    value.spo2_pct !== undefined &&
    value.spo2_pct !== null &&
    (!isFiniteNumber(value.spo2_pct) || value.spo2_pct < 50 || value.spo2_pct > 100)
  ) {
    errors.push(`${fieldPrefix}.spo2_pct must be 50..100 %.`);
  }
  if (
    value.resp_rate_bpm !== undefined &&
    value.resp_rate_bpm !== null &&
    (!isFiniteNumber(value.resp_rate_bpm) ||
      value.resp_rate_bpm < 6 ||
      value.resp_rate_bpm > 50)
  ) {
    errors.push(`${fieldPrefix}.resp_rate_bpm must be 6..50 breaths/min.`);
  }
  if (
    value.measured_at !== undefined &&
    value.measured_at !== null &&
    typeof value.measured_at !== "string"
  ) {
    errors.push(`${fieldPrefix}.measured_at must be a string when provided.`);
  }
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

  validateMmtOptional(input.pt_mmt_quad, "pt_mmt_quad", errors);
  validateMmtOptional(input.pt_mmt_hamstring, "pt_mmt_hamstring", errors);
  validateMmtOptional(input.pt_mmt_hip_abd, "pt_mmt_hip_abd", errors);
  validateMmtOptional(input.pt_mmt_hip_ext, "pt_mmt_hip_ext", errors);
  validateMmtOptional(input.pt_mmt_calf, "pt_mmt_calf", errors);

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

  if (input.pt_deformity !== undefined && input.pt_deformity !== null) {
    if (
      typeof input.pt_deformity !== "string" ||
      !VALID_DEFORMITIES.has(input.pt_deformity)
    ) {
      errors.push("pt_deformity must be a valid DeformityType.");
    }
  }

  if (
    input.pt_deformity_severity !== undefined &&
    input.pt_deformity_severity !== null
  ) {
    if (
      typeof input.pt_deformity_severity !== "string" ||
      !VALID_SEVERITIES.has(input.pt_deformity_severity)
    ) {
      errors.push('pt_deformity_severity must be "mild", "moderate", or "severe".');
    }
  }

  if (input.pt_lld !== undefined && input.pt_lld !== null) {
    if (!isRecord(input.pt_lld)) {
      errors.push("pt_lld must be an object.");
    } else {
      if (
        input.pt_lld.type !== undefined &&
        input.pt_lld.type !== null &&
        (typeof input.pt_lld.type !== "string" ||
          !VALID_LLD_TYPES.has(input.pt_lld.type))
      ) {
        errors.push("pt_lld.type must be a valid LldType.");
      }
      if (input.pt_lld.right_cm !== undefined && input.pt_lld.right_cm !== null) {
        if (
          !isFiniteNumber(input.pt_lld.right_cm) ||
          input.pt_lld.right_cm < 30 ||
          input.pt_lld.right_cm > 140
        ) {
          errors.push("pt_lld.right_cm must be between 30 and 140 cm.");
        }
      }
      if (input.pt_lld.left_cm !== undefined && input.pt_lld.left_cm !== null) {
        if (
          !isFiniteNumber(input.pt_lld.left_cm) ||
          input.pt_lld.left_cm < 30 ||
          input.pt_lld.left_cm > 140
        ) {
          errors.push("pt_lld.left_cm must be between 30 and 140 cm.");
        }
      }
      if (input.pt_lld.diff_cm !== undefined && input.pt_lld.diff_cm !== null) {
        if (
          !isFiniteNumber(input.pt_lld.diff_cm) ||
          input.pt_lld.diff_cm < 0 ||
          input.pt_lld.diff_cm > 20
        ) {
          errors.push("pt_lld.diff_cm must be between 0 and 20 cm.");
        }
      }
    }
  }

  if (
    input.pt_surgical_history !== undefined &&
    input.pt_surgical_history !== null
  ) {
    if (!isRecord(input.pt_surgical_history)) {
      errors.push("pt_surgical_history must be an object.");
    } else {
      if (
        input.pt_surgical_history.procedure !== undefined &&
        input.pt_surgical_history.procedure !== null &&
        (typeof input.pt_surgical_history.procedure !== "string" ||
          !VALID_SURGICAL_PROCS.has(input.pt_surgical_history.procedure))
      ) {
        errors.push("pt_surgical_history.procedure must be valid.");
      }
      if (
        input.pt_surgical_history.post_op_phase !== undefined &&
        input.pt_surgical_history.post_op_phase !== null &&
        (typeof input.pt_surgical_history.post_op_phase !== "string" ||
          !VALID_POST_OP_PHASES.has(input.pt_surgical_history.post_op_phase))
      ) {
        errors.push("pt_surgical_history.post_op_phase must be valid.");
      }
      if (
        input.pt_surgical_history.months_post_op !== undefined &&
        input.pt_surgical_history.months_post_op !== null &&
        (!isFiniteNumber(input.pt_surgical_history.months_post_op) ||
          input.pt_surgical_history.months_post_op < 0 ||
          input.pt_surgical_history.months_post_op > 600)
      ) {
        errors.push("pt_surgical_history.months_post_op must be 0..600.");
      }
    }
  }

  validateVitalSignsObject(input.pt_vital_signs, "pt_vital_signs", errors);

  if (
    input.pt_primary_priority !== undefined &&
    input.pt_primary_priority !== null &&
    (typeof input.pt_primary_priority !== "string" ||
      !VALID_PRIORITIES.has(input.pt_primary_priority))
  ) {
    errors.push("pt_primary_priority must be a valid AssessmentPriority.");
  }

  if (
    input.pt_secondary_priority !== undefined &&
    input.pt_secondary_priority !== null &&
    (typeof input.pt_secondary_priority !== "string" ||
      !VALID_PRIORITIES.has(input.pt_secondary_priority))
  ) {
    errors.push("pt_secondary_priority must be a valid AssessmentPriority.");
  }

  if (
    input.pt_movement_preference !== undefined &&
    input.pt_movement_preference !== null &&
    (typeof input.pt_movement_preference !== "string" ||
      !VALID_MOVEMENT_PREFS.has(input.pt_movement_preference))
  ) {
    errors.push('pt_movement_preference must be "auto", "isolated", or "compound".');
  }

  if (
    input.pt_painful_ranges !== undefined &&
    input.pt_painful_ranges !== null
  ) {
    if (!Array.isArray(input.pt_painful_ranges)) {
      errors.push("pt_painful_ranges must be an array.");
    } else {
      for (const r of input.pt_painful_ranges) {
        if (typeof r !== "string" || !VALID_PAINFUL_RANGES.has(r)) {
          errors.push(`Invalid pt_painful_ranges value: ${String(r)}.`);
        }
      }
    }
  }

  if (
    input.pt_pain_free_flex_max_deg !== undefined &&
    input.pt_pain_free_flex_max_deg !== null
  ) {
    if (
      !isFiniteNumber(input.pt_pain_free_flex_max_deg) ||
      input.pt_pain_free_flex_max_deg < 0 ||
      input.pt_pain_free_flex_max_deg > 145
    ) {
      errors.push(
        "pt_pain_free_flex_max_deg must be a number between 0 and 145 degrees."
      );
    }
  }

  if (
    input.pt_available_equipment !== undefined &&
    input.pt_available_equipment !== null
  ) {
    if (!Array.isArray(input.pt_available_equipment)) {
      errors.push("pt_available_equipment must be an array.");
    } else {
      for (const eq of input.pt_available_equipment) {
        if (typeof eq !== "string" || !VALID_EQUIPMENT.has(eq)) {
          errors.push(`Invalid pt_available_equipment value: ${String(eq)}.`);
        }
      }
    }
  }

  if (
    input.pt_position_restrictions !== undefined &&
    input.pt_position_restrictions !== null
  ) {
    if (!Array.isArray(input.pt_position_restrictions)) {
      errors.push("pt_position_restrictions must be an array.");
    } else {
      for (const pos of input.pt_position_restrictions) {
        if (typeof pos !== "string" || !VALID_BODY_POSITIONS.has(pos)) {
          errors.push(`Invalid pt_position_restrictions value: ${String(pos)}.`);
        }
      }
    }
  }

  if (input.pt_absolute !== undefined && input.pt_absolute !== null) {
    if (!isRecord(input.pt_absolute)) {
      errors.push("pt_absolute must be an object.");
    } else {
      const abs = input.pt_absolute;
      if (
        abs.movement_restriction !== undefined &&
        abs.movement_restriction !== null &&
        (typeof abs.movement_restriction !== "string" ||
          !VALID_RESTRICTIONS.has(abs.movement_restriction))
      ) {
        errors.push("pt_absolute.movement_restriction must be valid.");
      }
      if (
        abs.pinned_exercise_ids !== undefined &&
        !Array.isArray(abs.pinned_exercise_ids)
      ) {
        errors.push("pt_absolute.pinned_exercise_ids must be an array.");
      }
      if (
        abs.excluded_exercise_ids !== undefined &&
        !Array.isArray(abs.excluded_exercise_ids)
      ) {
        errors.push("pt_absolute.excluded_exercise_ids must be an array.");
      }
    }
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
    input.pain_zones_by_side !== undefined &&
    input.pain_zones_by_side !== null
  ) {
    if (!isRecord(input.pain_zones_by_side)) {
      errors.push("pain_zones_by_side must be an object with left and right arrays.");
    } else {
      for (const side of ["left", "right"] as const) {
        const arr = input.pain_zones_by_side[side];
        if (!Array.isArray(arr)) {
          errors.push(`pain_zones_by_side.${side} must be an array.`);
        } else {
          for (const zone of arr) {
            if (typeof zone !== "string" || !VALID_ZONES.has(zone)) {
              errors.push(`Invalid pain_zones_by_side.${side} value: ${String(zone)}.`);
            }
          }
        }
      }
    }
  }

  if (
    input.body_chart_findings !== undefined &&
    input.body_chart_findings !== null
  ) {
    if (!Array.isArray(input.body_chart_findings)) {
      errors.push("body_chart_findings must be an array.");
    } else {
      input.body_chart_findings.forEach((finding, idx) => {
        if (!isRecord(finding)) {
          errors.push(`body_chart_findings[${idx}] must be an object.`);
          return;
        }
        if (finding.id !== undefined && typeof finding.id !== "string") {
          errors.push(`body_chart_findings[${idx}].id must be a string.`);
        }
        if (typeof finding.zone !== "string" || !VALID_ZONES.has(finding.zone)) {
          errors.push(
            `body_chart_findings[${idx}].zone must be a valid KneeZone.`
          );
        }
        if (
          typeof finding.finding_type !== "string" ||
          !VALID_FINDINGS.has(finding.finding_type)
        ) {
          errors.push(
            `body_chart_findings[${idx}].finding_type must be a valid ClinicalFindingType.`
          );
        }
        if (
          finding.side !== undefined &&
          (typeof finding.side !== "string" || !VALID_SIDES.has(finding.side))
        ) {
          errors.push(
            `body_chart_findings[${idx}].side must be "left", "right", or "bilateral".`
          );
        }
        if (
          finding.severity !== undefined &&
          (typeof finding.severity !== "string" ||
            !VALID_SEVERITIES.has(finding.severity))
        ) {
          errors.push(
            `body_chart_findings[${idx}].severity must be "mild", "moderate", or "severe".`
          );
        }
        if (finding.note !== undefined && typeof finding.note !== "string") {
          errors.push(`body_chart_findings[${idx}].note must be a string.`);
        }
      });
    }
  }

  if (
    input.painful_rom_ranges !== undefined &&
    input.painful_rom_ranges !== null
  ) {
    if (!Array.isArray(input.painful_rom_ranges)) {
      errors.push("painful_rom_ranges must be an array.");
    } else {
      for (const r of input.painful_rom_ranges) {
        if (typeof r !== "string" || !VALID_PAINFUL_RANGES.has(r)) {
          errors.push(`Invalid painful_rom_ranges value: ${String(r)}.`);
        }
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

  validateVitalSignsObject(input.vital_signs, "vital_signs", errors);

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
