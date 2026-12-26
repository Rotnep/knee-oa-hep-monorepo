import type {
  AppliedDefault,
  AssessmentPriority,
  BodyPosition,
  DecisionPathStep,
  DeformityType,
  ExerciseEquipment,
  ExerciseTargetMuscle,
  JointLoadLevel,
  KineticChain,
  LldType,
  MovementRestriction,
  MovementType,
  MuscleWorkRange,
  PainfulRomRange,
  PostOpPhase,
  SafetyStatus,
  SurgicalProcedure,
  VitalSignsEvaluation,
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

export function formatMmtGrade(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return getMmtGradeOption(value).label;
}

export function formatNullableMmtGrade(
  value: number | null | undefined,
  lang: Language
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return lang === "th" ? "ไม่ได้บันทึก" : "Not recorded";
  }
  return `${getMmtGradeOption(value).label}/5`;
}

export function formatMovementType(
  movement: MovementType | string,
  lang: Language
): string {
  if (movement === "isolated") {
    return lang === "th" ? "แยกกล้ามเนื้อ (Isolated)" : "Isolated";
  }
  return lang === "th" ? "หลายข้อต่อ (Compound)" : "Compound";
}

export function formatKineticChain(
  chain: KineticChain | string,
  lang: Language
): string {
  switch (chain) {
    case "isometric":
      return lang === "th" ? "เกร็งกล้ามเนื้อค้าง" : "Isometric";
    case "okc":
      return lang === "th" ? "ไม่ลงน้ำหนัก (OKC)" : "Open Chain (OKC)";
    case "ckc":
      return lang === "th" ? "ลงน้ำหนัก (CKC)" : "Closed Chain (CKC)";
    default:
      return String(chain);
  }
}

export function formatTargetMuscle(
  muscle: ExerciseTargetMuscle | string,
  lang: Language
): string {
  const MAP: Record<string, { th: string; en: string }> = {
    quadriceps: { th: "ต้นขาด้านหน้า", en: "Quadriceps" },
    hamstrings: { th: "ต้นขาด้านหลัง", en: "Hamstrings" },
    hip_abductors: { th: "กางสะโพก", en: "Hip Abductors" },
    hip_adductors: { th: "หุบสะโพก/ต้นขาด้านใน", en: "Hip Adductors" },
    hip_extensors: { th: "ก้น/เหยียดสะโพก", en: "Glutes / Hip Extensors" },
    calves: { th: "น่องและข้อเท้า", en: "Calves / Ankle" },
    mobility: { th: "ความยืดหยุ่น/มุมข้อเข่า", en: "Mobility / ROM" },
    balance: { th: "ทรงตัว/การรับรู้ข้อต่อ", en: "Balance / Stability" },
  };
  const entry = MAP[muscle];
  if (!entry) return String(muscle);
  return lang === "th" ? entry.th : entry.en;
}

export function formatAssessmentPriority(
  priority: AssessmentPriority | null | undefined,
  lang: Language
): string {
  if (!priority) return lang === "th" ? "ไม่ได้กำหนด" : "Not set";
  const MAP: Record<AssessmentPriority, { th: string; en: string }> = {
    pain_relief: { th: "ลดปวดและลดการอักเสบ", en: "Pain Relief" },
    rom_mobility: { th: "เพิ่มมุมการงอ-เหยียดข้อเข่า", en: "ROM & Mobility" },
    quad_strength: { th: "เสริมกำลังต้นขาด้านหน้า", en: "Quad Strength" },
    hip_hamstring_strength: {
      th: "เสริมกำลังสะโพกและต้นขาด้านหลัง",
      en: "Hip & Hamstrings",
    },
    functional_ckc: { th: "ฝึกใช้งานจริงแบบลงน้ำหนัก", en: "Functional CKC" },
    balance_stability: {
      th: "ฝึกการทรงตัวและความมั่นคงข้อเข่า",
      en: "Balance & Stability",
    },
  };
  return lang === "th" ? MAP[priority].th : MAP[priority].en;
}

