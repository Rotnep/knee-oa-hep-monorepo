import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import rawExercisesV2 from "../src/exercises.json";
import {
  CONSERVATIVE_DEFAULTS,
  EXERCISE_DETAILS,
  evaluateKneeOAHEP,
  getAllExercises,
  getDecisionTreeModel,
  getExerciseById,
  resolveBaselineWithDefaults,
  validateDailyCheckIn,
  validatePTBaseline,
  type ClientDailyCheckIn,
  type DecisionTreeLeafNode,
  type DecisionTreeSplitNode,
  type ExerciseTier,
  type KneeZone,
  type PTBaselineAssessment,
  type SymptomQuality,
} from "../src/index";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CSV_PATH = path.resolve(__dirname, "../data/knee_hep_xy_train.csv");

function parseTrainingCsv(): Array<Record<string, string>> {
  const raw = fs.readFileSync(CSV_PATH, "utf8").replace(/^\uFEFF/, "");
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const headers = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const cells = line.split(",");
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = cells[idx] ?? "";
    });
    return record;
  });
}

function makeCheckIn(
  overrides: Partial<ClientDailyCheckIn> = {}
): ClientDailyCheckIn {
  return {
    log_id: "log_test_001",
    patient_id: "pat_test_001",
    date: "2026-12-07",
    pain_zones: ["medial"],
    nprs: 2,
    symptom_qualities: ["dull"],
    red_flag_fever: false,
    red_flag_severe_night_pain: false,
    acute_swelling_warmth: false,
    completed_exercise_ids: [],
    ...overrides,
  };
}

function makeBaseline(
  overrides: Partial<PTBaselineAssessment> = {}
): PTBaselineAssessment {
  return {
    patient_id: "pat_test_001",
    assessed_at: "2026-12-07T08:00:00.000Z",
    condition_id: "knee_oa",
    affected_side: "right",
    pt_mmt_quad: 4,
    pt_arom_flex: 120,
    pt_prom_flex: 125,
    pt_muscle_tight: "mild",
    pt_func_pain_stairs: 2,
    max_allowed_tier: 4,
    pt_body_chart_findings: [],
    ...overrides,
  };
}

