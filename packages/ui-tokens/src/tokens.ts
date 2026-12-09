export type Language = "th" | "en";
export type FontScale = "normal" | "xlarge";

export type KneeZoneKey = "anterior" | "medial" | "lateral" | "posterior" | "diffuse";
export type SymptomQualityKey = "sharp" | "dull" | "tight" | "numb" | "radiating";
export type FindingTypeKey = "pain" | "tenderness" | "swelling" | "tightness" | "numbness";
export type PatientStatusKey =
  | "CLEARED"
  | "LOCK_HEP"
  | "REFER_PT_REASSESS"
  | "PENDING_CHECKIN";
export type ExerciseTierKey = 1 | 2 | 3 | 4;

export interface ZoneLabelEntry {
  readonly id: KneeZoneKey;
  readonly label_th: string;
  readonly label_en: string;
  readonly short_th: string;
  readonly short_en: string;
  readonly description_th: string;
  readonly description_en: string;
}

export interface SymptomQualityEntry {
  readonly id: SymptomQualityKey;
  readonly label_th: string;
  readonly label_en: string;
  readonly description_th: string;
  readonly description_en: string;
  readonly isNeuroScreen: boolean;
}

export interface FindingTypeEntry {
  readonly id: FindingTypeKey;
  readonly label_th: string;
  readonly label_en: string;
  readonly description_th: string;
  readonly description_en: string;
  readonly badgeBg: string;
  readonly badgeText: string;
  readonly badgeBorder: string;
  readonly dotColor: string;
}

export interface StatusLabelEntry {
  readonly id: PatientStatusKey;
  readonly label_th: string;
  readonly label_en: string;
  readonly client_label_th: string;
  readonly client_label_en: string;
  readonly description_th: string;
  readonly description_en: string;
  readonly bg: string;
  readonly text: string;
  readonly border: string;
  readonly ptColor: string;
}

export interface TierDescriptionEntry {
  readonly tier: ExerciseTierKey;
  readonly title_th: string;
  readonly title_en: string;
  readonly short_th: string;
  readonly short_en: string;
  readonly description_th: string;
  readonly description_en: string;
}

export const tokens = {
  client: {
    canvas: "#FAFBF9",
    surface: "#FFFFFF",
    textPrimary: "#111827",
    textSecondary: "#374151",
    border: "#D1D5DB",
    primary: "#0F766E",
    primaryHover: "#115E59",
    lockRed: "#B91C1C",
    lockBg: "#FEF2F2",
    referAmber: "#B45309",
    referBg: "#FFFBEB",
    clearedGreen: "#047857",
    clearedBg: "#ECFDF5",
    activeZoneFill: "rgba(239, 68, 68, 0.45)",
    activeZoneStroke: "#B91C1C",
  },
  typography: {
    bodyNormalPx: 18,
    bodyXLargePx: 22,
    minTouchTargetPx: 56,
    primaryCtaMinPx: 62,
    lineHeightClient: 1.6,
    headingMinPx: 24,
    headingMaxPx: 30,
    minSpacingGapPx: 16,
    fontFamilyClient: "'Noto Sans Thai', 'Sarabun', system-ui, sans-serif",
    fontFamilyPt: "'Inter', 'Noto Sans Thai', system-ui, sans-serif",
  },
  pt: {
    canvas: "#F8FAFC",
    surface: "#FFFFFF",
    border: "#E2E8F0",
    textPrimary: "#0F172A",
    textSecondary: "#475569",
    primary: "#0D9488",
    primaryHover: "#0F766E",
    lock: "#DC2626",
    lockBg: "#FEF2F2",
    refer: "#D97706",
    referBg: "#FFFBEB",
    cleared: "#059669",
    clearedBg: "#ECFDF5",
  },
} as const;

export function getClientBodyFontSizePx(fontScale: FontScale): number {
  return fontScale === "xlarge"
    ? tokens.typography.bodyXLargePx
    : tokens.typography.bodyNormalPx;
}