export function formatDeformity(
  deformity: DeformityType | null | undefined,
  lang: Language
): string {
  if (!deformity) return lang === "th" ? "ไม่ได้บันทึก" : "Not recorded";
  const MAP: Record<DeformityType, { th: string; en: string }> = {
    none: { th: "ไม่มีความผิดรูปชัดเจน", en: "None" },
    varus: { th: "เข่าโก่งเข้าด้านใน (Varus)", en: "Varus" },
    valgus: { th: "เข่าฉิ่งออกด้านนอก (Valgus)", en: "Valgus" },
    flexion_contracture: {
      th: "ข้อเข่ายึดงอ (Flexion Contracture)",
      en: "Flexion Contracture",
    },
    recurvatum: { th: "ข้อเข่าแอ่น (Recurvatum)", en: "Recurvatum" },
    other: { th: "อื่นๆ (ระบุรายละเอียด)", en: "Other (specify)" },
  };
  return lang === "th" ? MAP[deformity].th : MAP[deformity].en;
}

export function formatLldType(
  lldType: LldType | null | undefined,
  lang: Language
): string {
  if (!lldType) return lang === "th" ? "ไม่ได้บันทึก" : "Not recorded";
  const MAP: Record<LldType, { th: string; en: string }> = {
    none: { th: "ขาสองข้างเท่ากัน", en: "Equal leg length" },
    true_structural: { th: "สั้นยาวไม่เท่ากันจริง (True LLD)", en: "True LLD" },
    apparent_functional: {
      th: "ต่างกันจากการเอียง/กล้ามเนื้อ (Apparent)",
      en: "Apparent LLD",
    },
  };
  return lang === "th" ? MAP[lldType].th : MAP[lldType].en;
}

export function formatSurgicalProcedure(
  proc: SurgicalProcedure | null | undefined,
  lang: Language
): string {
  if (!proc) return lang === "th" ? "ไม่ได้บันทึก" : "Not recorded";
  const MAP: Record<SurgicalProcedure, { th: string; en: string }> = {
    none: { th: "ไม่มีประวัติผ่าตัด", en: "No surgery" },
    tka: { th: "เปลี่ยนข้อเข่าเทียมทั้งข้อ (TKA)", en: "TKA" },
    uka: { th: "เปลี่ยนข้อเข่าเทียมบางส่วน (UKA)", en: "UKA" },
    arthroscopy: { th: "ส่องกล้องข้อเข่า", en: "Arthroscopy" },
    hto: { th: "จัดแนวกระดูกหน้าแข้ง (HTO)", en: "HTO" },
    acl_ligament: { th: "ซ่อมเอ็นไขว้ข้อเข่า", en: "ACL / Ligament" },
    other: { th: "ผ่าตัดข้อเข่าอื่น ๆ", en: "Other knee surgery" },
  };
  return lang === "th" ? MAP[proc].th : MAP[proc].en;
}

export function formatPostOpPhase(
  phase: PostOpPhase | null | undefined,
  lang: Language
): string {
  if (!phase) return lang === "th" ? "ไม่ระบุระยะ" : "Not specified";
  const MAP: Record<PostOpPhase, { th: string; en: string }> = {
    acute_early: { th: "หลังผ่าตัดระยะแรก", en: "Acute Post-Op" },
    subacute: { th: "หลังผ่าตัดระยะกลาง", en: "Subacute Post-Op" },
    chronic_healed: { th: "ฟื้นตัวสมบูรณ์แล้ว", en: "Chronic / Healed" },
  };
  return lang === "th" ? MAP[phase].th : MAP[phase].en;
}

export function formatMovementRestriction(
  restriction: MovementRestriction | null | undefined,
  lang: Language
): string {
  if (!restriction || restriction === "none") {
    return lang === "th" ? "ไม่จำกัดรูปแบบเพิ่ม" : "No extra restriction";
  }
  const MAP: Record<Exclude<MovementRestriction, "none">, { th: string; en: string }> = {
    isolated_only: {
      th: "เฉพาะท่าแยกกล้ามเนื้อ",
      en: "Isolated Only",
    },
    non_weight_bearing: {
      th: "งดท่าลงน้ำหนักทั้งหมด",
      en: "Non-Weight-Bearing",
    },
    compound_only: {
      th: "เฉพาะท่าหลายข้อต่อ",
      en: "Compound Only",
    },
  };
  return lang === "th" ? MAP[restriction].th : MAP[restriction].en;
}

