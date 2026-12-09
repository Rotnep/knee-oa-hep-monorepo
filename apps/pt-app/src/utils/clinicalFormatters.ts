import type {
  AppliedDefault,
  DecisionPathStep,
  SafetyStatus,
} from "@knee-oa/core-engine";
import {
  STATUS_LABELS,
  type Language,
  type PatientStatusKey,
} from "@knee-oa/ui-tokens";

export interface MmtGradeOption {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly desc_th: string;
  readonly desc_en: string;
}

/**
 * Standard physical therapy Manual Muscle Testing (MMT) 0-5 scale with +/- grades.
 * Numeric values map cleanly to existing decision tree splits (3.75 and 4.25)
 * and satisfy [0, 5] numerical storage validation.
 */
export const MMT_QUAD_GRADE_OPTIONS: readonly MmtGradeOption[] = [
  {
    id: "0",
    label: "0",
    value: 0,
    desc_th: "กล้ามเนื้อไม่หดตัว",
    desc_en: "No visible or palpable contraction",
  },
  {
    id: "1",
    label: "1",
    value: 1,
    desc_th: "คลำพบกล้ามเนื้อกระตุกเล็กน้อย แต่ข้อเข่าไม่ขยับ",
    desc_en: "Trace muscle flicker, no joint motion",
  },
  {
    id: "2_minus",
    label: "2-",
    value: 1.7,
    desc_th: "ขยับในแนวตัดแรงโน้มถ่วงได้บางส่วน",
    desc_en: "Partial range with gravity eliminated",
  },
  {
    id: "2",
    label: "2",
    value: 2,
    desc_th: "ขยับในแนวตัดแรงโน้มถ่วงได้เต็มช่วง",
    desc_en: "Full range with gravity eliminated",
  },
  {
    id: "2_plus",
    label: "2+",
    value: 2.3,
    desc_th: "ขยับตัดแรงโน้มถ่วงเต็มช่วง เริ่มต้านแรงโน้มถ่วงได้เล็กน้อย",
    desc_en: "Full range gravity-eliminated + slight antigravity",
  },
  {
    id: "3_minus",
    label: "3-",
    value: 2.7,
    desc_th: "เหยียดต้านแรงโน้มถ่วงได้เกินครึ่งช่วง แต่ยังไม่สุด",
    desc_en: "More than half range against gravity",
  },
  {
    id: "3",
    label: "3",
    value: 3,
    desc_th: "เหยียดต้านแรงโน้มถ่วงได้เต็มช่วง (ยังไม่ต้านแรงมือ)",
    desc_en: "Full range against gravity, no manual resistance",
  },
  {
    id: "3_plus",
    label: "3+",
    value: 3.3,
    desc_th: "เหยียดต้านแรงโน้มถ่วงเต็มช่วง และต้านแรงมือได้เล็กน้อย",
    desc_en: "Full range against gravity + minimal resistance",
  },
  {
    id: "4_minus",
    label: "4-",
    value: 3.7,
    desc_th: "ต้านแรงมือผู้ตรวจได้น้อยถึงปานกลาง",
    desc_en: "Less than moderate manual resistance",
  },
  {
    id: "4",
    label: "4",
    value: 4,
    desc_th: "ต้านแรงมือผู้ตรวจได้ระดับปานกลาง",
    desc_en: "Moderate manual resistance",
  },
  {
    id: "4_plus",
    label: "4+",
    value: 4.5,
    desc_th: "ต้านแรงมือผู้ตรวจได้มากเกือบปกติ",
    desc_en: "Strong manual resistance (near normal)",
  },
  {
    id: "5",
    label: "5",
    value: 5,
    desc_th: "กำลังกล้ามเนื้อปกติ ต้านแรงมือได้เต็มที่",
    desc_en: "Normal full manual resistance",
  },
];