describe("Official CSV Dataset Fidelity (knee_hep_xy_train.csv)", () => {
  it("matches all 20/20 rows (100%) of knee_hep_xy_train.csv", () => {
    const rows = parseTrainingCsv();
    expect(rows).toHaveLength(20);

    const targetCols = Object.keys(rows[0]).filter((k) =>
      k.startsWith("y_ex_")
    );
    expect(targetCols).toHaveLength(14);

    for (const row of rows) {
      const pid = row.patient_id;
      const nprs = Number(row.pt_nprs);
      const painArea = row.pt_pain_area as KneeZone;
      const symptoms: SymptomQuality[] = [];
      if (Number(row.pat_feel_sharp) === 1) symptoms.push("sharp");
      if (Number(row.pat_feel_dull) === 1) symptoms.push("dull");
      if (Number(row.pat_feel_tight) === 1) symptoms.push("tight");
      if (Number(row.pat_feel_numb) === 1) symptoms.push("numb");
      if (Number(row.pat_feel_radiating) === 1) symptoms.push("radiating");

      const baseline: PTBaselineAssessment = {
        patient_id: `csv_pat_${pid}`,
        condition_id: "knee_oa",
        affected_side: "right",
        pt_mmt_quad: Number(row.pt_mmt_quad),
        pt_arom_flex: Number(row.pt_arom_flex),
        pt_prom_flex: Number(row.pt_prom_flex),
        pt_muscle_tight: Number(row.pt_muscle_tight) === 1 ? "moderate" : "none",
        pt_func_pain_stairs: Number(row.pt_func_pain_stairs) === 1 ? 5 : 0,
        max_allowed_tier: 4,
        pt_body_chart_findings: [
          {
            zone: painArea,
            side: "right",
            finding_type: "pain",
          },
        ],
      };

      const checkIn: ClientDailyCheckIn = {
        log_id: `csv_log_${pid}`,
        patient_id: `csv_pat_${pid}`,
        date: "2026-12-07",
        pain_zones: [painArea],
        nprs,
        symptom_qualities: symptoms,
        red_flag_fever: Number(row.pat_fever) === 1,
        red_flag_severe_night_pain: Number(row.pat_night_pain) === 1,
        acute_swelling_warmth: false,
        completed_exercise_ids: [],
      };

      const expectedIds = targetCols
        .filter((col) => Number(row[col]) === 1)
        .map((col) => col.slice(2))
        .sort();

      const res = evaluateKneeOAHEP(baseline, checkIn);

      if (pid === "1" || pid === "3") {
        expect(res.status).toBe("LOCK_HEP");
        expect(res.safety_gate.passed).toBe(false);
        expect(res.recommended_exercises).toEqual([]);
        expect(expectedIds).toEqual([]);
      } else if (pid === "2") {
        expect(res.status).toBe("REFER_PT_REASSESS");
        expect(res.safety_gate.passed).toBe(false);
        expect(res.recommended_exercises).toEqual([]);
        expect(expectedIds).toEqual([]);
      } else {
        expect(res.status).toBe("CLEARED");
        expect(res.safety_gate.passed).toBe(true);
        const actualIds = res.recommended_exercises.map((e) => e.id).sort();
        expect(actualIds).toEqual(expectedIds);
      }
    }
  });

  it("falls back to pt_body_chart_findings zones when checkIn.pain_zones is empty (e.g. NPRS=0 row 20)", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({
        pt_mmt_quad: 5.0,
        pt_arom_flex: 135,
        pt_prom_flex: 140,
        pt_muscle_tight: "none",
        pt_func_pain_stairs: 0,
        max_allowed_tier: 4,
        pt_body_chart_findings: [
          {
            id: "finding_1",
            zone: "medial",
            side: "right",
            finding_type: "pain",
          },
        ],
      }),
      makeCheckIn({
        nprs: 0,
        pain_zones: [],
        symptom_qualities: [],
      })
    );

    expect(res.status).toBe("CLEARED");
    expect(res.safety_gate.passed).toBe(true);
    expect(res.feature_vector.pt_pain_area_medial).toBe(1);
    expect(res.recommended_exercises.map((e) => e.id).sort()).toEqual([
      "ex_ckc_split_squat_assisted",
      "ex_hip_monster_walk",
    ]);
  });
});