export function formatVitalStatusLabel(
  status: VitalSignsEvaluation["status"],
  lang: Language
): string {
  switch (status) {
    case "normal":
      return lang === "th" ? "สัญญาณชีพปกติ" : "Normal Vitals";
    case "caution":
      return lang === "th" ? "เฝ้าระวังสัญญาณชีพ" : "Vital Caution";
    case "danger":
      return lang === "th" ? "สัญญาณชีพอันตราย" : "Vital Danger";
    default:
      return lang === "th" ? "ไม่ได้บันทึก" : "Not recorded";
  }
}

export function formatUnmeasuredFieldLabel(
  field: string,
  lang: Language
): string {
  const MAP: Record<string, { th: string; en: string }> = {
    affected_side: { th: "ข้างที่มีอาการ", en: "Affected Side" },
    pt_mmt_quad: { th: "กำลังกล้ามเนื้อต้นขาด้านหน้า", en: "Quadriceps MMT" },
    pt_mmt_hamstring: { th: "กำลังกล้ามเนื้อต้นขาด้านหลัง", en: "Hamstrings MMT" },
    pt_mmt_hip_abd: { th: "กำลังกล้ามเนื้อกางสะโพก", en: "Hip Abductors MMT" },
    pt_mmt_hip_ext: { th: "กำลังกล้ามเนื้อเหยียดสะโพก", en: "Hip Extensors MMT" },
    pt_mmt_calf: { th: "กำลังกล้ามเนื้อน่องและข้อเท้า", en: "Calf / Ankle MMT" },
    pt_arom_flex: { th: "มุมงอเข่าทำเอง (AROM)", en: "Active Flexion ROM" },
    pt_prom_flex: { th: "มุมงอเข่าผู้ตรวจช่วย (PROM)", en: "Passive Flexion ROM" },
    pt_muscle_tight: { th: "ความตึงตัวของกล้ามเนื้อ", en: "Muscle Tightness" },
    pt_func_pain_stairs: { th: "ความปวดขณะขึ้นลงบันได", en: "Stair-Climbing Pain" },
    max_allowed_tier: { th: "เพดานระดับความหนัก", en: "Safety Ceiling Tier" },
    pt_deformity: { th: "แนวโครงสร้างข้อเข่า", en: "Knee Alignment / Deformity" },
    pt_lld: { th: "ความยาวขา", en: "Leg Length Discrepancy" },
    pt_surgical_history: { th: "ประวัติผ่าตัดข้อเข่า", en: "Surgical History" },
    pt_vital_signs: { th: "สัญญาณชีพ", en: "Vital Signs" },
    pt_primary_priority: { th: "เป้าหมายหลักในการฟื้นฟู", en: "Primary Priority" },
  };
  const entry = MAP[field];
  if (!entry) return lang === "th" ? "ข้อมูลการประเมิน" : "Assessment field";
  return lang === "th" ? entry.th : entry.en;
}

