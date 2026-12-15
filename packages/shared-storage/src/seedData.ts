import {
  evaluateKneeOAHEP,
  type ClientDailyCheckIn,
  type PTBaselineAssessment,
} from "@knee-oa/core-engine";
import type { DailyLogRecord, PatientBundle, PatientProfile } from "./repository";

/**
 * Formats a Date into YYYY-MM-DD in the local calendar timezone (never UTC-shifted).
 */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Returns a YYYY-MM-DD string shifted by `offsetDays` from `baseDate` in local time.
 */
export function getRelativeLocalDateString(
  offsetDays: number,
  baseDate: Date = new Date()
): string {
  const local = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + offsetDays
  );
  return getLocalDateString(local);
}

/**
 * Parses a YYYY-MM-DD string into a local Date at midnight, or returns null if invalid.
 */
export function parseLocalDateString(ymd: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() + 1 !== month ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

function buildSeedLog(
  baseline: PTBaselineAssessment,
  draft: Omit<ClientDailyCheckIn, "completed_exercise_ids">,
  completionMode: "all" | "partial" | "none"
): DailyLogRecord {
  const placeholderCheckin: ClientDailyCheckIn = {
    ...draft,
    completed_exercise_ids: [],
  };
  const inference = evaluateKneeOAHEP(baseline, placeholderCheckin);
  const recommendedIds = inference.recommended_exercises.map((ex) => ex.id);

  let completed_exercise_ids: string[] = [];
  if (inference.status === "CLEARED" && recommendedIds.length > 0) {
    if (completionMode === "all") {
      completed_exercise_ids = [...recommendedIds];
    } else if (completionMode === "partial") {
      completed_exercise_ids = recommendedIds.slice(
        0,
        Math.max(1, recommendedIds.length - 1)
      );
    }
  }

  return {
    checkin: {
      ...draft,
      completed_exercise_ids,
    },
    inference,
  };
}

export function createSeedBundles(referenceDate: Date = new Date()): PatientBundle[] {
  const createdBase = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - 14,
    9,
    0,
    0
  ).toISOString();
  const assessedBase = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - 7,
    10,
    30,
    0
  ).toISOString();
  const nowIso = referenceDate.toISOString();

  // Case A: Somchai Jaidee (67) - Cleared Tier 2, right medial Knee OA, gradual improvement 5 -> 4 -> 3
  const somchaiProfile: PatientProfile = {
    patient_id: "pat_somchai_01",
    full_name_th: "คุณสมชาย ใจดี",
    full_name_en: "Somchai Jaidee",
    age: 67,
    sex: "M",
    phone: "081-452-8891",
    condition_id: "knee_oa",
    created_at: createdBase,
    updated_at: nowIso,
  };

  const somchaiBaseline: PTBaselineAssessment = {
    patient_id: "pat_somchai_01",
    assessed_at: assessedBase,
    condition_id: "knee_oa",
    affected_side: "right",
    pt_mmt_quad: 3,
    pt_mmt_hamstring: 4,
    pt_mmt_hip_abd: 3.7,
    pt_mmt_hip_ext: 4,
    pt_mmt_calf: 4.5,
    pt_deformity: "none",
    pt_lld: { type: "none", diff_cm: 0 },
    pt_surgical_history: {
      procedure: "none",
      post_op_phase: null,
      wound_or_dvt_flag: false,
    },
    pt_vital_signs: {
      bp_systolic: 124,
      bp_diastolic: 78,
      heart_rate_bpm: 72,
      temp_c: 36.6,
      spo2_pct: 98,
      resp_rate_bpm: 16,
    },
    pt_primary_priority: "quad_strength",
    pt_movement_preference: "auto",
    pt_arom_flex: 112,
    pt_prom_flex: 118,
    pt_muscle_tight: "moderate",
    pt_func_pain_stairs: 4,
    max_allowed_tier: 2,
    pt_body_chart_findings: [
      {
        zone: "medial",
        side: "right",
        finding_type: "pain",
        severity: "moderate",
        note: "Medial joint line tenderness on palpation",
      },
      {
        zone: "anterior",
        side: "right",
        finding_type: "tightness",
        severity: "mild",
        note: "Mild peripatellar stiffness after sitting",
      },
    ],
    pt_symptom_summary:
      "Right medial knee aching during stair ascent and morning stiffness < 20 min.",
    pt_exam_extra: {
      crepitus: "mild",
      joint_effusion: "none",
      timed_up_and_go_sec: 11.4,
    },
    clinical_notes:
      "Cleared up to Tier 2 (quad/hip strengthening). Avoid deep squatting beyond 60 degrees.",
  };

  const somchaiHistorySpecs: Array<{
    offset: number;
    nprs: number;
    pain_zones: ClientDailyCheckIn["pain_zones"];
    symptom_qualities: ClientDailyCheckIn["symptom_qualities"];
    completion: "all" | "partial" | "none";
    daily_note?: string;
  }> = [
    {
      offset: 0,
      nprs: 3,
      pain_zones: ["medial", "anterior"],
      symptom_qualities: ["dull", "tight"],
      completion: "none",
      daily_note: "เช้านี้เข่าเบาลง เดินรอบบ้านได้สบายขึ้น",
    },
    {
      offset: -1,
      nprs: 3,
      pain_zones: ["medial", "anterior"],
      symptom_qualities: ["dull", "tight"],
      completion: "all",
    },
    {
      offset: -2,
      nprs: 4,
      pain_zones: ["medial"],
      symptom_qualities: ["dull"],
      completion: "all",
    },
    {
      offset: -3,
      nprs: 4,
      pain_zones: ["medial", "anterior"],
      symptom_qualities: ["dull", "tight"],
      completion: "partial",
    },
    {
      offset: -4,
      nprs: 4,
      pain_zones: ["medial"],
      symptom_qualities: ["dull", "tight"],
      completion: "all",
    },
    {
      offset: -5,
      nprs: 5,
      pain_zones: ["medial", "anterior"],
      symptom_qualities: ["dull", "tight"],
      completion: "all",
    },
    {
      offset: -6,
      nprs: 5,
      pain_zones: ["medial", "anterior"],
      symptom_qualities: ["dull", "tight"],
      completion: "partial",
    },
  ];

  const somchaiLogs: DailyLogRecord[] = somchaiHistorySpecs.map((spec, idx) => {
    const date = getRelativeLocalDateString(spec.offset, referenceDate);
    return buildSeedLog(
      somchaiBaseline,
      {
        log_id: `log_somchai_${date}_${idx}`,
        patient_id: somchaiProfile.patient_id,
        date,
        pain_zones: spec.pain_zones,
        nprs: spec.nprs,
        symptom_qualities: spec.symptom_qualities,
        red_flag_fever: false,
        red_flag_severe_night_pain: false,
        acute_swelling_warmth: false,
        daily_note: spec.daily_note,
      },
      spec.completion
    );
  });

  // Case B: Pranee Rakkhao (72) - LOCK_HEP Alert (acute flare NPRS 8, severe night pain, acute swelling/warmth)
  const praneeProfile: PatientProfile = {
    patient_id: "pat_pranee_02",
    full_name_th: "คุณปราณี รักษ์เข่า",
    full_name_en: "Pranee Rakkhao",
    age: 72,
    sex: "F",
    phone: "089-231-5540",
    condition_id: "knee_oa",
    created_at: createdBase,
    updated_at: nowIso,
  };

  const praneeBaseline: PTBaselineAssessment = {
    patient_id: "pat_pranee_02",
    assessed_at: assessedBase,
    condition_id: "knee_oa",
    affected_side: "bilateral",
    pt_mmt_quad: 3,
    pt_mmt_hamstring: 3.3,
    pt_mmt_hip_abd: 3,
    pt_mmt_hip_ext: 3.3,
    pt_mmt_calf: 4,
    pt_deformity: "varus",
    pt_deformity_severity: "mild",
    pt_deformity_note: "Mild bilateral medial joint space narrowing",
    pt_vital_signs: {
      bp_systolic: 142,
      bp_diastolic: 86,
      heart_rate_bpm: 78,
      temp_c: 36.8,
      spo2_pct: 97,
      resp_rate_bpm: 18,
    },
    pt_primary_priority: "pain_relief",
    pt_movement_preference: "isolated",
    pt_arom_flex: 98,
    pt_prom_flex: 105,
    pt_muscle_tight: "severe",
    pt_func_pain_stairs: 6,
    max_allowed_tier: 2,
    pt_body_chart_findings: [
      {
        zone: "diffuse",
        side: "bilateral",
        finding_type: "swelling",
        severity: "moderate",
        note: "History of recurrent bilateral effusion after prolonged standing",
      },
      {
        zone: "medial",
        side: "bilateral",
        finding_type: "pain",
        severity: "moderate",
      },
    ],
    pt_symptom_summary:
      "Bilateral knee OA with intermittent inflammatory flares; fatigued easily on stairs.",
    pt_exam_extra: {
      crepitus: "moderate",
      joint_effusion: "mild",
    },
    clinical_notes:
      "Monitor closely for acute inflammatory flares; cap at Tier 2 when symptoms are calm.",
  };

  const praneeHistorySpecs: Array<{
    offset: number;
    nprs: number;
    pain_zones: ClientDailyCheckIn["pain_zones"];
    symptom_qualities: ClientDailyCheckIn["symptom_qualities"];
    red_flag_severe_night_pain: boolean;
    acute_swelling_warmth: boolean;
    completion: "all" | "partial" | "none";
    daily_note?: string;
  }> = [
    {
      offset: 0,
      nprs: 8,
      pain_zones: ["diffuse"],
      symptom_qualities: ["sharp", "dull"],
      red_flag_severe_night_pain: true,
      acute_swelling_warmth: true,
      completion: "none",
      daily_note: "เมื่อคืนปวดเข่ามากจนตื่น รู้สึกเข่าบวมอุ่นทั่วทั้งข้อ",
    },
    {
      offset: -1,
      nprs: 5,
      pain_zones: ["anterior", "medial"],
      symptom_qualities: ["dull", "tight"],
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      completion: "all",
    },
    {
      offset: -2,
      nprs: 4,
      pain_zones: ["anterior", "medial"],
      symptom_qualities: ["dull", "tight"],
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      completion: "all",
    },
    {
      offset: -3,
      nprs: 5,
      pain_zones: ["medial"],
      symptom_qualities: ["dull"],
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      completion: "partial",
    },
    {
      offset: -4,
      nprs: 4,
      pain_zones: ["anterior", "medial"],
      symptom_qualities: ["dull", "tight"],
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      completion: "all",
    },
    {
      offset: -5,
      nprs: 5,
      pain_zones: ["anterior", "medial"],
      symptom_qualities: ["dull", "tight"],
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      completion: "all",
    },
    {
      offset: -6,
      nprs: 4,
      pain_zones: ["medial"],
      symptom_qualities: ["dull"],
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      completion: "all",
    },
  ];

  const praneeLogs: DailyLogRecord[] = praneeHistorySpecs.map((spec, idx) => {
    const date = getRelativeLocalDateString(spec.offset, referenceDate);
    return buildSeedLog(
      praneeBaseline,
      {
        log_id: `log_pranee_${date}_${idx}`,
        patient_id: praneeProfile.patient_id,
        date,
        pain_zones: spec.pain_zones,
        nprs: spec.nprs,
        symptom_qualities: spec.symptom_qualities,
        red_flag_fever: false,
        red_flag_severe_night_pain: spec.red_flag_severe_night_pain,
        acute_swelling_warmth: spec.acute_swelling_warmth,
        daily_note: spec.daily_note,
      },
      spec.completion
    );
  });

  // Case C: Wichai Mankong (65) - REFER_PT_REASSESS Alert (posterior + lateral, numb + radiating)
  const wichaiProfile: PatientProfile = {
    patient_id: "pat_wichai_03",
    full_name_th: "คุณวิชัย มั่นคง",
    full_name_en: "Wichai Mankong",
    age: 65,
    sex: "M",
    phone: "086-774-1209",
    condition_id: "knee_oa",
    created_at: createdBase,
    updated_at: nowIso,
  };

  const wichaiBaseline: PTBaselineAssessment = {
    patient_id: "pat_wichai_03",
    assessed_at: assessedBase,
    condition_id: "knee_oa",
    affected_side: "left",
    pt_mmt_quad: 4.0,
    pt_mmt_hamstring: 4.0,
    pt_mmt_hip_abd: 4.0,
    pt_mmt_hip_ext: 4.0,
    pt_mmt_calf: 4.5,
    pt_deformity: "none",
    pt_lld: { type: "none", diff_cm: 0 },
    pt_surgical_history: {
      procedure: "none",
      post_op_phase: null,
      wound_or_dvt_flag: false,
    },
    pt_vital_signs: {
      bp_systolic: 132,
      bp_diastolic: 82,
      heart_rate_bpm: 74,
      temp_c: 36.6,
      spo2_pct: 98,
      resp_rate_bpm: 16,
    },
    pt_primary_priority: "functional_ckc",
    pt_movement_preference: "auto",
    pt_arom_flex: 120,
    pt_prom_flex: 125,
    pt_muscle_tight: "mild",
    pt_func_pain_stairs: 3,
    max_allowed_tier: 3,
    pt_body_chart_findings: [
      {
        zone: "lateral",
        side: "left",
        finding_type: "pain",
        severity: "mild",
      },
      {
        zone: "posterior",
        side: "left",
        finding_type: "tightness",
        severity: "mild",
        note: "Mild hamstring tightness at end-range extension",
      },
    ],
    pt_symptom_summary:
      "Left knee mild lateral/posterior soreness; tolerating closed-kinetic-chain Tier 3 exercises well.",
    pt_exam_extra: {
      crepitus: "none",
      joint_effusion: "none",
    },
    clinical_notes:
      "Cleared up to Tier 3 CKC/balance. Screen promptly if radiating or neurological symptoms develop.",
  };

  const wichaiHistorySpecs: Array<{
    offset: number;
    nprs: number;
    pain_zones: ClientDailyCheckIn["pain_zones"];
    symptom_qualities: ClientDailyCheckIn["symptom_qualities"];
    completion: "all" | "partial" | "none";
    daily_note?: string;
  }> = [
    {
      offset: 0,
      nprs: 4,
      pain_zones: ["posterior", "lateral"],
      symptom_qualities: ["numb", "radiating"],
      completion: "none",
      daily_note: "วันนี้มีอาการชาและปวดร้าวจากด้านหลังเข่าลงไปที่น่อง",
    },
    {
      offset: -1,
      nprs: 3,
      pain_zones: ["lateral"],
      symptom_qualities: ["dull"],
      completion: "all",
    },
    {
      offset: -2,
      nprs: 4,
      pain_zones: ["lateral", "posterior"],
      symptom_qualities: ["dull", "tight"],
      completion: "all",
    },
    {
      offset: -3,
      nprs: 3,
      pain_zones: ["lateral"],
      symptom_qualities: ["dull"],
      completion: "all",
    },
    {
      offset: -4,
      nprs: 3,
      pain_zones: ["lateral"],
      symptom_qualities: ["dull"],
      completion: "partial",
    },
    {
      offset: -5,
      nprs: 4,
      pain_zones: ["lateral", "posterior"],
      symptom_qualities: ["dull", "tight"],
      completion: "all",
    },
    {
      offset: -6,
      nprs: 3,
      pain_zones: ["lateral"],
      symptom_qualities: ["dull"],
      completion: "all",
    },
  ];

  const wichaiLogs: DailyLogRecord[] = wichaiHistorySpecs.map((spec, idx) => {
    const date = getRelativeLocalDateString(spec.offset, referenceDate);
    return buildSeedLog(
      wichaiBaseline,
      {
        log_id: `log_wichai_${date}_${idx}`,
        patient_id: wichaiProfile.patient_id,
        date,
        pain_zones: spec.pain_zones,
        nprs: spec.nprs,
        symptom_qualities: spec.symptom_qualities,
        red_flag_fever: false,
        red_flag_severe_night_pain: false,
        acute_swelling_warmth: false,
        daily_note: spec.daily_note,
      },
      spec.completion
    );
  });

  return [
    {
      patient: somchaiProfile,
      baseline: somchaiBaseline,
      dailyLogs: somchaiLogs,
    },
    {
      patient: praneeProfile,
      baseline: praneeBaseline,
      dailyLogs: praneeLogs,
    },
    {
      patient: wichaiProfile,
      baseline: wichaiBaseline,
      dailyLogs: wichaiLogs,
    },
  ];
}

export const SEED_BUNDLES: PatientBundle[] = createSeedBundles();