describe("@knee-oa/core-engine clinical library & tree integrity", () => {
  it("exposes all 14 exercises with bilingual enrichment and valid dosage badges", () => {
    const all = getAllExercises();
    expect(all).toHaveLength(14);
    expect(rawExercisesV2.exercises).toHaveLength(14);

    for (const ex of all) {
      expect(EXERCISE_DETAILS[ex.id]).toBeDefined();
      expect(ex.image_url).toMatch(/^data:image\/svg\+xml/);
      expect(ex.image_alt_th.trim().length).toBeGreaterThan(5);
      expect(ex.image_alt_en.trim().length).toBeGreaterThan(5);
      expect(ex.precaution_th.trim().length).toBeGreaterThan(5);
      expect(ex.steps_th.length).toBeGreaterThanOrEqual(3);
      expect(ex.steps_th.length).toBeLessThanOrEqual(4);
      expect(ex.steps_en.length).toBeGreaterThanOrEqual(3);
      expect(ex.steps_en.length).toBeLessThanOrEqual(4);
      expect(ex.dosage_badges.reps_th.length).toBeGreaterThan(0);
      expect(ex.dosage_badges.reps_en.length).toBeGreaterThan(0);
      expect(ex.dosage_badges.sets_th.length).toBeGreaterThan(0);
      expect(ex.dosage_badges.sets_en.length).toBeGreaterThan(0);
      expect(ex.dosage_badges.hold_th.length).toBeGreaterThan(0);
      expect(ex.dosage_badges.hold_en.length).toBeGreaterThan(0);
      expect(ex.dosage_badges.freq_th.length).toBeGreaterThan(0);
      expect(ex.dosage_badges.freq_en.length).toBeGreaterThan(0);
      expect(getExerciseById(ex.id)?.id).toBe(ex.id);
    }
    expect(getExerciseById("non_existent_id")).toBeUndefined();
  });

  it("covers all 14 exercises across CART decision_tree_model.json leaves with valid node references", () => {
    const model = getDecisionTreeModel();
    expect(model.trained_from).toContain("knee_hep_xy_train.csv");
    expect(model.nodes[model.root_node_id]).toBeDefined();

    const coveredExerciseIds = new Set<string>();
    const allExerciseIds = new Set(getAllExercises().map((e) => e.id));

    for (const node of Object.values(model.nodes)) {
      if (node.type === "split") {
        const splitNode = node as DecisionTreeSplitNode;
        expect(splitNode.operator).toBe("<=");
        expect(model.nodes[splitNode.left]).toBeDefined();
        expect(model.nodes[splitNode.right]).toBeDefined();
        expect(model.features).toContain(splitNode.feature);
      } else {
        const leaf = node as DecisionTreeLeafNode;
        expect(leaf.primary_exercise_ids.length).toBeGreaterThanOrEqual(2);
        expect(leaf.primary_exercise_ids.length).toBeLessThanOrEqual(3);
        for (const id of leaf.primary_exercise_ids) {
          expect(allExerciseIds.has(id)).toBe(true);
          coveredExerciseIds.add(id);
        }
        for (const id of leaf.fallback_exercise_ids) {
          expect(allExerciseIds.has(id)).toBe(true);
        }
      }
    }

    expect(coveredExerciseIds.size).toBe(14);
    for (const id of allExerciseIds) {
      expect(coveredExerciseIds.has(id)).toBe(true);
    }
  });
});