const FEATURE_HUMAN_LABELS: Record<string, { th: string; en: string; unit?: string; kind?: "mmt" | "rom" | "nprs" | "bool" }> = {
  pt_nprs: { th: "ระดับความปวดวันนี้", en: "Today's Pain Level", unit: "/10", kind: "nprs" },
  pt_mmt_quad: { th: "กำลังต้นขาด้านหน้า", en: "Quadriceps Strength", kind: "mmt" },
  pt_mmt_hamstring: { th: "กำลังต้นขาด้านหลัง", en: "Hamstrings Strength", kind: "mmt" },
  pt_mmt_hip_abd: { th: "กำลังกล้ามเนื้อกางสะโพก", en: "Hip Abductor Strength", kind: "mmt" },
  pt_mmt_hip_ext: { th: "กำลังกล้ามเนื้อเหยียดสะโพก", en: "Hip Extensor Strength", kind: "mmt" },
  pt_mmt_calf: { th: "กำลังกล้ามเนื้อน่อง", en: "Calf Strength", kind: "mmt" },
  pt_arom_flex: { th: "มุมงอเข่าทำเอง", en: "Active Knee Flexion", unit: "°", kind: "rom" },
  pt_prom_flex: { th: "มุมงอเข่าผู้ตรวจช่วย", en: "Passive Knee Flexion", unit: "°", kind: "rom" },
  pt_muscle_tight: { th: "ความตึงตัวของกล้ามเนื้อ", en: "Muscle Tightness", kind: "bool" },
  pt_func_pain_stairs: { th: "อาการปวดเวลาขึ้นลงบันได", en: "Pain on Stairs", kind: "bool" },
  pat_feel_sharp: { th: "ลักษณะปวดแปลบ", en: "Sharp Pain Quality", kind: "bool" },
  pat_feel_dull: { th: "ลักษณะปวดตื้อ", en: "Dull Aching Quality", kind: "bool" },
  pat_feel_tight: { th: "ความรู้สึกตึงรั้งในข้อเข่า", en: "Joint Stiffness / Tightness", kind: "bool" },
  pt_pain_area_anterior: { th: "ปวดด้านหน้าข้อเข่า", en: "Anterior Knee Pain", kind: "bool" },
  pt_pain_area_medial: { th: "ปวดด้านในข้อเข่า", en: "Medial Knee Pain", kind: "bool" },
  pt_pain_area_lateral: { th: "ปวดด้านนอกข้อเข่า", en: "Lateral Knee Pain", kind: "bool" },
  pt_pain_area_posterior: { th: "ปวดด้านหลังข้อเข่า", en: "Posterior Knee Pain", kind: "bool" },
  pt_pain_area_diffuse: { th: "ปวดกระจายทั่วข้อเข่า", en: "Diffuse Knee Pain", kind: "bool" },
  pt_deformity_varus_valgus: { th: "แนวเข่าโก่งหรือเข่าฉิ่ง", en: "Varus or Valgus Alignment", kind: "bool" },
  pt_deformity_flex_contracture: { th: "ข้อเข่ายึดงอเหยียดไม่สุด", en: "Knee Flexion Contracture", kind: "bool" },
  pt_deformity_recurvatum: { th: "ข้อเข่าแอ่นเกินปกติ", en: "Genu Recurvatum", kind: "bool" },
  pt_lld_significant: { th: "ความยาวขาต่างกันชัดเจน", en: "Significant Leg Length Discrepancy", kind: "bool" },
  pt_post_op_recent: { th: "อยู่ช่วงพักฟื้นหลังผ่าตัด", en: "Recent Post-Op Rehabilitation", kind: "bool" },
  pt_priority_pain_relief: { th: "เป้าหมายเน้นลดปวด", en: "Priority: Pain Relief", kind: "bool" },
  pt_priority_rom_mobility: { th: "เป้าหมายเพิ่มมุมข้อเข่า", en: "Priority: ROM & Mobility", kind: "bool" },
  pt_priority_quad_strength: { th: "เป้าหมายเสริมต้นขาด้านหน้า", en: "Priority: Quad Strength", kind: "bool" },
  pt_priority_hip_hamstring: { th: "เป้าหมายเสริมสะโพก/แฮมสตริง", en: "Priority: Hip & Hamstrings", kind: "bool" },
  pt_priority_functional_ckc: { th: "เป้าหมายฝึกใช้งานลงน้ำหนัก", en: "Priority: Functional CKC", kind: "bool" },
  pt_priority_balance: { th: "เป้าหมายฝึกการทรงตัว", en: "Priority: Balance & Stability", kind: "bool" },
  rom_pain_outer_range: { th: "ปวดช่วงเริ่มขยับ/ช่วงองศาแรก", en: "Pain at Initial / Outer Range", kind: "bool" },
  rom_pain_mid_range: { th: "ปวดช่วงงอ-เหยียดกลาง", en: "Pain in Mid-Range Arc", kind: "bool" },
  rom_pain_inner_range: { th: "ปวดช่วงเหยียดเข่าใกล้ตรงสุด", en: "Pain in Inner Range", kind: "bool" },
  rom_pain_deep_flexion: { th: "ปวดขณะงอเข่าลึก", en: "Pain in Deep Flexion", kind: "bool" },
  pt_pain_free_flex_limited: { th: "จำกัดมุมงอเข่าเพื่อไม่ให้ปวด", en: "Limited Pain-Free Flexion Cap", kind: "bool" },
  ctx_no_band_or_step: { th: "ไม่มีอุปกรณ์ยางยืดหรือแท่นก้าว", en: "Bodyweight / Home Gear Only", kind: "bool" },
  ctx_avoid_standing: { th: "หลีกเลี่ยงท่ายืนฝึก", en: "Standing Position Avoided", kind: "bool" },
  ctx_avoid_supine: { th: "หลีกเลี่ยงท่านอนหงาย", en: "Supine Position Avoided", kind: "bool" },
  ctx_avoid_prone: { th: "หลีกเลี่ยงท่านอนคว่ำ", en: "Prone Position Avoided", kind: "bool" },
  pat_acute_swelling: { th: "เข่าบวม แดง หรืออุ่นร้อน", en: "Acute Knee Swelling / Warmth", kind: "bool" },
};

