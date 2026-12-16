import * as React from "react";
import type { DailyLogRecord } from "@knee-oa/shared-storage";
import {
  formatDisplayDate,
  getPainLevelMeta,
  t,
  type Language,
} from "@knee-oa/ui-tokens";

export interface SevenDayPainChartProps {
  dates: string[];
  todayDate: string;
  logsByDate: Map<string, DailyLogRecord>;
  language: Language;
}

function getBarColors(nprs: number): {
  barBg: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
} {
  const meta = getPainLevelMeta(nprs);
  if (meta.level === "severe") {
    return {
      barBg: "#B91C1C",
      badgeBg: "#FEF2F2",
      badgeBorder: "#B91C1C",
      badgeText: "#7F1D1D",
    };
  }
  if (meta.level === "moderate") {
    return {
      barBg: "#B45309",
      badgeBg: "#FFFBEB",
      badgeBorder: "#B45309",
      badgeText: "#78350F",
    };
  }
  return {
    barBg: "#047857",
    badgeBg: "#ECFDF5",
    badgeBorder: "#047857",
    badgeText: "#065F46",
  };
}

export function SevenDayPainChart({
  dates,
  todayDate,
  logsByDate,
  language,
}: SevenDayPainChartProps): React.ReactElement {
  return (
    <section
      data-testid="history-7d-pain-chart"
      aria-labelledby="history-7d-chart-heading"
      className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 sm:p-6 shadow-xs space-y-5"
    >
      <div className="space-y-3">
        <h2
          id="history-7d-chart-heading"
          className="font-bold text-[#111827] text-[1.2em] leading-[1.35]"
        >
          {t(language, "client.history.trend7dTitle")}
        </h2>

        {/* Color-coded legend with >= 7:1 contrast */}
        <div className="flex flex-wrap items-center gap-3 text-[1em] font-semibold">
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#047857] bg-[#ECFDF5] px-3 py-1 text-[#065F46]">
            <span
              className="h-3.5 w-3.5 rounded-full bg-[#047857]"
              aria-hidden="true"
            />
            <span>{language === "th" ? "0–3 ปวดน้อย" : "0–3 Mild"}</span>
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#B45309] bg-[#FFFBEB] px-3 py-1 text-[#78350F]">
            <span
              className="h-3.5 w-3.5 rounded-full bg-[#B45309]"
              aria-hidden="true"
            />
            <span>{language === "th" ? "4–6 ปวดปานกลาง" : "4–6 Moderate"}</span>
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#B91C1C] bg-[#FEF2F2] px-3 py-1 text-[#7F1D1D]">
            <span
              className="h-3.5 w-3.5 rounded-full bg-[#B91C1C]"
              aria-hidden="true"
            />
            <span>{language === "th" ? "7–10 ปวดมาก" : "7–10 Severe"}</span>
          </span>
        </div>
      </div>

      {/* Scale reference */}
      <div
        aria-hidden="true"
        className="flex items-center justify-between border-b-2 border-[#E5E7EB] pb-2 font-bold text-[#374151] text-[1em]"
      >
        <span>0 ({language === "th" ? "ไม่ปวด" : "No pain"})</span>
        <span>5</span>
        <span>10 ({language === "th" ? "ปวดมากสุด" : "Worst"})</span>
      </div>

      <div
        role="list"
        aria-label={
          language === "th"
            ? "รายการระดับความปวด 7 วันย้อนหลัง"
            : "7-day pain score list"
        }
        className="space-y-4"
      >
        {dates.map((date) => {
          const log = logsByDate.get(date) ?? null;
          const shortDate = formatDisplayDate(date, language, { style: "short" });
          const cleanAriaDate =
            language === "en" ? shortDate.replace(/,/g, "") : shortDate;
          const isToday = date === todayDate;

          if (!log) {
            return (
              <div
                key={date}
                role="listitem"
                data-testid={`pain-bar-${date}`}
                data-nprs="none"
                aria-label={`${cleanAriaDate}: ${
                  language === "th" ? "ยังไม่มีบันทึก" : "No log"
                }`}
                className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#FAFBF9] p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#111827] text-[1em]">
                      {shortDate}
                    </span>
                    {isToday && (
                      <span className="rounded-full border border-[#0F766E] bg-[#F0FDFA] px-2.5 py-0.5 font-bold text-[#115E59] text-[1em]">
                        {t(language, "common.today")}
                      </span>
                    )}
                  </div>
                  <span className="font-semibold text-[#374151] text-[1em]">
                    {language === "th" ? "ยังไม่มีบันทึก" : "No log"}
                  </span>
                </div>
                <div className="h-5 w-full rounded-full bg-[#E5E7EB]" />
              </div>
            );
          }

          const nprs = log.checkin.nprs;
          const colors = getBarColors(nprs);
          const barWidthPct = nprs === 0 ? 6 : Math.min(100, (nprs / 10) * 100);

          return (
            <div
              key={date}
              role="listitem"
              data-testid={`pain-bar-${date}`}
              data-nprs={nprs}
              aria-label={`${cleanAriaDate}: ${
                language === "th"
                  ? `ระดับความปวด ${nprs} จาก 10`
                  : `Pain ${nprs} of 10`
              }`}
              className="space-y-2 rounded-xl border-2 border-[#E5E7EB] bg-[#FAFBF9] p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#111827] text-[1em]">
                    {shortDate}
                  </span>
                  {isToday && (
                    <span className="rounded-full border-2 border-[#0F766E] bg-[#F0FDFA] px-2.5 py-0.5 font-bold text-[#115E59] text-[1em]">
                      {t(language, "common.today")}
                    </span>
                  )}
                </div>

                <span
                  className="inline-flex items-center rounded-full border-2 px-3.5 py-0.5 font-bold text-[1em]"
                  style={{
                    backgroundColor: colors.badgeBg,
                    borderColor: colors.badgeBorder,
                    color: colors.badgeText,
                  }}
                >
                  {language === "th" ? `${nprs} / 10` : `${nprs} / 10`}
                </span>
              </div>

              <div className="h-6 w-full overflow-hidden rounded-full border border-[#D1D5DB] bg-white">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${barWidthPct}%`,
                    backgroundColor: colors.barBg,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