describe("Stage 1 Safety Gate: LOCK_HEP & REFER_PT_REASSESS", () => {
  it("triggers LOCK_HEP on red_flag_fever regardless of low NPRS or high max_allowed_tier", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({ max_allowed_tier: 4 }),
      makeCheckIn({ nprs: 1, red_flag_fever: true })
    );

    expect(res.status).toBe("LOCK_HEP");
    expect(res.safety_gate.passed).toBe(false);
    expect(res.recommended_exercises).toEqual([]);
    expect(res.decision_path).toEqual([]);
    expect(res.leaf_node_id).toBeNull();
    expect(res.safety_gate.triggered_factors).toContain("red_flag_fever");
    expect(res.safety_gate.guidance_th).toBe(
      rawExercisesV2.safety_gates.red_flag.guidance_th
    );
    expect(res.safety_gate.guidance_en).toBe(
      rawExercisesV2.safety_gates.red_flag.guidance_en
    );
  });

  it("triggers LOCK_HEP on red_flag_severe_night_pain", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({ max_allowed_tier: 4 }),
      makeCheckIn({ nprs: 3, red_flag_severe_night_pain: true })
    );

    expect(res.status).toBe("LOCK_HEP");
    expect(res.safety_gate.passed).toBe(false);
    expect(res.recommended_exercises).toEqual([]);
    expect(res.decision_path).toEqual([]);
    expect(res.leaf_node_id).toBeNull();
    expect(res.safety_gate.triggered_factors).toContain(
      "red_flag_severe_night_pain"
    );
  });

  it.each([7, 8, 9, 10])(
    "triggers LOCK_HEP for severe pain nprs=%i even when max_allowed_tier=4",
    (nprs) => {
      const res = evaluateKneeOAHEP(
        makeBaseline({ max_allowed_tier: 4 }),
        makeCheckIn({ nprs })
      );

      expect(res.status).toBe("LOCK_HEP");
      expect(res.safety_gate.passed).toBe(false);
      expect(res.recommended_exercises).toHaveLength(0);
      expect(res.decision_path).toHaveLength(0);
      expect(res.leaf_node_id).toBeNull();
      expect(res.safety_gate.triggered_factors).toContain("nprs >= 7");
    }
  );

  it("prioritizes LOCK_HEP over REFER_PT_REASSESS when both red flags and numb/radiating are present", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({ max_allowed_tier: 4 }),
      makeCheckIn({
        nprs: 8,
        red_flag_fever: true,
        symptom_qualities: ["numb", "radiating"],
      })
    );

    expect(res.status).toBe("LOCK_HEP");
    expect(res.safety_gate.passed).toBe(false);
    expect(res.safety_gate.rule_triggered).toBe("red_flag");
    expect(res.recommended_exercises).toEqual([]);
    expect(res.decision_path).toEqual([]);
    expect(res.leaf_node_id).toBeNull();
  });

  it("triggers REFER_PT_REASSESS on numb symptom quality", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({ max_allowed_tier: 4 }),
      makeCheckIn({ nprs: 3, symptom_qualities: ["numb"] })
    );

    expect(res.status).toBe("REFER_PT_REASSESS");
    expect(res.safety_gate.passed).toBe(false);
    expect(res.recommended_exercises).toEqual([]);
    expect(res.decision_path).toEqual([]);
    expect(res.leaf_node_id).toBeNull();
    expect(res.safety_gate.triggered_factors).toContain("symptom_numb");
    expect(res.safety_gate.guidance_th).toBe(
      rawExercisesV2.safety_gates.neuro_out_of_scope.guidance_th
    );
    expect(res.safety_gate.guidance_en).toBe(
      rawExercisesV2.safety_gates.neuro_out_of_scope.guidance_en
    );
  });

  it("triggers REFER_PT_REASSESS on radiating symptom quality", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({ max_allowed_tier: 3 }),
      makeCheckIn({ nprs: 4, symptom_qualities: ["dull", "radiating"] })
    );

    expect(res.status).toBe("REFER_PT_REASSESS");
    expect(res.safety_gate.passed).toBe(false);
    expect(res.recommended_exercises).toEqual([]);
    expect(res.decision_path).toEqual([]);
    expect(res.leaf_node_id).toBeNull();
    expect(res.safety_gate.triggered_factors).toContain("symptom_radiating");
  });

  it("handles acute_swelling_warmth with precaution banner, Tier 1 cap, and heel-slide exclusion", () => {
    const highCapSwelling = evaluateKneeOAHEP(
      makeBaseline({ max_allowed_tier: 4 }),
      makeCheckIn({ nprs: 2, acute_swelling_warmth: true })
    );

    expect(highCapSwelling.status).toBe("CLEARED");
    expect(highCapSwelling.safety_gate.passed).toBe(true);
    expect(highCapSwelling.safety_gate.precaution_acute_swelling).toBe(true);
    expect(highCapSwelling.safety_gate.precaution_message_th).toBeTruthy();
    expect(highCapSwelling.safety_gate.precaution_message_en).toBeTruthy();
    expect(highCapSwelling.pt_max_allowed_tier).toBe(4);
    expect(highCapSwelling.effective_max_tier).toBe(1);
    expect(highCapSwelling.recommended_exercises.length).toBeGreaterThanOrEqual(2);
    expect(highCapSwelling.recommended_exercises.length).toBeLessThanOrEqual(3);
    expect(
      highCapSwelling.recommended_exercises.every((ex) => ex.tier === 1)
    ).toBe(true);
    expect(
      highCapSwelling.recommended_exercises.some(
        (ex) => ex.id === "ex_knee_heel_slide"
      )
    ).toBe(false);

    // Specifically test NPRS=4 leaf whose primaries include ex_knee_heel_slide
    const modPainSwelling = evaluateKneeOAHEP(
      makeBaseline({ max_allowed_tier: 4 }),
      makeCheckIn({ nprs: 4, acute_swelling_warmth: true })
    );
    expect(modPainSwelling.status).toBe("CLEARED");
    expect(modPainSwelling.safety_gate.precaution_acute_swelling).toBe(true);
    expect(
      modPainSwelling.recommended_exercises.some(
        (ex) => ex.id === "ex_knee_heel_slide"
      )
    ).toBe(false);
    expect(
      modPainSwelling.recommended_exercises.every((ex) => ex.tier === 1)
    ).toBe(true);
    expect(modPainSwelling.recommended_exercises.length).toBeGreaterThanOrEqual(2);
  });
});

