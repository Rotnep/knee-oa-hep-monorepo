import * as React from "react";
import { Check, FileText, Info, RotateCcw, Trash2, X } from "lucide-react";
import type {
  AffectedSide,
  ClinicalFindingType,
  ClinicalZoneFinding,
  FindingSeverity,
  KneeZone,
} from "@knee-oa/core-engine";
import type { ClientBodyChartProps, PTBodyChartProps } from "../../types";
import { KNEE_ZONES } from "./kneeZones";

export type KneeSvgChartProps =
  | ({ mode: "client" } & ClientBodyChartProps)
  | ({ mode: "pt" } & PTBodyChartProps);

type LegSide = "left" | "right";
type KneeViewTab = "anterior" | "posterior" | "both";

interface FindingMeta {
  id: ClinicalFindingType;
  label_en: string;
  label_th: string;
  short_en: string;
  short_th: string;
  dotColor: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  zoneFill: string;
}

const FINDING_META: Record<ClinicalFindingType, FindingMeta> = {
  pain: {
    id: "pain",
    label_en: "Pain",
    label_th: "ปวด",
    short_en: "Pain",
    short_th: "ปวด",
    dotColor: "#DC2626",
    badgeBg: "#FEE2E2",
    badgeText: "#B91C1C",
    badgeBorder: "#FCA5A5",
    zoneFill: "rgba(220, 38, 38, 0.32)",
  },
  tenderness: {
    id: "tenderness",
    label_en: "Tenderness",
    label_th: "กดเจ็บ",
    short_en: "Tender",
    short_th: "กดเจ็บ",
    dotColor: "#EA580C",
    badgeBg: "#FFEDD5",
    badgeText: "#C2410C",
    badgeBorder: "#FDBA74",
    zoneFill: "rgba(234, 88, 12, 0.32)",
  },
  swelling: {
    id: "swelling",
    label_en: "Swelling / Effusion",
    label_th: "บวม / มีน้ำในข้อ",
    short_en: "Swelling",
    short_th: "บวม",
    dotColor: "#2563EB",
    badgeBg: "#DBEAFE",
    badgeText: "#1D4ED8",
    badgeBorder: "#93C5FD",
    zoneFill: "rgba(37, 99, 235, 0.30)",
  },
  tightness: {
    id: "tightness",
    label_en: "Muscle Tightness",
    label_th: "กล้ามเนื้อตึงตัว",
    short_en: "Tightness",
    short_th: "ตึง",
    dotColor: "#D97706",
    badgeBg: "#FEF3C7",
    badgeText: "#B45309",
    badgeBorder: "#FCD34D",
    zoneFill: "rgba(217, 119, 6, 0.30)",
  },
  numbness: {
    id: "numbness",
    label_en: "Numbness / Paresthesia",
    label_th: "ชา / เส้นประสาท",
    short_en: "Numbness",
    short_th: "ชา",
    dotColor: "#9333EA",
    badgeBg: "#F3E8FF",
    badgeText: "#7E22CE",
    badgeBorder: "#D8B4FE",
    zoneFill: "rgba(147, 51, 234, 0.30)",
  },
};

const FINDING_ORDER: ClinicalFindingType[] = [
  "pain",
  "tenderness",
  "swelling",
  "tightness",
  "numbness",
];

const SEVERITY_LABELS: Record<
  FindingSeverity,
  { en: string; th: string; bg: string; text: string; border: string }
> = {
  mild: {
    en: "Mild",
    th: "เล็กน้อย",
    bg: "#ECFDF5",
    text: "#047857",
    border: "#6EE7B7",
  },
  moderate: {
    en: "Moderate",
    th: "ปานกลาง",
    bg: "#FEF3C7",
    text: "#B45309",
    border: "#FCD34D",
  },
  severe: {
    en: "Severe",
    th: "รุนแรง",
    bg: "#FEE2E2",
    text: "#B91C1C",
    border: "#FCA5A5",
  },
};

const SIDE_LABELS: Record<AffectedSide, { en: string; th: string }> = {
  left: { en: "Left Knee", th: "เข่าซ้าย" },
  right: { en: "Right Knee", th: "เข่าขวา" },
  bilateral: { en: "Bilateral (Both)", th: "ทั้งสองข้าง" },
};

const CLIENT_SIDE_LABELS: Record<AffectedSide, { en: string; th: string }> = {
  right: { en: "Right Knee", th: "เข่าขวา" },
  left: { en: "Left Knee", th: "เข่าซ้าย" },
  bilateral: { en: "Both Knees", th: "ทั้งสองข้าง" },
};

const ANTERIOR_VISIBLE_ZONES = new Set<string>([
  "anterior",
  "medial",
  "lateral",
  "diffuse",
]);
const POSTERIOR_VISIBLE_ZONES = new Set<string>([
  "posterior",
  "medial",
  "lateral",
  "diffuse",
]);

const ZONE_MAP = Object.fromEntries(KNEE_ZONES.map((z) => [z.id, z]));

function getZoneLabel(zoneId: string, lang: "th" | "en"): string {
  const def = ZONE_MAP[zoneId];
  if (!def) return zoneId;
  return lang === "th" ? def.label_th : def.label_en;
}

function getLegBadgeText(
  side: LegSide,
  mode: "client" | "pt",
  lang: "th" | "en"
): string {
  if (lang === "en") {
    return side === "right" ? "Right (R)" : "Left (L)";
  }
  if (mode === "client") {
    // Pure Thai in Client TH mode — avoid English jargon/abbreviations
    return side === "right" ? "เข่าขวา" : "เข่าซ้าย";
  }
  return side === "right" ? "ขวา (R)" : "ซ้าย (L)";
}

function getTargetAriaLabel(
  side: LegSide,
  zone: KneeZone,
  view: "anterior" | "posterior",
  lang: "th" | "en"
): string {
  const sideLabel =
    lang === "th"
      ? side === "right"
        ? "เข่าขวา"
        : "เข่าซ้าย"
      : side === "right"
        ? "Right Knee"
        : "Left Knee";
  const zoneLabel = getZoneLabel(zone, lang);
  const viewLabel =
    lang === "th"
      ? view === "anterior"
        ? "ด้านหน้า"
        : "ด้านหลัง"
      : view === "anterior"
        ? "Anterior view"
        : "Posterior view";
  return `${sideLabel} ${zoneLabel} (${viewLabel})`;
}

function dedupeZones(zones: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const z of zones) {
    if (!seen.has(z)) {
      seen.add(z);
      out.push(z);
    }
  }
  return out;
}

function handleSvgKeyDown(
  e: React.KeyboardEvent<SVGGElement>,
  onTrigger: () => void
): void {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    onTrigger();
  }
}

interface SvgZoneAppearance {
  active: boolean;
  fill: string;
  stroke: string;
  strokeWidth: number;
  findingDots: string[];
  findingCount: number;
}

export function KneeSvgChart(props: KneeSvgChartProps): React.JSX.Element {
  if (props.mode === "client") {
    return <ClientKneeChartInner {...props} />;
  }
  return <PTKneeChartInner {...props} />;
}

export function KneeClientChart(
  props: ClientBodyChartProps
): React.JSX.Element {
  return <ClientKneeChartInner {...props} />;
}

export function KneePTChart(props: PTBodyChartProps): React.JSX.Element {
  return <PTKneeChartInner {...props} />;
}

/* ============================================================================
 * Bilateral Dual-Leg Anatomical Geometry Helpers (viewBox 0 0 460 350)
 * Midline x = 230 | Viewer-Left Knee cx = 145 | Viewer-Right Knee cx = 315
 * ========================================================================== */

// Anterior sculpted lower-limb contours (Q-angle taper, femoral condyles, subtle joint line, fibular head, asymmetric malleoli & feet)
const LEG_OUTLINE_LEFT_ANT_OPEN =
  "M 111,44 C 107,54 102,65 101,80 C 100,98 102,120 105,142 C 107,153 108,161 109,167 C 108,173 106,179 107,185 C 107,190 108,193 108,196 C 108,201 106,207 105,214 C 105,219 107,223 108,228 C 108,238 109,250 112,263 C 116,277 123,292 128,304 C 128,307 127,310 128,313 C 126,318 121,324 120,330 C 120,334 124,336 129,336 C 136,337 145,338 155,337 C 162,337 166,334 164,328 C 162,322 158,316 157,311 C 159,307 159,303 158,300 C 158,292 164,279 170,265 C 175,252 178,239 178,228 C 179,223 181,219 182,214 C 183,207 181,201 181,196 C 181,193 182,190 183,185 C 184,179 183,174 183,169 C 184,163 186,156 189,147 C 196,130 205,112 211,98 C 215,89 221,88 230,88";

const LEG_OUTLINE_RIGHT_ANT_OPEN =
  "M 349,44 C 353,54 358,65 359,80 C 360,98 358,120 355,142 C 353,153 352,161 351,167 C 352,173 354,179 353,185 C 353,190 352,193 352,196 C 352,201 354,207 355,214 C 355,219 353,223 352,228 C 352,238 351,250 348,263 C 344,277 337,292 332,304 C 332,307 333,310 332,313 C 334,318 339,324 340,330 C 340,334 336,336 331,336 C 324,337 315,338 305,337 C 298,337 294,334 296,328 C 298,322 302,316 303,311 C 301,307 301,303 302,300 C 302,292 296,279 290,265 C 285,252 282,239 282,228 C 281,223 279,219 278,214 C 277,207 279,201 279,196 C 279,193 278,190 277,185 C 276,179 277,174 277,169 C 276,163 274,156 271,147 C 264,130 255,112 249,98 C 245,89 239,88 230,88";

const PELVIS_FULL_ANT =
  "M 111,44 C 107,54 102,65 101,80 C 100,98 102,120 105,142 C 107,153 108,161 109,167 C 108,173 106,179 107,185 C 107,190 108,193 108,196 C 108,201 106,207 105,214 C 105,219 107,223 108,228 C 108,238 109,250 112,263 C 116,277 123,292 128,304 C 128,307 127,310 128,313 C 126,318 121,324 120,330 C 120,334 124,336 129,336 C 136,337 145,338 155,337 C 162,337 166,334 164,328 C 162,322 158,316 157,311 C 159,307 159,303 158,300 C 158,292 164,279 170,265 C 175,252 178,239 178,228 C 179,223 181,219 182,214 C 183,207 181,201 181,196 C 181,193 182,190 183,185 C 184,179 183,174 183,169 C 184,163 186,156 189,147 C 196,130 205,112 211,98 C 215,89 221,88 230,88 C 239,88 245,89 249,98 C 255,112 264,130 271,147 C 274,156 276,163 277,169 C 277,174 276,179 277,185 C 278,190 279,193 279,196 C 279,201 277,207 278,214 C 279,219 281,223 282,228 C 282,239 285,252 290,265 C 296,279 302,292 302,300 C 301,303 301,307 303,311 C 302,316 298,322 296,328 C 294,334 298,337 305,337 C 315,338 324,337 331,336 C 336,336 340,334 340,330 C 339,324 334,318 332,313 C 333,310 332,307 332,304 C 337,292 344,277 348,263 C 351,250 352,238 352,228 C 353,223 355,219 355,214 C 354,207 352,201 352,196 C 352,193 353,190 353,185 C 354,179 352,173 351,167 C 352,161 353,153 355,142 C 358,120 360,98 359,80 C 358,65 353,54 349,44 C 312,47 148,47 111,44 Z";

// Posterior sculpted lower-limb contours (gluteal fold transition, twin gastrocnemius fuller medially, Achilles & rounded calcaneus heels)
const LEG_OUTLINE_LEFT_POST_OPEN =
  "M 111,44 C 107,54 102,65 101,80 C 100,98 102,120 105,142 C 107,153 108,161 109,167 C 108,173 106,179 107,185 C 107,190 108,193 108,196 C 108,201 106,207 105,214 C 105,219 107,223 108,228 C 107,237 107,248 110,260 C 114,274 123,290 128,303 C 129,307 127,310 128,313 C 125,318 125,326 129,332 C 134,337 151,337 156,332 C 160,326 160,318 157,312 C 158,307 159,303 158,300 C 158,290 166,277 173,263 C 179,250 180,238 178,228 C 179,223 181,219 182,214 C 183,207 181,201 181,196 C 181,193 182,190 183,185 C 184,179 183,174 183,169 C 184,163 186,156 189,147 C 196,130 205,112 211,98 C 215,89 221,88 230,86";

const LEG_OUTLINE_RIGHT_POST_OPEN =
  "M 349,44 C 353,54 358,65 359,80 C 360,98 358,120 355,142 C 353,153 352,161 351,167 C 352,173 354,179 353,185 C 353,190 352,193 352,196 C 352,201 354,207 355,214 C 355,219 353,223 352,228 C 353,237 353,248 350,260 C 346,274 337,290 332,303 C 331,307 333,310 332,313 C 335,318 335,326 331,332 C 326,337 309,337 304,332 C 300,326 300,318 303,312 C 302,307 301,303 302,300 C 302,290 294,277 287,263 C 281,250 280,238 282,228 C 281,223 279,219 278,214 C 277,207 279,201 279,196 C 279,193 278,190 277,185 C 276,179 277,174 277,169 C 276,163 274,156 271,147 C 264,130 255,112 249,98 C 245,89 239,88 230,86";