export const ZONE_LABELS: Record<KneeZoneKey, ZoneLabelEntry> = {
  anterior: {
    id: "anterior",
    label_th: "ด้านหน้าเข่า",
    label_en: "Anterior",
    short_th: "ด้านหน้า",
    short_en: "Anterior",
    description_th: "บริเวณลูกสะบ้าและด้านหน้าของข้อเข่า (มักรู้สึกเวลาลุกนั่งหรือขึ้นลงบันได)",
    description_en: "Front of the knee around the kneecap (patella).",
  },
  medial: {
    id: "medial",
    label_th: "ด้านในเข่า",
    label_en: "Medial",
    short_th: "ด้านใน",
    short_en: "Medial",
    description_th: "ด้านในของข้อเข่า ฝั่งที่ชิดกับเข่าอีกข้าง",
    description_en: "Inner side of the knee facing the opposite leg.",
  },
  lateral: {
    id: "lateral",
    label_th: "ด้านนอกเข่า",
    label_en: "Lateral",
    short_th: "ด้านนอก",
    short_en: "Lateral",
    description_th: "ด้านนอกของข้อเข่า ฝั่งด้านข้างลำตัว",
    description_en: "Outer side of the knee facing away from the other leg.",
  },
  posterior: {
    id: "posterior",
    label_th: "ด้านหลังเข่า",
    label_en: "Posterior",
    short_th: "ด้านหลัง",
    short_en: "Posterior",
    description_th: "บริเวณข้อพับด้านหลังเข่า เวลาเหยียดหรือพับเข่า",
    description_en: "Back crease of the knee (popliteal area).",
  },
  diffuse: {
    id: "diffuse",
    label_th: "ปวดทั่วทั้งเข่า",
    label_en: "Diffuse (All Over)",
    short_th: "ทั่วทั้งเข่า",
    short_en: "All Over",
    description_th: "รู้สึกปวดเมื่อยหรือตึงกระจายทั่วทั้งข้อเข่า ระบุจุดเดียวไม่ชัด",
    description_en: "Widespread soreness or stiffness across the whole knee.",
  },
};

export const SYMPTOM_QUALITY_LABELS: Record<SymptomQualityKey, SymptomQualityEntry> = {
  sharp: {
    id: "sharp",
    label_th: "ปวดแปล๊บๆ",
    label_en: "Sharp / Stabbing",
    description_th: "เจ็บจี๊ดหรือแปล๊บขึ้นมาทันทีเวลาลงน้ำหนัก งอ หรือขยับเข่า",
    description_en: "Sudden sharp or catching pain during movement or weight-bearing.",
    isNeuroScreen: false,
  },
  dull: {
    id: "dull",
    label_th: "ปวดตื้อๆ",
    label_en: "Dull / Aching",
    description_th: "ปวดหน่วงๆ เมื่อยๆ หรือล้าในข้อเข่าแบบต่อเนื่อง",
    description_en: "Deep, steady ache or tired soreness inside the joint.",
    isNeuroScreen: false,
  },
  tight: {
    id: "tight",
    label_th: "รู้สึกตึง",
    label_en: "Tight / Stiff",
    description_th: "ข้อเข่าฝืด ตึง หรืองอเหยียดไม่สุด โดยเฉพาะหลังนั่งนานหรือตอนเช้า",
    description_en: "Stiff, tight, or restricted feeling when bending or straightening.",
    isNeuroScreen: false,
  },
  numb: {
    id: "numb",
    label_th: "มีอาการชา",
    label_en: "Numbness / Tingling",
    description_th: "รู้สึกซ่าๆ เหน็บชา หรือรับความรู้สึกบริเวณเข่าหรือขาไม่ชัด",
    description_en: "Pins-and-needles, tingling, or reduced sensation in the knee or leg.",
    isNeuroScreen: true,
  },
  radiating: {
    id: "radiating",
    label_th: "ปวดร้าวลงขา",
    label_en: "Radiating Pain",
    description_th: "ปวดวิ่งร้าวจากหลัง สะโพก หรือเข่า ลงไปที่หน้าแข้ง น่อง หรือเท้า",
    description_en: "Pain shooting or spreading down toward the shin, calf, or foot.",
    isNeuroScreen: true,
  },
};