describe("Stage 2 CART Decision Tree & Strict max_allowed_tier Capping", () => {
  it.each([1, 2, 3, 4] as ExerciseTier[])(
    "enforces max_allowed_tier=%i strictly on high-capacity CSV row 19 profile",
    (tier) => {
      const res = evaluateKneeOAHEP(
        makeBaseline({
          pt_mmt_quad: 4.5,
          pt_arom_flex: 135,
          pt_prom_flex: 140,
          pt_muscle_tight: "none",
          pt_func_pain_stairs: 0,
          max_allowed_tier: tier,
        }),
        makeCheckIn({
          nprs: 1,
          pain_zones: ["anterior"],
          symptom_qualities: [],
        })
      );

      expect(res.status).toBe("CLEARED");
      expect(res.safety_gate.passed).toBe(true);
      expect(res.effective_max_tier).toBe(tier);
      expect(res.recommended_exercises.length).toBeGreaterThanOrEqual(2);
      expect(res.recommended_exercises.length).toBeLessThanOrEqual(3);
      expect(res.recommended_exercises.every((ex) => ex.tier <= tier)).toBe(
        true
      );

      if (tier === 4) {
        expect(res.was_tier_capped).toBe(false);
        expect(res.capped_out_exercises).toHaveLength(0);
        expect(res.recommended_exercises.map((e) => e.id)).toEqual([
          "ex_balance_tandem_stand",
          "ex_ckc_split_squat_assisted",
          "ex_hip_monster_walk",
        ]);
      } else {
        expect(res.was_tier_capped).toBe(true);
        expect(res.capped_out_exercises.length).toBeGreaterThan(0);
        expect(res.capped_out_exercises.every((ex) => ex.tier > tier)).toBe(
          true
        );
      }
    }
  );

  it("enforces max_allowed_tier=1 on Tier 2 and Tier 3 profiles cleanly", () => {
    const tier2ProfileCapped = evaluateKneeOAHEP(
      makeBaseline({
        pt_mmt_quad: 3.5,
        pt_arom_flex: 115,
        pt_prom_flex: 120,
        max_allowed_tier: 1,
      }),
      makeCheckIn({ nprs: 3, pain_zones: ["medial"], symptom_qualities: ["dull"] })
    );

    expect(tier2ProfileCapped.status).toBe("CLEARED");
    expect(tier2ProfileCapped.was_tier_capped).toBe(true);
    expect(tier2ProfileCapped.recommended_exercises.length).toBeGreaterThanOrEqual(2);
    expect(
      tier2ProfileCapped.recommended_exercises.every((ex) => ex.tier === 1)
    ).toBe(true);

    const tier3ProfileCapped = evaluateKneeOAHEP(
      makeBaseline({
        pt_mmt_quad: 4.0,
        pt_arom_flex: 125,
        pt_prom_flex: 130,
        max_allowed_tier: 2,
      }),
      makeCheckIn({ nprs: 2, pain_zones: ["anterior"], symptom_qualities: ["dull"] })
    );

    expect(tier3ProfileCapped.status).toBe("CLEARED");
    expect(tier3ProfileCapped.was_tier_capped).toBe(true);
    expect(tier3ProfileCapped.recommended_exercises.length).toBeGreaterThanOrEqual(2);
    expect(
      tier3ProfileCapped.recommended_exercises.every((ex) => ex.tier <= 2)
    ).toBe(true);
  });
});

