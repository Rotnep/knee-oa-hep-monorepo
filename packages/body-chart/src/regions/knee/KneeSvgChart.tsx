import * as React from "react";
import { Check, Info, RotateCcw, X } from "lucide-react";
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
 * Midline x = 230 | Viewer-Left Leg cx = 145 | Viewer-Right Leg cx = 315
 * ========================================================================== */

const LEG_OUTLINE_LEFT_SLOT =
  "M 101,68 C 98,108 101,142 103,164 C 96,182 96,204 102,222 C 99,248 107,276 121,314 L 169,314 C 181,276 189,248 188,222 C 194,204 194,182 187,164 C 189,142 192,108 189,68 Z";

const LEG_OUTLINE_RIGHT_SLOT =
  "M 359,68 C 362,108 359,142 357,164 C 364,182 364,204 358,222 C 361,248 353,276 339,314 L 291,314 C 279,276 271,248 272,222 C 266,204 266,182 273,164 C 271,142 268,108 271,68 Z";

// Viewer-left leg interactive joint-line curved regions (cx = 145, knee y = 163..224)
const LEFT_SLOT_OUTER_JOINT =
  "M 102,163 C 113,164 120,174 121,194 C 120,214 113,224 102,224 C 95,212 95,176 102,163 Z";
const LEFT_SLOT_INNER_JOINT =
  "M 188,163 C 177,164 170,174 169,194 C 170,214 177,224 188,224 C 195,212 195,176 188,163 Z";

// Viewer-right leg interactive joint-line curved regions (cx = 315, mirrored at x = 230)
const RIGHT_SLOT_INNER_JOINT =
  "M 272,163 C 283,164 290,174 291,194 C 290,214 283,224 272,224 C 265,212 265,176 272,163 Z";