export function getMmtGradeOption(value: number): MmtGradeOption {
  const clamped = Number.isFinite(value)
    ? Math.min(5, Math.max(0, value))
    : 3;

  // Preserve intuitive half-grade compatibility (e.g., 2.5 -> 2+, 3.5 -> 3+, 4.5 -> 4+)
  if (Math.abs(clamped - 2.5) < 0.05) {
    return MMT_QUAD_GRADE_OPTIONS[4]; // 2+
  }
  if (Math.abs(clamped - 3.5) < 0.05) {
    return MMT_QUAD_GRADE_OPTIONS[7]; // 3+
  }

  let best = MMT_QUAD_GRADE_OPTIONS[6]; // default 3
  let bestDiff = Infinity;
  for (const opt of MMT_QUAD_GRADE_OPTIONS) {
    const diff = Math.abs(clamped - opt.value);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = opt;
    }
  }
  return best;
}

export function formatMmtGrade(value: number): string {
  return getMmtGradeOption(value).label;
}

/**
 * Formats an internal patient identifier (e.g. "pat_somchai_01") into a
 * concise clinical chart code ("HN-01") with zero internal variable prefixes.
 */
export function formatPatientChartCode(patientId: string): string {
  const trimmed = patientId.trim();
  if (!trimmed) return "HN-00";

  const trailingDigits = /_(\d{1,4})$/.exec(trimmed);
  if (trailingDigits) {
    return `HN-${trailingDigits[1].padStart(2, "0")}`;
  }

  const stripped = trimmed.replace(/^pat_/i, "").replace(/[^a-zA-Z0-9]/g, "");
  const suffix = (stripped.slice(-4) || "01").toUpperCase();
  return `HN-${suffix}`;
}

export function formatClinicalStatus(
  status: PatientStatusKey | SafetyStatus,
  language: Language
): string {
  const meta =
    STATUS_LABELS[status as PatientStatusKey] ?? STATUS_LABELS.PENDING_CHECKIN;
  return language === "th" ? meta.label_th : meta.label_en;
}

export function formatClinicalUrgency(
  urgency: string,
  language: Language
): string {
  const normalized = urgency.trim().toUpperCase();
  if (normalized === "URGENT") {
    return language === "th" ? "เร่งด่วน" : "Urgent";
  }
  if (normalized === "MODERATE") {
    return language === "th" ? "ปานกลาง" : "Moderate";
  }
  return language === "th" ? "ปกติ" : "Routine";
}

export function formatBaselineFieldName(
  field: string,
  language: Language
): string {
  const MAP: Record<string, { th: string; en: string }> = {
    condition_id: {
      th: "ภาวะทางคลินิก",
      en: "Clinical Condition",
    },
    affected_side: {
      th: "ข้างที่มีอาการ",
      en: "Affected Knee",
    },
    pt_mmt_quad: {
      th: "กำลังกล้ามเนื้อหน้าขา (Quad MMT)",
      en: "Quadriceps Strength (Quad MMT)",
    },
    pt_arom_flex: {
      th: "องศางอเข่าด้วยตนเอง (AROM)",
      en: "Active Knee Flexion (AROM)",
    },
    pt_prom_flex: {
      th: "องศางอเข่าเมื่อผู้ตรวจช่วย (PROM)",
      en: "Passive Knee Flexion (PROM)",
    },
    pt_muscle_tight: {
      th: "ความตึงตัวของกล้ามเนื้อรอบเข่า",
      en: "Muscle Tightness Around Knee",
    },
    pt_func_pain_stairs: {
      th: "อาการปวดขณะขึ้น-ลงบันได",
      en: "Pain When Using Stairs",
    },
    max_allowed_tier: {
      th: "เพดานความหนักของท่าบริหารสูงสุด",
      en: "Recommended Intensity Ceiling",
    },
  };

  const entry = MAP[field];
  if (entry) {
    return language === "th" ? entry.th : entry.en;
  }
  return field;
}

