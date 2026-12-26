import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import rawExercisesV2 from "../src/exercises.json";
import {
  BODY_POSITIONS,
  CONTRACTION_TYPES,
  EXERCISE_DETAILS,
  EXERCISE_EQUIPMENT,
  JOINT_LOAD_LEVELS,
  MUSCLE_WORK_RANGES,
  WEIGHT_BEARING_LOADS,
  evaluateKneeOAHEP,
  evaluateVitalSigns,
  getAllExercises,
  getAlternativeExercises,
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
const V3_CSV_PATH = path.resolve(__dirname, "../data/knee_hep_xy_train_v3.csv");
const V4_CSV_PATH = path.resolve(__dirname, "../data/knee_hep_xy_train_v4.csv");

function parseCsvFile(csvPath: string): Array<Record<string, string>> {
  const raw = fs.readFileSync(csvPath, "utf8").replace(/^\uFEFF/, "");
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

describe("Official CSV Dataset Fidelity (knee_hep_xy_train.csv & v3)", () => {
  it("preserves 100% fidelity on all 20/20 rows of original knee_hep_xy_train.csv", () => {
    const rows = parseCsvFile(CSV_PATH);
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

  it("matches all 39/39 rows of v3 clinical dataset across 20 exercises & 5 MMT groups", () => {
    const rows = parseCsvFile(V3_CSV_PATH);
    expect(rows).toHaveLength(39);

    const targetCols = Object.keys(rows[0]).filter((k) =>
      k.startsWith("y_ex_")
    );
    expect(targetCols).toHaveLength(20);

    for (const row of rows) {
      const pid = row.patient_id;
      const painArea = row.pt_pain_area as KneeZone;
      const symptoms: SymptomQuality[] = [];
      if (Number(row.pat_feel_sharp) === 1) symptoms.push("sharp");
      if (Number(row.pat_feel_dull) === 1) symptoms.push("dull");
      if (Number(row.pat_feel_tight) === 1) symptoms.push("tight");
      if (Number(row.pat_feel_numb) === 1) symptoms.push("numb");
      if (Number(row.pat_feel_radiating) === 1) symptoms.push("radiating");

      let deformity: PTBaselineAssessment["pt_deformity"] = "none";
      if (Number(row.pt_deformity_varus_valgus) === 1) deformity = "varus";
      else if (Number(row.pt_deformity_flex_contracture) === 1) {
        deformity = "flexion_contracture";
      } else if (Number(row.pt_deformity_recurvatum) === 1) {
        deformity = "recurvatum";
      }

      let priority: PTBaselineAssessment["pt_primary_priority"] = null;
      if (Number(row.pt_priority_pain_relief) === 1) priority = "pain_relief";
      else if (Number(row.pt_priority_rom_mobility) === 1) priority = "rom_mobility";
      else if (Number(row.pt_priority_quad_strength) === 1) priority = "quad_strength";
      else if (Number(row.pt_priority_hip_hamstring) === 1) {
        priority = "hip_hamstring_strength";
      } else if (Number(row.pt_priority_functional_ckc) === 1) {
        priority = "functional_ckc";
      } else if (Number(row.pt_priority_balance) === 1) {
        priority = "balance_stability";
      }

      const baseline: PTBaselineAssessment = {
        patient_id: `csv3_pat_${pid}`,
        condition_id: "knee_oa",
        affected_side: "right",
        pt_mmt_quad: Number(row.pt_mmt_quad),
        pt_mmt_hamstring: Number(row.pt_mmt_hamstring),
        pt_mmt_hip_abd: Number(row.pt_mmt_hip_abd),
        pt_mmt_hip_ext: Number(row.pt_mmt_hip_ext),
        pt_mmt_calf: Number(row.pt_mmt_calf),
        pt_arom_flex: Number(row.pt_arom_flex),
        pt_prom_flex: Number(row.pt_prom_flex),
        pt_muscle_tight: Number(row.pt_muscle_tight) === 1 ? "moderate" : "none",
        pt_func_pain_stairs: Number(row.pt_func_pain_stairs) === 1 ? 5 : 0,
        pt_deformity: deformity,
        pt_lld:
          Number(row.pt_lld_significant) === 1
            ? { type: "true_structural", diff_cm: 2.0, shorter_side: "left" }
            : null,
        pt_surgical_history:
          Number(row.pt_post_op_recent) === 1
            ? { procedure: "tka", post_op_phase: "subacute", months_post_op: 2 }
            : null,
        pt_primary_priority: priority,
        max_allowed_tier: Number(row.pt_post_op_recent) === 1 ? 2 : 4,
      };

      const res = evaluateKneeOAHEP(baseline, {
        log_id: `csv3_log_${pid}`,
        patient_id: `csv3_pat_${pid}`,
        date: "2026-12-07",
        pain_zones: [painArea],
        nprs: Number(row.pt_nprs),
        symptom_qualities: symptoms,
        red_flag_fever: Number(row.pat_fever) === 1,
        red_flag_severe_night_pain: Number(row.pat_night_pain) === 1,
        acute_swelling_warmth: false,
        completed_exercise_ids: [],
      });

      const expectedIds = targetCols
        .filter((col) => Number(row[col]) === 1)
        .map((col) => col.slice(2))
        .sort();

      if (expectedIds.length === 0) {
        expect(res.status).not.toBe("CLEARED");
      } else {
        expect(res.status).toBe("CLEARED");
        expect(res.recommended_exercises.map((e) => e.id).sort()).toEqual(
          expectedIds
        );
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

describe("@knee-oa/core-engine 41-exercise Smart Library v2 & CART v3 integrity", () => {
  it("exposes all 41 exercises with biomechanics tags, lineage refs, SVG illustrations, and bilingual steps", () => {
    const all = getAllExercises();
    expect(all).toHaveLength(41);
    expect(rawExercisesV2.exercises).toHaveLength(41);
    const allIds = new Set(all.map((e) => e.id));

    const isolated = all.filter((e) => e.movement_type === "isolated");
    const compound = all.filter((e) => e.movement_type === "compound");
    expect(isolated.length).toBeGreaterThanOrEqual(20);
    expect(compound.length).toBeGreaterThanOrEqual(8);

    const homeGear = all.filter((e) =>
      ["none", "chair", "wall", "towel_pillow"].includes(e.equipment)
    );
    expect(homeGear.length).toBe(38);

    for (const ex of all) {
      expect(EXERCISE_DETAILS[ex.id]).toBeDefined();
      expect(["isolated", "compound"]).toContain(ex.movement_type);
      expect(["isometric", "okc", "ckc"]).toContain(ex.kinetic_chain);
      expect(ex.target_muscles.length).toBeGreaterThan(0);
      expect(MUSCLE_WORK_RANGES).toContain(ex.muscle_work_range);
      expect(ex.knee_flexion_arc_deg).toHaveLength(2);
      expect(ex.knee_flexion_arc_deg[0]).toBeLessThanOrEqual(
        ex.knee_flexion_arc_deg[1]
      );
      expect(EXERCISE_EQUIPMENT).toContain(ex.equipment);
      expect(BODY_POSITIONS).toContain(ex.body_position);
      expect(CONTRACTION_TYPES).toContain(ex.contraction_type);
      expect(JOINT_LOAD_LEVELS).toContain(ex.pfj_load);
      expect(WEIGHT_BEARING_LOADS).toContain(ex.wb_load);
      for (const ref of [
        ...(ex.progression_to ?? []),
        ...(ex.regression_to ?? []),
      ]) {
        expect(allIds.has(ref)).toBe(true);
      }
      expect(ex.image_url).toMatch(/^data:image\/svg\+xml/);
      expect(ex.image_alt_th.trim().length).toBeGreaterThan(5);
      expect(ex.image_alt_en.trim().length).toBeGreaterThan(5);
      expect(ex.precaution_th.trim().length).toBeGreaterThan(5);
      expect(ex.steps_th.length).toBeGreaterThanOrEqual(3);
      expect(ex.steps_en.length).toBeGreaterThanOrEqual(3);
      expect(getExerciseById(ex.id)?.id).toBe(ex.id);
    }
    expect(getExerciseById("non_existent_id")).toBeUndefined();
  });

  it("covers all 41 exercises and 39 features across CART decision_tree_model.json v4 leaves with missing_branch metadata", () => {
    const model = getDecisionTreeModel();
    expect(model.model_id).toContain("v4");
    expect(model.features).toHaveLength(39);
    expect(model.nodes[model.root_node_id]).toBeDefined();

    const coveredExerciseIds = new Set<string>();
    const allExerciseIds = new Set(getAllExercises().map((e) => e.id));

    for (const node of Object.values(model.nodes)) {
      if (node.type === "split") {
        const splitNode = node as DecisionTreeSplitNode;
        expect(splitNode.operator).toBe("<=");
        expect(["left", "right"]).toContain(splitNode.missing_branch);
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

    expect(coveredExerciseIds.size).toBe(41);
  });

  it("matches all 86/86 rows of v4 synthetic dataset across 41 exercises & 39 features", () => {
    const rows = parseCsvFile(V4_CSV_PATH);
    expect(rows).toHaveLength(86);

    const targetCols = Object.keys(rows[0]).filter((k) =>
      k.startsWith("y_ex_")
    );
    expect(targetCols).toHaveLength(41);

    for (const row of rows) {
      const pid = row.patient_id;
      const painArea = row.pt_pain_area as KneeZone;
      const symptoms: SymptomQuality[] = [];
      if (Number(row.pat_feel_sharp) === 1) symptoms.push("sharp");
      if (Number(row.pat_feel_dull) === 1) symptoms.push("dull");
      if (Number(row.pat_feel_tight) === 1) symptoms.push("tight");
      if (Number(row.pat_feel_numb) === 1) symptoms.push("numb");
      if (Number(row.pat_feel_radiating) === 1) symptoms.push("radiating");

      let deformity: PTBaselineAssessment["pt_deformity"] = "none";
      if (Number(row.pt_deformity_varus_valgus) === 1) deformity = "varus";
      else if (Number(row.pt_deformity_flex_contracture) === 1) {
        deformity = "flexion_contracture";
      } else if (Number(row.pt_deformity_recurvatum) === 1) {
        deformity = "recurvatum";
      }

      const activePriorities: NonNullable<PTBaselineAssessment["pt_primary_priority"]>[] = [];
      if (Number(row.pt_priority_pain_relief) === 1) activePriorities.push("pain_relief");
      if (Number(row.pt_priority_rom_mobility) === 1) activePriorities.push("rom_mobility");
      if (Number(row.pt_priority_quad_strength) === 1) activePriorities.push("quad_strength");
      if (Number(row.pt_priority_hip_hamstring) === 1) {
        activePriorities.push("hip_hamstring_strength");
      }
      if (Number(row.pt_priority_functional_ckc) === 1) {
        activePriorities.push("functional_ckc");
      }
      if (Number(row.pt_priority_balance) === 1) {
        activePriorities.push("balance_stability");
      }
      const priority = activePriorities[0] ?? null;
      const secondaryPriority = activePriorities[1] ?? null;

      const painfulRanges: NonNullable<PTBaselineAssessment["pt_painful_ranges"]> = [];
      if (Number(row.rom_pain_outer_range) === 1) painfulRanges.push("outer_range");
      if (Number(row.rom_pain_mid_range) === 1) painfulRanges.push("mid_range");
      if (Number(row.rom_pain_inner_range) === 1) painfulRanges.push("inner_range");
      if (Number(row.rom_pain_deep_flexion) === 1) painfulRanges.push("deep_flexion");

      const positionRestrictions: NonNullable<PTBaselineAssessment["pt_position_restrictions"]> = [];
      if (Number(row.ctx_avoid_standing) === 1) positionRestrictions.push("standing");
      if (Number(row.ctx_avoid_supine) === 1) positionRestrictions.push("supine");
      if (Number(row.ctx_avoid_prone) === 1) positionRestrictions.push("prone");

      const baseline: PTBaselineAssessment = {
        patient_id: `csv4_pat_${pid}`,
        condition_id: "knee_oa",
        affected_side: "right",
        pt_mmt_quad: Number(row.pt_mmt_quad),
        pt_mmt_hamstring: Number(row.pt_mmt_hamstring),
        pt_mmt_hip_abd: Number(row.pt_mmt_hip_abd),
        pt_mmt_hip_ext: Number(row.pt_mmt_hip_ext),
        pt_mmt_calf: Number(row.pt_mmt_calf),
        pt_arom_flex: Number(row.pt_arom_flex),
        pt_prom_flex: Number(row.pt_prom_flex),
        pt_muscle_tight: Number(row.pt_muscle_tight) === 1 ? "moderate" : "none",
        pt_func_pain_stairs: Number(row.pt_func_pain_stairs) === 1 ? 5 : 0,
        pt_deformity: deformity,
        pt_lld:
          Number(row.pt_lld_significant) === 1
            ? { type: "true_structural", diff_cm: 2.0, shorter_side: "left" }
            : null,
        pt_surgical_history:
          Number(row.pt_post_op_recent) === 1
            ? { procedure: "tka", post_op_phase: "subacute", months_post_op: 2 }
            : null,
        pt_primary_priority: priority,
        pt_secondary_priority: secondaryPriority,
        pt_painful_ranges: painfulRanges,
        pt_pain_free_flex_max_deg:
          Number(row.pt_pain_free_flex_limited) === 1 ? 70 : null,
        pt_available_equipment:
          Number(row.ctx_no_band_or_step) === 1
            ? ["none", "chair", "wall", "towel_pillow"]
            : null,
        pt_position_restrictions: positionRestrictions,
        max_allowed_tier: Number(row.pt_post_op_recent) === 1 ? 2 : 4,
      };

      const res = evaluateKneeOAHEP(baseline, {
        log_id: `csv4_log_${pid}`,
        patient_id: `csv4_pat_${pid}`,
        date: "2026-12-07",
        pain_zones: [painArea],
        nprs: Number(row.pt_nprs),
        symptom_qualities: symptoms,
        red_flag_fever: Number(row.pat_fever) === 1,
        red_flag_severe_night_pain: Number(row.pat_night_pain) === 1,
        acute_swelling_warmth: Number(row.pat_acute_swelling) === 1,
        completed_exercise_ids: [],
      });

      const expectedIds = targetCols
        .filter((col) => Number(row[col]) === 1)
        .map((col) => col.slice(2))
        .sort();

      if (expectedIds.length === 0) {
        expect(res.status, `v4 row ${pid}`).not.toBe("CLEARED");
      } else {
        expect(res.status, `v4 row ${pid}`).toBe("CLEARED");
        expect(res.recommended_exercises.map((e) => e.id).sort(), `v4 row ${pid}`).toEqual(
          expectedIds
        );
      }
    }
  });
});

describe("Vital Signs, Surgical & PT Absolute Stage 1 Safety Gate", () => {
  it("evaluates vital sign danger signs, caution signs, normal, and not_measured cleanly", () => {
    expect(evaluateVitalSigns(null).status).toBe("not_measured");
    expect(evaluateVitalSigns({}).status).toBe("not_measured");
    expect(
      evaluateVitalSigns({
        bp_systolic: 122,
        bp_diastolic: 78,
        heart_rate_bpm: 72,
        temp_c: 36.7,
        spo2_pct: 98,
        resp_rate_bpm: 16,
      }).status
    ).toBe("normal");

    const caution = evaluateVitalSigns({
      bp_systolic: 165,
      bp_diastolic: 95,
      spo2_pct: 93,
    });
    expect(caution.status).toBe("caution");
    expect(caution.caution_flags).toHaveLength(2);

    const danger = evaluateVitalSigns({
      bp_systolic: 186,
      bp_diastolic: 112,
      heart_rate_bpm: 128,
      temp_c: 38.4,
      spo2_pct: 89,
      resp_rate_bpm: 28,
    });
    expect(danger.status).toBe("danger");
    expect(danger.danger_flags.length).toBeGreaterThanOrEqual(4);
  });

  it("locks HEP on vital sign danger flag even when pain is 0 and max_allowed_tier=4", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({
        max_allowed_tier: 4,
        pt_vital_signs: { bp_systolic: 185, bp_diastolic: 108, spo2_pct: 90 },
      }),
      makeCheckIn({ nprs: 0 })
    );
    expect(res.status).toBe("LOCK_HEP");
    expect(res.safety_gate.rule_triggered).toBe("vital_sign_red_flag");
    expect(res.safety_gate.triggered_factors).toContain("vs_hypertensive_crisis");
    expect(res.safety_gate.triggered_factors).toContain("vs_hypoxia_danger");
    expect(res.recommended_exercises).toHaveLength(0);
  });

  it("caps Tier to 2 with clinical precaution when vital signs show caution", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({
        max_allowed_tier: 4,
        pt_vital_signs: { bp_systolic: 164, bp_diastolic: 94 },
        pt_primary_priority: "functional_ckc",
      }),
      makeCheckIn({ nprs: 2, pain_zones: ["medial"] })
    );
    expect(res.status).toBe("CLEARED");
    expect(res.effective_max_tier).toBe(2);
    expect(res.clinical_precautions_th.length).toBeGreaterThan(0);
    expect(res.recommended_exercises.every((ex) => ex.tier <= 2)).toBe(true);
  });

  it("triggers LOCK_HEP on PT Absolute Clinical Hold and Surgical Wound/DVT Flag", () => {
    const ptHold = evaluateKneeOAHEP(
      makeBaseline({
        max_allowed_tier: 4,
        pt_absolute: {
          clinical_hold: true,
          clinical_hold_reason: "Post-injection 48h rest",
        },
      }),
      makeCheckIn({ nprs: 1 })
    );
    expect(ptHold.status).toBe("LOCK_HEP");
    expect(ptHold.safety_gate.rule_triggered).toBe("pt_clinical_hold");
    expect(ptHold.safety_gate.triggers_en[0]).toContain("Post-injection 48h rest");
    expect(ptHold.recommended_exercises).toHaveLength(0);

    const woundFlag = evaluateKneeOAHEP(
      makeBaseline({
        max_allowed_tier: 3,
        pt_surgical_history: {
          procedure: "tka",
          post_op_phase: "acute_early",
          wound_or_dvt_flag: true,
        },
      }),
      makeCheckIn({ nprs: 2 })
    );
    expect(woundFlag.status).toBe("LOCK_HEP");
    expect(woundFlag.safety_gate.rule_triggered).toBe("surgical_red_flag");
    expect(woundFlag.recommended_exercises).toHaveLength(0);
  });

  it("triggers LOCK_HEP on fever/night pain/NPRS>=9, REFER_PT_REASSESS on numb/radiating, and handles NPRS 7-8 gentle trial vs auto-lock", () => {
    expect(
      evaluateKneeOAHEP(makeBaseline(), makeCheckIn({ red_flag_fever: true })).status
    ).toBe("LOCK_HEP");
    expect(
      evaluateKneeOAHEP(
        makeBaseline(),
        makeCheckIn({ red_flag_severe_night_pain: true })
      ).status
    ).toBe("LOCK_HEP");
    expect(
      evaluateKneeOAHEP(
        makeBaseline(),
        makeCheckIn({ symptom_qualities: ["numb"] })
      ).status
    ).toBe("REFER_PT_REASSESS");
    expect(
      evaluateKneeOAHEP(
        makeBaseline(),
        makeCheckIn({ symptom_qualities: ["radiating"] })
      ).status
    ).toBe("REFER_PT_REASSESS");

    // 1. NPRS 7 without red flags or initial-range pain -> CLEARED gentle Tier 1 unloaded trial (max 2)
    const gentle7 = evaluateKneeOAHEP(
      makeBaseline({ max_allowed_tier: 4 }),
      makeCheckIn({ nprs: 7, pain_zones: ["anterior"] })
    );
    expect(gentle7.status).toBe("CLEARED");
    expect(gentle7.effective_max_tier).toBe(1);
    expect(gentle7.recommended_exercises.length).toBeGreaterThanOrEqual(1);
    expect(gentle7.recommended_exercises.length).toBeLessThanOrEqual(2);
    expect(
      gentle7.recommended_exercises.every(
        (ex) => ex.tier === 1 && ex.wb_load === "unloaded" && ex.pfj_load === "low"
      )
    ).toBe(true);
    expect(
      gentle7.clinical_precautions_th.some((p) => p.includes("7/10"))
    ).toBe(true);

    // 2. NPRS 7 WITH outer_range (initial-range) pain -> LOCK_HEP
    const lockOuter7 = evaluateKneeOAHEP(
      makeBaseline(),
      makeCheckIn({ nprs: 7, painful_rom_ranges: ["outer_range"] })
    );
    expect(lockOuter7.status).toBe("LOCK_HEP");
    expect(lockOuter7.safety_gate.rule_triggered).toBe(
      "high_pain_no_safe_exercise"
    );
    expect(lockOuter7.recommended_exercises).toHaveLength(0);

    // 3. NPRS 8 WITH acute swelling -> LOCK_HEP
    const lockSwelling8 = evaluateKneeOAHEP(
      makeBaseline(),
      makeCheckIn({ nprs: 8, acute_swelling_warmth: true })
    );
    expect(lockSwelling8.status).toBe("LOCK_HEP");
    expect(lockSwelling8.safety_gate.rule_triggered).toBe(
      "high_pain_no_safe_exercise"
    );
    expect(lockSwelling8.recommended_exercises).toHaveLength(0);

    // 4. NPRS 9 -> always LOCK_HEP (red_flag)
    const lock9 = evaluateKneeOAHEP(makeBaseline(), makeCheckIn({ nprs: 9 }));
    expect(lock9.status).toBe("LOCK_HEP");
    expect(lock9.safety_gate.rule_triggered).toBe("red_flag");
    expect(lock9.recommended_exercises).toHaveLength(0);

    // 5. Zero suitable safe exercises under hard constraints -> LOCK_HEP (no unsafe bypass fallback!)
    const allExcludedHigh7 = evaluateKneeOAHEP(
      makeBaseline({
        pt_position_restrictions: [
          "supine",
          "side_lying",
          "prone",
          "seated",
          "standing",
        ],
      }),
      makeCheckIn({ nprs: 7, pain_zones: ["medial"] })
    );
    expect(allExcludedHigh7.status).toBe("LOCK_HEP");
    expect(allExcludedHigh7.safety_gate.rule_triggered).toBe(
      "high_pain_no_safe_exercise"
    );
    expect(allExcludedHigh7.recommended_exercises).toHaveLength(0);

    const noSuitableLow3 = evaluateKneeOAHEP(
      makeBaseline({
        pt_position_restrictions: [
          "supine",
          "side_lying",
          "prone",
          "seated",
          "standing",
        ],
      }),
      makeCheckIn({ nprs: 3, pain_zones: ["medial"] })
    );
    expect(noSuitableLow3.status).toBe("LOCK_HEP");
    expect(noSuitableLow3.safety_gate.rule_triggered).toBe(
      "no_suitable_exercise"
    );
    expect(noSuitableLow3.recommended_exercises).toHaveLength(0);
    expect(noSuitableLow3.decision_path.length).toBeGreaterThan(0);
    expect(
      getAlternativeExercises(
        "ex_knee_iso_quad",
        makeBaseline(),
        makeCheckIn({ nprs: 7, painful_rom_ranges: ["outer_range"] })
      )
    ).toEqual([]);
  });
});

describe("Blank-Safe Resolution & PT Absolute Exercise Overrides", () => {
  it("leaves omitted baseline fields strictly null (never injects fake 95°/100°/3/5) and routes via missing_branch", () => {
    const { resolved, applied_defaults, unmeasured_fields } =
      resolveBaselineWithDefaults({
        patient_id: "pat_blank_01",
      });

    expect(applied_defaults).toHaveLength(0);
    expect(resolved.affected_side).toBeNull();
    expect(resolved.pt_mmt_quad).toBeNull();
    expect(resolved.pt_mmt_hamstring).toBeNull();
    expect(resolved.pt_mmt_hip_abd).toBeNull();
    expect(resolved.pt_mmt_hip_ext).toBeNull();
    expect(resolved.pt_mmt_calf).toBeNull();
    expect(resolved.pt_arom_flex).toBeNull();
    expect(resolved.pt_prom_flex).toBeNull();
    expect(resolved.pt_muscle_tight).toBeNull();
    expect(resolved.pt_func_pain_stairs).toBeNull();
    expect(resolved.max_allowed_tier).toBeNull();
    expect(unmeasured_fields).toEqual(
      expect.arrayContaining(["pt_mmt_quad", "pt_arom_flex", "pt_prom_flex"])
    );

    const evalBlank = evaluateKneeOAHEP(
      { patient_id: "pat_blank_01" },
      makeCheckIn({ nprs: 2 })
    );
    expect(evalBlank.status).toBe("CLEARED");
    expect(evalBlank.applied_defaults).toHaveLength(0);
    expect(evalBlank.feature_vector.pt_mmt_quad).toBeNull();
    expect(evalBlank.feature_vector.pt_arom_flex).toBeNull();
    expect(evalBlank.decision_path.some((s) => s.was_missing)).toBe(true);
    expect(evalBlank.recommended_exercises.length).toBeGreaterThanOrEqual(2);
    expect(
      evalBlank.recommended_exercises.every((ex) => ex.tier <= 1)
    ).toBe(true);
  });

  it("enforces PT Absolute restrictions (isolated_only), exclusions, pinned-only override, and custom dosage", () => {
    // 1. Isolated-only movement restriction + exclude ex_knee_slr
    const isolatedRes = evaluateKneeOAHEP(
      makeBaseline({
        pt_mmt_quad: 4.0,
        pt_arom_flex: 125,
        pt_prom_flex: 130,
        max_allowed_tier: 4,
        pt_absolute: {
          movement_restriction: "isolated_only",
          excluded_exercise_ids: ["ex_knee_slr"],
        },
      }),
      makeCheckIn({ nprs: 2, pain_zones: ["medial"] })
    );
    expect(isolatedRes.status).toBe("CLEARED");
    expect(isolatedRes.pt_override_active).toBe(true);
    expect(
      isolatedRes.recommended_exercises.every(
        (ex) => ex.movement_type === "isolated"
      )
    ).toBe(true);
    expect(
      isolatedRes.recommended_exercises.some((ex) => ex.id === "ex_knee_slr")
    ).toBe(false);

    // 2. Absolute Manual Override (use_pinned_only + custom dosage)
    const manualRes = evaluateKneeOAHEP(
      makeBaseline({
        max_allowed_tier: 1,
        pt_absolute: {
          pinned_exercise_ids: ["ex_ankle_calf_raise", "ex_hip_sidelying_abd"],
          use_pinned_only: true,
          custom_dosage_by_exercise: {
            ex_ankle_calf_raise: {
              reps: "15 ครั้ง (PT กำหนด)",
              sets: "3 เซต",
              precaution_note: "จับราวจับสองมือทุกครั้ง",
            },
          },
        },
      }),
      makeCheckIn({ nprs: 3 })
    );
    expect(manualRes.status).toBe("CLEARED");
    expect(manualRes.pt_override_active).toBe(true);
    expect(manualRes.recommended_exercises.map((e) => e.id)).toEqual([
      "ex_ankle_calf_raise",
      "ex_hip_sidelying_abd",
    ]);
    expect(manualRes.recommended_exercises[0].pt_pinned).toBe(true);
    expect(manualRes.recommended_exercises[0].pt_custom_dosage_applied).toBe(true);
    expect(manualRes.recommended_exercises[0].dosage_badges.reps_th).toBe(
      "15 ครั้ง (PT กำหนด)"
    );
    expect(manualRes.recommended_exercises[0].dosage_badges.reps_en).toBe(
      "15 reps (PT prescribed)"
    );
    expect(manualRes.recommended_exercises[0].dosage_badges.sets_en).toBe(
      "3 sets"
    );
    expect(manualRes.recommended_exercises[0].precaution_th).toContain(
      "จับราวจับสองมือทุกครั้ง"
    );
  });
});

describe("Runtime Validators (v3 extended fields)", () => {
  it("validates 5 MMT fields, deformity, LLD, surgical, vital signs, priorities, and PT absolute orders", () => {
    const ok = validatePTBaseline(
      makeBaseline({
        pt_mmt_quad: 3.7,
        pt_mmt_hamstring: 3.3,
        pt_mmt_hip_abd: 4,
        pt_mmt_hip_ext: 4.5,
        pt_mmt_calf: 5,
        pt_deformity: "varus",
        pt_deformity_severity: "moderate",
        pt_lld: {
          type: "true_structural",
          right_cm: 85.5,
          left_cm: 84.0,
          diff_cm: 1.5,
          shorter_side: "left",
        },
        pt_surgical_history: {
          procedure: "tka",
          post_op_phase: "subacute",
          months_post_op: 2,
          wound_or_dvt_flag: false,
        },
        pt_vital_signs: {
          bp_systolic: 128,
          bp_diastolic: 80,
          heart_rate_bpm: 74,
          temp_c: 36.8,
          spo2_pct: 98,
          resp_rate_bpm: 16,
        },
        pt_primary_priority: "quad_strength",
        pt_movement_preference: "isolated",
        pt_absolute: {
          movement_restriction: "non_weight_bearing",
          pinned_exercise_ids: ["ex_knee_iso_quad"],
        },
      })
    );
    expect(ok.valid).toBe(true);
    expect(ok.errors).toHaveLength(0);

    const bad = validatePTBaseline({
      patient_id: "pat_1",
      pt_mmt_hamstring: 6,
      pt_vital_signs: { bp_systolic: 350, spo2_pct: 20 },
      pt_deformity: "invalid_val" as unknown as PTBaselineAssessment["pt_deformity"],
    });
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThanOrEqual(4);

    const otherDeformityOk = validatePTBaseline(
      makeBaseline({
        pt_deformity: "other",
        pt_deformity_severity: "moderate",
        pt_deformity_note: "Fixed patellar lateral tilt",
      })
    );
    expect(otherDeformityOk.valid).toBe(true);
  });

  it("validates daily check-in schema strictly including optional vital_signs", () => {
    const ok = validateDailyCheckIn(
      makeCheckIn({
        vital_signs: {
          bp_systolic: 124,
          bp_diastolic: 78,
          heart_rate_bpm: 72,
          temp_c: 36.6,
          spo2_pct: 98,
          resp_rate_bpm: 16,
        },
      })
    );
    expect(ok.valid).toBe(true);
    const bad = validateDailyCheckIn({ ...makeCheckIn(), nprs: 15, date: "2026-02-30" });
    expect(bad.valid).toBe(false);

    const badVitals = validateDailyCheckIn({
      ...makeCheckIn(),
      vital_signs: { bp_systolic: 320, temp_c: 49 },
    });
    expect(badVitals.valid).toBe(false);
    expect(badVitals.errors.some((e) => e.includes("vital_signs.bp_systolic"))).toBe(
      true
    );
    expect(badVitals.errors.some((e) => e.includes("vital_signs.temp_c"))).toBe(
      true
    );
  });
});

describe("Client Daily Vital Signs Safety Precedence & Other Deformity", () => {
  it("locks HEP when client-entered daily vital signs breach danger thresholds even if PT baseline was normal", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({
        pt_vital_signs: { bp_systolic: 120, bp_diastolic: 78, heart_rate_bpm: 72 },
      }),
      makeCheckIn({
        nprs: 2,
        vital_signs: { bp_systolic: 188, bp_diastolic: 112 },
      })
    );
    expect(res.status).toBe("LOCK_HEP");
    expect(res.safety_gate.rule_triggered).toBe("vital_sign_red_flag");
    expect(res.vital_signs_eval.status).toBe("danger");
  });

  it("caps at Tier 2 when client-entered daily vital signs are in caution range and gives precedence over stale baseline", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({
        max_allowed_tier: 4,
        pt_vital_signs: { temp_c: 38.4, bp_systolic: 122, bp_diastolic: 78 },
      }),
      makeCheckIn({
        nprs: 2,
        vital_signs: { temp_c: 36.7, bp_systolic: 164, bp_diastolic: 88 },
      })
    );
    expect(res.status).toBe("CLEARED");
    expect(res.vital_signs_eval.status).toBe("caution");
    expect(res.effective_max_tier).toBeLessThanOrEqual(2);
    expect(
      res.clinical_precautions_th.some((p) => p.includes("ความดันโลหิตค่อนข้างสูง"))
    ).toBe(true);
  });

  it("handles pt_deformity = 'other' safely with severe severity caution", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({
        max_allowed_tier: 3,
        pt_deformity: "other",
        pt_deformity_severity: "severe",
        pt_deformity_note: "Marked patellar maltracking",
      }),
      makeCheckIn({ nprs: 2 })
    );
    expect(res.status).toBe("CLEARED");
    expect(res.effective_max_tier).toBeLessThanOrEqual(2);
    expect(
      res.clinical_precautions_en.some((p) =>
        p.includes("Marked patellar maltracking")
      )
    ).toBe(true);
  });

  it("keeps feature_vector.pt_nprs null when checkIn is null so pending reports do not fabricate 0/10 pain", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({ max_allowed_tier: 2, pt_mmt_quad: 3 }),
      null
    );
    expect(res.status).toBe("CLEARED");
    expect(res.feature_vector.pt_nprs).toBeNull();
    expect(res.decision_path[0]?.feature).toBe("pt_nprs");
    expect(res.decision_path[0]?.was_missing).toBe(true);
    expect(res.decision_path[0]?.actual_value).toBeNull();
    expect(res.recommended_exercises.every((ex) => ex.tier <= 2)).toBe(true);
  });
});