const PELVIS_FULL_POST =
  "M 111,44 C 107,54 102,65 101,80 C 100,98 102,120 105,142 C 107,153 108,161 109,167 C 108,173 106,179 107,185 C 107,190 108,193 108,196 C 108,201 106,207 105,214 C 105,219 107,223 108,228 C 107,237 107,248 110,260 C 114,274 123,290 128,303 C 129,307 127,310 128,313 C 125,318 125,326 129,332 C 134,337 151,337 156,332 C 160,326 160,318 157,312 C 158,307 159,303 158,300 C 158,290 166,277 173,263 C 179,250 180,238 178,228 C 179,223 181,219 182,214 C 183,207 181,201 181,196 C 181,193 182,190 183,185 C 184,179 183,174 183,169 C 184,163 186,156 189,147 C 196,130 205,112 211,98 C 215,89 221,88 230,86 C 239,88 245,89 249,98 C 255,112 264,130 271,147 C 274,156 276,163 277,169 C 277,174 276,179 277,185 C 278,190 279,193 279,196 C 279,201 277,207 278,214 C 279,219 281,223 282,228 C 280,238 281,250 287,263 C 294,277 302,290 302,300 C 301,303 302,307 303,312 C 300,318 300,326 304,332 C 309,337 326,337 331,332 C 335,326 335,318 332,313 C 333,310 331,307 332,303 C 337,290 346,274 350,260 C 353,248 353,237 352,228 C 353,223 355,219 355,214 C 354,207 352,201 352,196 C 352,193 353,190 353,185 C 354,179 352,173 351,167 C 352,161 353,153 355,142 C 358,120 360,98 359,80 C 358,65 353,54 349,44 C 312,47 148,47 111,44 Z";

// Knee-joint-only anatomical capsule overlays (strictly bounded within y = 156..229; never thigh or shin)
const KNEE_DIFFUSE_LEFT_SLOT =
  "M 108.5,167 C 120,156 172,156 183.5,167 C 183,173 184,179 183,185 C 182,190 181,193 181,196 C 181,201 183,207 182,214 C 181,219 179.5,222 178.5,225 C 167,229 121,229 108,225 C 106.5,222 105,219 105,214 C 106,207 108,201 108,196 C 108,193 107,190 107,185 C 106,179 108,173 108.5,167 Z";

const KNEE_DIFFUSE_RIGHT_SLOT =
  "M 351.5,167 C 340,156 288,156 276.5,167 C 277,173 276,179 277,185 C 278,190 279,193 279,196 C 279,201 277,207 278,214 C 279,219 280.5,222 281.5,225 C 293,229 339,229 352,225 C 353.5,222 355,219 355,214 C 354,207 352,201 352,196 C 352,193 353,190 353,185 C 354,179 352,173 351.5,167 Z";

// Viewer-left leg interactive joint-line crescents (strictly flush inside sculpted knee contour)
const LEFT_SLOT_OUTER_JOINT =
  "M 111,169 C 118,171 122,180 123,194 C 122,208 118,217 110,219 C 107.5,214 107.5,206 110,196 C 109.5,189 108,179 111,169 Z";
const LEFT_SLOT_INNER_JOINT =
  "M 181,169 C 173,171 168,180 167,194 C 168,208 173,217 180,219 C 181,214 181,206 179,196 C 180,189 182.5,179 181,169 Z";

// Viewer-right leg interactive joint-line crescents (mirrored across x = 230)
const RIGHT_SLOT_INNER_JOINT =
  "M 279,169 C 287,171 292,180 293,194 C 292,208 287,217 280,219 C 279,214 279,206 281,196 C 280,189 277.5,179 279,169 Z";
const RIGHT_SLOT_OUTER_JOINT =
  "M 349,169 C 342,171 338,180 337,194 C 338,208 342,217 350,219 C 352.5,214 352.5,206 350,196 C 350.5,189 352,179 349,169 Z";

// Center interactive zones: inverted-shield patellar/peripatellar (anterior) and soft diamond popliteal fossa (posterior)
function getCenterZonePath(cx: number, view: "anterior" | "posterior"): string {
  if (view === "anterior") {
    return `M ${cx},166 C ${cx + 13},166 ${cx + 20},175 ${cx + 19},189 C ${cx + 18},203 ${cx + 10},217 ${cx},217 C ${cx - 10},217 ${cx - 18},203 ${cx - 19},189 C ${cx - 20},175 ${cx - 13},166 ${cx},166 Z`;
  }
  return `M ${cx},168 C ${cx + 9},173 ${cx + 19},184 ${cx + 19},193 C ${cx + 19},203 ${cx + 9},213 ${cx},217 C ${cx - 9},213 ${cx - 19},203 ${cx - 19},193 C ${cx - 19},184 ${cx - 9},173 ${cx},168 Z`;
}

/* ============================================================================
 * Shared Bilateral Anatomical Knee SVG Pair (Anterior + Posterior + Both)
 * ========================================================================== */

interface KneeViewsSvgProps {
  mode: "client" | "pt";
  language: "th" | "en";
  affectedSide?: AffectedSide;
  getZoneAppearance: (zoneId: KneeZone, side: LegSide) => SvgZoneAppearance;
  onZoneSelect: (zoneId: KneeZone, side: LegSide) => void;
  activeEditingZone?: KneeZone | null;
  activeEditingSide?: AffectedSide | null;
  anteriorCount: number;
  posteriorCount: number;
}