export function formatAppliedDefaultValue(
  def: AppliedDefault,
  language: Language
): string {
  switch (def.field) {
    case "condition_id":
      return language === "th" ? "ข้อเข่าเสื่อม" : "Knee Osteoarthritis";
    case "affected_side": {
      const v = String(def.default_value ?? "").toLowerCase();
      if (v === "left") return language === "th" ? "เข่าซ้าย" : "Left Knee";
      if (v === "bilateral") {
        return language === "th" ? "เข่าทั้งสองข้าง" : "Both Knees";
      }
      return language === "th" ? "เข่าขวา" : "Right Knee";
    }
    case "pt_mmt_quad":
      return `${formatMmtGrade(Number(def.default_value ?? 3))}/5`;
    case "pt_muscle_tight":
      return language === "th" ? "ตึงปานกลาง" : "Moderate";
    case "max_allowed_tier":
      return language === "th"
        ? `ระดับ ${String(def.default_value ?? 1)}`
        : `Tier ${String(def.default_value ?? 1)}`;
    default:
      return def.display_value;
  }
}

export function formatAppliedDefaultReason(
  def: AppliedDefault,
  language: Language
): string {
  const MAP: Record<string, { th: string; en: string }> = {
    condition_id: {
      th: "ยังไม่ได้ระบุกลุ่มอาการ — ใช้แนวทางดูแลข้อเข่าเสื่อมเป็นค่าเริ่มต้น",
      en: "Not specified yet — using the Knee Osteoarthritis care plan by default.",
    },
    affected_side: {
      th: "ยังไม่ได้เลือกข้างที่มีอาการ — ตั้งค่าเบื้องต้นเป็นเข่าขวาชั่วคราว",
      en: "Side not selected yet — temporarily set to Right Knee.",
    },
    pt_mmt_quad: {
      th: "ยังไม่ได้ระบุผลตรวจ — ใช้เกรด 3/5 (พอต้านแรงโน้มถ่วงได้) ไปก่อนเพื่อไม่ให้ท่าฝึกหนักเกินไป",
      en: "Not recorded yet — using Grade 3/5 (fair antigravity strength) so exercises stay gentle.",
    },
    pt_arom_flex: {
      th: "ยังไม่ได้วัดองศา — ประเมินไว้ที่ 95° ชั่วคราว เพื่อหลีกเลี่ยงท่าที่ต้องงอเข่าลึก",
      en: "Not measured yet — using 95° temporarily to avoid deep knee-bending exercises.",
    },
    pt_prom_flex: {
      th: "ยังไม่ได้วัดองศา — ประเมินไว้ที่ 100° ชั่วคราว เพื่อถนอมข้อเข่า",
      en: "Not measured yet — using 100° temporarily to protect joint comfort.",
    },
    pt_muscle_tight: {
      th: "ยังไม่ได้ประเมิน — สมมติว่าตึงระดับปานกลางไว้ก่อน เพื่อจัดท่ายืดคลายกล้ามเนื้อเบาๆ อย่างปลอดภัย",
      en: "Not assessed yet — assuming moderate tightness so gentle stretching is included safely.",
    },
    pt_func_pain_stairs: {
      th: "ยังไม่ได้ประเมิน — ใช้ระดับปวดปานกลาง (5/10) ไว้ก่อน เพื่อเลี่ยงท่าขึ้นลงน้ำหนักที่กดข้อเข่ามาก",
      en: "Not recorded yet — assuming moderate stair pain (5/10) to avoid heavy step-loading.",
    },
    max_allowed_tier: {
      th: "ยังไม่ได้กำหนดระดับความหนัก — เริ่มที่ท่าเบาระดับ 1 (ไม่ลงน้ำหนัก) เพื่อความปลอดภัย",
      en: "Not set yet — starting at gentle Level 1 unloaded exercises for safety.",
    },
  };

  const entry = MAP[def.field];
  if (entry) {
    return language === "th" ? entry.th : entry.en;
  }
  return language === "th" ? def.reason_th : def.reason_en;
}