describe("Phase 2 & 3: ROM Range Adaptation, Equipment/Position Filtering & Alternative Picker", () => {
  it("adapts away from inner-range exercises when PT or Client reports inner_range pain", () => {
    // Baseline + checkIn that normally selects Tier 3 inner-range exercises (e.g. ex_knee_terminal_ext_band / ex_ckc_wall_mini_squat)
    const ptAdapted = evaluateKneeOAHEP(
      makeBaseline({
        pt_mmt_quad: 3.5,
        pt_arom_flex: 115,
        pt_prom_flex: 120,
        pt_muscle_tight: "none",
        pt_func_pain_stairs: 2,
        max_allowed_tier: 4,
        pt_painful_ranges: ["inner_range"],
      }),
      makeCheckIn({ nprs: 3, pain_zones: ["anterior"] })
    );
    expect(ptAdapted.status).toBe("CLEARED");
    expect(ptAdapted.prescription_profile?.avoided_rom_ranges).toContain(
      "inner_range"
    );
    expect(
      ptAdapted.recommended_exercises.every(
        (ex) => ex.muscle_work_range !== "inner_range"
      )
    ).toBe(true);
    expect(
      ptAdapted.recommended_exercises.every(
        (ex) =>
          Boolean(ex.selection_reason_th?.trim()) &&
          Boolean(ex.selection_reason_en?.trim())
      )
    ).toBe(true);

    // Client-reported daily painful_rom_ranges merges seamlessly
    const clientAdapted = evaluateKneeOAHEP(
      makeBaseline({
        pt_mmt_quad: 3.5,
        pt_arom_flex: 115,
        pt_prom_flex: 120,
        pt_muscle_tight: "none",
        pt_func_pain_stairs: 2,
        max_allowed_tier: 4,
      }),
      makeCheckIn({
        nprs: 3,
        pain_zones: ["anterior"],
        painful_rom_ranges: ["inner_range"],
      })
    );
    expect(clientAdapted.status).toBe("CLEARED");
    expect(clientAdapted.prescription_profile?.avoided_rom_ranges).toContain(
      "inner_range"
    );
    expect(
      clientAdapted.recommended_exercises.every(
        (ex) => ex.muscle_work_range !== "inner_range"
      )
    ).toBe(true);
  });

  it("enforces deep_flexion and pt_pain_free_flex_max_deg caps", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({
        pt_mmt_quad: 4.0,
        pt_arom_flex: 120,
        pt_prom_flex: 125,
        max_allowed_tier: 3,
        pt_painful_ranges: ["deep_flexion"],
        pt_pain_free_flex_max_deg: 60,
      }),
      makeCheckIn({ nprs: 2, pain_zones: ["medial"] })
    );
    expect(res.status).toBe("CLEARED");
    expect(res.prescription_profile?.max_safe_flexion_deg).toBe(60);
    expect(
      res.recommended_exercises.every((ex) => ex.knee_flexion_arc_deg[1] <= 60)
    ).toBe(true);
  });

  it("filters out band/step exercises when restricted to bodyweight & household equipment", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({
        pt_mmt_quad: 5.0,
        pt_arom_flex: 135,
        pt_prom_flex: 140,
        pt_muscle_tight: "none",
        pt_func_pain_stairs: 0,
        max_allowed_tier: 4,
        pt_available_equipment: ["none", "chair", "wall", "towel_pillow"],
      }),
      makeCheckIn({ nprs: 0, pain_zones: [], symptom_qualities: [] })
    );
    expect(res.status).toBe("CLEARED");
    expect(res.feature_vector.ctx_no_band_or_step).toBe(1);
    expect(
      res.recommended_exercises.every((ex) =>
        ["none", "chair", "wall", "towel_pillow"].includes(ex.equipment)
      )
    ).toBe(true);
    expect(
      res.recommended_exercises.some((ex) => ex.id === "ex_hip_monster_walk")
    ).toBe(false);
  });

  it("avoids restricted body positions (e.g. supine & prone)", () => {
    const res = evaluateKneeOAHEP(
      makeBaseline({
        pt_mmt_quad: 3.0,
        pt_arom_flex: 100,
        pt_prom_flex: 105,
        max_allowed_tier: 2,
        pt_position_restrictions: ["supine", "prone"],
      }),
      makeCheckIn({ nprs: 3, pain_zones: ["medial"] })
    );
    expect(res.status).toBe("CLEARED");
    expect(res.recommended_exercises.length).toBeGreaterThanOrEqual(2);
    expect(
      res.recommended_exercises.every(
        (ex) => !["supine", "prone"].includes(ex.body_position)
      )
    ).toBe(true);
  });

  it("returns safe, constraint-respecting alternatives from getAlternativeExercises", () => {
    const alts = getAlternativeExercises(
      "ex_knee_saq",
      makeBaseline({
        pt_mmt_quad: 3.5,
        max_allowed_tier: 2,
        pt_painful_ranges: ["inner_range"],
        pt_available_equipment: ["none", "chair", "wall", "towel_pillow"],
      }),
      makeCheckIn({ nprs: 2, pain_zones: ["anterior"] })
    );
    expect(alts.length).toBeGreaterThanOrEqual(2);
    expect(alts.length).toBeLessThanOrEqual(5);
    expect(alts.some((opt) => opt.exercise.id === "ex_knee_saq")).toBe(false);
    expect(
      alts.every((opt) => opt.exercise.muscle_work_range !== "inner_range")
    ).toBe(true);
    expect(alts.every((opt) => opt.exercise.tier <= 2)).toBe(true);
    expect(
      alts.every((opt) => opt.reason_th.length > 5 && opt.reason_en.length > 5)
    ).toBe(true);
    expect(getAlternativeExercises("non_existent", makeBaseline(), null)).toEqual(
      []
    );
  });

  it("validates ROM range, flexion cap, equipment, and position fields strictly", () => {
    const okBase = validatePTBaseline(
      makeBaseline({
        pt_painful_ranges: ["inner_range", "deep_flexion"],
        pt_pain_free_flex_max_deg: 65,
        pt_available_equipment: ["none", "chair"],
        pt_position_restrictions: ["prone"],
      })
    );
    expect(okBase.valid).toBe(true);

    const badBase = validatePTBaseline(
      makeBaseline({
        pt_painful_ranges: ["invalid_range" as never],
        pt_pain_free_flex_max_deg: 180,
        pt_available_equipment: ["barbell" as never],
        pt_position_restrictions: ["handstand" as never],
      })
    );
    expect(badBase.valid).toBe(false);
    expect(badBase.errors.length).toBeGreaterThanOrEqual(4);

    const okCheckIn = validateDailyCheckIn(
      makeCheckIn({ painful_rom_ranges: ["inner_range", "outer_range"] })
    );
    expect(okCheckIn.valid).toBe(true);

    const badCheckIn = validateDailyCheckIn(
      makeCheckIn({ painful_rom_ranges: ["weird_range" as never] })
    );
    expect(badCheckIn.valid).toBe(false);
  });

  it("includes 5 lying/side-lying hip abduction & adduction exercises and surfaces them when standing is restricted", () => {
    const newIds = [
      "ex_hip_iso_add_squeeze",
      "ex_hip_supine_abd_slide",
      "ex_hip_sidelying_abd_bent",
      "ex_hip_sidelying_iso_add",
      "ex_hip_sidelying_add",
    ] as const;

    for (const id of newIds) {
      const ex = getExerciseById(id);
      expect(ex).toBeDefined();
      expect(["supine", "side_lying"]).toContain(ex!.body_position);
      expect(["none", "towel_pillow"]).toContain(ex!.equipment);
      expect(ex!.movement_type).toBe("isolated");
      expect(ex!.pfj_load).toBe("low");
      expect(ex!.wb_load).toBe("unloaded");
      expect(ex!.image_url).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
      expect(ex!.steps_th.length).toBeGreaterThanOrEqual(3);
      expect(ex!.steps_en.length).toBeGreaterThanOrEqual(3);
      expect(
        ex!.target_muscles.some(
          (m) => m === "hip_abductors" || m === "hip_adductors"
        )
      ).toBe(true);
    }

    // Check bidirectional lineage updates on existing exercises (no duplicates)
    const isoAbd = getExerciseById("ex_hip_iso_abd")!;
    expect(isoAbd.progression_to).toContain("ex_hip_supine_abd_slide");
    expect(isoAbd.progression_to).toContain("ex_hip_sidelying_abd_bent");
    expect(new Set(isoAbd.progression_to).size).toBe(
      isoAbd.progression_to!.length
    );

    const sideAbd = getExerciseById("ex_hip_sidelying_abd")!;
    expect(sideAbd.regression_to).toContain("ex_hip_sidelying_abd_bent");
    expect(sideAbd.regression_to).toContain("ex_hip_supine_abd_slide");
    expect(new Set(sideAbd.regression_to).size).toBe(
      sideAbd.regression_to!.length
    );

    // Alternatives for standing hip abduction with standing restricted surface lying/side-lying hip exercises
    const alts = getAlternativeExercises(
      "ex_hip_standing_abd",
      makeBaseline({
        pt_mmt_hip_abd: 3,
        max_allowed_tier: 2,
        pt_primary_priority: "hip_hamstring_strength",
        pt_position_restrictions: ["standing"],
      }),
      makeCheckIn({ nprs: 2, pain_zones: ["medial"] })
    );
    expect(alts.length).toBeGreaterThanOrEqual(2);
    expect(
      alts.every((opt) =>
        ["supine", "side_lying", "prone", "seated"].includes(
          opt.exercise.body_position
        )
      )
    ).toBe(true);
    expect(
      alts.some(
        (opt) =>
          opt.exercise.body_position === "side_lying" ||
          opt.exercise.body_position === "supine"
      )
    ).toBe(true);

    // Prescription profile ranks hip_adductors when hip_hamstring_strength is prioritized
    // and respects standing position restriction cleanly
    const restrictedPlan = evaluateKneeOAHEP(
      makeBaseline({
        pt_mmt_quad: 4.0,
        pt_mmt_hip_abd: 3.0,
        pt_arom_flex: 120,
        pt_prom_flex: 125,
        max_allowed_tier: 2,
        pt_primary_priority: "hip_hamstring_strength",
        pt_position_restrictions: ["standing"],
      }),
      makeCheckIn({ nprs: 2, pain_zones: ["medial"] })
    );
    expect(restrictedPlan.status).toBe("CLEARED");
    expect(
      restrictedPlan.prescription_profile?.target_muscles_ranked
    ).toContain("hip_adductors");
    expect(
      restrictedPlan.recommended_exercises.every(
        (ex) => ex.body_position !== "standing"
      )
    ).toBe(true);
    expect(
      restrictedPlan.recommended_exercises.some((ex) =>
        ["supine", "side_lying"].includes(ex.body_position)
      )
    ).toBe(true);
  });

  it("validates client body_chart_findings and triggers REFER_PT_REASSESS on body chart numbness", () => {
    const validCheckIn = validateDailyCheckIn(
      makeCheckIn({
        pain_zones: ["medial", "anterior"],
        body_chart_findings: [
          {
            zone: "medial",
            side: "right",
            finding_type: "swelling",
            severity: "moderate",
            note: "Mild effusion",
          },
          {
            zone: "anterior",
            side: "left",
            finding_type: "pain",
            severity: "mild",
          },
        ],
      })
    );
    expect(validCheckIn.valid).toBe(true);

    const invalidCheckIn = validateDailyCheckIn(
      makeCheckIn({
        body_chart_findings: [
          {
            zone: "invalid_zone" as never,
            finding_type: "bruising" as never,
          },
        ],
      })
    );
    expect(invalidCheckIn.valid).toBe(false);
    expect(invalidCheckIn.errors.length).toBeGreaterThanOrEqual(2);

    const neuroEval = evaluateKneeOAHEP(
      makeBaseline({ max_allowed_tier: 3 }),
      makeCheckIn({
        nprs: 2,
        pain_zones: ["lateral"],
        symptom_qualities: ["dull"],
        body_chart_findings: [
          {
            zone: "lateral",
            side: "right",
            finding_type: "numbness",
            severity: "moderate",
          },
        ],
      })
    );
    expect(neuroEval.status).toBe("REFER_PT_REASSESS");
    expect(neuroEval.safety_gate.rule_triggered).toBe("neuro_out_of_scope");
    expect(neuroEval.safety_gate.triggered_factors).toContain("symptom_numb");
  });
});