describe("Conservative Defaults & Decision Path Explainability", () => {
  it("applies all 8 CONSERVATIVE_DEFAULTS when baseline is null, empty, or contains null fields", () => {
    const { resolved, applied_defaults } = resolveBaselineWithDefaults({
      patient_id: "pat_null_fields",
      affected_side: null,
      pt_mmt_quad: null,
      pt_arom_flex: null,
      pt_prom_flex: null,
      pt_muscle_tight: null,
      pt_func_pain_stairs: null,
      max_allowed_tier: null,
    });

    expect(resolved.condition_id).toBe(CONSERVATIVE_DEFAULTS.condition_id);
    expect(resolved.affected_side).toBe(CONSERVATIVE_DEFAULTS.affected_side);
    expect(resolved.pt_mmt_quad).toBe(CONSERVATIVE_DEFAULTS.pt_mmt_quad);
    expect(resolved.pt_arom_flex).toBe(CONSERVATIVE_DEFAULTS.pt_arom_flex);
    expect(resolved.pt_prom_flex).toBe(CONSERVATIVE_DEFAULTS.pt_prom_flex);
    expect(resolved.pt_muscle_tight).toBe(
      CONSERVATIVE_DEFAULTS.pt_muscle_tight
    );
    expect(resolved.pt_func_pain_stairs).toBe(
      CONSERVATIVE_DEFAULTS.pt_func_pain_stairs
    );
    expect(resolved.max_allowed_tier).toBe(
      CONSERVATIVE_DEFAULTS.max_allowed_tier
    );

    expect(applied_defaults).toHaveLength(8);
    for (const entry of applied_defaults) {
      expect(entry.field.length).toBeGreaterThan(0);
      expect(entry.display_value.length).toBeGreaterThan(0);
      expect(entry.reason_en.length).toBeGreaterThan(0);
      expect(entry.reason_th.length).toBeGreaterThan(0);
    }

    const fromNull = resolveBaselineWithDefaults(null);
    expect(fromNull.applied_defaults).toHaveLength(8);
  });

  it("preserves decimal MMT (3.5/4.5), zero/false values, and tier_rationale without applying defaults", () => {
    const { resolved, applied_defaults } = resolveBaselineWithDefaults({
      patient_id: "pat_decimal_zero",
      condition_id: "knee_oa",
      affected_side: "left",
      pt_mmt_quad: 3.5,
      pt_arom_flex: 0,
      pt_prom_flex: 0,
      pt_muscle_tight: false,
      pt_func_pain_stairs: 0,
      max_allowed_tier: 2,
      tier_rationale: "Limited by anterior irritability",
    });

    expect(applied_defaults).toHaveLength(0);
    expect(resolved.pt_mmt_quad).toBe(3.5);
    expect(resolved.pt_arom_flex).toBe(0);
    expect(resolved.pt_prom_flex).toBe(0);
    expect(resolved.pt_muscle_tight_score).toBe(0);
    expect(resolved.pt_func_pain_stairs_score).toBe(0);
    expect(resolved.tier_rationale).toBe("Limited by anterior irritability");
  });

  it("produces consistent explainable decision_path matching CART model traversal across all 14 leaves", () => {
    const model = getDecisionTreeModel();
    const rows = parseTrainingCsv().filter(
      (r) =>
        Number(r.pat_fever) === 0 &&
        Number(r.pat_night_pain) === 0 &&
        Number(r.pt_nprs) < 7 &&
        Number(r.pat_feel_numb) === 0 &&
        Number(r.pat_feel_radiating) === 0
    );

    const visitedLeaves = new Set<string>();

    for (const row of rows) {
      const painArea = row.pt_pain_area as KneeZone;
      const symptoms: SymptomQuality[] = [];
      if (Number(row.pat_feel_sharp) === 1) symptoms.push("sharp");
      if (Number(row.pat_feel_dull) === 1) symptoms.push("dull");
      if (Number(row.pat_feel_tight) === 1) symptoms.push("tight");

      const res = evaluateKneeOAHEP(
        makeBaseline({
          pt_mmt_quad: Number(row.pt_mmt_quad),
          pt_arom_flex: Number(row.pt_arom_flex),
          pt_prom_flex: Number(row.pt_prom_flex),
          pt_muscle_tight:
            Number(row.pt_muscle_tight) === 1 ? "moderate" : "none",
          pt_func_pain_stairs: Number(row.pt_func_pain_stairs) === 1 ? 5 : 0,
          max_allowed_tier: 4,
        }),
        makeCheckIn({
          nprs: Number(row.pt_nprs),
          pain_zones: [painArea],
          symptom_qualities: symptoms,
        })
      );

      expect(res.status).toBe("CLEARED");
      expect(res.leaf_node_id).toBeTruthy();
      expect(res.decision_path.length).toBeGreaterThan(0);
      visitedLeaves.add(res.leaf_node_id as string);

      let cursor = model.root_node_id;
      for (const step of res.decision_path) {
        const node = model.nodes[cursor] as DecisionTreeSplitNode;
        expect(node.type).toBe("split");
        expect(step.node_id).toBe(node.node_id);
        expect(step.operator).toBe("<=");
        expect(step.threshold).toBe(node.threshold);
        const expectedBranch =
          step.actual_value <= step.threshold ? "left" : "right";
        expect(step.branch).toBe(expectedBranch);
        expect(step.rationale_en.length).toBeGreaterThan(0);
        expect(step.rationale_th.length).toBeGreaterThan(0);
        cursor = step.branch === "left" ? node.left : node.right;
      }
      expect(cursor).toBe(res.leaf_node_id);
    }

    const totalLeaves = Object.values(model.nodes).filter(
      (n) => n.type === "leaf"
    ).length;
    expect(visitedLeaves.size).toBe(totalLeaves);
  });
});