export function formatSafetyTriggerFactor(
  factor: string,
  nprs: number | undefined,
  language: Language
): string {
  const normalized = factor.trim().toLowerCase();
  if (normalized === "red_flag_fever") {
    return language === "th"
      ? "มีไข้หรือตัวร้อนร่วมกับอาการปวดเข่า"
      : "Fever or unusual body warmth reported";
  }
  if (normalized === "red_flag_severe_night_pain") {
    return language === "th"
      ? "ปวดเข่ามากตอนกลางคืนจนรบกวนการนอน"
      : "Severe night pain disrupting sleep";
  }
  if (normalized.includes("nprs")) {
    const score = typeof nprs === "number" ? nprs : 7;
    return language === "th"
      ? `ระดับความปวดรุนแรง (${score}/10 คะแนน)`
      : `Severe pain intensity (${score}/10)`;
  }
  if (normalized === "symptom_numb") {
    return language === "th"
      ? "มีอาการชาบริเวณข้อเข่าหรือขา"
      : "Numbness around the knee or leg reported";
  }
  if (normalized === "symptom_radiating") {
    return language === "th"
      ? "มีอาการปวดร้าวลงขาหรือน่อง"
      : "Radiating pain down the leg reported";
  }
  return factor;
}

const FEATURE_META: Record<
  string,
  {
    th: string;
    en: string;
    kind: "numeric" | "binary";
    unit: string;
  }
> = {
  pt_nprs: {
    th: "ระดับความปวด (NPRS)",
    en: "Daily Pain (NPRS)",
    kind: "numeric",
    unit: "/10",
  },
  pt_mmt_quad: {
    th: "กำลังกล้ามเนื้อหน้าขา (Quad MMT)",
    en: "Quadriceps Strength (Quad MMT)",
    kind: "numeric",
    unit: "/5",
  },
  pt_arom_flex: {
    th: "องศางอเข่าด้วยตนเอง (AROM)",
    en: "Active Knee Flexion (AROM)",
    kind: "numeric",
    unit: "°",
  },
  pt_prom_flex: {
    th: "องศางอเข่าเมื่อผู้ตรวจช่วย (PROM)",
    en: "Passive Knee Flexion (PROM)",
    kind: "numeric",
    unit: "°",
  },
  pt_muscle_tight: {
    th: "ความตึงตัวของกล้ามเนื้อรอบเข่า",
    en: "Muscle Tightness Around Knee",
    kind: "binary",
    unit: "",
  },
  pt_func_pain_stairs: {
    th: "อาการปวดขณะขึ้น-ลงบันได",
    en: "Pain When Using Stairs",
    kind: "binary",
    unit: "",
  },
  pat_feel_sharp: {
    th: "อาการปวดแปล๊บๆ",
    en: "Sharp Catching Pain",
    kind: "binary",
    unit: "",
  },
  pat_feel_dull: {
    th: "อาการปวดตื้อๆ",
    en: "Dull Aching Soreness",
    kind: "binary",
    unit: "",
  },
  pat_feel_tight: {
    th: "ความรู้สึกตึงข้อเข่า",
    en: "Knee Tightness / Stiffness",
    kind: "binary",
    unit: "",
  },
  pt_pain_area_anterior: {
    th: "ปวดบริเวณด้านหน้าเข่า",
    en: "Anterior Knee Pain",
    kind: "binary",
    unit: "",
  },
  pt_pain_area_medial: {
    th: "ปวดบริเวณด้านในเข่า",
    en: "Medial Knee Pain",
    kind: "binary",
    unit: "",
  },
  pt_pain_area_lateral: {
    th: "ปวดบริเวณด้านนอกเข่า",
    en: "Lateral Knee Pain",
    kind: "binary",
    unit: "",
  },
  pt_pain_area_posterior: {
    th: "ปวดบริเวณด้านหลังเข่า",
    en: "Posterior Knee Pain",
    kind: "binary",
    unit: "",
  },
  pt_pain_area_diffuse: {
    th: "ปวดทั่วทั้งเข่า",
    en: "Diffuse Whole-Knee Pain",
    kind: "binary",
    unit: "",
  },
};

function formatCleanThreshold(threshold: number, unit: string): string {
  const numText = Number.isInteger(threshold)
    ? String(threshold)
    : Number(threshold.toFixed(2)).toString();
  return `${numText}${unit}`;
}

