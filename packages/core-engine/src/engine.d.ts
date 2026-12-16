import type {
  ClientDailyCheckIn,
  DecisionTreeModel,
  Exercise,
  InferenceResult,
  PTBaselineAssessment,
} from "./schemas";

export type PendingOrPartialCheckIn = Partial<
  Omit<ClientDailyCheckIn, "nprs">
> & {
  nprs?: number | null;
};

export function evaluateKneeOAHEP(
  baseline: Partial<PTBaselineAssessment> | null | undefined,
  checkIn?: PendingOrPartialCheckIn | null
): InferenceResult;

export function getAllExercises(): Exercise[];

export function getExerciseById(id: string): Exercise | undefined;

export function getDecisionTreeModel(): DecisionTreeModel;
