import * as React from "react";
import type { DailyLogRecord } from "@knee-oa/shared-storage";
import {
  STATUS_LABELS,
  SYMPTOM_QUALITY_LABELS,
  ZONE_LABELS,
  formatDisplayDate,
  getPainLevelMeta,
  type KneeZoneKey,
  type Language,
  type SymptomQualityKey,
} from "@knee-oa/ui-tokens";
import { formatClinicalStatus } from "../../utils/clinicalFormatters";

export interface NprsTrajectoryChartProps {
  calendarDates: string[];
  logsInRange: DailyLogRecord[];
  rangeDays: 7 | 14 | 30;
  language: Language;
  onSelectDate?: (date: string) => void;
}

const SVG_WIDTH = 760;
const SVG_HEIGHT = 290;
const PAD_LEFT = 46;
const PAD_RIGHT = 24;
const PAD_TOP = 26;
const PAD_BOTTOM = 46;
const PLOT_WIDTH = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_HEIGHT = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;

function nprsToY(nprs: number): number {
  const clamped = Math.min(10, Math.max(0, nprs));
  return PAD_TOP + PLOT_HEIGHT - (clamped / 10) * PLOT_HEIGHT;
}

function getPointSemanticColor(log: DailyLogRecord): string {
  if (log.inference.status === "LOCK_HEP" || log.checkin.nprs >= 7) {
    return "#DC2626";
  }
  if (
    log.inference.status === "REFER_PT_REASSESS" ||
    log.checkin.acute_swelling_warmth ||
    log.checkin.nprs >= 4
  ) {
    return "#D97706";
  }
  return "#059669";
}

function getBarFill(log: DailyLogRecord): string {
  if (log.inference.status === "LOCK_HEP" || log.checkin.nprs >= 7) {
    return "rgba(220, 38, 38, 0.16)";
  }
  if (
    log.inference.status === "REFER_PT_REASSESS" ||
    log.checkin.acute_swelling_warmth ||
    log.checkin.nprs >= 4
  ) {
    return "rgba(217, 119, 6, 0.14)";
  }
  return "rgba(13, 148, 136, 0.16)";
}