function formatNumericValue(value: number, unit: string): string {
  const numText = Number.isInteger(value)
    ? String(value)
    : Number(value.toFixed(1)).toString();
  return `${numText}${unit}`;
}

export function formatDecisionStepForClinician(
  step: DecisionPathStep,
  language: Language
): { findingLine: string; interpretationLine: string } {
  const meta = FEATURE_META[step.feature];
  const label = meta
    ? language === "th"
      ? meta.th
      : meta.en
    : language === "th"
      ? step.feature_label_th
      : step.feature_label_en;

  if (step.feature === "pt_mmt_quad") {
    const grade = formatMmtGrade(step.actual_value);
    const findingLine = `${label}: ${grade}/5`;
    if (Math.abs(step.threshold - 3.75) < 0.1) {
      return {
        findingLine,
        interpretationLine:
          step.branch === "left"
            ? language === "th"
              ? "กำลังกล้ามเนื้ออยู่ในเกรด 4- หรือต่ำกว่า จึงจัดท่าบริหารเสริมกำลังแบบถนอมข้อเข่า"
              : "Strength is Grade 4- or lower — selecting joint-protective strengthening."
            : language === "th"
              ? "กำลังกล้ามเนื้อตั้งแต่เกรด 4 ขึ้นไป พร้อมสำหรับท่าฝึกที่ก้าวหน้าขึ้น"
              : "Strength is Grade 4 or higher — cleared for progressive strengthening.",
      };
    }
    if (Math.abs(step.threshold - 4.25) < 0.1) {
      return {
        findingLine,
        interpretationLine:
          step.branch === "left"
            ? language === "th"
              ? "กำลังกล้ามเนื้ออยู่ในเกรด 4 จึงเลือกท่าบริหารเพิ่มความแข็งแรงระดับปานกลาง"
              : "Strength is at Grade 4 — selecting steady moderate-load strengthening."
            : language === "th"
              ? "กำลังกล้ามเนื้อแข็งแรงดี (เกรด 4+ ถึง 5) สามารถฝึกท่าเพื่อการใช้งานจริงได้"
              : "Strong quadriceps control (Grade 4+ to 5) — cleared for functional loading.",
      };
    }
  }

  if (meta?.kind === "binary") {
    const present = step.actual_value > step.threshold;
    const statusWord =
      language === "th"
        ? present
          ? "มีอาการ"
          : "ไม่พบอาการ"
        : present
          ? "Present"
          : "Absent";

    const findingLine = `${label}: ${statusWord}`;
    const interpretationLine =
      language === "th"
        ? present
          ? `ตรวจพบ${label} จึงเลือกกลุ่มท่าบริหารที่ถนอมข้อบริเวณนี้`
          : `ไม่พบ${label} สามารถพิจารณาโปรแกรมฝึกที่เหมาะสมในขั้นถัดไป`
        : present
          ? `${label} present — adapting exercise selection to protect this area.`
          : `No ${label.toLowerCase()} reported — advancing to next clinical check.`;
    return { findingLine, interpretationLine };
  }

  const unit = meta?.unit ?? "";
  const formattedVal = formatNumericValue(step.actual_value, unit);
  const formattedThr = formatCleanThreshold(step.threshold, unit);
  const withinThreshold = step.branch === "left";

  const findingLine = `${label}: ${formattedVal}`;
  const interpretationLine =
    language === "th"
      ? withinThreshold
        ? `อยู่ในเกณฑ์ไม่เกิน ${formattedThr} จึงจัดโปรแกรมที่อ่อนโยนและปลอดภัย`
        : `สูงกว่าเกณฑ์ ${formattedThr} จึงสามารถพิจารณาท่าฝึกที่ก้าวหน้าขึ้นได้`
      : withinThreshold
        ? `At or within ${formattedThr} clinical threshold — selecting gentler progression.`
        : `Above ${formattedThr} threshold — cleared for higher-capacity criteria.`;

  return { findingLine, interpretationLine };
}