export const FINDING_TYPE_LABELS: Record<FindingTypeKey, FindingTypeEntry> = {
  pain: {
    id: "pain",
    label_th: "ปวด",
    label_en: "Pain",
    description_th: "อาการปวดที่ผู้ป่วยรายงานหรือกระตุ้นได้จากการเคลื่อนไหว",
    description_en: "Reported or movement-provoked joint pain.",
    badgeBg: "#FEE2E2",
    badgeText: "#B91C1C",
    badgeBorder: "#FCA5A5",
    dotColor: "#DC2626",
  },
  tenderness: {
    id: "tenderness",
    label_th: "กดเจ็บ",
    label_en: "Tenderness",
    description_th: "เจ็บเฉพาะจุดเมื่อนักกายภาพบำบัดคลำตรวจตามแนวข้อหรือเอ็น",
    description_en: "Focal palpation tenderness along joint line or tendon.",
    badgeBg: "#FFEDD5",
    badgeText: "#C2410C",
    badgeBorder: "#FDBA74",
    dotColor: "#EA580C",
  },
  swelling: {
    id: "swelling",
    label_th: "บวม / มีน้ำในข้อ",
    label_en: "Swelling / Effusion",
    description_th: "อาการบวมรอบข้อเข่าหรือมีน้ำในข้อ",
    description_en: "Visible periarticular swelling or intra-articular effusion.",
    badgeBg: "#DBEAFE",
    badgeText: "#1D4ED8",
    badgeBorder: "#93C5FD",
    dotColor: "#2563EB",
  },
  tightness: {
    id: "tightness",
    label_th: "กล้ามเนื้อตึงตัว",
    label_en: "Muscle Tightness",
    description_th: "ความตึงตัวของกล้ามเนื้อรอบข้อเข่า เช่น ต้นขาด้านหน้า/หลัง หรือน่อง",
    description_en: "Soft-tissue or periarticular muscle tightness restricting ROM.",
    badgeBg: "#FEF3C7",
    badgeText: "#B45309",
    badgeBorder: "#FCD34D",
    dotColor: "#D97706",
  },
  numbness: {
    id: "numbness",
    label_th: "ชา / เส้นประสาท",
    label_en: "Numbness / Paresthesia",
    description_th: "การรับความรู้สึกผิดปกติหรือสงสัยอาการทางระบบประสาท",
    description_en: "Sensory alteration or suspected neuropathic/radicular sign.",
    badgeBg: "#F3E8FF",
    badgeText: "#7E22CE",
    badgeBorder: "#D8B4FE",
    dotColor: "#9333EA",
  },
};

export const STATUS_LABELS: Record<PatientStatusKey, StatusLabelEntry> = {
  CLEARED: {
    id: "CLEARED",
    label_th: "พร้อมออกกำลังกายตามโปรแกรม",
    label_en: "Cleared for Home Exercises",
    client_label_th: "วันนี้สามารถออกกำลังกายได้ตามแผน",
    client_label_en: "Safe to do today's exercises",
    description_th: "ไม่พบสัญญาณอันตราย สามารถฝึกท่าที่แนะนำสำหรับวันนี้ได้อย่างปลอดภัย",
    description_en: "No red flags or neurological symptoms detected. Cleared for today's home exercises.",
    bg: tokens.client.clearedBg,
    text: tokens.client.clearedGreen,
    border: "#6EE7B7",
    ptColor: tokens.pt.cleared,
  },
  LOCK_HEP: {
    id: "LOCK_HEP",
    label_th: "งดออกกำลังกายชั่วคราว (พบสัญญาณอันตราย)",
    label_en: "Exercises Paused (Red-Flag Alert)",
    client_label_th: "งดออกกำลังกายชั่วคราว",
    client_label_en: "Pause exercises today",
    description_th: "พบสัญญาณอันตรายสำคัญ กรุณาพักเข่าและติดต่อนักกายภาพบำบัดหรือแพทย์",
    description_en: "Urgent safety trigger active. Pause exercises and contact PT or physician.",
    bg: tokens.client.lockBg,
    text: tokens.client.lockRed,
    border: "#FCA5A5",
    ptColor: tokens.pt.lock,
  },
  REFER_PT_REASSESS: {
    id: "REFER_PT_REASSESS",
    label_th: "ส่งต่อนักกายภาพบำบัดประเมินซ้ำ",
    label_en: "Refer for PT Reassessment",
    client_label_th: "รอปรึกษานักกายภาพบำบัดก่อนฝึก",
    client_label_en: "Check with your PT before exercising",
    description_th: "พบอาการชาหรือปวดร้าวลงขา ควรให้นักกายภาพบำบัดตรวจประเมินก่อนเริ่มฝึก",
    description_en: "Numbness or radiating pain detected. Hold exercises for PT clinical reassessment.",
    bg: tokens.client.referBg,
    text: tokens.client.referAmber,
    border: "#FCD34D",
    ptColor: tokens.pt.refer,
  },
  PENDING_CHECKIN: {
    id: "PENDING_CHECKIN",
    label_th: "รอผู้ป่วยบันทึกอาการวันนี้",
    label_en: "Awaiting Today's Check-In",
    client_label_th: "ยังไม่ได้บันทึกอาการวันนี้",
    client_label_en: "Not checked in yet today",
    description_th: "กรุณาบันทึกอาการประจำวันก่อนรับท่าออกกำลังกายที่ปลอดภัยสำหรับวันนี้",
    description_en: "Daily symptom check-in has not been submitted yet today.",
    bg: "#F1F5F9",
    text: "#334155",
    border: "#CBD5E1",
    ptColor: "#64748B",
  },
};

