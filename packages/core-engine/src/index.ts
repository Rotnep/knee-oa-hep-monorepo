export {
  KNEE_ZONES,
  SYMPTOM_QUALITIES,
  AFFECTED_SIDES,
  CLINICAL_FINDING_TYPES,
  validatePTBaseline,
  validateDailyCheckIn,
} from "./schemas";

export type {
  KneeZone,
  SymptomQuality,
  AffectedSide,
  MuscleTightnessLevel,
  ExerciseTier,
  ClinicalFindingType,
  FindingSeverity,
  SafetyStatus,
  ClinicalZoneFinding,
  PTBaselineAssessment,
  ClientDailyCheckIn,
  DosageBadges,
  ExerciseDetail,
  Exercise,
  AppliedDefault,
  DecisionPathStep,
  SafetyGateAudit,
  ResolvedPTBaseline,
  InferenceResult,
  DecisionTreeSplitNode,
  DecisionTreeLeafNode,
  DecisionTreeNode,
  DecisionTreeModel,
  ValidationResult,
} from "./schemas";

export {
  CONSERVATIVE_DEFAULTS,
  resolveBaselineWithDefaults,
  normalizeMuscleTightnessScore,
  normalizeStairPainScore,
} from "./defaults";

export { EXERCISE_DETAILS } from "./exerciseDetails";

export {
  evaluateKneeOAHEP,
  getAllExercises,
  getExerciseById,
  getDecisionTreeModel,
} from "./engine";
