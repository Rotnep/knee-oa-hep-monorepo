import type { DailyLogRecord } from "./repository";
import {
  getLocalDateString,
  getRelativeLocalDateString,
  parseLocalDateString,
} from "./seedData";

export interface AdherenceSummary {
  pct: number;
  completedScore: number;
  expectedDays: number;
  loggedClearedDays: number;
  pausedDays: number;
}

function dedupeIds(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of values) {
    if (typeof item === "string" && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function toLocalYmdFromIsoOrYmd(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return parseLocalDateString(trimmed) ? trimmed : null;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return getLocalDateString(parsed);
}

/**
 * Computes adherence over a rolling `[referenceDate - (rangeDays - 1), referenceDate]` window.
 *
 * Rules matching clinical guidelines:
 * 1. Safety-paused days (`LOCK_HEP` / `REFER_PT_REASSESS`) are excluded from `expectedDays`.
 * 2. Days strictly prior to patient registration (`patientCreatedAt`, if newer than windowStart and with no earlier logs) are excluded.
 * 3. Active expected days with no logged check-in count as 0% completion (never artificially inflate 1/7 to 100%).
 */
export function computeAdherenceSummary(
  logs: DailyLogRecord[],
  rangeDays: number = 7,
  referenceDateStr: string = getLocalDateString(),
  patientCreatedAt?: string | null
): AdherenceSummary {
  const safeRange = Math.max(1, Math.round(rangeDays));
  const refDate = parseLocalDateString(referenceDateStr) ?? new Date();
  const refYmd = getLocalDateString(refDate);
  const windowStart = getRelativeLocalDateString(-(safeRange - 1), refDate);

  const logsByDate = new Map<string, DailyLogRecord>();
  let earliestLoggedInWindow: string | null = null;
  for (const log of logs) {
    const d = log.checkin?.date;
    if (!d || d < windowStart || d > refYmd) continue;
    logsByDate.set(d, log);
    if (!earliestLoggedInWindow || d < earliestLoggedInWindow) {
      earliestLoggedInWindow = d;
    }
  }

  let activeStart = windowStart;
  const createdYmd = toLocalYmdFromIsoOrYmd(patientCreatedAt);
  if (createdYmd && createdYmd > windowStart && createdYmd <= refYmd) {
    activeStart =
      earliestLoggedInWindow && earliestLoggedInWindow < createdYmd
        ? earliestLoggedInWindow
        : createdYmd;
  }

  let expectedDays = 0;
  let loggedClearedDays = 0;
  let pausedDays = 0;
  let missedExpectedDays = 0;
  let loggedRecommendedSum = 0;
  let loggedCompletedSum = 0;
  let fractionSum = 0;

  const startObj = parseLocalDateString(activeStart) ?? refDate;
  for (let offset = 0; offset < safeRange + 2; offset += 1) {
    const dayYmd = getRelativeLocalDateString(offset, startObj);
    if (dayYmd > refYmd) break;

    const record = logsByDate.get(dayYmd);
    if (record && record.inference.status !== "CLEARED") {
      pausedDays += 1;
      continue;
    }

    expectedDays += 1;
    if (!record) {
      missedExpectedDays += 1;
      continue;
    }

    const recommendedIds = new Set(
      record.inference.recommended_exercises.map((ex) => ex.id)
    );
    if (recommendedIds.size === 0) {
      // Edge case: CLEARED with 0 exercises does not penalize
      expectedDays -= 1;
      continue;
    }

    loggedClearedDays += 1;
    const completedValidCount = dedupeIds(
      record.checkin.completed_exercise_ids
    ).filter((id) => recommendedIds.has(id)).length;
    const clampedCompleted = Math.min(recommendedIds.size, completedValidCount);

    loggedRecommendedSum += recommendedIds.size;
    loggedCompletedSum += clampedCompleted;
    fractionSum += clampedCompleted / recommendedIds.size;
  }

  if (expectedDays === 0 || loggedRecommendedSum === 0) {
    return {
      pct: 0,
      completedScore: 0,
      expectedDays,
      loggedClearedDays,
      pausedDays,
    };
  }

  // Weight missed expected days by average prescribed exercises per cleared day so
  // 0 missed days preserves exact pooled completion while missed days decrease adherence proportionally.
  const avgExercisesPerClearedDay =
    loggedClearedDays > 0 ? loggedRecommendedSum / loggedClearedDays : 1;
  const totalExpectedExerciseUnits =
    loggedRecommendedSum + missedExpectedDays * avgExercisesPerClearedDay;

  const pct =
    totalExpectedExerciseUnits <= 0
      ? 0
      : Math.min(
          100,
          Math.max(
            0,
            Math.round((loggedCompletedSum / totalExpectedExerciseUnits) * 100)
          )
        );

  return {
    pct,
    completedScore: Number(fractionSum.toFixed(2)),
    expectedDays,
    loggedClearedDays,
    pausedDays,
  };
}

export function computeAdherence7dPct(
  logs: DailyLogRecord[],
  referenceDateStr: string = getLocalDateString(),
  patientCreatedAt?: string | null
): number {
  return computeAdherenceSummary(logs, 7, referenceDateStr, patientCreatedAt).pct;
}
