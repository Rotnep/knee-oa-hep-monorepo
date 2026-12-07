import type {
  ClientDailyCheckIn,
  DecisionTreeModel,
  Exercise,
  InferenceResult,
  PTBaselineAssessment,
} from "./schemas";

export function evaluateKneeOAHEP(
  baseline: Partial<PTBaselineAssessment> | null | undefined,
  checkIn: ClientDailyCheckIn
): InferenceResult;

export function getAllExercises(): Exercise[];

export function getExerciseById(id: string): Exercise | undefined;

export function getDecisionTreeModel(): DecisionTreeModel;