function KneeViewsSvg({
  mode,
  language,
  affectedSide = "right",
  getZoneAppearance,
  onZoneSelect,
  activeEditingZone = null,
  activeEditingSide = null,
  anteriorCount,
  posteriorCount,
}: KneeViewsSvgProps): React.JSX.Element {
  const [activeView, setActiveView] = React.useState<KneeViewTab>("anterior");
  const rawUid = React.useId();
  const safeUid = rawUid.replace(/[^a-zA-Z0-9_-]/g, "");

  const idPrefix = mode === "client" ? "client-zone-svg" : "pt-zone-svg";
  const sideHitStroke = mode === "client" ? 10 : 6;

  // Clinical Anatomical Orientation:
  // Anterior (facing patient): Viewer-LEFT = Patient's RIGHT (R), Viewer-RIGHT = Patient's LEFT (L)
  // Posterior (behind patient): Viewer-LEFT = Patient's LEFT (L), Viewer-RIGHT = Patient's RIGHT (R)
  // In BOTH views, each leg's fibula & Lateral side sit on the OUTER margin, Medial faces midline x=230.
  const anteriorViewerLeftSide: LegSide = "right";
  const anteriorViewerRightSide: LegSide = "left";
  const posteriorViewerLeftSide: LegSide = "left";
  const posteriorViewerRightSide: LegSide = "right";

  const isLegHighlightedAsPrimary = (legSide: LegSide): boolean => {
    return affectedSide === "bilateral" || affectedSide === legSide;
  };

  const isEditingTarget = (zone: KneeZone, legSide: LegSide): boolean => {
    if (activeEditingZone !== zone) return false;
    if (activeEditingSide === "bilateral") return true;
    return activeEditingSide === legSide;
  };

  const getDefsPrefix = (view: "anterior" | "posterior"): string =>
    `${view === "anterior" ? "ant" : "post"}-${safeUid}`;

  const getLegStrokeColor = (legSide: LegSide): string =>
    isLegHighlightedAsPrimary(legSide) ? "#0D9488" : "#64748B";

  const tabAnteriorLabel = language === "th" ? "ด้านหน้า" : "Anterior";
  const tabPosteriorLabel = language === "th" ? "ด้านหลัง" : "Posterior";
  const tabBothLabel = language === "th" ? "แสดงทั้งหน้า-หลัง" : "Show Both";

  const anteriorHeading =
    language === "th"
      ? mode === "client"
        ? "ด้านหน้าเข่า"
        : "ด้านหน้าเข่า (Anterior)"
      : "Anterior (Front)";
  const posteriorHeading =
    language === "th"
      ? mode === "client"
        ? "ด้านหลังเข่า"
        : "ด้านหลังเข่า (Posterior)"
      : "Posterior (Back)";

  const renderSvgDefs = (
    view: "anterior" | "posterior",
    viewerLeftSide: LegSide,
    viewerRightSide: LegSide
  ) => {
    const p = getDefsPrefix(view);
    const fullPath = view === "anterior" ? PELVIS_FULL_ANT : PELVIS_FULL_POST;
    const leftStrokeColor = getLegStrokeColor(viewerLeftSide);
    const rightStrokeColor = getLegStrokeColor(viewerRightSide);

    return (
      <defs>
        <clipPath id={`${p}-silhouette-clip`}>
          <path d={fullPath} />
        </clipPath>
        <linearGradient id={`${p}-limb-base`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F6F3EE" />
          <stop offset="12%" stopColor="#F2EEE8" />
          <stop offset="78%" stopColor="#EFECE7" />
          <stop offset="100%" stopColor="#E7E1D9" />
        </linearGradient>
        <linearGradient id={`${p}-shadow-left`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#B8AEA2" stopOpacity={0.34} />
          <stop offset="100%" stopColor="#B8AEA2" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${p}-shadow-right`} x1="1" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor="#B8AEA2" stopOpacity={0.34} />
          <stop offset="100%" stopColor="#B8AEA2" stopOpacity={0} />
        </linearGradient>
        <linearGradient
          id={`${p}-stroke-fade-left`}
          x1="0"
          y1="44"
          x2="0"
          y2="338"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={leftStrokeColor} stopOpacity={0} />
          <stop offset="7%" stopColor={leftStrokeColor} stopOpacity={1} />
          <stop offset="100%" stopColor={leftStrokeColor} stopOpacity={1} />
        </linearGradient>
        <linearGradient
          id={`${p}-stroke-fade-right`}
          x1="0"
          y1="44"
          x2="0"
          y2="338"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={rightStrokeColor} stopOpacity={0} />
          <stop offset="7%" stopColor={rightStrokeColor} stopOpacity={1} />
          <stop offset="100%" stopColor={rightStrokeColor} stopOpacity={1} />
        </linearGradient>
        <linearGradient
          id={`${p}-top-fade`}
          x1="0"
          y1="42"
          x2="0"
          y2="62"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={1} />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
        </linearGradient>
      </defs>
    );
  };

  const renderFindingBadge = (
    cx: number,
    cy: number,
    app: SvgZoneAppearance
  ) => {
    if (app.findingCount <= 0) return null;
    const dots = app.findingDots.slice(0, 3);
    const pillW = Math.max(22, 13 + dots.length * 6);
    return (
      <g pointerEvents="none">
        <rect
          x={cx - pillW / 2}
          y={cy - 9}
          width={pillW}
          height={18}
          rx={9}
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth={1.3}
        />
        {dots.map((dotColor, idx) => (
          <circle
            key={`${dotColor}-${idx}`}
            cx={cx - pillW / 2 + 6.5 + idx * 5.5}
            cy={cy}
            r={2.5}
            fill={dotColor}
          />
        ))}
        <text
          x={cx + pillW / 2 - 5.5}
          y={cy + 3.2}
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="700"
          fill="#0F172A"
        >
          {app.findingCount}
        </text>
      </g>
    );
  };

  const renderSideMarkerBadge = (
    cx: number,
    cy: number,
    sideType: "medial" | "lateral",
    pointerLeftX?: number,
    pointerRightX?: number
  ) => {
    const isMedial = sideType === "medial";
    const primaryText =
      language === "th"
        ? isMedial
          ? "ด้านใน"
          : "ด้านนอก"
        : isMedial
          ? "Medial"
          : "Lateral";
    const subText =
      language === "th" && mode === "pt"
        ? isMedial
          ? "(Medial)"
          : "(Lateral)"
        : null;

    const badgeW = subText ? 66 : 62;
    const badgeH = subText ? 40 : 30;
    const badgeFill = isMedial ? "#F0FDFA" : "#F8FAFC";
    const badgeStroke = isMedial ? "#5EEAD4" : "#CBD5E1";
    const textColor = isMedial ? "#0F766E" : "#334155";

    return (
      <g pointerEvents="none">
        {pointerLeftX !== undefined ? (
          <line
            x1={pointerLeftX}
            y1={cy}
            x2={cx - badgeW / 2}
            y2={cy}
            stroke={badgeStroke}
            strokeWidth={1.3}
            strokeDasharray="3 2"
          />
        ) : null}
        {pointerRightX !== undefined ? (
          <line
            x1={cx + badgeW / 2}
            y1={cy}
            x2={pointerRightX}
            y2={cy}
            stroke={badgeStroke}
            strokeWidth={1.3}
            strokeDasharray="3 2"
          />
        ) : null}
        <rect
          x={cx - badgeW / 2}
          y={cy - badgeH / 2}
          width={badgeW}
          height={badgeH}
          rx={8}
          fill={badgeFill}
          stroke={badgeStroke}
          strokeWidth={1.3}
        />
        <text
          x={cx}
          y={subText ? cy - 2.5 : cy + 4.5}
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill={textColor}
        >
          {primaryText}
        </text>
        {subText ? (
          <text
            x={cx}
            y={cy + 12.5}
            textAnchor="middle"
            fontSize="10"
            fontWeight="600"
            fill="#475569"
          >
            {subText}
          </text>
        ) : null}
      </g>
    );
  };

  const renderLegSideHeader = (cx: number, legSide: LegSide) => {
    const isPrimary = isLegHighlightedAsPrimary(legSide);
    const label = getLegBadgeText(legSide, mode, language);
    const pillW = mode === "client" && language === "th" ? 96 : 104;
    const fill =
      legSide === "right"
        ? isPrimary
          ? "#CCFBF1"
          : "#F0FDFA"
        : isPrimary
          ? "#E0F2FE"
          : "#F1F5F9";
    const stroke =
      legSide === "right"
        ? isPrimary
          ? "#0D9488"
          : "#99F6E4"
        : isPrimary
          ? "#0284C7"
          : "#CBD5E1";
    const textColor =
      legSide === "right" ? "#0F766E" : isPrimary ? "#0369A1" : "#334155";

    return (
      <g pointerEvents="none" data-leg-header={legSide}>
        <rect
          x={cx - pillW / 2}
          y={8}
          width={pillW}
          height={28}
          rx={14}
          fill={fill}
          stroke={stroke}
          strokeWidth={isPrimary ? 1.8 : 1.3}
        />
        <text
          x={cx}
          y={26.5}
          textAnchor="middle"
          fontSize="13"
          fontWeight="700"
          fill={textColor}
        >
          {label}
        </text>
      </g>
    );
  };

  const renderBodySilhouetteBase = (view: "anterior" | "posterior") => {
    const p = getDefsPrefix(view);
    const fullPath = view === "anterior" ? PELVIS_FULL_ANT : PELVIS_FULL_POST;

    const renderMuscleShading = (slot: "left" | "right") => {
      const cx = slot === "left" ? 145 : 315;
      const sgn = slot === "left" ? 1 : -1;
      const shadowUrl = `url(#${p}-shadow-${slot})`;
      if (view === "anterior") {
        return (
          <g key={`shade-${slot}`}>
            <path
              d={`M ${cx - 42 * sgn},62 C ${cx - 47 * sgn},98 ${cx - 43 * sgn},136 ${cx - 34 * sgn},162 C ${cx - 28 * sgn},146 ${cx - 31 * sgn},108 ${cx - 26 * sgn},68 Z`}
              fill={shadowUrl}
            />
            <path
              d={`M ${cx + 56 * sgn},96 C ${cx + 48 * sgn},124 ${cx + 39 * sgn},148 ${cx + 35 * sgn},167 C ${cx + 28 * sgn},159 ${cx + 30 * sgn},136 ${cx + 38 * sgn},106 Z`}
              fill={shadowUrl}
              opacity={0.55}
            />
            <ellipse
              cx={cx - 2 * sgn}
              cy={116}
              rx={16}
              ry={44}
              fill="#FFFFFF"
              opacity={0.38}
            />
            <ellipse
              cx={cx - 3 * sgn}
              cy={264}
              rx={11}
              ry={34}
              fill="#FFFFFF"
              opacity={0.34}
            />
          </g>
        );
      }
      return (
        <g key={`shade-${slot}`}>
          <path
            d={`M ${cx - 42 * sgn},62 C ${cx - 47 * sgn},98 ${cx - 43 * sgn},136 ${cx - 34 * sgn},162 C ${cx - 28 * sgn},146 ${cx - 31 * sgn},108 ${cx - 26 * sgn},68 Z`}
            fill={shadowUrl}
          />
          <path
            d={`M ${cx - 40 * sgn},87 C ${cx - 18 * sgn},99 ${cx + 20 * sgn},102 ${cx + 50 * sgn},90 C ${cx + 38 * sgn},98 ${cx + 12 * sgn},102 ${cx - 12 * sgn},96 Z`}
            fill="#C2B8AC"
            opacity={0.3}
          />
          <ellipse
            cx={cx}
            cy={193}
            rx={16}
            ry={14}
            fill="#CFC6BB"
            opacity={0.45}
          />
          <ellipse
            cx={cx - 13 * sgn}
            cy={249}
            rx={9}
            ry={21}
            fill="#FFFFFF"
            opacity={0.34}
          />
          <ellipse
            cx={cx + 14 * sgn}
            cy={252}
            rx={10}
            ry={23}
            fill="#FFFFFF"
            opacity={0.34}
          />
          <ellipse
            cx={cx - 12 * sgn}
            cy={296}
            rx={4}
            ry={11}
            fill="#C2B8AC"
            opacity={0.32}
          />
          <ellipse
            cx={cx + 10 * sgn}
            cy={294}
            rx={4}
            ry={10}
            fill="#C2B8AC"
            opacity={0.32}
          />
        </g>
      );
    };

    return (
      <g pointerEvents="none">
        {/* Subtle vertical anatomical midline reference */}
        <line
          x1={230}
          y1={46}
          x2={230}
          y2={334}
          stroke="#CBD5E1"
          strokeWidth={1}
          strokeDasharray="4 4"
        />
        {/* Unified pelvis & bilateral lower-limb base silhouette */}
        <path d={fullPath} fill={`url(#${p}-limb-base)`} />
        <g clipPath={`url(#${p}-silhouette-clip)`}>
          {renderMuscleShading("left")}
          {renderMuscleShading("right")}
        </g>
        {/* Pelvis / hip anatomical creases (inguinal anteriorly, twin gluteal folds posteriorly) */}
        {view === "anterior" ? (
          <>
            <path
              d="M 122,60 C 152,75 186,82 214,86"
              fill="none"
              stroke="#C6BDB2"
              strokeWidth={1.15}
              opacity={0.7}
              strokeLinecap="round"
            />
            <path
              d="M 338,60 C 308,75 274,82 246,86"
              fill="none"
              stroke="#C6BDB2"
              strokeWidth={1.15}
              opacity={0.7}
              strokeLinecap="round"
            />
            <path
              d="M 218,80 Q 230,83 242,80"
              fill="none"
              stroke="#CEC7BE"
              strokeWidth={1}
              opacity={0.75}
            />
            <circle cx={122} cy={60} r={1.8} fill="#B2A89C" opacity={0.55} />
            <circle cx={338} cy={60} r={1.8} fill="#B2A89C" opacity={0.55} />
          </>
        ) : (
          <>
            <path
              d="M 230,58 C 230,67 230,76 230,84"
              fill="none"
              stroke="#C2B9AE"
              strokeWidth={1.15}
              opacity={0.75}
              strokeLinecap="round"
            />
            <path
              d="M 118,87 C 146,98 184,100 218,86"
              fill="none"
              stroke="#B6ACA0"
              strokeWidth={1.4}
              opacity={0.75}
              strokeLinecap="round"
            />
            <path
              d="M 342,87 C 314,98 276,100 242,86"
              fill="none"
              stroke="#B6ACA0"
              strokeWidth={1.4}
              opacity={0.75}
              strokeLinecap="round"
            />
            <path
              d="M 218,54 Q 230,58 242,54"
              fill="none"
              stroke="#CBC2B8"
              strokeWidth={1}
              opacity={0.65}
            />
          </>
        )}
        {/* Soft upper-waist crop fade so the torso transitions cleanly onto the white canvas */}
        <rect
          x={85}
          y={42}
          width={290}
          height={22}
          fill={`url(#${p}-top-fade)`}
        />
      </g>
    );
  };

  const renderLegAnatomy = (
    slot: "left" | "right",
    view: "anterior" | "posterior",
    legSide: LegSide
  ) => {
    const isLeftSlot = slot === "left";
    const cx = isLeftSlot ? 145 : 315;
    const sgn = isLeftSlot ? 1 : -1;
    const p = getDefsPrefix(view);

    const legOutlineStrokePath =
      view === "anterior"
        ? isLeftSlot
          ? LEG_OUTLINE_LEFT_ANT_OPEN
          : LEG_OUTLINE_RIGHT_ANT_OPEN
        : isLeftSlot
          ? LEG_OUTLINE_LEFT_POST_OPEN
          : LEG_OUTLINE_RIGHT_POST_OPEN;

    const diffuseCapsulePath = isLeftSlot
      ? KNEE_DIFFUSE_LEFT_SLOT
      : KNEE_DIFFUSE_RIGHT_SLOT;

    const outerJointPath = isLeftSlot
      ? LEFT_SLOT_OUTER_JOINT
      : RIGHT_SLOT_OUTER_JOINT;
    const innerJointPath = isLeftSlot
      ? LEFT_SLOT_INNER_JOINT
      : RIGHT_SLOT_INNER_JOINT;
    const centerZonePath = getCenterZonePath(cx, view);

    // Outer side of each leg is always Lateral (with Fibula); inner faces midline x=230 (Medial)
    const outerZone: KneeZone = "lateral";
    const innerZone: KneeZone = "medial";
    const centerZone: KneeZone = view === "anterior" ? "anterior" : "posterior";

    const outerApp = getZoneAppearance(outerZone, legSide);
    const innerApp = getZoneAppearance(innerZone, legSide);
    const centerApp = getZoneAppearance(centerZone, legSide);
    const diffuseApp = getZoneAppearance("diffuse", legSide);
    const editingDiffuse = isEditingTarget("diffuse", legSide);

    const viewSuffix = view === "posterior" ? "-posterior" : "";
    const outerId = `${idPrefix}-${legSide}-lateral${viewSuffix}`;
    const innerId = `${idPrefix}-${legSide}-medial${viewSuffix}`;
    const centerId = `${idPrefix}-${legSide}-${centerZone}`;

    const outerBadgeX = isLeftSlot ? 112 : 348;
    const innerBadgeX = isLeftSlot ? 178 : 282;

    const fibulaPath = isLeftSlot
      ? "M 111,217 C 108,220 108,226 111,230 L 128,307"
      : "M 349,217 C 352,220 352,226 349,230 L 332,307";
    const fibulaHeadCx = isLeftSlot ? 109 : 351;

    const legStrokeWidth = isLegHighlightedAsPrimary(legSide) ? 2.1 : 1.6;
    const legStrokeUrl = isLeftSlot
      ? `url(#${p}-stroke-fade-left)`
      : `url(#${p}-stroke-fade-right)`;

    const resolveSubZoneVisual = (zone: KneeZone, app: SvgZoneAppearance) => {
      const editing = isEditingTarget(zone, legSide);
      if (app.active) {
        return {
          fill: app.fill,
          stroke: editing ? "#0F172A" : app.stroke,
          strokeWidth: editing ? 3 : app.strokeWidth,
          strokeOpacity: 1,
          strokeDasharray: undefined as string | undefined,
        };
      }
      if (diffuseApp.active) {
        // Keep inactive sub-zones translucent so the knee-joint diffuse glow shines vividly
        return {
          fill: "rgba(255, 255, 255, 0.08)",
          stroke: editing ? "#0F172A" : diffuseApp.stroke,
          strokeWidth: editing ? 3 : 1.2,
          strokeOpacity: editing ? 1 : 0.55,
          strokeDasharray: editing ? undefined : "3 2",
        };
      }
      return {
        fill: app.fill,
        stroke: editing ? "#0F172A" : app.stroke,
        strokeWidth: editing ? 3 : app.strokeWidth,
        strokeOpacity: 1,
        strokeDasharray: undefined as string | undefined,
      };
    };

    const outerVisual = resolveSubZoneVisual(outerZone, outerApp);
    const innerVisual = resolveSubZoneVisual(innerZone, innerApp);
    const centerVisual = resolveSubZoneVisual(centerZone, centerApp);

    const centerLabelFontSize =
      language === "th" ? "9.2" : view === "anterior" ? "8.5" : "7.8";

    return (
      <g data-leg-slot={slot} data-leg-side={legSide}>
        {renderLegSideHeader(cx, legSide)}

        {/* Sculpted Surface Anatomical Landmarks */}
        <g pointerEvents="none">
          {view === "anterior" ? (
            <>
              {/* Quadriceps & VMO teardrop curve */}
              <path
                d={`M ${cx - 19 * sgn},96 C ${cx - 25 * sgn},120 ${cx - 23 * sgn},142 ${cx - 15 * sgn},160`}
                fill="none"
                stroke="#C6BDB2"
                strokeWidth={1.15}
                opacity={0.7}
                strokeLinecap="round"
              />
              <path
                d={`M ${cx + 24 * sgn},102 C ${cx + 30 * sgn},124 ${cx + 29 * sgn},146 ${cx + 21 * sgn},161 C ${cx + 18 * sgn},166 ${cx + 14 * sgn},170 ${cx + 11 * sgn},171`}
                fill="none"
                stroke="#BDB4A8"
                strokeWidth={1.35}
                opacity={0.78}
                strokeLinecap="round"
              />
              <path
                d={`M ${cx - 12 * sgn},155 C ${cx - 6 * sgn},160 ${cx + 6 * sgn},160 ${cx + 12 * sgn},155`}
                fill="none"
                stroke="#CFC7BE"
                strokeWidth={1.05}
                opacity={0.75}
                strokeLinecap="round"
              />
              {/* Inverted-shield Patella contour */}
              <path
                d={`M ${cx},171 C ${cx + 10},171 ${cx + 13},177 ${cx + 12},187 C ${cx + 11},197 ${cx + 6},203 ${cx},204 C ${cx - 6},203 ${cx - 11},197 ${cx - 12},187 C ${cx - 13},177 ${cx - 10},171 ${cx},171 Z`}
                fill="#FCFBF9"
                fillOpacity={0.55}
                stroke="#B5ABA0"
                strokeWidth={1.15}
              />
              {/* Patellar Tendon & Tibial Tuberosity */}
              <path
                d={`M ${cx - 4},205 L ${cx - 3.4},227 M ${cx + 4},205 L ${cx + 3.4},227`}
                fill="none"
                stroke="#B5ABA0"
                strokeWidth={1.15}
                strokeLinecap="round"
              />
              <ellipse
                cx={cx}
                cy={229}
                rx={5}
                ry={2.6}
                fill="#E3DDD5"
                opacity={0.7}
              />
              {/* Tibial shin crest highlight & tibialis anterior contour */}
              <path
                d={`M ${cx},234 C ${cx - 1},255 ${cx - 1.5},279 ${cx - 1 * sgn},303`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={1.9}
                opacity={0.58}
                strokeLinecap="round"
              />
              <path
                d={`M ${cx - 4 * sgn},238 C ${cx - 9 * sgn},256 ${cx - 9 * sgn},273 ${cx - 4 * sgn},296`}
                fill="none"
                stroke="#CFC7BD"
                strokeWidth={1}
                opacity={0.55}
                strokeLinecap="round"
              />
              {/* Malleoli bony hints (medial higher than lateral) */}
              <path
                d={`M ${cx - 16 * sgn},308 Q ${cx - 18 * sgn},311 ${cx - 15 * sgn},314`}
                fill="none"
                stroke="#AEA498"
                strokeWidth={1.05}
                strokeLinecap="round"
              />
              <path
                d={`M ${cx + 12 * sgn},299 Q ${cx + 14 * sgn},302 ${cx + 11 * sgn},305`}
                fill="none"
                stroke="#AEA498"
                strokeWidth={1.05}
                strokeLinecap="round"
              />
              {/* Subtle toe hints (hallux medial, pinky lateral) */}
              <path
                d={`M ${cx + 11 * sgn},329 C ${cx + 11 * sgn},332 ${cx + 11 * sgn},335 ${cx + 9 * sgn},336`}
                fill="none"
                stroke="#B0A69A"
                strokeWidth={0.95}
                opacity={0.75}
              />
              <path
                d={`M ${cx + 4 * sgn},330 C ${cx + 4 * sgn},333 ${cx + 3 * sgn},335 ${cx + 2 * sgn},337`}
                fill="none"
                stroke="#B0A69A"
                strokeWidth={0.85}
                opacity={0.65}
              />
              <path
                d={`M ${cx - 3 * sgn},330 C ${cx - 3 * sgn},333 ${cx - 4 * sgn},335 ${cx - 4 * sgn},336`}
                fill="none"
                stroke="#B0A69A"
                strokeWidth={0.85}
                opacity={0.6}
              />
              <path
                d={`M ${cx - 10 * sgn},329 C ${cx - 11 * sgn},332 ${cx - 12 * sgn},334 ${cx - 12 * sgn},335`}
                fill="none"
                stroke="#B0A69A"
                strokeWidth={0.8}
                opacity={0.55}
              />
              <path
                d={`M ${cx - 16 * sgn},328 C ${cx - 17 * sgn},330 ${cx - 18 * sgn},332 ${cx - 18 * sgn},334`}
                fill="none"
                stroke="#B0A69A"
                strokeWidth={0.8}
                opacity={0.5}
              />
            </>
          ) : (
            <>
              {/* Diverging medial & lateral hamstring tendons */}
              <path
                d={`M ${cx - 18 * sgn},106 C ${cx - 21 * sgn},132 ${cx - 22 * sgn},154 ${cx - 25 * sgn},178`}
                fill="none"
                stroke="#C0B7AC"
                strokeWidth={1.25}
                opacity={0.75}
                strokeLinecap="round"
              />
              <path
                d={`M ${cx + 22 * sgn},108 C ${cx + 23 * sgn},132 ${cx + 22 * sgn},154 ${cx + 25 * sgn},178`}
                fill="none"
                stroke="#C0B7AC"
                strokeWidth={1.25}
                opacity={0.75}
                strokeLinecap="round"
              />
              {/* Soft curved popliteal skin creases */}
              <path
                d={`M ${cx - 26},190 Q ${cx},196 ${cx + 26},190`}
                fill="none"
                stroke="#9C9286"
                strokeWidth={1.2}
                strokeLinecap="round"
              />
              <path
                d={`M ${cx - 20},198 Q ${cx},202 ${cx + 20},198`}
                fill="none"
                stroke="#B5ACA1"
                strokeWidth={1}
                strokeLinecap="round"
              />
              {/* Twin gastrocnemius calf bellies (medial fuller & lower) */}
              <path
                d={`M ${cx - 17 * sgn},228 C ${cx - 26 * sgn},243 ${cx - 24 * sgn},261 ${cx - 11 * sgn},273`}
                fill="none"
                stroke="#C0B7AC"
                strokeWidth={1.15}
                opacity={0.65}
                strokeLinecap="round"
              />
              <path
                d={`M ${cx + 17 * sgn},228 C ${cx + 27 * sgn},244 ${cx + 26 * sgn},267 ${cx + 11 * sgn},279`}
                fill="none"
                stroke="#C0B7AC"
                strokeWidth={1.15}
                opacity={0.68}
                strokeLinecap="round"
              />
              <path
                d={`M ${cx - 1 * sgn},232 C ${cx - 1.5 * sgn},248 ${cx - 1.5 * sgn},263 ${cx - 1 * sgn},275`}
                fill="none"
                stroke="#CBC2B8"
                strokeWidth={0.95}
                opacity={0.55}
                strokeLinecap="round"
              />
              {/* Achilles tendon narrowing cleanly into rounded calcaneus heel */}
              <path
                d={`M ${cx - 5},280 L ${cx - 4.2},320 L ${cx + 3.2},320 L ${cx + 4},280 Z`}
                fill="#F2EFEA"
                opacity={0.65}
              />
              <path
                d={`M ${cx - 5},280 C ${cx - 4.8},295 ${cx - 4.8},308 ${cx - 5.8},320`}
                fill="none"
                stroke="#C0B7AC"
                strokeWidth={1.05}
                strokeLinecap="round"
              />
              <path
                d={`M ${cx + 4},280 C ${cx + 3.8},295 ${cx + 3.8},308 ${cx + 4.8},320`}
                fill="none"
                stroke="#C0B7AC"
                strokeWidth={1.05}
                strokeLinecap="round"
              />
              <path
                d={`M ${cx - 10},327 Q ${cx},333 ${cx + 10},327`}
                fill="none"
                stroke="#BFB6AB"
                strokeWidth={1.05}
                strokeLinecap="round"
              />
              {/* Malleoli (medial higher than lateral) */}
              <path
                d={`M ${cx - 15 * sgn},308 Q ${cx - 17 * sgn},311 ${cx - 14 * sgn},314`}
                fill="none"
                stroke="#AEA498"
                strokeWidth={1.05}
                strokeLinecap="round"
              />
              <path
                d={`M ${cx + 11 * sgn},299 Q ${cx + 13 * sgn},302 ${cx + 10 * sgn},305`}
                fill="none"
                stroke="#AEA498"
                strokeWidth={1.05}
                strokeLinecap="round"
              />
              {/* Subtle outer forefoot hint peeking laterally past the heel */}
              <path
                d={`M ${cx - 19 * sgn},319 C ${cx - 22 * sgn},324 ${cx - 21 * sgn},329 ${cx - 17 * sgn},330`}
                fill="none"
                stroke="#C5BCB2"
                strokeWidth={0.95}
                opacity={0.55}
              />
            </>
          )}

          {/* Lateral Fibula Head & Shaft (ALWAYS on outer side of leg) */}
          <path
            d={fibulaPath}
            fill="none"
            stroke="#94A3B8"
            strokeWidth={1.2}
            strokeDasharray="3 2.5"
            opacity={0.72}
            data-anatomy="fibula"
            data-side={legSide}
          />
          <circle
            cx={fibulaHeadCx}
            cy={216}
            r={2.7}
            fill="#E2E8F0"
            stroke="#94A3B8"
            strokeWidth={1}
            opacity={0.85}
          />
        </g>

        {/* Per-Leg Outer Contour Stroke (highlights primary affectedSide in PT mode) */}
        <path
          d={legOutlineStrokePath}
          fill="none"
          stroke={legStrokeUrl}
          strokeWidth={legStrokeWidth}
          strokeLinecap="round"
          pointerEvents="none"
        />

        {/* Knee-Joint-Only Diffuse Capsule Overlay (never covers thigh or lower leg) */}
        {(diffuseApp.active || editingDiffuse) && (
          <path
            d={diffuseCapsulePath}
            data-diffuse-overlay="knee-joint"
            data-side={legSide}
            data-view={view}
            fill={
              diffuseApp.active ? diffuseApp.fill : "rgba(15, 23, 42, 0.07)"
            }
            stroke={editingDiffuse ? "#0F172A" : diffuseApp.stroke}
            strokeWidth={diffuseApp.active && editingDiffuse ? 2.6 : 2.5}
            strokeDasharray={editingDiffuse ? "5 3" : "6 3"}
            pointerEvents="none"
          />
        )}

        {/* Interactive Zone: Outer (Lateral) */}
        <g
          id={outerId}
          data-side={legSide}
          data-zone-id={outerZone}
          data-view={view}
          role="button"
          tabIndex={0}
          aria-pressed={outerApp.active}
          aria-label={getTargetAriaLabel(legSide, outerZone, view, language)}
          className="cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-[#0F766E]"
          onClick={() => onZoneSelect(outerZone, legSide)}
          onKeyDown={(e) =>
            handleSvgKeyDown(e, () => onZoneSelect(outerZone, legSide))
          }
        >
          <path
            d={outerJointPath}
            fill="transparent"
            stroke="transparent"
            strokeWidth={sideHitStroke}
            pointerEvents="all"
          />
          <path
            d={outerJointPath}
            fill={outerVisual.fill}
            stroke={outerVisual.stroke}
            strokeWidth={outerVisual.strokeWidth}
            strokeOpacity={outerVisual.strokeOpacity}
            strokeDasharray={outerVisual.strokeDasharray}
          />
          {renderFindingBadge(outerBadgeX, 236, outerApp)}
        </g>

        {/* Interactive Zone: Inner (Medial) */}
        <g
          id={innerId}
          data-side={legSide}
          data-zone-id={innerZone}
          data-view={view}
          role="button"
          tabIndex={0}
          aria-pressed={innerApp.active}
          aria-label={getTargetAriaLabel(legSide, innerZone, view, language)}
          className="cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-[#0F766E]"
          onClick={() => onZoneSelect(innerZone, legSide)}
          onKeyDown={(e) =>
            handleSvgKeyDown(e, () => onZoneSelect(innerZone, legSide))
          }
        >
          <path
            d={innerJointPath}
            fill="transparent"
            stroke="transparent"
            strokeWidth={sideHitStroke}
            pointerEvents="all"
          />
          <path
            d={innerJointPath}
            fill={innerVisual.fill}
            stroke={innerVisual.stroke}
            strokeWidth={innerVisual.strokeWidth}
            strokeOpacity={innerVisual.strokeOpacity}
            strokeDasharray={innerVisual.strokeDasharray}
          />
          {renderFindingBadge(innerBadgeX, 236, innerApp)}
        </g>

        {/* Interactive Zone: Center (Anterior Patella or Posterior Popliteal Fossa) */}
        <g
          id={centerId}
          data-side={legSide}
          data-zone-id={centerZone}
          data-view={view}
          role="button"
          tabIndex={0}
          aria-pressed={centerApp.active}
          aria-label={getTargetAriaLabel(legSide, centerZone, view, language)}
          className="cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-[#0F766E]"
          onClick={() => onZoneSelect(centerZone, legSide)}
          onKeyDown={(e) =>
            handleSvgKeyDown(e, () => onZoneSelect(centerZone, legSide))
          }
        >
          <path
            d={centerZonePath}
            fill="transparent"
            stroke="transparent"
            strokeWidth={6}
            pointerEvents="all"
          />
          <path
            d={centerZonePath}
            fill={centerVisual.fill}
            stroke={centerVisual.stroke}
            strokeWidth={centerVisual.strokeWidth}
            strokeOpacity={centerVisual.strokeOpacity}
            strokeDasharray={centerVisual.strokeDasharray}
          />
          <text
            x={cx}
            y={195.5}
            textAnchor="middle"
            fontSize={centerLabelFontSize}
            fontWeight="700"
            fill={centerApp.active || diffuseApp.active ? "#111827" : "#334155"}
            pointerEvents="none"
          >
            {view === "anterior"
              ? language === "th"
                ? "หน้าเข่า"
                : "Anterior"
              : language === "th"
                ? "หลังเข่า"
                : "Posterior"}
          </text>
          {renderFindingBadge(cx, 175, centerApp)}
        </g>

        {/* Diffuse Finding Badge at Top Rim of Knee Capsule (PT mode, clear of sub-zone labels) */}
        {diffuseApp.active && renderFindingBadge(cx, 155, diffuseApp)}
      </g>
    );
  };

  const renderBadgePill = (count: number, selected: boolean) => {
    if (count <= 0) return null;
    return (
      <span
        className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold"
        style={{
          backgroundColor: selected ? "#FFFFFF" : "#0F766E",
          color: selected ? "#0F766E" : "#FFFFFF",
        }}
      >
        {count}
      </span>
    );
  };

  const showAnterior = activeView === "anterior" || activeView === "both";
  const showPosterior = activeView === "posterior" || activeView === "both";

  const cardsContainerClass =
    activeView === "both"
      ? "grid w-full grid-cols-1 gap-3 md:grid-cols-2"
      : "mx-auto w-full max-w-[520px]";

  const tabBtnHeightClass =
    mode === "client" ? "min-h-[56px] text-[0.95em]" : "min-h-[42px] text-xs";

  return (
    <div
      className="flex flex-col gap-3"
      data-affected-side={affectedSide}
      data-active-view={activeView}
    >
      {/* Separated Front / Back / Show Both Tab Switcher */}
      <div
        role="tablist"
        aria-label={
          language === "th"
            ? "เลือกมุมมองด้านหน้าหรือด้านหลังเข่า"
            : "Switch between Anterior, Posterior, or Both knee views"
        }
        className="mx-auto flex w-full max-w-[560px] flex-wrap sm:grid sm:grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 p-1.5"
      >
        <button
          id={`${idPrefix}-toggle-anterior`}
          type="button"
          role="tab"
          aria-selected={activeView === "anterior"}
          onClick={() => setActiveView("anterior")}
          className={`flex flex-1 min-w-[104px] items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 font-bold transition-colors cursor-pointer ${tabBtnHeightClass} ${
            activeView === "anterior"
              ? "bg-[#0F766E] text-white shadow-xs"
              : "bg-white text-[#1E293B] hover:bg-slate-50"
          }`}
        >
          <span>{tabAnteriorLabel}</span>
          {renderBadgePill(anteriorCount, activeView === "anterior")}
        </button>

        <button
          id={`${idPrefix}-toggle-posterior`}
          type="button"
          role="tab"
          aria-selected={activeView === "posterior"}
          onClick={() => setActiveView("posterior")}
          className={`flex flex-1 min-w-[104px] items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 font-bold transition-colors cursor-pointer ${tabBtnHeightClass} ${
            activeView === "posterior"
              ? "bg-[#0F766E] text-white shadow-xs"
              : "bg-white text-[#1E293B] hover:bg-slate-50"
          }`}
        >
          <span>{tabPosteriorLabel}</span>
          {renderBadgePill(posteriorCount, activeView === "posterior")}
        </button>

        <button
          id={`${idPrefix}-toggle-both`}
          type="button"
          role="tab"
          aria-selected={activeView === "both"}
          onClick={() => setActiveView("both")}
          className={`flex flex-1 min-w-[130px] items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 font-bold transition-colors cursor-pointer ${tabBtnHeightClass} ${
            activeView === "both"
              ? "bg-[#0F766E] text-white shadow-xs"
              : "bg-white text-[#1E293B] hover:bg-slate-50"
          }`}
        >
          <span className="text-center leading-tight">{tabBothLabel}</span>
        </button>
      </div>

      {/* Separated View Cards (both SVGs always remain mounted in DOM) */}
      <div className={cardsContainerClass}>
        {/* ==================== ANTERIOR VIEW CARD ==================== */}
        <div
          data-view-card="anterior"
          className={
            showAnterior
              ? `w-full rounded-2xl border bg-white p-3 sm:p-4 shadow-xs ${
                  affectedSide === "bilateral"
                    ? "border-2 border-[#0D9488]"
                    : "border-slate-300"
                }`
              : "hidden"
          }
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-col">
              <span
                className="font-bold text-slate-900"
                style={{ fontSize: mode === "client" ? "18px" : "14px" }}
              >
                {anteriorHeading}
              </span>
              <span className="text-xs text-slate-600">
                {language === "th" ? "มองจากด้านหน้า" : "Front View"}
              </span>
            </div>
            <span className="rounded-full bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-semibold text-[#0F766E] border border-[#99F6E4]">
              {language === "th"
                ? mode === "client"
                  ? "ซ้ายมือ = เข่าขวา"
                  : "ซ้ายมือ = ขวา (R)"
                : "Viewer Left = Right (R)"}
            </span>
          </div>

          <svg
            viewBox="0 0 460 350"
            className="svg-anatomy-frame w-full h-auto max-h-[370px] rounded-xl select-none"
            role="group"
            data-view="anterior"
            aria-label={
              language === "th"
                ? "แผนภาพด้านหน้าเข่าทั้งสองข้าง"
                : "Bilateral anterior knee diagram"
            }
          >
            {renderSvgDefs(
              "anterior",
              anteriorViewerLeftSide,
              anteriorViewerRightSide
            )}
            {/* Explicit crisp light canvas so SVG anatomy remains high-contrast in dark mode */}
            <rect
              x={0}
              y={0}
              width={460}
              height={350}
              rx={12}
              fill="#FFFFFF"
              pointerEvents="none"
            />
            {renderBodySilhouetteBase("anterior")}
            {renderLegAnatomy("left", "anterior", anteriorViewerLeftSide)}
            {renderLegAnatomy("right", "anterior", anteriorViewerRightSide)}
            {renderSideMarkerBadge(37, 194, "lateral", undefined, 107)}
            {renderSideMarkerBadge(230, 194, "medial", 183, 277)}
            {renderSideMarkerBadge(423, 194, "lateral", 353, undefined)}
          </svg>
        </div>

        {/* ==================== POSTERIOR VIEW CARD ==================== */}
        <div
          data-view-card="posterior"
          className={
            showPosterior
              ? `w-full rounded-2xl border bg-white p-3 sm:p-4 shadow-xs ${
                  affectedSide === "bilateral"
                    ? "border-2 border-[#0D9488]"
                    : "border-slate-300"
                }`
              : "hidden"
          }
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-col">
              <span
                className="font-bold text-slate-900"
                style={{ fontSize: mode === "client" ? "18px" : "14px" }}
              >
                {posteriorHeading}
              </span>
              <span className="text-xs text-slate-600">
                {language === "th" ? "มองจากด้านหลัง" : "Back View"}
              </span>
            </div>
            <span className="rounded-full bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-semibold text-[#0F766E] border border-[#99F6E4]">
              {language === "th"
                ? mode === "client"
                  ? "ซ้ายมือ = เข่าซ้าย"
                  : "ซ้ายมือ = ซ้าย (L)"
                : "Viewer Left = Left (L)"}
            </span>
          </div>

          <svg
            viewBox="0 0 460 350"
            className="svg-anatomy-frame w-full h-auto max-h-[370px] rounded-xl select-none"
            role="group"
            data-view="posterior"
            aria-label={
              language === "th"
                ? "แผนภาพด้านหลังเข่าทั้งสองข้าง"
                : "Bilateral posterior knee diagram"
            }
          >
            {renderSvgDefs(
              "posterior",
              posteriorViewerLeftSide,
              posteriorViewerRightSide
            )}
            <rect
              x={0}
              y={0}
              width={460}
              height={350}
              rx={12}
              fill="#FFFFFF"
              pointerEvents="none"
            />
            {renderBodySilhouetteBase("posterior")}
            {renderLegAnatomy("left", "posterior", posteriorViewerLeftSide)}
            {renderLegAnatomy("right", "posterior", posteriorViewerRightSide)}
            {renderSideMarkerBadge(37, 194, "lateral", undefined, 107)}
            {renderSideMarkerBadge(230, 194, "medial", 183, 277)}
            {renderSideMarkerBadge(423, 194, "lateral", 353, undefined)}
          </svg>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * Client Mode Implementation (PT-Parity Multi-Symptom Chart + Senior Touch UX)
 * ========================================================================== */

function deriveBySideFromFindings(
  list: ClinicalZoneFinding[],
  fallbackSide: AffectedSide
): { left: string[]; right: string[] } {
  const left: string[] = [];
  const right: string[] = [];
  for (const f of list) {
    const s = f.side ?? fallbackSide;
    if (s === "left" || s === "bilateral") left.push(f.zone);
    if (s === "right" || s === "bilateral") right.push(f.zone);
  }
  return { left: dedupeZones(left), right: dedupeZones(right) };
}

function synthesizeFindingsFromBySide(bySide: {
  left: string[];
  right: string[];
}): ClinicalZoneFinding[] {
  const leftSet = new Set(bySide.left);
  const rightSet = new Set(bySide.right);
  const orderedZones = dedupeZones([...bySide.right, ...bySide.left]);
  const out: ClinicalZoneFinding[] = [];
  for (const zone of orderedZones) {
    const onRight = rightSet.has(zone);
    const onLeft = leftSet.has(zone);
    const side: AffectedSide =
      onRight && onLeft ? "bilateral" : onRight ? "right" : "left";
    out.push({
      zone: zone as KneeZone,
      side,
      finding_type: "pain",
      severity: "moderate",
    });
  }
  return out;
}

function ClientKneeChartInner({
  selectedZones,
  onChange,
  selectedZonesBySide,
  onChangeBySide,
  findings,
  onChangeFindings,
  affectedSide,
  onAffectedSideChange,
  language = "th",
  fontScale = "normal",
  onSelectNoPain,
  noPainSelected = false,
}: ClientBodyChartProps): React.JSX.Element {
  const isXLarge = fontScale === "xlarge";
  const baseFontPx = isXLarge ? 22 : 18;
  const subFontPx = isXLarge ? 17 : 15;

  const [activeSide, setActiveSide] = React.useState<AffectedSide>(
    affectedSide ?? "right"
  );
  const [activeZone, setActiveZone] = React.useState<KneeZone | null>(null);
  const [findingSide, setFindingSide] = React.useState<AffectedSide>(
    affectedSide ?? "right"
  );
  const [selectedSeverity, setSelectedSeverity] =
    React.useState<FindingSeverity>("moderate");
  const [noteDraft, setNoteDraft] = React.useState<string>("");
  const [focusedType, setFocusedType] =
    React.useState<ClinicalFindingType | null>(null);
  const [localFindings, setLocalFindings] = React.useState<
    ClinicalZoneFinding[]
  >([]);
  const [hasLocalInteraction, setHasLocalInteraction] =
    React.useState<boolean>(false);

  React.useEffect(() => {
    if (affectedSide) {
      setActiveSide(affectedSide);
      setFindingSide(affectedSide);
    }
  }, [affectedSide]);

  const isControlledFindings = findings !== undefined;
  const isControlledBySide = selectedZonesBySide !== undefined;

  const effectiveFindings = React.useMemo<ClinicalZoneFinding[]>(() => {
    if (noPainSelected) return [];
    if (
      isControlledFindings &&
      (findings.length > 0 || selectedZones.length === 0)
    ) {
      return findings;
    }
    if (!isControlledFindings && hasLocalInteraction) {
      return localFindings;
    }
    if (isControlledBySide) {
      if (
        selectedZonesBySide.left.length === 0 &&
        selectedZonesBySide.right.length === 0 &&
        selectedZones.length > 0
      ) {
        return dedupeZones(selectedZones).map((zone) => ({
          zone: zone as KneeZone,
          side: "bilateral" as AffectedSide,
          finding_type: "pain" as ClinicalFindingType,
          severity: "moderate" as FindingSeverity,
        }));
      }
      return synthesizeFindingsFromBySide(selectedZonesBySide);
    }
    if (selectedZones.length > 0) {
      return dedupeZones(selectedZones).map((zone) => ({
        zone: zone as KneeZone,
        side: "bilateral" as AffectedSide,
        finding_type: "pain" as ClinicalFindingType,
        severity: "moderate" as FindingSeverity,
      }));
    }
    return [];
  }, [
    noPainSelected,
    isControlledFindings,
    findings,
    hasLocalInteraction,
    localFindings,
    isControlledBySide,
    selectedZonesBySide,
    selectedZones,
  ]);

  const hasExplicitSideData = React.useMemo(() => {
    if (isControlledFindings && findings.length > 0) return true;
    if (
      isControlledBySide &&
      (selectedZonesBySide.left.length > 0 ||
        selectedZonesBySide.right.length > 0)
    ) {
      return true;
    }
    return hasLocalInteraction && effectiveFindings.length > 0;
  }, [
    isControlledFindings,
    findings,
    isControlledBySide,
    selectedZonesBySide,
    hasLocalInteraction,
    effectiveFindings.length,
  ]);

  const effectiveBySide = React.useMemo(
    () => deriveBySideFromFindings(effectiveFindings, activeSide),
    [effectiveFindings, activeSide]
  );

  const commitFindings = (nextFindings: ClinicalZoneFinding[]) => {
    const clean = nextFindings.map((f) => ({ ...f }));
    const nextBySide = deriveBySideFromFindings(clean, activeSide);
    const nextFlat = dedupeZones([...nextBySide.right, ...nextBySide.left]);
    setLocalFindings(clean);
    setHasLocalInteraction(clean.length > 0);
    onChangeFindings?.(clean);
    onChangeBySide?.(nextBySide);
    onChange(nextFlat);
  };

  const loadDraftForZoneAndSide = (
    list: ClinicalZoneFinding[],
    zone: KneeZone,
    side: AffectedSide
  ) => {
    const existing = list.find(
      (f) => f.zone === zone && (f.side ?? activeSide) === side
    );
    setNoteDraft(existing?.note ?? "");
    setSelectedSeverity(existing?.severity ?? "moderate");
    setFocusedType(existing?.finding_type ?? null);
  };

  const handleSideSelect = (side: AffectedSide) => {
    setActiveSide(side);
    onAffectedSideChange?.(side);
  };

  const handleSelectZone = (zone: KneeZone, clickedSide?: LegSide) => {
    const targetSide: AffectedSide = clickedSide ?? activeSide;
    if (clickedSide) {
      setActiveSide(clickedSide);
      onAffectedSideChange?.(clickedSide);
    }

    const existingForTarget = effectiveFindings.filter(
      (f) => f.zone === zone && (f.side ?? activeSide) === targetSide
    );
    const hasLeft = effectiveFindings.some(
      (f) =>
        f.zone === zone &&
        ((f.side ?? activeSide) === "left" ||
          (f.side ?? activeSide) === "bilateral")
    );
    const hasRight = effectiveFindings.some(
      (f) =>
        f.zone === zone &&
        ((f.side ?? activeSide) === "right" ||
          (f.side ?? activeSide) === "bilateral")
    );

    const needsAutoAdd =
      targetSide === "bilateral"
        ? !hasLeft || !hasRight
        : existingForTarget.length === 0;

    if (needsAutoAdd) {
      const base =
        targetSide === "bilateral"
          ? effectiveFindings.filter(
              (f) =>
                !(
                  f.zone === zone &&
                  (f.side === "left" || f.side === "right") &&
                  f.finding_type === "pain" &&
                  !f.note?.trim()
                )
            )
          : effectiveFindings;
      const alreadyHasExact = base.some(
        (f) =>
          f.zone === zone &&
          (f.side ?? activeSide) === targetSide &&
          f.finding_type === "pain"
      );
      const next: ClinicalZoneFinding[] = alreadyHasExact
        ? base
        : [
            ...base,
            {
              zone,
              side: targetSide,
              finding_type: "pain",
              severity: "moderate",
            },
          ];
      setActiveZone(zone);
      setFindingSide(targetSide);
      setFocusedType("pain");
      setSelectedSeverity("moderate");
      setNoteDraft("");
      commitFindings(next);
      return;
    }

    // Case B: Already editing this exact zone+side with a single plain "pain" finding (no note) -> toggle off cleanly
    if (
      activeZone === zone &&
      findingSide === targetSide &&
      existingForTarget.length === 1 &&
      existingForTarget[0].finding_type === "pain" &&
      !existingForTarget[0].note?.trim()
    ) {
      const next = effectiveFindings.filter(
        (f) => !(f.zone === zone && (f.side ?? activeSide) === targetSide)
      );
      setActiveZone(null);
      setFocusedType(null);
      setNoteDraft("");
      commitFindings(next);
      return;
    }

    // Case C: Already has findings -> open inline tagger and load existing values
    setActiveZone(zone);
    setFindingSide(targetSide);
    loadDraftForZoneAndSide(effectiveFindings, zone, targetSide);
  };

  const handleSelectNoPain = () => {
    setActiveZone(null);
    setFocusedType(null);
    setNoteDraft("");
    setLocalFindings([]);
    setHasLocalInteraction(false);
    onChangeFindings?.([]);
    onChangeBySide?.({ left: [], right: [] });
    onSelectNoPain?.();
  };

  const toggleFindingType = (findingType: ClinicalFindingType) => {
    if (!activeZone) return;
    const existingIdx = effectiveFindings.findIndex(
      (f) =>
        f.zone === activeZone &&
        (f.side ?? activeSide) === findingSide &&
        f.finding_type === findingType
    );

    if (existingIdx >= 0) {
      const next = effectiveFindings.filter((_, idx) => idx !== existingIdx);
      commitFindings(next);
      if (focusedType === findingType) {
        setFocusedType(null);
      }
    } else {
      const trimmedNote = noteDraft.trim();
      const newFinding: ClinicalZoneFinding = {
        zone: activeZone,
        side: findingSide,
        finding_type: findingType,
        severity: selectedSeverity,
        ...(trimmedNote ? { note: trimmedNote } : {}),
      };
      commitFindings([...effectiveFindings, newFinding]);
      setFocusedType(findingType);
    }
  };

  const handleSeverityChange = (severity: FindingSeverity) => {
    setSelectedSeverity(severity);
    if (!activeZone) return;

    const hasActiveInZone = effectiveFindings.some(
      (f) => f.zone === activeZone && (f.side ?? activeSide) === findingSide
    );
    if (!hasActiveInZone) return;

    const next = effectiveFindings.map((f) => {
      const matches =
        f.zone === activeZone && (f.side ?? activeSide) === findingSide;
      if (!matches) return f;
      if (focusedType && f.finding_type !== focusedType) return f;
      return { ...f, severity };
    });
    commitFindings(next);
  };

  const handleNoteChange = (nextNote: string) => {
    setNoteDraft(nextNote);
    if (!activeZone) return;

    const hasActiveInZone = effectiveFindings.some(
      (f) => f.zone === activeZone && (f.side ?? activeSide) === findingSide
    );
    if (!hasActiveInZone) return;

    const trimmed = nextNote.trim();
    const next = effectiveFindings.map((f) => {
      const matches =
        f.zone === activeZone && (f.side ?? activeSide) === findingSide;
      if (!matches) return f;
      if (focusedType && f.finding_type !== focusedType) return f;
      if (!trimmed) {
        const { note: _removed, ...rest } = f;
        return rest;
      }
      return { ...f, note: nextNote };
    });
    commitFindings(next);
  };

  const handleListSeverityUpdate = (
    index: number,
    severity: FindingSeverity
  ) => {
    const next = effectiveFindings.map((item, idx) =>
      idx === index ? { ...item, severity } : item
    );
    commitFindings(next);
  };

  const handleListNoteUpdate = (index: number, noteText: string) => {
    const next = effectiveFindings.map((item, idx) => {
      if (idx !== index) return item;
      if (noteText.trim() === "") {
        const { note: _removed, ...rest } = item;
        return rest;
      }
      return { ...item, note: noteText };
    });
    commitFindings(next);
  };

  const removeFindingAt = (idxToRemove: number) => {
    commitFindings(effectiveFindings.filter((_, idx) => idx !== idxToRemove));
  };

  const getZoneAppearance = (
    zoneId: KneeZone,
    side: LegSide
  ): SvgZoneAppearance => {
    const zoneFindings = effectiveFindings.filter((f) => {
      if (f.zone !== zoneId) return false;
      const effectiveFindingSide = f.side ?? activeSide;
      return effectiveFindingSide === side || effectiveFindingSide === "bilateral";
    });
    const active = zoneFindings.length > 0;
    const primaryType = zoneFindings[0]?.finding_type;
    const primaryMeta = primaryType ? FINDING_META[primaryType] : null;
    const dotColors = Array.from(
      new Set(zoneFindings.map((f) => FINDING_META[f.finding_type].dotColor))
    );

    return {
      active,
      fill: primaryMeta
        ? primaryMeta.zoneFill
        : "rgba(241, 245, 249, 0.72)",
      stroke: primaryMeta ? primaryMeta.dotColor : "#64748B",
      strokeWidth: active ? 2.5 : 1.5,
      findingDots: dotColors,
      findingCount: zoneFindings.length,
    };
  };

  const activeZoneFindings = activeZone
    ? effectiveFindings.filter(
        (f) => f.zone === activeZone && (f.side ?? activeSide) === findingSide
      )
    : [];

  const anteriorCount = effectiveFindings.filter((f) =>
    ANTERIOR_VISIBLE_ZONES.has(f.zone)
  ).length;
  const posteriorCount = effectiveFindings.filter((f) =>
    POSTERIOR_VISIBLE_ZONES.has(f.zone)
  ).length;

  const getClientTaggerSideLabel = (s: AffectedSide): string => {
    if (language === "th") {
      if (s === "left") return "ซ้าย";
      if (s === "right") return "ขวา";
      return "สองข้าง";
    }
    if (s === "left") return "Left";
    if (s === "right") return "Right";
    return "Both";
  };

  const formatClientSideTag = (s: AffectedSide): string => {
    if (language === "th") {
      if (s === "left") return "ซ้าย";
      if (s === "right") return "ขวา";
      return "สองข้าง";
    }
    if (s === "left") return "Left";
    if (s === "right") return "Right";
    return "Both Knees";
  };

  const totalSelectedCount = hasExplicitSideData
    ? effectiveBySide.right.length + effectiveBySide.left.length
    : selectedZones.length;

  const summaryText = React.useMemo(() => {
    if (totalSelectedCount === 0) {
      if (noPainSelected) {
        return language === "th" ? "ไม่มีอาการปวดวันนี้" : "No pain today";
      }
      return language === "th" ? "ยังไม่ได้เลือกตำแหน่ง" : "None selected yet";
    }

    if (hasExplicitSideData) {
      const parts: string[] = [];
      if (effectiveBySide.right.length > 0) {
        const names = effectiveBySide.right
          .map((id) => getZoneLabel(id, language))
          .join(", ");
        parts.push(
          language === "th" ? `เข่าขวา: ${names}` : `Right Knee: ${names}`
        );
      }
      if (effectiveBySide.left.length > 0) {
        const names = effectiveBySide.left
          .map((id) => getZoneLabel(id, language))
          .join(", ");
        parts.push(
          language === "th" ? `เข่าซ้าย: ${names}` : `Left Knee: ${names}`
        );
      }
      return parts.join(" · ");
    }

    return selectedZones.map((id) => getZoneLabel(id, language)).join(", ");
  }, [
    totalSelectedCount,
    noPainSelected,
    language,
    hasExplicitSideData,
    effectiveBySide,
    selectedZones,
  ]);

  return (
    <div
      className="flex flex-col gap-3 text-slate-900"
      style={{
        fontSize: `${baseFontPx}px`,
      }}
      data-font-scale={fontScale}
    >
      {/* 1. Top Bar: Affected Knee Side Selector (PT-parity placement, >=56px touch targets) */}
      <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 sm:flex-row sm:items-center sm:justify-between">
        <span
          className="font-bold text-slate-700"
          style={{ fontSize: `${subFontPx}px` }}
        >
          {language === "th" ? "ข้างที่มีอาการ" : "Affected Side"}
        </span>
        <div
          className="flex flex-wrap gap-1.5 sm:inline-flex sm:rounded-xl sm:border sm:border-slate-200 sm:bg-white sm:p-1"
          role="group"
          aria-label={
            language === "th" ? "เลือกข้างเข่าที่มีอาการ" : "Select knee side"
          }
        >
          {(["left", "right", "bilateral"] as AffectedSide[]).map((side) => {
            const active = activeSide === side;
            return (
              <button
                key={side}
                id={`client-side-btn-${side}`}
                type="button"
                aria-pressed={active}
                onClick={() => handleSideSelect(side)}
                className={`min-h-[56px] flex-1 basis-[92px] rounded-xl px-3.5 py-2 text-center font-bold leading-snug transition-colors cursor-pointer sm:flex-initial sm:basis-auto ${
                  active
                    ? "bg-[#0F766E] text-white shadow-xs"
                    : "bg-white text-slate-800 border border-slate-200 hover:bg-slate-100 sm:border-transparent"
                }`}
                style={{
                  minHeight: "56px",
                  fontSize: isXLarge ? "18px" : "15px",
                }}
              >
                {language === "th"
                  ? CLIENT_SIDE_LABELS[side].th
                  : CLIENT_SIDE_LABELS[side].en}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Color-Coded 5-Finding Legend (PT-parity) */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        aria-label={
          language === "th" ? "สัญลักษณ์อาการ" : "Symptom legend"
        }
      >
        {FINDING_ORDER.map((key) => {
          const meta = FINDING_META[key];
          return (
            <span
              key={key}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold"
              style={{
                backgroundColor: meta.badgeBg,
                color: meta.badgeText,
                border: `1px solid ${meta.badgeBorder}`,
                fontSize: isXLarge ? "15px" : "13px",
              }}
            >
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: meta.dotColor }}
              />
              {language === "th" ? meta.label_th : meta.label_en}
            </span>
          );
        })}
      </div>

      {/* 3. Bilateral Separated Anatomical SVG Views (Front / Back / Show Both) */}
      <KneeViewsSvg
        mode="client"
        language={language}
        affectedSide={activeSide}
        getZoneAppearance={getZoneAppearance}
        onZoneSelect={handleSelectZone}
        activeEditingZone={activeZone}
        activeEditingSide={activeZone ? findingSide : null}
        anteriorCount={anteriorCount}
        posteriorCount={posteriorCount}
      />

      {/* 4. Compact Wrapping Zone Quick-Select Pills (PT-parity, >=56px touch targets) + No Pain */}
      <div className="flex flex-wrap items-center gap-2">
        {KNEE_ZONES.map((zone) => {
          const count = effectiveFindings.filter((f) => f.zone === zone.id).length;
          const isEditing = activeZone === zone.id;
          const isDiffuse = zone.id === "diffuse";
          return (
            <button
              key={zone.id}
              id={
                isDiffuse
                  ? "client-zone-svg-diffuse"
                  : `client-zone-btn-${zone.id}`
              }
              type="button"
              aria-pressed={isEditing || count > 0}
              onClick={() => handleSelectZone(zone.id as KneeZone)}
              className={`min-h-[56px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-bold transition-colors cursor-pointer ${
                isEditing
                  ? "bg-slate-900 text-white border-2 border-slate-900 dark:bg-teal-600 dark:border-teal-400"
                  : count > 0
                    ? "bg-teal-50 text-slate-900 border-2 border-[#0D9488]"
                    : "bg-white text-slate-800 border-2 border-slate-300 hover:bg-slate-50"
              }`}
              style={{
                minHeight: "56px",
                fontSize: isXLarge ? "18px" : "15px",
              }}
            >
              <span>{language === "th" ? zone.label_th : zone.label_en}</span>
              {count > 0 ? (
                <span
                  className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[12px] font-bold"
                  style={{
                    backgroundColor: isEditing ? "#0D9488" : "#0F766E",
                    color: "#FFFFFF",
                  }}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}

        {onSelectNoPain ? (
          <button
            id="client-zone-btn-no-pain"
            type="button"
            aria-pressed={noPainSelected}
            onClick={handleSelectNoPain}
            className={`min-h-[56px] inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-bold transition-colors cursor-pointer ${
              noPainSelected
                ? "bg-[#ECFDF5] text-[#047857] border-2 border-[#047857]"
                : "bg-white text-[#111827] border-2 border-slate-300 hover:bg-slate-50"
            }`}
            style={{
              minHeight: "56px",
              fontSize: isXLarge ? "18px" : "15px",
            }}
          >
            {noPainSelected ? <Check size={18} strokeWidth={3} /> : null}
            <span>{language === "th" ? "วันนี้ไม่ปวด" : "No pain today"}</span>
          </button>
        ) : null}
      </div>

      {/* 5. Compact Inline Symptom Tagger (PT-parity) */}
      {activeZone ? (
        <div
          id="client-inline-finding-tagger"
          className="rounded-xl border border-teal-200 bg-teal-50/50 p-3.5 flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="font-bold text-slate-900"
              style={{ fontSize: isXLarge ? "19px" : "16px" }}
            >
              {language === "th"
                ? `บันทึกอาการ: ${getZoneLabel(activeZone, "th")}`
                : `Tag Zone: ${getZoneLabel(activeZone, "en")}`}
            </span>

            <div className="flex items-center gap-1.5">
              <div
                className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5"
                role="group"
                aria-label={
                  language === "th" ? "ข้างที่พบอาการ" : "Finding side"
                }
              >
                {(["left", "right", "bilateral"] as AffectedSide[]).map((s) => (
                  <button
                    key={s}
                    id={`client-tagger-side-${s}`}
                    type="button"
                    aria-pressed={findingSide === s}
                    onClick={() => {
                      setFindingSide(s);
                      loadDraftForZoneAndSide(effectiveFindings, activeZone, s);
                    }}
                    className={`min-h-[38px] rounded-md px-2.5 py-1 font-bold transition-colors cursor-pointer ${
                      findingSide === s
                        ? "bg-[#0F766E] text-white"
                        : "bg-transparent text-slate-700 hover:bg-slate-100"
                    }`}
                    style={{ fontSize: isXLarge ? "15px" : "13px" }}
                  >
                    {getClientTaggerSideLabel(s)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-label={
                  language === "th"
                    ? "ปิดหน้าต่างบันทึกอาการ"
                    : "Close zone tagger"
                }
                onClick={() => setActiveZone(null)}
                className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-slate-600 hover:bg-slate-200 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* 5 Color-Coded Finding Type Chips */}
          <div className="flex flex-wrap gap-2">
            {FINDING_ORDER.map((type) => {
              const meta = FINDING_META[type];
              const isSelected = activeZoneFindings.some(
                (f) => f.finding_type === type
              );
              return (
                <button
                  key={type}
                  id={`client-finding-type-${type}`}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleFindingType(type)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-bold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isSelected ? meta.dotColor : "#FFFFFF",
                    color: isSelected ? "#FFFFFF" : meta.badgeText,
                    border: `1.5px solid ${isSelected ? meta.dotColor : meta.badgeBorder}`,
                    fontSize: isXLarge ? "16px" : "14px",
                  }}
                >
                  {isSelected ? <Check size={14} strokeWidth={3} /> : null}
                  <span>
                    {language === "th" ? meta.label_th : meta.label_en}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Severity + Optional Note Row */}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="font-semibold text-slate-700"
                style={{ fontSize: isXLarge ? "16px" : "14px" }}
              >
                {language === "th" ? "ระดับ:" : "Severity:"}
              </span>
              {(["mild", "moderate", "severe"] as FindingSeverity[]).map(
                (sev) => {
                  const active = selectedSeverity === sev;
                  const meta = SEVERITY_LABELS[sev];
                  return (
                    <button
                      key={sev}
                      id={`client-severity-${sev}`}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSeverityChange(sev)}
                      className={`min-h-[40px] rounded-lg px-3 py-1.5 font-bold cursor-pointer ${
                        active
                          ? ""
                          : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
                      }`}
                      style={{
                        fontSize: isXLarge ? "15px" : "13px",
                        ...(active
                          ? {
                              backgroundColor: meta.bg,
                              color: meta.text,
                              border: `1.5px solid ${meta.border}`,
                            }
                          : {}),
                      }}
                    >
                      {language === "th" ? meta.th : meta.en}
                    </button>
                  );
                }
              )}
            </div>

            <input
              id="client-finding-note-input"
              type="text"
              value={noteDraft}
              onChange={(e) => handleNoteChange(e.target.value)}
              placeholder={
                language === "th"
                  ? "หมายเหตุสั้นๆ (ไม่บังคับ)..."
                  : "Optional short note..."
              }
              className="min-h-[42px] flex-1 min-w-[180px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              style={{ fontSize: isXLarge ? "16px" : "14px" }}
            />
          </div>
        </div>
      ) : (
        <div
          className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 text-slate-700"
          style={{ fontSize: isXLarge ? "16px" : "14px" }}
        >
          <Info size={16} className="shrink-0 text-teal-700" />
          <span>
            {language === "th"
              ? "แตะตำแหน่งบนภาพข้อเข่าซ้าย/ขวา หรือปุ่มด้านบนเพื่อบันทึกอาการ (แตะ 1 ครั้งระบบจะบันทึกอาการปวดให้ทันที)"
              : "Tap any zone on the left or right knee diagram or buttons above to record symptoms."}
          </span>
        </div>
      )}

      {/* 6. High-Contrast Live Summary Strip */}
      <div
        id="client-zone-summary"
        data-testid="client-zone-summary"
        role="status"
        aria-live="polite"
        className={`rounded-xl border-2 px-4 py-3 font-bold ${
          totalSelectedCount > 0
            ? "border-[#B91C1C] bg-[#FEF2F2] text-[#111827]"
            : noPainSelected
              ? "border-[#047857] bg-[#ECFDF5] text-[#111827]"
              : "border-[#CBD5E1] bg-[#F8FAFC] text-[#111827]"
        }`}
        style={{
          fontSize: isXLarge ? "19px" : "16px",
        }}
      >
        <span>{language === "th" ? "ตำแหน่งที่เลือก: " : "Selected: "}</span>
        <span
          className={
            totalSelectedCount > 0
              ? "text-[#991B1B]"
              : noPainSelected
                ? "text-[#047857]"
                : "text-[#374151]"
          }
        >
          {summaryText}
        </span>
      </div>

      {/* 7. Structured Recorded Symptom Cards List (PT FindingsSummaryList parity) */}
      {effectiveFindings.length > 0 ? (
        <div
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
          data-testid="client-findings-list"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <h3
              className="font-bold text-slate-800"
              style={{ fontSize: isXLarge ? "17px" : "15px" }}
            >
              {language === "th"
                ? `รายการจุดอาการที่บันทึก (${effectiveFindings.length})`
                : `Recorded Symptom Findings (${effectiveFindings.length})`}
            </h3>
            <button
              type="button"
              id="client-clear-findings-btn"
              onClick={() => {
                setActiveZone(null);
                setFocusedType(null);
                setNoteDraft("");
                commitFindings([]);
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold text-slate-600 hover:bg-red-50 hover:text-red-600 cursor-pointer"
              style={{ fontSize: isXLarge ? "15px" : "13px" }}
            >
              <RotateCcw size={14} />
              <span>{language === "th" ? "ล้างทั้งหมด" : "Clear all"}</span>
            </button>
          </div>

          <ul className="flex flex-col gap-2.5">
            {effectiveFindings.map((finding, idx) => {
              const typeMeta = FINDING_META[finding.finding_type];
              const effectiveSide = finding.side ?? activeSide;
              const currentSeverity: FindingSeverity =
                finding.severity ?? "moderate";
              const zoneLabel = getZoneLabel(finding.zone, language);
              return (
                <li
                  key={`${finding.zone}-${effectiveSide}-${finding.finding_type}-${idx}`}
                  data-testid={`client-finding-row-${idx}`}
                  className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-bold"
                        style={{
                          backgroundColor: typeMeta.badgeBg,
                          color: typeMeta.badgeText,
                          border: `1px solid ${typeMeta.badgeBorder}`,
                          fontSize: isXLarge ? "15px" : "13px",
                        }}
                      >
                        <span
                          className="inline-block h-2 w-2 rounded-full"
                          style={{ backgroundColor: typeMeta.dotColor }}
                        />
                        {language === "th"
                          ? typeMeta.label_th
                          : typeMeta.label_en}
                      </span>

                      <span
                        className="font-bold text-slate-900"
                        style={{ fontSize: isXLarge ? "17px" : "15px" }}
                      >
                        {zoneLabel}
                      </span>

                      <span
                        className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-semibold text-slate-700"
                        style={{ fontSize: isXLarge ? "14px" : "12px" }}
                      >
                        {formatClientSideTag(effectiveSide)}
                      </span>
                    </div>

                    <button
                      type="button"
                      id={`client-remove-finding-${idx}`}
                      aria-label={
                        language === "th"
                          ? `ลบอาการ ${zoneLabel} ${typeMeta.short_th}`
                          : `Remove ${zoneLabel} ${typeMeta.short_en}`
                      }
                      onClick={() => removeFindingAt(idx)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 font-semibold text-slate-600 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      style={{ fontSize: isXLarge ? "15px" : "13px" }}
                    >
                      <Trash2 size={14} />
                      <span>{language === "th" ? "ลบ" : "Remove"}</span>
                    </button>
                  </div>

                  {/* Quick Inline Severity & Note Row */}
                  <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div
                      className="inline-flex shrink-0 flex-wrap items-center gap-1"
                      role="group"
                      aria-label={
                        language === "th" ? "ระดับความรุนแรง" : "Severity"
                      }
                    >
                      {(["mild", "moderate", "severe"] as FindingSeverity[]).map(
                        (sev) => {
                          const sevStyle = SEVERITY_LABELS[sev];
                          const active = currentSeverity === sev;
                          return (
                            <button
                              key={sev}
                              type="button"
                              data-testid={`client-finding-sev-${idx}-${sev}`}
                              aria-pressed={active}
                              onClick={() => handleListSeverityUpdate(idx, sev)}
                              className={`min-h-[36px] rounded-md px-2.5 py-1 font-bold transition-colors cursor-pointer ${
                                active
                                  ? ""
                                  : "bg-slate-50 text-slate-700 border border-slate-300 hover:bg-slate-100"
                              }`}
                              style={{
                                fontSize: isXLarge ? "14px" : "12px",
                                ...(active
                                  ? {
                                      backgroundColor: sevStyle.bg,
                                      color: sevStyle.text,
                                      border: `1.5px solid ${sevStyle.border}`,
                                    }
                                  : {}),
                              }}
                            >
                              {language === "th" ? sevStyle.th : sevStyle.en}
                            </button>
                          );
                        }
                      )}
                    </div>

                    <div className="relative flex-1 min-w-[160px]">
                      <FileText
                        size={14}
                        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="text"
                        data-testid={`client-finding-note-${idx}`}
                        value={finding.note ?? ""}
                        onChange={(e) =>
                          handleListNoteUpdate(idx, e.target.value)
                        }
                        placeholder={
                          language === "th"
                            ? "หมายเหตุเพิ่มเติม (ไม่บังคับ)..."
                            : "Optional note..."
                        }
                        className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                        style={{ fontSize: isXLarge ? "15px" : "13px" }}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/* ============================================================================
 * PT Clinician Mode Implementation
 * ========================================================================== */

function PTKneeChartInner({
  affectedSide,
  onAffectedSideChange,
  findings,
  onChange,
  language = "en",
  hideSideSelector = false,
  hideFindingsList = false,
}: PTBodyChartProps): React.JSX.Element {
  const [activeZone, setActiveZone] = React.useState<KneeZone | null>(null);
  const [findingSide, setFindingSide] =
    React.useState<AffectedSide>(affectedSide);
  const [selectedSeverity, setSelectedSeverity] =
    React.useState<FindingSeverity>("moderate");
  const [noteDraft, setNoteDraft] = React.useState<string>("");
  const [focusedType, setFocusedType] =
    React.useState<ClinicalFindingType | null>(null);

  React.useEffect(() => {
    setFindingSide(affectedSide);
  }, [affectedSide]);

  const loadDraftForZoneAndSide = (zone: KneeZone, side: AffectedSide) => {
    const existing = findings.find(
      (f) => f.zone === zone && (f.side ?? affectedSide) === side
    );
    setNoteDraft(existing?.note ?? "");
    setSelectedSeverity(existing?.severity ?? "moderate");
    setFocusedType(existing?.finding_type ?? null);
  };

  const handleSelectZone = (zone: KneeZone, clickedSide?: LegSide) => {
    const nextSide: AffectedSide =
      clickedSide ?? (activeZone !== zone ? affectedSide : findingSide);
    setActiveZone(zone);
    setFindingSide(nextSide);
    loadDraftForZoneAndSide(zone, nextSide);
  };

  const getZoneAppearance = (
    zoneId: KneeZone,
    side: LegSide
  ): SvgZoneAppearance => {
    const zoneFindings = findings.filter((f) => {
      if (f.zone !== zoneId) return false;
      const effectiveFindingSide = f.side ?? affectedSide;
      return effectiveFindingSide === side || effectiveFindingSide === "bilateral";
    });
    const active = zoneFindings.length > 0;
    const primaryType = zoneFindings[0]?.finding_type;
    const primaryMeta = primaryType ? FINDING_META[primaryType] : null;
    const dotColors = Array.from(
      new Set(zoneFindings.map((f) => FINDING_META[f.finding_type].dotColor))
    );

    return {
      active,
      fill: primaryMeta
        ? primaryMeta.zoneFill
        : "rgba(241, 245, 249, 0.72)",
      stroke: primaryMeta ? primaryMeta.dotColor : "#64748B",
      strokeWidth: active ? 2.5 : 1.5,
      findingDots: dotColors,
      findingCount: zoneFindings.length,
    };
  };

  const toggleFindingType = (findingType: ClinicalFindingType) => {
    if (!activeZone) return;
    const existingIdx = findings.findIndex(
      (f) =>
        f.zone === activeZone &&
        (f.side ?? affectedSide) === findingSide &&
        f.finding_type === findingType
    );

    if (existingIdx >= 0) {
      const next = findings.filter((_, idx) => idx !== existingIdx);
      onChange(next);
      if (focusedType === findingType) {
        setFocusedType(null);
      }
    } else {
      const trimmedNote = noteDraft.trim();
      const newFinding: ClinicalZoneFinding = {
        zone: activeZone,
        side: findingSide,
        finding_type: findingType,
        severity: selectedSeverity,
        ...(trimmedNote ? { note: trimmedNote } : {}),
      };
      onChange([...findings, newFinding]);
      setFocusedType(findingType);
    }
  };

  const handleSeverityChange = (severity: FindingSeverity) => {
    setSelectedSeverity(severity);
    if (!activeZone) return;

    const hasActiveInZone = findings.some(
      (f) => f.zone === activeZone && (f.side ?? affectedSide) === findingSide
    );
    if (!hasActiveInZone) return;

    const next = findings.map((f) => {
      const matchesZoneAndSide =
        f.zone === activeZone && (f.side ?? affectedSide) === findingSide;
      if (!matchesZoneAndSide) return f;
      if (focusedType && f.finding_type !== focusedType) return f;
      return { ...f, severity };
    });
    onChange(next);
  };

  const handleNoteChange = (nextNote: string) => {
    setNoteDraft(nextNote);
    if (!activeZone) return;

    const hasActiveInZone = findings.some(
      (f) => f.zone === activeZone && (f.side ?? affectedSide) === findingSide
    );
    if (!hasActiveInZone) return;

    const trimmed = nextNote.trim();
    const next = findings.map((f) => {
      const matchesZoneAndSide =
        f.zone === activeZone && (f.side ?? affectedSide) === findingSide;
      if (!matchesZoneAndSide) return f;
      if (focusedType && f.finding_type !== focusedType) return f;
      if (!trimmed) {
        const { note: _removed, ...rest } = f;
        return rest;
      }
      return { ...f, note: nextNote };
    });
    onChange(next);
  };

  const removeFindingAt = (idxToRemove: number) => {
    onChange(findings.filter((_, idx) => idx !== idxToRemove));
  };

  const activeZoneFindings = activeZone
    ? findings.filter(
        (f) => f.zone === activeZone && (f.side ?? affectedSide) === findingSide
      )
    : [];

  const anteriorCount = findings.filter((f) =>
    ANTERIOR_VISIBLE_ZONES.has(f.zone)
  ).length;
  const posteriorCount = findings.filter((f) =>
    POSTERIOR_VISIBLE_ZONES.has(f.zone)
  ).length;

  const getTaggerSideLabel = (s: AffectedSide): string => {
    if (language === "th") {
      if (s === "left") return "ซ้าย (L)";
      if (s === "right") return "ขวา (R)";
      return "สองข้าง (L+R)";
    }
    if (s === "left") return "Left (L)";
    if (s === "right") return "Right (R)";
    return "Both (L+R)";
  };

  return (
    <div className="flex flex-col gap-3 text-slate-900">
      {/* Top Bar: Left / Right / Bilateral Side Selector */}
      {!hideSideSelector ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            {language === "th" ? "ข้างที่มีอาการ (Affected Knee)" : "Affected Side"}
          </span>
          <div
            className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5"
            role="group"
            aria-label={
              language === "th" ? "ข้างเข่าที่มีอาการ" : "Affected knee side"
            }
          >
            {(["left", "right", "bilateral"] as AffectedSide[]).map((side) => {
              const active = affectedSide === side;
              return (
                <button
                  key={side}
                  id={`pt-side-btn-${side}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onAffectedSideChange?.(side)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#0D9488] text-white"
                      : "bg-transparent text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {language === "th" ? SIDE_LABELS[side].th : SIDE_LABELS[side].en}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Color-Coded Legend Badges */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        aria-label={
          language === "th" ? "สัญลักษณ์อาการทางคลินิก" : "Clinical finding legend"
        }
      >
        {FINDING_ORDER.map((key) => {
          const meta = FINDING_META[key];
          return (
            <span
              key={key}
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: meta.badgeBg,
                color: meta.badgeText,
                border: `1px solid ${meta.badgeBorder}`,
              }}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: meta.dotColor }}
              />
              {language === "th" ? meta.label_th : meta.label_en}
            </span>
          );
        })}
      </div>

      {/* Bilateral Separated Anatomical SVG Views */}
      <KneeViewsSvg
        mode="pt"
        language={language}
        affectedSide={affectedSide}
        getZoneAppearance={getZoneAppearance}
        onZoneSelect={handleSelectZone}
        activeEditingZone={activeZone}
        activeEditingSide={activeZone ? findingSide : null}
        anteriorCount={anteriorCount}
        posteriorCount={posteriorCount}
      />

      {/* Zone Quick Select Pills (including Diffuse) */}
      <div className="flex flex-wrap items-center gap-2">
        {KNEE_ZONES.map((zone) => {
          const count = findings.filter((f) => f.zone === zone.id).length;
          const isEditing = activeZone === zone.id;
          const isDiffuse = zone.id === "diffuse";
          return (
            <button
              key={zone.id}
              id={isDiffuse ? "pt-zone-svg-diffuse" : `pt-zone-btn-${zone.id}`}
              type="button"
              aria-pressed={isEditing}
              onClick={() => handleSelectZone(zone.id as KneeZone)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isEditing
                  ? "bg-slate-900 text-white border-[1.5px] border-slate-900 dark:bg-teal-600 dark:border-teal-400"
                  : count > 0
                    ? "bg-teal-50 text-slate-900 border-[1.5px] border-[#0D9488]"
                    : "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50"
              }`}
            >
              <span>{language === "th" ? zone.label_th : zone.label_en}</span>
              {count > 0 ? (
                <span
                  className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold"
                  style={{
                    backgroundColor: isEditing ? "#0D9488" : "#0F766E",
                    color: "#FFFFFF",
                  }}
                >
                  {count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Compact Inline Clinical Finding Tagger (always includes side selector) */}
      {activeZone ? (
        <div
          id="pt-inline-finding-tagger"
          className="rounded-xl border border-teal-200 bg-teal-50/50 p-3 flex flex-col gap-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900">
                {language === "th"
                  ? `บันทึกอาการ: ${getZoneLabel(activeZone, "th")}`
                  : `Tag Zone: ${getZoneLabel(activeZone, "en")}`}
              </span>
              {language === "th" && ZONE_MAP[activeZone]?.label_en ? (
                <span className="text-xs text-slate-500">
                  ({ZONE_MAP[activeZone]?.label_en})
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-1.5">
              <div
                className="inline-flex rounded-md border border-slate-300 bg-white p-0.5"
                role="group"
                aria-label={
                  language === "th" ? "ข้างที่พบอาการ" : "Finding side"
                }
              >
                {(["left", "right", "bilateral"] as AffectedSide[]).map((s) => (
                  <button
                    key={s}
                    id={`pt-tagger-side-${s}`}
                    type="button"
                    aria-pressed={findingSide === s}
                    onClick={() => {
                      setFindingSide(s);
                      loadDraftForZoneAndSide(activeZone, s);
                    }}
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                      findingSide === s
                        ? "bg-[#0D9488] text-white"
                        : "bg-transparent text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {getTaggerSideLabel(s)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-label={
                  language === "th"
                    ? "ปิดหน้าต่างบันทึกอาการ"
                    : "Close zone tagger"
                }
                onClick={() => setActiveZone(null)}
                className="rounded p-1 text-slate-500 hover:bg-slate-200 cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Finding Type Chips */}
          <div className="flex flex-wrap gap-1.5">
            {FINDING_ORDER.map((type) => {
              const meta = FINDING_META[type];
              const isSelected = activeZoneFindings.some(
                (f) => f.finding_type === type
              );
              return (
                <button
                  key={type}
                  id={`pt-finding-type-${type}`}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleFindingType(type)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isSelected ? meta.dotColor : "#FFFFFF",
                    color: isSelected ? "#FFFFFF" : meta.badgeText,
                    border: `1.5px solid ${isSelected ? meta.dotColor : meta.badgeBorder}`,
                  }}
                >
                  {isSelected ? <Check size={12} strokeWidth={3} /> : null}
                  <span>
                    {language === "th" ? meta.label_th : meta.label_en}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Severity + Note Row */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <span className="text-xs font-medium text-slate-600">
                {language === "th" ? "ระดับ:" : "Severity:"}
              </span>
              {(["mild", "moderate", "severe"] as FindingSeverity[]).map(
                (sev) => {
                  const active = selectedSeverity === sev;
                  const meta = SEVERITY_LABELS[sev];
                  return (
                    <button
                      key={sev}
                      id={`pt-severity-${sev}`}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSeverityChange(sev)}
                      className={`rounded-md px-2 py-1 text-xs font-semibold cursor-pointer ${
                        active
                          ? ""
                          : "bg-white text-slate-600 border border-slate-300 hover:bg-slate-50"
                      }`}
                      style={
                        active
                          ? {
                              backgroundColor: meta.bg,
                              color: meta.text,
                              border: `1.5px solid ${meta.border}`,
                            }
                          : undefined
                      }
                    >
                      {language === "th" ? meta.th : meta.en}
                    </button>
                  );
                }
              )}
            </div>

            <input
              id="pt-finding-note-input"
              type="text"
              value={noteDraft}
              onChange={(e) => handleNoteChange(e.target.value)}
              placeholder={
                language === "th"
                  ? "หมายเหตุสั้นๆ (ไม่บังคับ)..."
                  : "Optional zone note (e.g. joint line tenderness)..."
              }
              className="flex-1 min-w-[180px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <Info size={14} className="shrink-0 text-teal-700" />
          <span>
            {language === "th"
              ? "คลิกตำแหน่งบนภาพข้อเข่าซ้าย/ขวาหรือปุ่มด้านบนเพื่อระบุอาการทางคลินิก"
              : "Click any zone on the left or right knee diagram or chips above to tag clinical findings."}
          </span>
        </div>
      )}

      {/* Structured Findings List */}
      {!hideFindingsList && findings.length > 0 ? (
        <div className="flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-white p-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              {language === "th"
                ? `รายการตรวจร่างกายตามตำแหน่ง (${findings.length})`
                : `Marked Zone Findings (${findings.length})`}
            </span>
            <button
              id="pt-clear-findings-btn"
              type="button"
              onClick={() => onChange([])}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw size={12} />
              {language === "th" ? "ล้างทั้งหมด" : "Clear all"}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {findings.map((finding, idx) => {
              const meta = FINDING_META[finding.finding_type];
              const sevMeta = finding.severity
                ? SEVERITY_LABELS[finding.severity]
                : null;
              const sideVal = finding.side ?? affectedSide;
              return (
                <div
                  key={`${finding.zone}-${sideVal}-${finding.finding_type}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs"
                  style={{
                    backgroundColor: meta.badgeBg,
                    color: meta.badgeText,
                    border: `1px solid ${meta.badgeBorder}`,
                  }}
                >
                  <span className="font-bold">
                    {getZoneLabel(finding.zone, language)}
                  </span>
                  <span className="opacity-75">
                    (
                    {language === "th"
                      ? SIDE_LABELS[sideVal].th
                      : SIDE_LABELS[sideVal].en}
                    )
                  </span>
                  <span>·</span>
                  <span className="font-semibold">
                    {language === "th" ? meta.short_th : meta.short_en}
                  </span>
                  {sevMeta ? (
                    <span className="rounded bg-white/80 px-1 py-0.2 text-[10px] font-semibold">
                      {language === "th" ? sevMeta.th : sevMeta.en}
                    </span>
                  ) : null}
                  {finding.note ? (
                    <span className="italic opacity-90">
                      “{finding.note}”
                    </span>
                  ) : null}
                  <button
                    id={`pt-remove-finding-${idx}`}
                    type="button"
                    aria-label={
                      language === "th"
                        ? `ลบอาการ ${getZoneLabel(finding.zone, "th")} ${meta.short_th}`
                        : `Remove ${getZoneLabel(finding.zone, "en")} ${meta.short_en}`
                    }
                    onClick={() => removeFindingAt(idx)}
                    className="ml-0.5 rounded-full p-0.5 hover:bg-black/10 cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