export const TIER_DESCRIPTIONS: Record<ExerciseTierKey, TierDescriptionEntry> = {
  1: {
    tier: 1,
    title_th: "ระดับ 1: ท่าลดปวดแบบเกร็งกล้ามเนื้อและขยับข้อเบาๆ",
    title_en: "Tier 1: Analgesic Isometrics & Unloaded Mobility",
    short_th: "ระดับ 1 · ลดปวด / ไม่ลงน้ำหนัก",
    short_en: "Tier 1 · Analgesic / Unloaded",
    description_th:
      "เหมาะสำหรับช่วงปวดปานกลาง เข่าระคายเคือง หรือมีอาการบวมอุ่น ช่วยลดปวดและหล่อลื่นข้อเข่าโดยไม่ลงแรงกดในข้อ (ตามแนวทาง OARSI/JOSPT)",
    description_en:
      "Gentle non-weight-bearing isometric and mobility drills for irritable joints or acute flares (OARSI/JOSPT conservative foundation).",
  },
  2: {
    tier: 2,
    title_th: "ระดับ 2: ท่าเสริมกำลังกล้ามเนื้อต้นขาและสะโพก",
    title_en: "Tier 2: Quadriceps & Hip Strengthening",
    short_th: "ระดับ 2 · เสริมกำลังต้นขา/สะโพก",
    short_en: "Tier 2 · Quad & Hip Strength",
    description_th:
      "เสริมความแข็งแรงกล้ามเนื้อหน้าขาและสะโพกในท่านอนเพื่อลดแรงกระแทกที่ข้อเข่า เหมาะเมื่ออาการปวดคงที่และคุมได้ดี",
    description_en:
      "Low-joint-load supine and side-lying strengthening for quadriceps and hip stabilizers once baseline pain is controlled.",
  },
  3: {
    tier: 3,
    title_th: "ระดับ 3: ท่าลงน้ำหนักใช้งานจริงและฝึกการทรงตัว",
    title_en: "Tier 3: Functional Closed Kinetic Chain (CKC) & Balance",
    short_th: "ระดับ 3 · ลงน้ำหนักใช้งาน / ทรงตัว",
    short_en: "Tier 3 · Functional CKC & Balance",
    description_th:
      "ฝึกการลุก-นั่ง ย่อเข่าตื้น และทรงตัวที่มีที่จับประคอง เพื่อช่วยให้เดิน ลุกจากเก้าอี้ และขึ้นลงบันไดได้มั่นคงขึ้น",
    description_en:
      "Controlled closed-chain strengthening and supported balance drills targeting sit-to-stand, stairs, and gait stability.",
  },
  4: {
    tier: 4,
    title_th: "ระดับ 4: ท่าฝึกก้าวหน้าแบบต้านแรงและลงน้ำหนักมากขึ้น",
    title_en: "Tier 4: Progressive Higher-Load & Dynamic Strengthening",
    short_th: "ระดับ 4 · เพิ่มแรงต้านก้าวหน้า",
    short_en: "Tier 4 · Progressive Load",
    description_th:
      "ท่าฝึกความแข็งแรงระดับก้าวหน้าสำหรับผู้ที่มีกำลังกล้ามเนื้อดี มุมงอเข่าเพียงพอ และมีอาการปวดต่ำมาก",
    description_en:
      "Higher-demand functional and banded lateral stability exercises reserved for strong, low-pain patients cleared by PT.",
  },
};

export interface PainLevelMeta {
  readonly level: "none" | "mild" | "moderate" | "severe";
  readonly bg: string;
  readonly text: string;
  readonly border: string;
}

export function getPainLevelMeta(nprs: number): PainLevelMeta {
  if (nprs <= 0) {
    return {
      level: "none",
      bg: tokens.client.clearedBg,
      text: tokens.client.clearedGreen,
      border: "#6EE7B7",
    };
  }
  if (nprs <= 3) {
    return {
      level: "mild",
      bg: "#ECFDF5",
      text: "#047857",
      border: "#A7F3D0",
    };
  }
  if (nprs <= 6) {
    return {
      level: "moderate",
      bg: tokens.client.referBg,
      text: tokens.client.referAmber,
      border: "#FCD34D",
    };
  }
  return {
    level: "severe",
    bg: tokens.client.lockBg,
    text: tokens.client.lockRed,
    border: "#FCA5A5",
  };
}