const RIGHT_SLOT_OUTER_JOINT =
  "M 358,163 C 347,164 340,174 339,194 C 340,214 347,224 358,224 C 365,212 365,176 358,163 Z";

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
    if (mode !== "pt") return false;
    return affectedSide === "bilateral" || affectedSide === legSide;
  };

  const isEditingTarget = (zone: KneeZone, legSide: LegSide): boolean => {
    if (mode !== "pt" || activeEditingZone !== zone) return false;
    if (activeEditingSide === "bilateral") return true;
    return activeEditingSide === legSide;
  };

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

  const renderFindingBadge = (
    cx: number,
    cy: number,
    app: SvgZoneAppearance
  ) => {
    if (mode !== "pt" || app.findingCount <= 0) return null;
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

    const badgeW = subText ? 68 : 66;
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
          fontSize="12.5"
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

  const renderPelvisAndMidline = (view: "anterior" | "posterior") => (
    <g pointerEvents="none">
      {/* Subtle vertical anatomical midline axis */}
      <line
        x1={230}
        y1={42}
        x2={230}
        y2={326}
        stroke="#CBD5E1"
        strokeWidth={1.2}
        strokeDasharray="4 4"
      />
      {/* Pelvis / Hip Reference Arch */}
      <path
        d="M 101,68 C 106,48 162,43 230,45 C 298,43 354,48 359,68"
        fill="#F8FAFC"
        stroke="#94A3B8"
        strokeWidth={1.4}
        strokeDasharray="4 3"
      />
      <path
        d="M 189,68 C 202,60 258,60 271,68"
        fill="none"
        stroke="#94A3B8"
        strokeWidth={1.4}
        strokeDasharray="4 3"
      />
      {view === "anterior" ? (
        <>
          {/* Anterior ASIS subtle reference dots & iliac crest hints */}
          <circle cx={116} cy={56} r={2.5} fill="#94A3B8" opacity={0.75} />
          <circle cx={344} cy={56} r={2.5} fill="#94A3B8" opacity={0.75} />
          <path
            d="M 118,57 Q 152,70 186,65"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth={1.2}
          />
          <path
            d="M 342,57 Q 308,70 274,65"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth={1.2}
          />
        </>
      ) : (
        <>
          {/* Posterior gluteal/ischial fold arcs */}
          <path
            d="M 104,76 Q 145,92 186,76"
            fill="none"
            stroke="#94A3B8"
            strokeWidth={1.3}
            opacity={0.75}
          />
          <path
            d="M 274,76 Q 315,92 356,76"
            fill="none"
            stroke="#94A3B8"
            strokeWidth={1.3}
            opacity={0.75}
          />
        </>
      )}
    </g>
  );

  const renderFootSilhouette = (
    slot: "left" | "right",
    view: "anterior" | "posterior"
  ) => {
    const isLeftSlot = slot === "left";
    const cx = isLeftSlot ? 145 : 315;
    if (view === "anterior") {
      const path = isLeftSlot
        ? "M 121,314 L 111,330 C 110,337 132,340 156,337 C 168,335 171,329 169,314 Z"
        : "M 339,314 L 349,330 C 350,337 328,340 304,337 C 292,335 289,329 291,314 Z";
      return (
        <path
          d={path}
          fill="#F1F5F9"
          stroke="#94A3B8"
          strokeWidth={1.3}
          pointerEvents="none"
        />
      );
    }
    return (
      <g pointerEvents="none">
        <path
          d={`M ${cx - 21},314 C ${cx - 22},329 ${cx - 12},336 ${cx},336 C ${cx + 12},336 ${cx + 22},329 ${cx + 21},314 Z`}
          fill="#F1F5F9"
          stroke="#94A3B8"
          strokeWidth={1.3}
        />
        {/* Achilles tendon contour */}
        <line
          x1={cx}
          y1={284}
          x2={cx}
          y2={326}
          stroke="#CBD5E1"
          strokeWidth={2}
          strokeLinecap="round"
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
    const outlinePath = isLeftSlot
      ? LEG_OUTLINE_LEFT_SLOT
      : LEG_OUTLINE_RIGHT_SLOT;
    const outerJointPath = isLeftSlot
      ? LEFT_SLOT_OUTER_JOINT
      : RIGHT_SLOT_OUTER_JOINT;
    const innerJointPath = isLeftSlot
      ? LEFT_SLOT_INNER_JOINT
      : RIGHT_SLOT_INNER_JOINT;

    // Outer side of each leg is always Lateral (with Fibula); inner faces midline x=230 (Medial)
    const outerZone: KneeZone = "lateral";
    const innerZone: KneeZone = "medial";
    const centerZone: KneeZone = view === "anterior" ? "anterior" : "posterior";

    const outerApp = getZoneAppearance(outerZone, legSide);
    const innerApp = getZoneAppearance(innerZone, legSide);
    const centerApp = getZoneAppearance(centerZone, legSide);
    const diffuseApp = getZoneAppearance("diffuse", legSide);

    const viewSuffix = view === "posterior" ? "-posterior" : "";
    const outerId = `${idPrefix}-${legSide}-lateral${viewSuffix}`;
    const innerId = `${idPrefix}-${legSide}-medial${viewSuffix}`;
    const centerId = `${idPrefix}-${legSide}-${centerZone}`;

    const outerBadgeX = isLeftSlot ? 109 : 351;
    const innerBadgeX = isLeftSlot ? 181 : 279;

    const fibulaPath = isLeftSlot
      ? "M 111,222 C 103,227 103,238 111,243 L 124,307"
      : "M 349,222 C 357,227 357,238 349,243 L 336,307";
    const fibulaHeadCx = isLeftSlot ? 107 : 353;

    const legStroke = isLegHighlightedAsPrimary(legSide) ? "#0D9488" : "#64748B";
    const legStrokeWidth = isLegHighlightedAsPrimary(legSide) ? 2.2 : 1.7;

    return (
      <g data-leg-slot={slot} data-leg-side={legSide}>
        {renderLegSideHeader(cx, legSide)}
        {renderFootSilhouette(slot, view)}

        {/* Base Leg Silhouette */}
        <path
          d={outlinePath}
          fill="#F8FAFC"
          stroke={legStroke}
          strokeWidth={legStrokeWidth}
          pointerEvents="none"
        />

        {/* Diffuse Halo Overlay for THIS Leg */}
        {diffuseApp.active && (
          <path
            d={outlinePath}
            fill={diffuseApp.fill}
            stroke={diffuseApp.stroke}
            strokeWidth={2.5}
            strokeDasharray="6 3"
            pointerEvents="none"
          />
        )}

        {/* Subtle Anatomical Landmarks (Femur / Tibia / Fibula / Patella or Popliteal) */}
        <g pointerEvents="none" opacity={0.78}>
          {view === "anterior" ? (
            <>
              {/* Distal Femur & Quadriceps lines */}
              <path
                d={`M ${cx - 20},74 L ${cx - 22},156 C ${cx - 26},168 ${cx - 24},178 ${cx - 18},184 M ${cx + 20},74 L ${cx + 22},156 C ${cx + 26},168 ${cx + 24},178 ${cx + 18},184`}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth={1.4}
                strokeDasharray="4 3"
              />
              {/* Joint Line */}
              <line
                x1={cx - 42}
                y1={210}
                x2={cx + 42}
                y2={210}
                stroke="#CBD5E1"
                strokeWidth={1.2}
                strokeDasharray="3 3"
              />
              {/* Proximal Tibia */}
              <path
                d={`M ${cx - 20},218 C ${cx - 18},232 ${cx - 14},246 ${cx - 12},306 M ${cx + 20},218 C ${cx + 18},232 ${cx + 14},246 ${cx + 12},306`}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth={1.4}
                strokeDasharray="4 3"
              />
              {/* Patellar Tendon */}
              <line
                x1={cx - 7}
                y1={214}
                x2={cx - 5}
                y2={244}
                stroke="#94A3B8"
                strokeWidth={1.2}
              />
              <line
                x1={cx + 7}
                y1={214}
                x2={cx + 5}
                y2={244}
                stroke="#94A3B8"
                strokeWidth={1.2}
              />
            </>
          ) : (
            <>
              {/* Hamstring Tendons */}
              <path
                d={`M ${cx - 21},78 C ${cx - 22},124 ${cx - 23},156 ${cx - 28},182`}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <path
                d={`M ${cx + 21},78 C ${cx + 22},124 ${cx + 23},156 ${cx + 28},182`}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              {/* Popliteal Creases */}
              <path
                d={`M ${cx - 34},190 Q ${cx},197 ${cx + 34},190`}
                fill="none"
                stroke="#94A3B8"
                strokeWidth={1.3}
              />
              <path
                d={`M ${cx - 29},199 Q ${cx},204 ${cx + 29},199`}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth={1.1}
              />
              {/* Gastrocnemius Calf Bellies */}
              <path
                d={`M ${cx - 23},222 C ${cx - 30},246 ${cx - 24},274 ${cx - 7},286`}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <path
                d={`M ${cx + 23},222 C ${cx + 30},246 ${cx + 24},274 ${cx + 7},286`}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
            </>
          )}

          {/* Lateral Fibula Head & Shaft (ALWAYS on outer side of leg) */}
          <path
            d={fibulaPath}
            fill="none"
            stroke="#94A3B8"
            strokeWidth={1.4}
            strokeDasharray="3 2.5"
            data-anatomy="fibula"
            data-side={legSide}
          />
          <circle
            cx={fibulaHeadCx}
            cy={231}
            r={3.2}
            fill="#E2E8F0"
            stroke="#94A3B8"
            strokeWidth={1}
          />
        </g>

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
            fill={outerApp.fill}
            stroke={
              isEditingTarget(outerZone, legSide) ? "#0F172A" : outerApp.stroke
            }
            strokeWidth={
              isEditingTarget(outerZone, legSide) ? 3 : outerApp.strokeWidth
            }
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
            fill={innerApp.fill}
            stroke={
              isEditingTarget(innerZone, legSide) ? "#0F172A" : innerApp.stroke
            }
            strokeWidth={
              isEditingTarget(innerZone, legSide) ? 3 : innerApp.strokeWidth
            }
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
          <ellipse
            cx={cx}
            cy={194}
            rx={25}
            ry={35}
            fill="transparent"
            stroke="transparent"
            pointerEvents="all"
          />
          <ellipse
            cx={cx}
            cy={194}
            rx={22.5}
            ry={32}
            fill={centerApp.fill}
            stroke={
              isEditingTarget(centerZone, legSide) ? "#0F172A" : centerApp.stroke
            }
            strokeWidth={
              isEditingTarget(centerZone, legSide) ? 3 : centerApp.strokeWidth
            }
          />
          <text
            x={cx}
            y={198}
            textAnchor="middle"
            fontSize={language === "th" ? "10" : view === "anterior" ? "8.8" : "8.3"}
            fontWeight="700"
            fill={centerApp.active ? "#111827" : "#334155"}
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
          {renderFindingBadge(cx, 174, centerApp)}
        </g>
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
      data-affected-side={mode === "pt" ? affectedSide : affectedSide}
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
                  mode === "pt" && affectedSide === "bilateral"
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
            {renderPelvisAndMidline("anterior")}
            {renderLegAnatomy("left", "anterior", anteriorViewerLeftSide)}
            {renderLegAnatomy("right", "anterior", anteriorViewerRightSide)}
            {renderSideMarkerBadge(38, 194, "lateral", undefined, 96)}
            {renderSideMarkerBadge(230, 194, "medial", 194, 266)}
            {renderSideMarkerBadge(422, 194, "lateral", 364, undefined)}
          </svg>
        </div>

        {/* ==================== POSTERIOR VIEW CARD ==================== */}
        <div
          data-view-card="posterior"
          className={
            showPosterior
              ? `w-full rounded-2xl border bg-white p-3 sm:p-4 shadow-xs ${
                  mode === "pt" && affectedSide === "bilateral"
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
            <rect
              x={0}
              y={0}
              width={460}
              height={350}
              rx={12}
              fill="#FFFFFF"
              pointerEvents="none"
            />
            {renderPelvisAndMidline("posterior")}
            {renderLegAnatomy("left", "posterior", posteriorViewerLeftSide)}
            {renderLegAnatomy("right", "posterior", posteriorViewerRightSide)}
            {renderSideMarkerBadge(38, 194, "lateral", undefined, 96)}
            {renderSideMarkerBadge(230, 194, "medial", 194, 266)}
            {renderSideMarkerBadge(422, 194, "lateral", 364, undefined)}
          </svg>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * Client Mode Implementation (Senior-Friendly Geriatric UX)
 * ========================================================================== */

function ClientKneeChartInner({
  selectedZones,
  onChange,
  selectedZonesBySide,
  onChangeBySide,
  affectedSide,
  language = "th",
  fontScale = "normal",
  onSelectNoPain,
  noPainSelected = false,
}: ClientBodyChartProps): React.JSX.Element {
  const isXLarge = fontScale === "xlarge";
  const baseFontPx = isXLarge ? 22 : 18;
  const subFontPx = isXLarge ? 18 : 16;

  const [activeSide, setActiveSide] = React.useState<AffectedSide>(
    affectedSide ?? "right"
  );
  const [localBySide, setLocalBySide] = React.useState<{
    left: string[];
    right: string[];
  }>({ left: [], right: [] });
  const [hasLocalSideSelection, setHasLocalSideSelection] =
    React.useState<boolean>(false);

  React.useEffect(() => {
    if (affectedSide) {
      setActiveSide(affectedSide);
    }
  }, [affectedSide]);

  const isControlledBySide = selectedZonesBySide !== undefined;

  const hasExplicitSideData = React.useMemo(() => {
    if (isControlledBySide) {
      return (
        selectedZonesBySide.left.length > 0 ||
        selectedZonesBySide.right.length > 0
      );
    }
    return hasLocalSideSelection && selectedZones.length > 0;
  }, [
    isControlledBySide,
    selectedZonesBySide,
    hasLocalSideSelection,
    selectedZones.length,
  ]);

  const effectiveBySide = React.useMemo<{
    left: string[];
    right: string[];
  }>(() => {
    if (isControlledBySide) {
      // Keep visual/logic sync when caller passes empty bySide alongside legacy flat selectedZones
      if (
        selectedZonesBySide.left.length === 0 &&
        selectedZonesBySide.right.length === 0 &&
        selectedZones.length > 0
      ) {
        return { left: [...selectedZones], right: [...selectedZones] };
      }
      return {
        left: dedupeZones(selectedZonesBySide.left),
        right: dedupeZones(selectedZonesBySide.right),
      };
    }
    if (noPainSelected || selectedZones.length === 0) {
      return { left: [], right: [] };
    }
    if (hasLocalSideSelection) {
      const allowed = new Set(selectedZones);
      return {
        left: localBySide.left.filter((z) => allowed.has(z)),
        right: localBySide.right.filter((z) => allowed.has(z)),
      };
    }
    // Legacy flat selectedZones without side info
    return { left: [...selectedZones], right: [...selectedZones] };
  }, [
    isControlledBySide,
    selectedZonesBySide,
    selectedZones,
    noPainSelected,
    hasLocalSideSelection,
    localBySide,
  ]);

  const commitBySide = (nextBySide: { left: string[]; right: string[] }) => {
    const clean = {
      left: dedupeZones(nextBySide.left),
      right: dedupeZones(nextBySide.right),
    };
    setLocalBySide(clean);
    setHasLocalSideSelection(clean.left.length > 0 || clean.right.length > 0);
    onChangeBySide?.(clean);
    onChange(dedupeZones([...clean.right, ...clean.left]));
  };

  const toggleZoneForTargetSide = (zoneId: string, targetSide: AffectedSide) => {
    const curLeft = effectiveBySide.left;
    const curRight = effectiveBySide.right;

    if (targetSide === "right") {
      const has = curRight.includes(zoneId);
      const nextRight = has
        ? curRight.filter((z) => z !== zoneId)
        : [...curRight, zoneId];
      commitBySide({ left: curLeft, right: nextRight });
      return;
    }

    if (targetSide === "left") {
      const has = curLeft.includes(zoneId);
      const nextLeft = has
        ? curLeft.filter((z) => z !== zoneId)
        : [...curLeft, zoneId];
      commitBySide({ left: nextLeft, right: curRight });
      return;
    }

    // Bilateral: if present on BOTH legs, remove from both; otherwise add to both
    const onBoth = curLeft.includes(zoneId) && curRight.includes(zoneId);
    if (onBoth) {
      commitBySide({
        left: curLeft.filter((z) => z !== zoneId),
        right: curRight.filter((z) => z !== zoneId),
      });
    } else {
      commitBySide({
        left: curLeft.includes(zoneId) ? curLeft : [...curLeft, zoneId],
        right: curRight.includes(zoneId) ? curRight : [...curRight, zoneId],
      });
    }
  };

  const handleSvgSelect = (zoneId: KneeZone, legSide: LegSide) => {
    setActiveSide(legSide);
    toggleZoneForTargetSide(zoneId, legSide);
  };

  const handleSelectNoPain = () => {
    setLocalBySide({ left: [], right: [] });
    setHasLocalSideSelection(false);
    onChangeBySide?.({ left: [], right: [] });
    onSelectNoPain?.();
  };

  const isZoneActiveOnSide = (zoneId: string, side: LegSide): boolean => {
    return effectiveBySide[side].includes(zoneId);
  };

  const isZoneActiveForSelectedSide = (zoneId: string): boolean => {
    if (activeSide === "bilateral") {
      return (
        effectiveBySide.right.includes(zoneId) &&
        effectiveBySide.left.includes(zoneId)
      );
    }
    return effectiveBySide[activeSide].includes(zoneId);
  };

  const getZoneAppearance = (
    zoneId: KneeZone,
    side: LegSide
  ): SvgZoneAppearance => {
    const active = isZoneActiveOnSide(zoneId, side);
    return {
      active,
      fill: active ? "rgba(239, 68, 68, 0.45)" : "rgba(241, 245, 249, 0.72)",
      stroke: active ? "#B91C1C" : "#64748B",
      strokeWidth: active ? 3 : 1.5,
      findingDots: [],
      findingCount: 0,
    };
  };

  const countVisibleSelections = (allowedZones: Set<string>): number => {
    if (hasExplicitSideData) {
      return (
        effectiveBySide.right.filter((z) => allowedZones.has(z)).length +
        effectiveBySide.left.filter((z) => allowedZones.has(z)).length
      );
    }
    return dedupeZones(selectedZones).filter((z) => allowedZones.has(z)).length;
  };

  const anteriorCount = countVisibleSelections(ANTERIOR_VISIBLE_ZONES);
  const posteriorCount = countVisibleSelections(POSTERIOR_VISIBLE_ZONES);

  const diffuseActive = isZoneActiveForSelectedSide("diffuse");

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

  const renderSideChipBadges = (zoneId: string) => {
    if (!hasExplicitSideData) return null;
    const onRight = effectiveBySide.right.includes(zoneId);
    const onLeft = effectiveBySide.left.includes(zoneId);
    if (!onRight && !onLeft) return null;
    return (
      <span className="inline-flex flex-wrap items-center gap-1">
        {onRight ? (
          <span className="rounded-md bg-[#CCFBF1] px-2 py-0.5 text-[0.72em] font-bold text-[#0F766E] border border-[#0D9488]">
            {language === "th" ? "ขวา" : "R"}
          </span>
        ) : null}
        {onLeft ? (
          <span className="rounded-md bg-[#E0F2FE] px-2 py-0.5 text-[0.72em] font-bold text-[#0369A1] border border-[#0284C7]">
            {language === "th" ? "ซ้าย" : "L"}
          </span>
        ) : null}
      </span>
    );
  };

  return (
    <div
      className="flex flex-col gap-4 text-[#111827]"
      style={{
        fontSize: `${baseFontPx}px`,
      }}
      data-font-scale={fontScale}
    >
      {/* Bilateral Separated Anatomical Views (Front / Back / Both) */}
      <KneeViewsSvg
        mode="client"
        language={language}
        affectedSide={activeSide}
        getZoneAppearance={getZoneAppearance}
        onZoneSelect={handleSvgSelect}
        anteriorCount={anteriorCount}
        posteriorCount={posteriorCount}
      />

      {/* Senior-Friendly (>=56px) Side Selector for Companion Buttons */}
      <div className="flex flex-col gap-2">
        <div
          className="font-semibold text-[#374151]"
          style={{ fontSize: `${subFontPx}px` }}
        >
          {language === "th"
            ? "เลือกข้างเข่าที่ต้องการระบุ (หรือแตะบนรูปด้านบนโดยตรง):"
            : "Choose which knee to mark (or tap directly on the diagram above):"}
        </div>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label={
            language === "th" ? "เลือกข้างเข่า" : "Select knee side"
          }
        >
          {(["right", "left", "bilateral"] as AffectedSide[]).map((side) => {
            const active = activeSide === side;
            return (
              <button
                key={side}
                id={`client-side-btn-${side}`}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveSide(side)}
                className={`min-h-[56px] flex-1 basis-[96px] rounded-2xl px-3 py-2.5 text-center font-bold leading-snug transition-colors cursor-pointer ${
                  active
                    ? "bg-[#115E59] text-white border-2 border-[#0F4C47]"
                    : "bg-white text-[#111827] border-2 border-[#CBD5E1] hover:bg-[#F0FDFA]"
                }`}
                style={{
                  minHeight: "56px",
                  fontSize: isXLarge ? "19px" : "16px",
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

      {/* Dedicated Prominent Diffuse Pill/Button */}
      <button
        id="client-zone-svg-diffuse"
        type="button"
        aria-pressed={diffuseActive}
        onClick={() => toggleZoneForTargetSide("diffuse", activeSide)}
        className={`w-full min-h-[56px] rounded-2xl px-5 py-3 font-bold transition-colors flex items-center justify-center gap-3 cursor-pointer ${
          diffuseActive
            ? "bg-[#FEF2F2] text-[#111827] border-[2.5px] border-[#B91C1C]"
            : "bg-white text-[#111827] border-2 border-[#CBD5E1] hover:bg-[#F3F4F6]"
        }`}
        style={{
          minHeight: "56px",
          fontSize: `${baseFontPx}px`,
        }}
      >
        <span
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border"
          style={{
            backgroundColor: diffuseActive ? "#B91C1C" : "#F1F5F9",
            borderColor: diffuseActive ? "#B91C1C" : "#94A3B8",
            color: "#FFFFFF",
          }}
        >
          {diffuseActive ? <Check size={16} strokeWidth={3} /> : null}
        </span>
        <span>
          {language === "th" ? "ปวดทั่วทั้งเข่า" : "Diffuse (All Over)"}
        </span>
        {renderSideChipBadges("diffuse")}
      </button>

      {/* High-Contrast Live Summary Strip */}
      <div
        id="client-zone-summary"
        data-testid="client-zone-summary"
        role="status"
        aria-live="polite"
        className={`rounded-2xl border-2 px-4 py-3.5 font-bold ${
          totalSelectedCount > 0
            ? "border-[#B91C1C] bg-[#FEF2F2] text-[#111827]"
            : noPainSelected
              ? "border-[#047857] bg-[#ECFDF5] text-[#111827]"
              : "border-[#CBD5E1] bg-[#F8FAFC] text-[#111827]"
        }`}
        style={{
          fontSize: `${baseFontPx}px`,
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

      {/* Companion Row of Large (>= 56px) Accessible Text Buttons */}
      <div className="flex flex-col gap-2">
        <div
          className="font-semibold text-[#374151]"
          style={{ fontSize: `${subFontPx}px` }}
        >
          {language === "th"
            ? "หรือเลือกจากปุ่มข้อความด้านล่าง (เลือกได้หลายตำแหน่ง):"
            : "Or tap zone buttons below (multi-select):"}
        </div>

        <div className="flex flex-col gap-3">
          {KNEE_ZONES.filter((zone) => zone.id !== "diffuse").map((zone) => {
            const active = isZoneActiveForSelectedSide(zone.id);
            const label = language === "th" ? zone.label_th : zone.label_en;
            return (
              <button
                key={zone.id}
                id={`client-zone-btn-${zone.id}`}
                type="button"
                aria-pressed={active}
                onClick={() => toggleZoneForTargetSide(zone.id, activeSide)}
                className={`min-h-[56px] rounded-2xl px-4 py-3 text-left font-bold transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                  active
                    ? "bg-[#FEF2F2] text-[#111827] border-[2.5px] border-[#B91C1C]"
                    : "bg-white text-[#111827] border-2 border-[#CBD5E1] hover:bg-[#F3F4F6]"
                }`}
                style={{
                  minHeight: "56px",
                  fontSize: `${baseFontPx}px`,
                }}
              >
                <span className="flex flex-wrap items-center gap-2">
                  <span>{label}</span>
                  {renderSideChipBadges(zone.id)}
                </span>
                <span
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border"
                  style={{
                    backgroundColor: active ? "#B91C1C" : "#F8FAFC",
                    borderColor: active ? "#B91C1C" : "#94A3B8",
                    color: "#FFFFFF",
                  }}
                >
                  {active ? <Check size={16} strokeWidth={3} /> : null}
                </span>
              </button>
            );
          })}

          {onSelectNoPain ? (
            <button
              id="client-zone-btn-no-pain"
              type="button"
              aria-pressed={noPainSelected}
              onClick={handleSelectNoPain}
              className={`min-h-[56px] rounded-2xl px-4 py-3 text-left font-bold transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                noPainSelected
                  ? "bg-[#ECFDF5] text-[#111827] border-[2.5px] border-[#047857]"
                  : "bg-white text-[#111827] border-2 border-[#CBD5E1] hover:bg-[#F3F4F6]"
              }`}
              style={{
                minHeight: "56px",
                fontSize: `${baseFontPx}px`,
              }}
            >
              <span>
                {language === "th" ? "วันนี้ไม่ปวด" : "No pain today"}
              </span>
              <span
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border"
                style={{
                  backgroundColor: noPainSelected ? "#047857" : "#F8FAFC",
                  borderColor: noPainSelected ? "#047857" : "#94A3B8",
                  color: "#FFFFFF",
                }}
              >
                {noPainSelected ? <Check size={16} strokeWidth={3} /> : null}
              </span>
            </button>
          ) : null}
        </div>
      </div>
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
    const nextSide: AffectedSide = clickedSide ?? findingSide;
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
