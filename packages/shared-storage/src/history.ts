import type {
  AssessmentHistoryEntry,
  PTBaselineAssessment,
} from "@knee-oa/core-engine";

const MAX_HISTORY_ENTRIES = 20;

export function createHistoryEntryFromBaseline(
  baseline: PTBaselineAssessment
): AssessmentHistoryEntry {
  return {
    assessed_at: baseline.assessed_at || new Date().toISOString(),
    pt_mmt_quad: baseline.pt_mmt_quad ?? null,
    pt_mmt_hamstring: baseline.pt_mmt_hamstring ?? null,
    pt_mmt_hip_abd: baseline.pt_mmt_hip_abd ?? null,
    pt_mmt_hip_ext: baseline.pt_mmt_hip_ext ?? null,
    pt_mmt_calf: baseline.pt_mmt_calf ?? null,
    pt_arom_flex: baseline.pt_arom_flex ?? null,
    pt_prom_flex: baseline.pt_prom_flex ?? null,
    pt_func_pain_stairs: baseline.pt_func_pain_stairs ?? null,
    max_allowed_tier: baseline.max_allowed_tier ?? null,
    pt_deformity: baseline.pt_deformity ?? null,
    pt_lld_diff_cm: baseline.pt_lld?.diff_cm ?? null,
    ...(baseline.clinical_notes?.trim()
      ? { clinical_notes: baseline.clinical_notes.trim() }
      : {}),
  };
}

export function extractAssessmentHistory(
  baseline?: PTBaselineAssessment | null
): AssessmentHistoryEntry[] {
  if (!baseline || !Array.isArray(baseline.assessment_history)) {
    return [];
  }
  return baseline.assessment_history.filter(
    (item): item is AssessmentHistoryEntry =>
      Boolean(item) && typeof item === "object" && typeof item.assessed_at === "string"
  );
}

/**
 * Merges prior assessment snapshots with the newly saved assessment snapshot,
 * keeping chronological newest-first order up to 20 entries.
 */
export function buildMergedAssessmentHistory(
  previousBaseline: PTBaselineAssessment | null | undefined,
  nextBaseline: PTBaselineAssessment
): AssessmentHistoryEntry[] {
  const existingFromNext = extractAssessmentHistory(nextBaseline);
  const existingFromPrev = extractAssessmentHistory(previousBaseline);
  const merged = [...existingFromNext];

  // If the previous baseline had a recorded assessment that isn't yet captured in history, preserve it too
  if (previousBaseline && previousBaseline.assessed_at) {
    const prevSnapshot = createHistoryEntryFromBaseline(previousBaseline);
    if (
      !existingFromPrev.some((e) => e.assessed_at === prevSnapshot.assessed_at)
    ) {
      merged.push(prevSnapshot);
    }
  }
  for (const prevItem of existingFromPrev) {
    if (!merged.some((e) => e.assessed_at === prevItem.assessed_at)) {
      merged.push(prevItem);
    }
  }

  const currentSnapshot = createHistoryEntryFromBaseline(nextBaseline);
  const deduped = merged.filter(
    (entry) => entry.assessed_at !== currentSnapshot.assessed_at
  );
  deduped.unshift(currentSnapshot);

  deduped.sort((a, b) => b.assessed_at.localeCompare(a.assessed_at));
  return deduped.slice(0, MAX_HISTORY_ENTRIES);
}