export function formatDecisionStepHuman(
  step: DecisionPathStep,
  lang: Language
): {
  title: string;
  observed: string;
  rationale: string;
} {
  const meta = FEATURE_HUMAN_LABELS[step.feature];
  const title = meta
    ? lang === "th"
      ? meta.th
      : meta.en
    : lang === "th"
      ? step.feature_label_th
      : step.feature_label_en;

  let observed: string;
  if (step.was_missing || step.actual_value === null || step.actual_value === undefined) {
    observed =
      step.feature === "pt_nprs"
        ? lang === "th"
          ? "ยังไม่ได้บันทึกความปวดวันนี้ — ใช้เกณฑ์ปลอดภัย"
          : "No pain score recorded today — safe clinical branch"
        : lang === "th"
          ? "ยังไม่ได้ตรวจวัด — ใช้เส้นทางปลอดภัย"
          : "Not measured — safe clinical branch";
  } else if (meta?.kind === "mmt") {
    observed = `${formatMmtGrade(step.actual_value)}/5`;
  } else if (meta?.kind === "rom") {
    observed = `${Math.round(step.actual_value)}°`;
  } else if (meta?.kind === "nprs") {
    observed = `${Math.round(step.actual_value)}/10`;
  } else if (meta?.kind === "bool") {
    observed =
      step.actual_value > 0
        ? lang === "th"
          ? "พบอาการ / เลือกข้อนี้"
          : "Present / Selected"
        : lang === "th"
          ? "ไม่พบ / ไม่ได้เลือก"
          : "Absent / Not selected";
  } else {
    observed = String(step.actual_value);
  }

  const rawRationale =
    lang === "th" ? step.rationale_th : step.rationale_en;
  const sanitizedRationale = rawRationale
    .replace(/<=/g, "ไม่เกิน")
    .replace(/>=/g, "ตั้งแต่")
    .replace(/===/g, "เท่ากับ")
    .replace(/==/g, "เท่ากับ");

  return {
    title,
    observed,
    rationale: sanitizedRationale,
  };
}

/**
 * Formats an internal patient identifier (e.g. "pat_somchai_01") into a
 * concise clinical chart code ("HN-01") with zero internal variable prefixes.
 */