export function NprsTrajectoryChart({
  calendarDates,
  logsInRange,
  rangeDays,
  language,
  onSelectDate,
}: NprsTrajectoryChartProps): React.ReactElement {
  const logByDate = React.useMemo(() => {
    const map = new Map<string, DailyLogRecord>();
    for (const log of logsInRange) {
      map.set(log.checkin.date, log);
    }
    return map;
  }, [logsInRange]);

  const sortedChronologicalLogs = React.useMemo(
    () => [...logsInRange].sort((a, b) => a.checkin.date.localeCompare(b.checkin.date)),
    [logsInRange]
  );

  const latestLoggedDate =
    sortedChronologicalLogs.length > 0
      ? sortedChronologicalLogs[sortedChronologicalLogs.length - 1].checkin.date
      : null;

  const [hoveredDate, setHoveredDate] = React.useState<string | null>(null);
  const [focusedDate, setFocusedDate] = React.useState<string | null>(null);

  React.useEffect(() => {
    setHoveredDate(null);
    setFocusedDate(null);
  }, [rangeDays, calendarDates]);

  const activeDate = hoveredDate ?? focusedDate ?? latestLoggedDate;
  const activeLog = activeDate ? logByDate.get(activeDate) ?? null : null;

  const slotCount = Math.max(1, calendarDates.length);
  const slotWidth = PLOT_WIDTH / slotCount;
  const barWidth = Math.min(28, Math.max(8, slotWidth * 0.46));

  const getSlotCenterX = (index: number): number =>
    PAD_LEFT + slotWidth * index + slotWidth / 2;

  const lineSegments = React.useMemo(() => {
    const points: Array<{
      index: number;
      date: string;
      x: number;
      y: number;
      log: DailyLogRecord;
    }> = [];

    calendarDates.forEach((date, idx) => {
      const log = logByDate.get(date);
      if (log) {
        points.push({
          index: idx,
          date,
          x: getSlotCenterX(idx),
          y: nprsToY(log.checkin.nprs),
          log,
        });
      }
    });

    const segments: Array<{
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      isGap: boolean;
    }> = [];

    for (let i = 1; i < points.length; i += 1) {
      const prev = points[i - 1];
      const curr = points[i];
      segments.push({
        x1: prev.x,
        y1: prev.y,
        x2: curr.x,
        y2: curr.y,
        isGap: curr.index - prev.index > 1,
      });
    }

    return { points, segments };
  }, [calendarDates, logByDate, slotWidth]);

  const tickIndices = React.useMemo(() => {
    const total = calendarDates.length;
    if (total === 0) return new Set<number>();
    if (total <= 7) {
      return new Set(calendarDates.map((_, idx) => idx));
    }
    const step = total <= 14 ? 2 : 5;
    const set = new Set<number>([0, total - 1]);
    for (let i = 0; i < total; i += step) {
      if (total - 1 - i >= 2) {
        set.add(i);
      }
    }
    return set;
  }, [calendarDates]);

  const thresholdY = nprsToY(7);
  const yTicks = [0, 2, 4, 6, 7, 8, 10];

  const thresholdLabel =
    language === "th"
      ? "เกณฑ์งดฝึก (ปวด 7/10)"
      : "Hold Threshold (Pain 7/10)";

  const chartTitle =
    language === "th"
      ? "แนวโน้มระดับความปวดรายวัน (0–10)"
      : "Daily Pain Score Trajectory (0–10)";

  return (
    <section
      aria-label={chartTitle}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      data-testid="nprs-trajectory-card"
    >
      <div className="mb-4 flex flex-col gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{chartTitle}</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {language === "th"
              ? `แสดงข้อมูล ${logsInRange.length} วันที่มีการบันทึก จากช่วง ${rangeDays} วันล่าสุด — แตะหรือชี้ที่จุดเพื่อดูรายละเอียด`
              : `Showing ${logsInRange.length} logged day(s) within the ${rangeDays}-day window — hover or focus any point for details`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            <span>{language === "th" ? "ปวดน้อย (0–3)" : "Mild (0–3)"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
            <span>{language === "th" ? "ปวดปานกลาง / รอประเมิน" : "Moderate / Reassess"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
            <span>{language === "th" ? "สัญญาณเตือน / ปวดสูง" : "Warning / Severe Pain"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-red-700">
            <span className="inline-block w-4 border-t-2 border-dashed border-red-600" />
            <span>{thresholdLabel}</span>
          </span>
        </div>
      </div>

      {logsInRange.length === 0 ? (
        <div className="flex h-52 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center">
          <p className="text-sm font-medium text-slate-700">
            {language === "th"
              ? `ยังไม่มีบันทึกอาการในช่วง ${rangeDays} วันนี้`
              : `No check-ins recorded within this ${rangeDays}-day window`}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {language === "th"
              ? "ลองสลับช่วงเวลาเป็น 14 วัน หรือ 30 วัน เพื่อดูข้อมูลย้อนหลัง"
              : "Try switching to 14 Days or 30 Days to inspect earlier records."}
          </p>
        </div>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="h-auto w-full overflow-visible select-none"
            role="img"
            aria-label={chartTitle}
            data-testid="nprs-trajectory-svg"
          >
            {/* Danger Zone Background (NPRS >= 7) */}
            <rect
              x={PAD_LEFT}
              y={PAD_TOP}
              width={PLOT_WIDTH}
              height={thresholdY - PAD_TOP}
              fill="rgba(220, 38, 38, 0.055)"
              rx={4}
            />

            {/* Horizontal Gridlines & Y-Axis Ticks */}
            {yTicks.map((tick) => {
              const y = nprsToY(tick);
              const isThreshold = tick === 7;
              if (isThreshold) return null;
              return (
                <g key={tick}>
                  <line
                    x1={PAD_LEFT}
                    y1={y}
                    x2={SVG_WIDTH - PAD_RIGHT}
                    y2={y}
                    stroke={tick === 0 ? "#CBD5E1" : "#E2E8F0"}
                    strokeWidth={tick === 0 ? 1.5 : 1}
                  />
                  <text
                    x={PAD_LEFT - 10}
                    y={y + 4}
                    textAnchor="end"
                    fontSize={11}
                    fill="#64748B"
                    fontWeight={500}
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Y-Axis Unit Label */}
            <text
              x={14}
              y={PAD_TOP + PLOT_HEIGHT / 2}
              textAnchor="middle"
              fontSize={11}
              fontWeight={600}
              fill="#64748B"
              transform={`rotate(-90 14 ${PAD_TOP + PLOT_HEIGHT / 2})`}
            >
              {language === "th" ? "ความปวด" : "Pain"}
            </text>

            {/* Safety Threshold Line at Pain = 7 */}
            <g data-testid="nprs-lock-threshold-line">
              <line
                x1={PAD_LEFT}
                y1={thresholdY}
                x2={SVG_WIDTH - PAD_RIGHT}
                y2={thresholdY}
                stroke="#DC2626"
                strokeWidth={2}
                strokeDasharray="6 4"
              />
              <text
                x={PAD_LEFT - 10}
                y={thresholdY + 4}
                textAnchor="end"
                fontSize={11}
                fontWeight={700}
                fill="#DC2626"
              >
                7
              </text>
              <g transform={`translate(${SVG_WIDTH - PAD_RIGHT - 4}, ${thresholdY - 8})`}>
                <rect
                  x={language === "th" ? -160 : -184}
                  y={-13}
                  width={language === "th" ? 160 : 184}
                  height={18}
                  rx={4}
                  fill="#FEF2F2"
                  stroke="#FCA5A5"
                  strokeWidth={1}
                />
                <text
                  x={-8}
                  y={0}
                  textAnchor="end"
                  fontSize={10.5}
                  fontWeight={700}
                  fill="#DC2626"
                >
                  {thresholdLabel}
                </text>
              </g>
            </g>

            {/* Subtle Daily Bars */}
            {lineSegments.points.map((pt) => {
              const zeroY = nprsToY(0);
              const barH = Math.max(4, zeroY - pt.y);
              const isSelected = activeDate === pt.date;
              return (
                <rect
                  key={`bar-${pt.date}`}
                  x={pt.x - barWidth / 2}
                  y={pt.y}
                  width={barWidth}
                  height={barH}
                  rx={4}
                  fill={getBarFill(pt.log)}
                  stroke={isSelected ? getPointSemanticColor(pt.log) : "none"}
                  strokeWidth={isSelected ? 1.2 : 0}
                />
              );
            })}

            {/* Connecting Trajectory Line Segments */}
            {lineSegments.segments.map((seg, idx) => (
              <line
                key={`seg-${idx}`}
                x1={seg.x1}
                y1={seg.y1}
                x2={seg.x2}
                y2={seg.y2}
                stroke="#0D9488"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeDasharray={seg.isGap ? "4 4" : undefined}
              />
            ))}

            {/* X-Axis Date Labels */}
            {calendarDates.map((date, idx) => {
              if (!tickIndices.has(idx)) return null;
              const x = getSlotCenterX(idx);
              const formatted = formatDisplayDate(date, language, { style: "short" });
              const hasLog = logByDate.has(date);
              return (
                <text
                  key={`tick-${date}`}
                  x={x}
                  y={SVG_HEIGHT - 16}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontWeight={hasLog ? 600 : 400}
                  fill={hasLog ? "#334155" : "#94A3B8"}
                >
                  {formatted}
                </text>
              );
            })}

            {/* Interactive Data Points */}
            {lineSegments.points.map((pt) => {
              const color = getPointSemanticColor(pt.log);
              const isActive = activeDate === pt.date;
              const hasRedFlag =
                pt.log.checkin.red_flag_fever ||
                pt.log.checkin.red_flag_severe_night_pain ||
                pt.log.checkin.nprs >= 7;
              const dateLabel = formatDisplayDate(pt.date, language);
              const statusEntry = STATUS_LABELS[pt.log.inference.status];

              return (
                <g
                  key={`pt-${pt.date}`}
                  tabIndex={0}
                  role="button"
                  aria-label={`${dateLabel}: ${
                    language === "th" ? "ความปวด" : "Pain"
                  } ${pt.log.checkin.nprs}/10, ${
                    language === "th" ? statusEntry.label_th : statusEntry.label_en
                  }`}
                  className="cursor-pointer outline-none"
                  data-testid={`nprs-point-${pt.date}`}
                  onMouseEnter={() => setHoveredDate(pt.date)}
                  onMouseLeave={() => setHoveredDate(null)}
                  onFocus={() => setFocusedDate(pt.date)}
                  onBlur={() => setFocusedDate(null)}
                  onClick={() => {
                    setFocusedDate(pt.date);
                    onSelectDate?.(pt.date);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setFocusedDate(pt.date);
                      onSelectDate?.(pt.date);
                    }
                  }}
                >
                  {/* Generous invisible hit area */}
                  <circle cx={pt.x} cy={pt.y} r={16} fill="transparent" />

                  {isActive && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={10}
                      fill={color}
                      opacity={0.18}
                    />
                  )}

                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isActive ? 6.5 : 5}
                    fill="#FFFFFF"
                    stroke={color}
                    strokeWidth={3}
                  />

                  {hasRedFlag && (
                    <circle
                      cx={pt.x + 6}
                      cy={pt.y - 6}
                      r={3.5}
                      fill="#DC2626"
                      stroke="#FFFFFF"
                      strokeWidth={1.2}
                    />
                  )}

                  {/* Score label directly above point when 7d or hovered/focused */}
                  {(rangeDays <= 7 || isActive) && (
                    <text
                      x={pt.x}
                      y={pt.y - 11}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={700}
                      fill={color}
                    >
                      {pt.log.checkin.nprs}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Persistent Hover / Focus Callout Bar */}
          {activeLog && (
            <div
              className="mt-3 flex flex-col gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
              data-testid="nprs-chart-callout"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-semibold text-slate-900">
                  {formatDisplayDate(activeLog.checkin.date, language, { style: "long" })}
                </span>
                {(() => {
                  const painMeta = getPainLevelMeta(activeLog.checkin.nprs);
                  const statusMeta = STATUS_LABELS[activeLog.inference.status];
                  return (
                    <>
                      <span
                        className="inline-flex items-center rounded-md border px-2 py-0.5 font-bold"
                        style={{
                          backgroundColor: painMeta.bg,
                          color: painMeta.text,
                          borderColor: painMeta.border,
                        }}
                      >
                        {language === "th"
                          ? `ความปวด ${activeLog.checkin.nprs}/10`
                          : `Pain ${activeLog.checkin.nprs}/10`}
                      </span>
                      <span
                        className="inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold"
                        style={{
                          backgroundColor: statusMeta.bg,
                          color: statusMeta.text,
                          borderColor: statusMeta.border,
                        }}
                      >
                        {formatClinicalStatus(activeLog.inference.status, language)}
                      </span>
                    </>
                  );
                })()}
                {activeLog.checkin.acute_swelling_warmth && (
                  <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
                    {language === "th" ? "เข่าบวมอุ่นเฉียบพลัน" : "Acute Swelling/Warmth"}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-slate-600">
                <span>
                  <strong className="font-medium text-slate-800">
                    {language === "th" ? "จุดปวด:" : "Zones:"}
                  </strong>{" "}
                  {activeLog.checkin.pain_zones.length > 0
                    ? activeLog.checkin.pain_zones
                        .map((z) => {
                          const entry = ZONE_LABELS[z as KneeZoneKey];
                          return entry
                            ? language === "th"
                              ? entry.short_th
                              : entry.short_en
                            : z;
                        })
                        .join(", ")
                    : language === "th"
                      ? "ไม่ปวด"
                      : "None"}
                </span>
                <span>
                  <strong className="font-medium text-slate-800">
                    {language === "th" ? "อาการ:" : "Symptoms:"}
                  </strong>{" "}
                  {activeLog.checkin.symptom_qualities.length > 0
                    ? activeLog.checkin.symptom_qualities
                        .map((q) => {
                          const entry = SYMPTOM_QUALITY_LABELS[q as SymptomQualityKey];
                          return entry
                            ? language === "th"
                              ? entry.label_th
                              : entry.label_en
                            : q;
                        })
                        .join(", ")
                    : "—"}
                </span>
                {activeLog.inference.status === "CLEARED" ? (
                  <span className="font-medium text-teal-700">
                    {language === "th" ? "ฝึกแล้ว" : "Completed"}{" "}
                    {
                      activeLog.checkin.completed_exercise_ids.filter((id) =>
                        activeLog.inference.recommended_exercises.some((ex) => ex.id === id)
                      ).length
                    }
                    /{activeLog.inference.recommended_exercises.length}
                  </span>
                ) : (
                  <span className="font-medium text-slate-500">
                    {language === "th" ? "พักการฝึกชั่วคราว" : "Training paused"}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