describe("Runtime Validators", () => {
  it("validates decimal MMT (3.5/4.5), null optional fields, and tier_rationale", () => {
    const ok = validatePTBaseline(
      makeBaseline({
        pt_mmt_quad: 3.5,
        affected_side: null,
        pt_arom_flex: null,
        pt_prom_flex: null,
        pt_muscle_tight: null,
        pt_func_pain_stairs: null,
        max_allowed_tier: null,
        tier_rationale: "Start low and progress as tolerated",
        pt_body_chart_findings: [
          {
            id: "f1",
            zone: "medial",
            side: "right",
            finding_type: "pain",
            severity: "mild",
          },
        ],
      })
    );
    expect(ok.valid).toBe(true);
    expect(ok.errors).toHaveLength(0);

    const bad = validatePTBaseline({
      patient_id: "",
      pt_mmt_quad: 7,
      pt_arom_flex: 190,
      max_allowed_tier: 5,
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(4);
  });

  it("validates valid daily check-ins (including created_at/updated_at) and rejects invalid NPRS or dates", () => {
    const ok = validateDailyCheckIn(
      makeCheckIn({
        created_at: "2026-12-07T06:00:00.000Z",
        updated_at: "2026-12-07T06:05:00.000Z",
      })
    );
    expect(ok.valid).toBe(true);
    expect(ok.errors).toHaveLength(0);

    const bad = validateDailyCheckIn({
      ...makeCheckIn(),
      date: "2026-02-30",
      nprs: 11,
      pain_zones: ["shoulder"],
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(3);
  });
});