export function formatPatientChartCode(patientId: string): string {
  const trimmed = patientId.trim();
  if (!trimmed) return "HN-00";
  if (/^hn[-_]/i.test(trimmed)) {
    return trimmed.toUpperCase();
  }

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
  rom_pain_outer_range: {
    th: "ปวดช่วงเริ่มขยับ/ช่วงองศาแรก",
    en: "Pain at Initial / Outer Range",
    kind: "binary",
    unit: "",
  },
  rom_pain_mid_range: {
    th: "ปวดช่วงงอ-เหยียดกลาง",
    en: "Pain in Mid-Range Arc",
    kind: "binary",
    unit: "",
  },
  rom_pain_inner_range: {
    th: "ปวดช่วงเหยียดเข่าใกล้ตรงสุด",
    en: "Pain in Inner Range",
    kind: "binary",
    unit: "",
  },
  rom_pain_deep_flexion: {
    th: "ปวดขณะงอเข่าลึก",
    en: "Pain in Deep Flexion",
    kind: "binary",
    unit: "",
  },
  pt_pain_free_flex_limited: {
    th: "จำกัดมุมงอเข่าเพื่อไม่ให้ปวด",
    en: "Limited Pain-Free Flexion Cap",
    kind: "binary",
    unit: "",
  },
  ctx_no_band_or_step: {
    th: "ไม่มีอุปกรณ์ยางยืดหรือแท่นก้าว",
    en: "Bodyweight / Home Gear Only",
    kind: "binary",
    unit: "",
  },
  ctx_avoid_standing: {
    th: "หลีกเลี่ยงท่ายืนฝึก",
    en: "Standing Position Avoided",
    kind: "binary",
    unit: "",
  },
  ctx_avoid_supine: {
    th: "หลีกเลี่ยงท่านอนหงาย",
    en: "Supine Position Avoided",
    kind: "binary",
    unit: "",
  },
  ctx_avoid_prone: {
    th: "หลีกเลี่ยงท่านอนคว่ำ",
    en: "Prone Position Avoided",
    kind: "binary",
    unit: "",
  },
  pat_acute_swelling: {
    th: "เข่าบวม แดง หรืออุ่นร้อน",
    en: "Acute Knee Swelling / Warmth",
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

  if (step.was_missing || step.actual_value === null || step.actual_value === undefined) {
    return {
      findingLine: `${label}: ${language === "th" ? "ไม่ได้บันทึก" : "Not recorded"}`,
      interpretationLine:
        language === "th"
          ? step.rationale_th
          : step.rationale_en,
    };
  }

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

export function formatMuscleWorkRange(
  range: MuscleWorkRange | null | undefined,
  language: Language
): string {
  switch (range) {
    case "isometric":
      return language === "th" ? "เกร็งค้าง" : "Isometric";
    case "outer_range":
      return language === "th" ? "ช่วงยืดยาว" : "Outer Range";
    case "mid_range":
      return language === "th" ? "ช่วงกลาง" : "Mid Range";
    case "inner_range":
      return language === "th" ? "ช่วงเหยียดใกล้สุด" : "Inner Range";
    case "full_range":
      return language === "th" ? "เต็มช่วง" : "Full Range";
    default:
      return language === "th" ? "ไม่ระบุช่วงมุม" : "Unspecified";
  }
}

export function formatPainfulRomRange(
  range: PainfulRomRange | null | undefined,
  language: Language
): string {
  switch (range) {
    case "inner_range":
      return language === "th"
        ? "ช่วงเหยียดใกล้สุด (0°–30°)"
        : "Inner Range (0°–30°)";
    case "mid_range":
      return language === "th"
        ? "ช่วงกลาง (30°–70°)"
        : "Mid Range (30°–70°)";
    case "outer_range":
      return language === "th"
        ? "ช่วงเริ่มขยับ / ช่วงองศาแรก (Outer Range)"
        : "Initial / Outer Range";
    case "deep_flexion":
      return language === "th"
        ? "ช่วงงอเข่าลึก (>90°)"
        : "Deep Flexion (>90°)";
    default:
      return language === "th" ? "ไม่ได้ระบุ" : "Not specified";
  }
}

export function formatExerciseEquipment(
  eq: ExerciseEquipment | null | undefined,
  language: Language
): string {
  switch (eq) {
    case "none":
      return language === "th" ? "ไม่ใช้อุปกรณ์" : "Bodyweight";
    case "chair":
      return language === "th" ? "เก้าอี้" : "Chair";
    case "wall":
      return language === "th" ? "กำแพง" : "Wall";
    case "towel_pillow":
      return language === "th" ? "ผ้าขนหนู/หมอน" : "Towel or Pillow";
    case "step":
      return language === "th" ? "แท่นก้าว" : "Low Step";
    case "band":
      return language === "th" ? "ยางยืด" : "Resistance Band";
    default:
      return language === "th" ? "ไม่ระบุอุปกรณ์" : "Unspecified";
  }
}

export function formatBodyPosition(
  pos: BodyPosition | null | undefined,
  language: Language
): string {
  switch (pos) {
    case "supine":
      return language === "th" ? "ท่านอนหงาย" : "Supine";
    case "side_lying":
      return language === "th" ? "ท่านอนตะแคง" : "Side-Lying";
    case "prone":
      return language === "th" ? "ท่านอนคว่ำ" : "Prone";
    case "seated":
      return language === "th" ? "ท่านั่ง" : "Seated";
    case "standing":
      return language === "th" ? "ท่ายืน" : "Standing";
    default:
      return language === "th" ? "ไม่ระบุท่าทาง" : "Unspecified";
  }
}

export function formatPfjLoad(
  load: JointLoadLevel | null | undefined,
  language: Language
): string {
  switch (load) {
    case "low":
      return language === "th" ? "แรงกดสะบ้าต่ำ" : "Low PFJ Load";
    case "moderate":
      return language === "th" ? "แรงกดสะบ้าปานกลาง" : "Moderate PFJ Load";
    case "high":
      return language === "th" ? "แรงกดสะบ้าสูง" : "High PFJ Load";
    default:
      return language === "th" ? "ไม่ระบุ" : "Unspecified";
  }
}
