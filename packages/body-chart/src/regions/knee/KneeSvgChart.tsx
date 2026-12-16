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
    zoneFill: "rgba(220, 38, 38, 0.30)",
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
    zoneFill: "rgba(234, 88, 12, 0.30)",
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
    zoneFill: "rgba(37, 99, 235, 0.28)",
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
    zoneFill: "rgba(217, 119, 6, 0.28)",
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
    zoneFill: "rgba(147, 51, 234, 0.28)",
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

const ZONE_MAP = Object.fromEntries(KNEE_ZONES.map((z) => [z.id, z]));

function getZoneLabel(zoneId: string, lang: "th" | "en"): string {
  const def = ZONE_MAP[zoneId];
  if (!def) return zoneId;
  return lang === "th" ? def.label_th : def.label_en;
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
 * Shared Anatomical Knee SVG Pair (Anterior + Posterior)
 * ========================================================================== */

interface KneeViewsSvgProps {
  mode: "client" | "pt";
  language: "th" | "en";
  affectedSide?: AffectedSide;
  getZoneAppearance: (zoneId: KneeZone) => SvgZoneAppearance;
  onZoneSelect: (zoneId: KneeZone) => void;
  activeEditingZone?: KneeZone | null;
}

function KneeViewsSvg({
  mode,
  language,
  affectedSide = "right",
  getZoneAppearance,
  onZoneSelect,
  activeEditingZone = null,
}: KneeViewsSvgProps): React.JSX.Element {
  // Anatomical orientation:
  // Right knee: Anterior -> Lateral on viewer's left, Medial on viewer's right (midline)
  //             Posterior -> Medial on viewer's left (midline), Lateral on viewer's right
  // Left knee:  Anterior -> Medial on viewer's left (midline), Lateral on viewer's right
  //             Posterior -> Lateral on viewer's left, Medial on viewer's right (midline)
  const isLeftKnee = mode === "pt" && affectedSide === "left";
  const isBilateral = mode === "pt" && affectedSide === "bilateral";

  const anteriorLeftZone: KneeZone = isLeftKnee ? "medial" : "lateral";
  const anteriorRightZone: KneeZone = isLeftKnee ? "lateral" : "medial";
  const posteriorLeftZone: KneeZone = isLeftKnee ? "lateral" : "medial";
  const posteriorRightZone: KneeZone = isLeftKnee ? "medial" : "lateral";

  const idPrefix = mode === "client" ? "client-zone-svg" : "pt-zone-svg";
  const hitPaddingWidth = mode === "client" ? 24 : 16;

  const anteriorApp = getZoneAppearance("anterior");
  const medialApp = getZoneAppearance("medial");
  const lateralApp = getZoneAppearance("lateral");
  const posteriorApp = getZoneAppearance("posterior");
  const diffuseApp = getZoneAppearance("diffuse");

  const getApp = (z: KneeZone): SvgZoneAppearance => {
    switch (z) {
      case "anterior":
        return anteriorApp;
      case "medial":
        return medialApp;
      case "lateral":
        return lateralApp;
      case "posterior":
        return posteriorApp;
      case "diffuse":
        return diffuseApp;
    }
  };

  const renderFindingBadge = (
    cx: number,
    cy: number,
    app: SvgZoneAppearance
  ) => {
    if (mode !== "pt" || app.findingCount <= 0) return null;
    const dots = app.findingDots.slice(0, 3);
    const pillW = Math.max(26, 16 + dots.length * 8);
    return (
      <g pointerEvents="none">
        <rect
          x={cx - pillW / 2}
          y={cy - 10}
          width={pillW}
          height={20}
          rx={10}
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth={1.5}
        />
        {dots.map((dotColor, idx) => (
          <circle
            key={`${dotColor}-${idx}`}
            cx={cx - pillW / 2 + 8 + idx * 7}
            cy={cy}
            r={3}
            fill={dotColor}
          />
        ))}
        <text
          x={cx + pillW / 2 - 7}
          y={cy + 3.5}
          textAnchor="middle"
          fontSize="10"
          fontWeight="700"
          fill="#0F172A"
        >
          {app.findingCount}
        </text>
      </g>
    );
  };

  const renderSideMarker = (
    x: number,
    sideType: "medial" | "lateral",
    align: "left" | "right"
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
    const badgeColor = isMedial ? "#0F766E" : "#475569";
    const badgeBg = isMedial ? "#F0FDFA" : "#F8FAFC";
    const badgeBorder = isMedial ? "#99F6E4" : "#CBD5E1";
    const lineStartX = align === "left" ? x + 30 : x - 30;
    const lineEndX = align === "left" ? 86 : 194;

    return (
      <g pointerEvents="none">
        <line
          x1={lineStartX}
          y1={148}
          x2={lineEndX}
          y2={148}
          stroke={badgeBorder}
          strokeWidth={1.5}
          strokeDasharray="3 2"
        />
        <rect
          x={x - 32}
          y={subText ? 127 : 132}
          width={64}
          height={subText ? 42 : 32}
          rx={8}
          fill={badgeBg}
          stroke={badgeBorder}
          strokeWidth={1.2}
        />
        <text
          x={x}
          y={subText ? 144 : 152}
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill={badgeColor}
        >
          {primaryText}
        </text>
        {subText ? (
          <text
            x={x}
            y={160}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="600"
            fill="#334155"
          >
            {subText}
          </text>
        ) : null}
      </g>
    );
  };

  const legOutlinePath =
    "M 95,22 C 92,65 86,105 84,132 C 82,150 83,168 87,188 C 91,218 96,252 98,280 L 182,280 C 184,252 189,218 193,188 C 197,168 198,150 196,132 C 194,105 188,65 185,22 Z";

  // Left and Right joint-line interactive curved paths on the knee contour
  const leftJointPath =
    "M 86,114 C 95,114 103,124 104,148 C 104,172 96,184 87,184 C 81,170 81,132 86,114 Z";
  const rightJointPath =
    "M 194,114 C 185,114 177,124 176,148 C 176,172 184,184 193,184 C 199,170 199,132 194,114 Z";

  const fibulaOnLeftAnterior = !isLeftKnee;
  const fibulaOnLeftPosterior = isLeftKnee;

  const antLeftApp = getApp(anteriorLeftZone);
  const antRightApp = getApp(anteriorRightZone);
  const postLeftApp = getApp(posteriorLeftZone);
  const postRightApp = getApp(posteriorRightZone);

  const [activeView, setActiveView] = React.useState<"anterior" | "posterior">(
    "anterior"
  );

  const sideBadgeLabel =
    mode === "pt"
      ? language === "th"
        ? SIDE_LABELS[affectedSide].th
        : SIDE_LABELS[affectedSide].en
      : language === "th"
        ? "มุมมองมาตรฐาน (เข่าขวา)"
        : "Standard Knee View (Right)";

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

  return (
    <div
      className="flex flex-col gap-3"
      data-affected-side={mode === "pt" ? affectedSide : "standard"}
    >
      {/* Paired Anterior / Posterior View Toggle */}
      <div
        role="tablist"
        aria-label={
          language === "th"
            ? "เลือกมุมมองด้านหน้าหรือด้านหลังเข่า"
            : "Switch between Anterior and Posterior knee views"
        }
        className="mx-auto grid w-full max-w-[360px] grid-cols-2 gap-2 rounded-2xl border-2 border-slate-200 bg-slate-100 p-1.5"
      >
        <button
          id={`${idPrefix}-toggle-anterior`}
          type="button"
          role="tab"
          aria-selected={activeView === "anterior"}
          onClick={() => setActiveView("anterior")}
          className={`flex items-center justify-center rounded-xl px-3 font-bold transition-colors cursor-pointer ${
            mode === "client" ? "min-h-[56px] text-[1rem]" : "min-h-[42px] text-xs"
          } ${
            activeView === "anterior"
              ? "bg-[#0F766E] text-white shadow-xs"
              : "bg-white text-[#1E293B] hover:bg-slate-50"
          }`}
        >
          {anteriorHeading}
        </button>

        <button
          id={`${idPrefix}-toggle-posterior`}
          type="button"
          role="tab"
          aria-selected={activeView === "posterior"}
          onClick={() => setActiveView("posterior")}
          className={`flex items-center justify-center rounded-xl px-3 font-bold transition-colors cursor-pointer ${
            mode === "client" ? "min-h-[56px] text-[1rem]" : "min-h-[42px] text-xs"
          } ${
            activeView === "posterior"
              ? "bg-[#0F766E] text-white shadow-xs"
              : "bg-white text-[#1E293B] hover:bg-slate-50"
          }`}
        >
          {posteriorHeading}
        </button>
      </div>

      {/* ==================== ANTERIOR VIEW ==================== */}
      <div
        className={
          activeView === "anterior"
            ? "mx-auto w-full max-w-[360px] rounded-2xl border bg-white p-3 sm:p-4 shadow-xs"
            : "hidden"
        }
        style={{
          borderColor: isBilateral ? "#0D9488" : "#CBD5E1",
          borderWidth: isBilateral ? "2px" : "1px",
          backgroundColor: "#FFFFFF",
        }}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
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
          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style={{
              backgroundColor: mode === "pt" ? "#CCFBF1" : "#F1F5F9",
              color: mode === "pt" ? "#0F766E" : "#334155",
            }}
          >
            {sideBadgeLabel}
          </span>
        </div>

        <svg
          viewBox="0 0 280 300"
          className="w-full h-auto max-h-[300px] select-none"
          role="group"
          aria-label={
            language === "th" ? "แผนภาพด้านหน้าเข่า" : "Anterior knee diagram"
          }
        >
          {/* Bilateral echo contour when Bilateral selected in PT mode */}
          {isBilateral && (
            <path
              d={legOutlinePath}
              transform="translate(8, 3)"
              fill="none"
              stroke="#0D9488"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              opacity={0.45}
              pointerEvents="none"
            />
          )}

          {/* Base Anatomical Leg Silhouette */}
          <path
            d={legOutlinePath}
            fill="#F8FAFC"
            stroke={isBilateral ? "#0D9488" : "#94A3B8"}
            strokeWidth={2}
            pointerEvents="none"
          />

          {/* Diffuse Whole-Knee Halo Overlay */}
          {diffuseApp.active && (
            <path
              d={legOutlinePath}
              fill={diffuseApp.fill}
              stroke={diffuseApp.stroke}
              strokeWidth={2.5}
              strokeDasharray="6 3"
              pointerEvents="none"
            />
          )}

          {/* Subtle Anatomical Landmarks: Distal Femur, Patella, Tibia, Fibula Head */}
          <g pointerEvents="none" opacity={0.75}>
            {/* Distal Femur */}
            <path
              d="M 118,28 L 116,96 C 108,108 106,120 112,128 C 122,135 158,135 168,128 C 174,120 172,108 164,96 L 162,28"
              fill="none"
              stroke="#CBD5E1"
              strokeWidth={1.6}
              strokeDasharray="4 3"
            />
            {/* Joint Line Reference */}
            <line
              x1={92}
              y1={164}
              x2={188}
              y2={164}
              stroke="#CBD5E1"
              strokeWidth={1.2}
              strokeDasharray="3 3"
            />
            {/* Proximal Tibia */}
            <path
              d="M 106,170 C 106,184 114,196 118,215 L 122,276 M 174,170 C 174,184 166,196 162,215 L 158,276"
              fill="none"
              stroke="#CBD5E1"
              strokeWidth={1.6}
              strokeDasharray="4 3"
            />
            {/* Fibula Head on Lateral Side */}
            <path
              d={
                fibulaOnLeftAnterior
                  ? "M 94,182 C 88,186 88,198 95,204 L 103,275"
                  : "M 186,182 C 192,186 192,198 185,204 L 177,275"
              }
              fill="none"
              stroke="#CBD5E1"
              strokeWidth={1.4}
              strokeDasharray="3 3"
            />
            {/* Patella Contour */}
            <ellipse
              cx={140}
              cy={138}
              rx={22}
              ry={25}
              fill="#FFFFFF"
              fillOpacity={0.65}
              stroke="#94A3B8"
              strokeWidth={1.5}
            />
            {/* Patellar Tendon Lines */}
            <line
              x1={131}
              y1={163}
              x2={133}
              y2={198}
              stroke="#CBD5E1"
              strokeWidth={1.5}
            />
            <line
              x1={149}
              y1={163}
              x2={147}
              y2={198}
              stroke="#CBD5E1"
              strokeWidth={1.5}
            />
          </g>

          {/* Orientation Badges: Lateral / Medial */}
          {renderSideMarker(36, anteriorLeftZone as "medial" | "lateral", "left")}
          {renderSideMarker(244, anteriorRightZone as "medial" | "lateral", "right")}

          {/* Interactive Zone: Anterior Left Margin (Lateral or Medial) */}
          <g
            id={`${idPrefix}-${anteriorLeftZone}`}
            data-zone-id={anteriorLeftZone}
            data-view="anterior"
            role="button"
            tabIndex={0}
            aria-pressed={antLeftApp.active}
            aria-label={getZoneLabel(anteriorLeftZone, language)}
            className="cursor-pointer focus:outline-2 focus:outline-[#0F766E]"
            onClick={() => onZoneSelect(anteriorLeftZone)}
            onKeyDown={(e) =>
              handleSvgKeyDown(e, () => onZoneSelect(anteriorLeftZone))
            }
          >
            <path
              d={leftJointPath}
              fill="transparent"
              stroke="transparent"
              strokeWidth={hitPaddingWidth}
              pointerEvents="all"
            />
            <path
              d={leftJointPath}
              fill={antLeftApp.fill}
              stroke={
                activeEditingZone === anteriorLeftZone
                  ? "#0F172A"
                  : antLeftApp.stroke
              }
              strokeWidth={
                activeEditingZone === anteriorLeftZone
                  ? 3
                  : antLeftApp.strokeWidth
              }
            />
            {renderFindingBadge(92, 148, antLeftApp)}
          </g>

          {/* Interactive Zone: Anterior Right Margin (Medial or Lateral) */}
          <g
            id={`${idPrefix}-${anteriorRightZone}`}
            data-zone-id={anteriorRightZone}
            data-view="anterior"
            role="button"
            tabIndex={0}
            aria-pressed={antRightApp.active}
            aria-label={getZoneLabel(anteriorRightZone, language)}
            className="cursor-pointer focus:outline-2 focus:outline-[#0F766E]"
            onClick={() => onZoneSelect(anteriorRightZone)}
            onKeyDown={(e) =>
              handleSvgKeyDown(e, () => onZoneSelect(anteriorRightZone))
            }
          >
            <path
              d={rightJointPath}
              fill="transparent"
              stroke="transparent"
              strokeWidth={hitPaddingWidth}
              pointerEvents="all"
            />
            <path
              d={rightJointPath}
              fill={antRightApp.fill}
              stroke={
                activeEditingZone === anteriorRightZone
                  ? "#0F172A"
                  : antRightApp.stroke
              }
              strokeWidth={
                activeEditingZone === anteriorRightZone
                  ? 3
                  : antRightApp.strokeWidth
              }
            />
            {renderFindingBadge(188, 148, antRightApp)}
          </g>

          {/* Interactive Zone: Anterior (Patella / Peripatellar) */}
          <g
            id={`${idPrefix}-anterior`}
            data-zone-id="anterior"
            data-view="anterior"
            role="button"
            tabIndex={0}
            aria-pressed={anteriorApp.active}
            aria-label={getZoneLabel("anterior", language)}
            className="cursor-pointer focus:outline-2 focus:outline-[#0F766E]"
            onClick={() => onZoneSelect("anterior")}
            onKeyDown={(e) => handleSvgKeyDown(e, () => onZoneSelect("anterior"))}
          >
            <ellipse
              cx={140}
              cy={142}
              rx={35}
              ry={42}
              fill="transparent"
              stroke="transparent"
              strokeWidth={hitPaddingWidth}
              pointerEvents="all"
            />
            <ellipse
              cx={140}
              cy={142}
              rx={31}
              ry={38}
              fill={anteriorApp.fill}
              stroke={
                activeEditingZone === "anterior" ? "#0F172A" : anteriorApp.stroke
              }
              strokeWidth={
                activeEditingZone === "anterior" ? 3 : anteriorApp.strokeWidth
              }
            />
            <text
              x={140}
              y={146}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="700"
              fill={anteriorApp.active ? "#111827" : "#475569"}
              pointerEvents="none"
            >
              {language === "th" ? "หน้าเข่า" : "Anterior"}
            </text>
            {renderFindingBadge(140, 120, anteriorApp)}
          </g>
        </svg>
      </div>

      {/* ==================== POSTERIOR VIEW ==================== */}
      <div
        className={
          activeView === "posterior"
            ? "mx-auto w-full max-w-[360px] rounded-2xl border bg-white p-3 sm:p-4 shadow-xs"
            : "hidden"
        }
        style={{
          borderColor: isBilateral ? "#0D9488" : "#CBD5E1",
          borderWidth: isBilateral ? "2px" : "1px",
          backgroundColor: "#FFFFFF",
        }}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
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
          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style={{
              backgroundColor: mode === "pt" ? "#CCFBF1" : "#F1F5F9",
              color: mode === "pt" ? "#0F766E" : "#334155",
            }}
          >
            {sideBadgeLabel}
          </span>
        </div>

        <svg
          viewBox="0 0 280 300"
          className="w-full h-auto max-h-[300px] select-none"
          role="group"
          aria-label={
            language === "th" ? "แผนภาพด้านหลังเข่า" : "Posterior knee diagram"
          }
        >
          {isBilateral && (
            <path
              d={legOutlinePath}
              transform="translate(8, 3)"
              fill="none"
              stroke="#0D9488"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              opacity={0.45}
              pointerEvents="none"
            />
          )}

          {/* Base Anatomical Leg Silhouette */}
          <path
            d={legOutlinePath}
            fill="#F8FAFC"
            stroke={isBilateral ? "#0D9488" : "#94A3B8"}
            strokeWidth={2}
            pointerEvents="none"
          />

          {/* Diffuse Whole-Knee Halo Overlay */}
          {diffuseApp.active && (
            <path
              d={legOutlinePath}
              fill={diffuseApp.fill}
              stroke={diffuseApp.stroke}
              strokeWidth={2.5}
              strokeDasharray="6 3"
              pointerEvents="none"
            />
          )}

          {/* Subtle Posterior Landmarks: Hamstring Tendons, Popliteal Creases, Calf Heads, Fibula */}
          <g pointerEvents="none" opacity={0.75}>
            {/* Hamstring Tendons */}
            <path
              d="M 114,28 C 114,68 112,96 105,126"
              fill="none"
              stroke="#CBD5E1"
              strokeWidth={1.6}
              strokeDasharray="4 3"
            />
            <path
              d="M 166,28 C 166,68 168,96 175,126"
              fill="none"
              stroke="#CBD5E1"
              strokeWidth={1.6}
              strokeDasharray="4 3"
            />
            {/* Popliteal Creases */}
            <path
              d="M 98,144 Q 140,152 182,144"
              fill="none"
              stroke="#94A3B8"
              strokeWidth={1.4}
            />
            <path
              d="M 103,154 Q 140,160 177,154"
              fill="none"
              stroke="#CBD5E1"
              strokeWidth={1.2}
            />
            {/* Gastrocnemius Heads */}
            <path
              d="M 110,174 C 102,202 108,236 128,255 L 134,278"
              fill="none"
              stroke="#CBD5E1"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <path
              d="M 170,174 C 178,202 172,236 152,255 L 146,278"
              fill="none"
              stroke="#CBD5E1"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            {/* Fibula Head on Lateral Side */}
            <path
              d={
                fibulaOnLeftPosterior
                  ? "M 94,182 C 88,186 88,198 95,204 L 103,275"
                  : "M 186,182 C 192,186 192,198 185,204 L 177,275"
              }
              fill="none"
              stroke="#CBD5E1"
              strokeWidth={1.4}
              strokeDasharray="3 3"
            />
          </g>

          {/* Orientation Badges: Medial / Lateral */}
          {renderSideMarker(36, posteriorLeftZone as "medial" | "lateral", "left")}
          {renderSideMarker(244, posteriorRightZone as "medial" | "lateral", "right")}

          {/* Interactive Zone: Posterior Left Margin */}
          <g
            id={`${idPrefix}-${posteriorLeftZone}-posterior`}
            data-zone-id={posteriorLeftZone}
            data-view="posterior"
            role="button"
            tabIndex={0}
            aria-pressed={postLeftApp.active}
            aria-label={
              language === "th"
                ? `${getZoneLabel(posteriorLeftZone, "th")} (ด้านหลัง)`
                : `${getZoneLabel(posteriorLeftZone, "en")} (Posterior view)`
            }
            className="cursor-pointer focus:outline-2 focus:outline-[#0F766E]"
            onClick={() => onZoneSelect(posteriorLeftZone)}
            onKeyDown={(e) =>
              handleSvgKeyDown(e, () => onZoneSelect(posteriorLeftZone))
            }
          >
            <path
              d={leftJointPath}
              fill="transparent"
              stroke="transparent"
              strokeWidth={hitPaddingWidth}
              pointerEvents="all"
            />
            <path
              d={leftJointPath}
              fill={postLeftApp.fill}
              stroke={
                activeEditingZone === posteriorLeftZone
                  ? "#0F172A"
                  : postLeftApp.stroke
              }
              strokeWidth={
                activeEditingZone === posteriorLeftZone
                  ? 3
                  : postLeftApp.strokeWidth
              }
            />
            {renderFindingBadge(92, 148, postLeftApp)}
          </g>

          {/* Interactive Zone: Posterior Right Margin */}
          <g
            id={`${idPrefix}-${posteriorRightZone}-posterior`}
            data-zone-id={posteriorRightZone}
            data-view="posterior"
            role="button"
            tabIndex={0}
            aria-pressed={postRightApp.active}
            aria-label={
              language === "th"
                ? `${getZoneLabel(posteriorRightZone, "th")} (ด้านหลัง)`
                : `${getZoneLabel(posteriorRightZone, "en")} (Posterior view)`
            }
            className="cursor-pointer focus:outline-2 focus:outline-[#0F766E]"
            onClick={() => onZoneSelect(posteriorRightZone)}
            onKeyDown={(e) =>
              handleSvgKeyDown(e, () => onZoneSelect(posteriorRightZone))
            }
          >
            <path
              d={rightJointPath}
              fill="transparent"
              stroke="transparent"
              strokeWidth={hitPaddingWidth}
              pointerEvents="all"
            />
            <path
              d={rightJointPath}
              fill={postRightApp.fill}
              stroke={
                activeEditingZone === posteriorRightZone
                  ? "#0F172A"
                  : postRightApp.stroke
              }
              strokeWidth={
                activeEditingZone === posteriorRightZone
                  ? 3
                  : postRightApp.strokeWidth
              }
            />
            {renderFindingBadge(188, 148, postRightApp)}
          </g>

          {/* Interactive Zone: Posterior (Popliteal Fossa) */}
          <g
            id={`${idPrefix}-posterior`}
            data-zone-id="posterior"
            data-view="posterior"
            role="button"
            tabIndex={0}
            aria-pressed={posteriorApp.active}
            aria-label={getZoneLabel("posterior", language)}
            className="cursor-pointer focus:outline-2 focus:outline-[#0F766E]"
            onClick={() => onZoneSelect("posterior")}
            onKeyDown={(e) =>
              handleSvgKeyDown(e, () => onZoneSelect("posterior"))
            }
          >
            <ellipse
              cx={140}
              cy={148}
              rx={34}
              ry={40}
              fill="transparent"
              stroke="transparent"
              strokeWidth={hitPaddingWidth}
              pointerEvents="all"
            />
            <ellipse
              cx={140}
              cy={148}
              rx={30}
              ry={36}
              fill={posteriorApp.fill}
              stroke={
                activeEditingZone === "posterior"
                  ? "#0F172A"
                  : posteriorApp.stroke
              }
              strokeWidth={
                activeEditingZone === "posterior" ? 3 : posteriorApp.strokeWidth
              }
            />
            <text
              x={140}
              y={152}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="700"
              fill={posteriorApp.active ? "#111827" : "#475569"}
              pointerEvents="none"
            >
              {language === "th" ? "หลังเข่า" : "Posterior"}
            </text>
            {renderFindingBadge(140, 126, posteriorApp)}
          </g>
        </svg>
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
  language = "th",
  fontScale = "normal",
  onSelectNoPain,
  noPainSelected = false,
}: ClientBodyChartProps): React.JSX.Element {
  const isXLarge = fontScale === "xlarge";
  const baseFontPx = isXLarge ? 22 : 18;
  const subFontPx = isXLarge ? 18 : 16;

  const selectedSet = React.useMemo(
    () => new Set(selectedZones),
    [selectedZones]
  );

  const toggleZone = (zoneId: string) => {
    if (selectedSet.has(zoneId)) {
      onChange(selectedZones.filter((z) => z !== zoneId));
    } else {
      onChange([...selectedZones, zoneId]);
    }
  };

  const getZoneAppearance = (zoneId: KneeZone): SvgZoneAppearance => {
    const active = selectedSet.has(zoneId);
    return {
      active,
      fill: active ? "rgba(239, 68, 68, 0.45)" : "rgba(241, 245, 249, 0.72)",
      stroke: active ? "#B91C1C" : "#64748B",
      strokeWidth: active ? 3 : 1.5,
      findingDots: [],
      findingCount: 0,
    };
  };

  const diffuseActive = selectedSet.has("diffuse");

  const summaryNames = selectedZones.map((id) => getZoneLabel(id, language));
  const summaryText =
    selectedZones.length > 0
      ? summaryNames.join(", ")
      : noPainSelected
        ? language === "th"
          ? "ไม่มีอาการปวดวันนี้"
          : "No pain today"
        : language === "th"
          ? "ยังไม่ได้เลือกตำแหน่ง"
          : "None selected yet";

  return (
    <div
      className="flex flex-col gap-4"
      style={{
        fontSize: `${baseFontPx}px`,
        color: "#111827",
      }}
      data-font-scale={fontScale}
    >
      {/* Dual Anatomical Views */}
      <KneeViewsSvg
        mode="client"
        language={language}
        getZoneAppearance={getZoneAppearance}
        onZoneSelect={(z) => toggleZone(z)}
      />

      {/* Dedicated Prominent Diffuse Pill/Button */}
      <button
        id="client-zone-svg-diffuse"
        type="button"
        aria-pressed={diffuseActive}
        onClick={() => toggleZone("diffuse")}
        className="w-full min-h-[56px] rounded-2xl px-5 py-3 font-bold transition-colors flex items-center justify-center gap-3"
        style={{
          minHeight: "56px",
          fontSize: `${baseFontPx}px`,
          backgroundColor: diffuseActive
            ? "rgba(239, 68, 68, 0.45)"
            : "#FFFFFF",
          border: diffuseActive ? "2.5px solid #B91C1C" : "2px solid #CBD5E1",
          color: "#111827",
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
      </button>

      {/* High-Contrast Live Summary Strip */}
      <div
        id="client-zone-summary"
        data-testid="client-zone-summary"
        role="status"
        aria-live="polite"
        className="rounded-2xl px-4 py-3.5 font-bold"
        style={{
          fontSize: `${baseFontPx}px`,
          backgroundColor:
            selectedZones.length > 0
              ? "#FEF2F2"
              : noPainSelected
                ? "#ECFDF5"
                : "#F8FAFC",
          border:
            selectedZones.length > 0
              ? "2px solid #B91C1C"
              : noPainSelected
                ? "2px solid #047857"
                : "2px solid #CBD5E1",
          color: "#111827",
        }}
      >
        <span>
          {language === "th" ? "ตำแหน่งที่เลือก: " : "Selected: "}
        </span>
        <span
          style={{
            color:
              selectedZones.length > 0
                ? "#991B1B"
                : noPainSelected
                  ? "#047857"
                  : "#374151",
          }}
        >
          {summaryText}
        </span>
      </div>

      {/* Companion Row of Large (>= 56px) Accessible Text Buttons */}
      <div className="flex flex-col gap-2">
        <div
          className="font-semibold"
          style={{ fontSize: `${subFontPx}px`, color: "#374151" }}
        >
          {language === "th"
            ? "หรือเลือกจากปุ่มข้อความด้านล่าง (เลือกได้หลายตำแหน่ง):"
            : "Or tap zone buttons below (multi-select):"}
        </div>

        <div className="flex flex-col gap-3">
          {KNEE_ZONES.filter((zone) => zone.id !== "diffuse").map((zone) => {
            const active = selectedSet.has(zone.id);
            const label = language === "th" ? zone.label_th : zone.label_en;
            return (
              <button
                key={zone.id}
                id={`client-zone-btn-${zone.id}`}
                type="button"
                aria-pressed={active}
                onClick={() => toggleZone(zone.id)}
                className="min-h-[56px] rounded-2xl px-4 py-3 text-left font-bold transition-colors flex items-center justify-between gap-3"
                style={{
                  minHeight: "56px",
                  fontSize: `${baseFontPx}px`,
                  backgroundColor: active
                    ? "rgba(239, 68, 68, 0.45)"
                    : "#FFFFFF",
                  border: active ? "2.5px solid #B91C1C" : "2px solid #CBD5E1",
                  color: "#111827",
                }}
              >
                <span>{label}</span>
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
              onClick={onSelectNoPain}
              className="min-h-[56px] rounded-2xl px-4 py-3 text-left font-bold transition-colors flex items-center justify-between gap-3"
              style={{
                minHeight: "56px",
                fontSize: `${baseFontPx}px`,
                backgroundColor: noPainSelected ? "#ECFDF5" : "#FFFFFF",
                border: noPainSelected
                  ? "2.5px solid #047857"
                  : "2px solid #CBD5E1",
                color: "#111827",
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

  const handleSelectZone = (zone: KneeZone) => {
    setActiveZone(zone);
    // Load existing note if a finding exists for this zone + side
    const existing = findings.find(
      (f) => f.zone === zone && (f.side ?? affectedSide) === findingSide
    );
    setNoteDraft(existing?.note ?? "");
    setSelectedSeverity(existing?.severity ?? "moderate");
    setFocusedType(existing?.finding_type ?? null);
  };

  const getZoneAppearance = (zoneId: KneeZone): SvgZoneAppearance => {
    const zoneFindings = findings.filter((f) => f.zone === zoneId);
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
                  className="rounded-md px-3 py-1.5 text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: active ? "#0D9488" : "transparent",
                    color: active ? "#FFFFFF" : "#334155",
                  }}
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

      {/* Dual Anatomical SVG Views */}
      <KneeViewsSvg
        mode="pt"
        language={language}
        affectedSide={affectedSide}
        getZoneAppearance={getZoneAppearance}
        onZoneSelect={handleSelectZone}
        activeEditingZone={activeZone}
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
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: isEditing
                  ? "#0F172A"
                  : count > 0
                    ? "#F0FDFA"
                    : "#FFFFFF",
                color: isEditing ? "#FFFFFF" : "#1E293B",
                border: isEditing
                  ? "1.5px solid #0F172A"
                  : count > 0
                    ? "1.5px solid #0D9488"
                    : "1px solid #CBD5E1",
              }}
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

      {/* Compact Inline Clinical Finding Tagger */}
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
              {affectedSide === "bilateral" ? (
                <div
                  className="inline-flex rounded-md border border-slate-300 bg-white p-0.5"
                  aria-label={language === "th" ? "ข้างที่พบอาการ" : "Finding side"}
                >
                  {(["left", "right", "bilateral"] as AffectedSide[]).map(
                    (s) => (
                      <button
                        key={s}
                        id={`pt-tagger-side-${s}`}
                        type="button"
                        onClick={() => {
                          setFindingSide(s);
                          const existing = findings.find(
                            (f) =>
                              f.zone === activeZone &&
                              (f.side ?? affectedSide) === s
                          );
                          setNoteDraft(existing?.note ?? "");
                          setSelectedSeverity(existing?.severity ?? "moderate");
                          setFocusedType(existing?.finding_type ?? null);
                        }}
                        className="rounded px-2 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor:
                            findingSide === s ? "#0D9488" : "transparent",
                          color: findingSide === s ? "#FFFFFF" : "#475569",
                        }}
                      >
                        {s === "left"
                          ? "L"
                          : s === "right"
                            ? "R"
                            : "L+R"}
                      </button>
                    )
                  )}
                </div>
              ) : (
                <span className="rounded bg-white px-2 py-0.5 text-xs font-medium text-slate-700 border border-slate-200">
                  {language === "th"
                    ? SIDE_LABELS[findingSide].th
                    : SIDE_LABELS[findingSide].en}
                </span>
              )}
              <button
                type="button"
                aria-label={
                  language === "th"
                    ? "ปิดหน้าต่างบันทึกอาการ"
                    : "Close zone tagger"
                }
                onClick={() => setActiveZone(null)}
                className="rounded p-1 text-slate-500 hover:bg-slate-200"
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
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors"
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
                      className="rounded-md px-2 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor: active ? meta.bg : "#FFFFFF",
                        color: active ? meta.text : "#475569",
                        border: active
                          ? `1.5px solid ${meta.border}`
                          : "1px solid #CBD5E1",
                      }}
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
              ? "คลิกตำแหน่งบนภาพข้อเข่าหรือปุ่มด้านบนเพื่อระบุอาการทางคลินิก"
              : "Click any zone on the knee diagram or chips above to tag clinical findings."}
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
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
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
                    ({language === "th" ? SIDE_LABELS[sideVal].th : SIDE_LABELS[sideVal].en})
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
                    className="ml-0.5 rounded-full p-0.5 hover:bg-black/10"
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
