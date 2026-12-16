import * as React from "react";
import {
  CalendarDays,
  ClipboardPlus,
  Minus,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  computeAdherenceSummary,
  getLocalDateString,
  getRelativeLocalDateString,
  parseLocalDateString,
  useDataRepository,
  type DailyLogRecord,
  type PatientOverview,
} from "@knee-oa/shared-storage";
import { getClientBodyFontSizePx, t } from "@knee-oa/ui-tokens";
import type { ClientModuleProps } from "../../types";
import { DailyLogCard } from "./DailyLogCard";
import { SevenDayPainChart } from "./SevenDayPainChart";

function buildSevenDayCalendarDates(
  logs: DailyLogRecord[],
  todayDate: string
): string[] {
  let anchorDate = parseLocalDateString(todayDate) ?? new Date();
  const newestDate = logs[0]?.checkin.date;
  const sixDaysAgo = getRelativeLocalDateString(-6, anchorDate);

  if (newestDate && (newestDate < sixDaysAgo || newestDate > todayDate)) {
    anchorDate = parseLocalDateString(newestDate) ?? anchorDate;
  }

  const dates: string[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    dates.push(getRelativeLocalDateString(offset, anchorDate));
  }
  return dates;
}

export function DailyHistoryModule({
  activePatientId,
  language,
  fontScale,
  onNavigate,
}: ClientModuleProps): React.ReactElement {
  const { listDailyLogs, getPatientOverview, revision } = useDataRepository();

  const todayDate = getLocalDateString();
  const yesterdayDate = getRelativeLocalDateString(-1);
  const bodyFontSizePx = getClientBodyFontSizePx(fontScale);

  const [logs, setLogs] = React.useState<DailyLogRecord[]>([]);
  const [overview, setOverview] = React.useState<PatientOverview | null>(null);
  const [isInitialLoading, setIsInitialLoading] = React.useState<boolean>(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const hasLoadedOnceRef = React.useRef<boolean>(false);
  const lastPatientIdRef = React.useRef<string>(activePatientId);

  React.useEffect(() => {
    if (lastPatientIdRef.current !== activePatientId) {
      hasLoadedOnceRef.current = false;
      lastPatientIdRef.current = activePatientId;
    }

    let cancelled = false;

    const loadHistory = async (): Promise<void> => {
      if (!activePatientId) {
        setLogs([]);
        setOverview(null);
        setIsInitialLoading(false);
        return;
      }

      if (!hasLoadedOnceRef.current) {
        setIsInitialLoading(true);
      }
      setLoadError(null);

      try {
        const [loadedLogs, loadedOverview] = await Promise.all([
          listDailyLogs(activePatientId, { limit: 14 }),
          getPatientOverview(activePatientId, todayDate),
        ]);
        if (cancelled) return;
        const sortedNewestFirst = [...loadedLogs].sort((a, b) =>
          b.checkin.date.localeCompare(a.checkin.date)
        );
        setLogs(sortedNewestFirst);
        setOverview(loadedOverview);
        hasLoadedOnceRef.current = true;
      } catch (err) {
        if (cancelled) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : language === "th"
              ? "ไม่สามารถโหลดประวัติอาการรายวันได้"
              : "Unable to load daily symptom history."
        );
      } finally {
        if (!cancelled) {
          setIsInitialLoading(false);
        }
      }
    };

    void loadHistory();

    return () => {
      cancelled = true;
    };
  }, [activePatientId, todayDate, revision, listDailyLogs, getPatientOverview, language]);

  const logsByDate = React.useMemo(() => {
    const map = new Map<string, DailyLogRecord>();
    for (const log of logs) {
      map.set(log.checkin.date, log);
    }
    return map;
  }, [logs]);

  const sevenDayDates = React.useMemo(
    () => buildSevenDayCalendarDates(logs, todayDate),
    [logs, todayDate]
  );

  const adherenceSummary = React.useMemo(
    () =>
      computeAdherenceSummary(
        logs,
        7,
        todayDate,
        overview?.patient.created_at
      ),
    [logs, todayDate, overview?.patient.created_at]
  );

  const adherencePct =
    overview && logs.length > 0 ? adherenceSummary.pct : overview?.adherence7dPct ?? 0;

  return (
    <div
      data-testid="daily-history-module"
      style={{ fontSize: `${bodyFontSizePx}px`, lineHeight: 1.6 }}
      className="w-full max-w-full overflow-x-hidden space-y-5 text-[#111827]"
    >
      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <CalendarDays
            className="h-7 w-7 shrink-0 text-[#0F766E]"
            aria-hidden="true"
          />
          <h1 className="font-bold text-[#111827] text-[1.45em] leading-[1.3]">
            {t(language, "client.history.title")}
          </h1>
        </div>
        <p className="text-[#374151] text-[1em] leading-[1.6]">
          {t(language, "client.history.subtitle")}
        </p>
      </header>

      {overview && logs.length > 0 && (
        <section
          data-testid="history-summary-strip"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <div className="rounded-2xl border-2 border-[#0F766E] bg-[#F0FDFA] p-4 space-y-1">
            <div className="font-semibold text-[#115E59] text-[1em]">
              {language === "th"
                ? "ความสม่ำเสมอการฝึก (7 วัน)"
                : "7-Day Exercise Consistency"}
            </div>
            <div className="flex items-center gap-2 font-bold text-[#111827] text-[1.35em]">
              {adherencePct >= 70 ? (
                <TrendingUp
                  data-testid="adherence-trend-up"
                  className="h-6 w-6 shrink-0 text-[#047857]"
                  aria-hidden="true"
                />
              ) : adherencePct >= 40 || adherenceSummary.expectedDays === 0 ? (
                <Minus
                  data-testid="adherence-trend-flat"
                  className="h-6 w-6 shrink-0 text-[#0F766E]"
                  aria-hidden="true"
                />
              ) : (
                <TrendingDown
                  data-testid="adherence-trend-down"
                  className="h-6 w-6 shrink-0 text-[#B45309]"
                  aria-hidden="true"
                />
              )}
              <span>{adherencePct}%</span>
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-4 space-y-1">
            <div className="font-semibold text-[#374151] text-[1em]">
              {language === "th" ? "จำนวนวันที่บันทึก" : "Logged Days Shown"}
            </div>
            <div className="font-bold text-[#111827] text-[1.35em]">
              {language === "th"
                ? `${logs.length} วัน`
                : `${logs.length} ${logs.length === 1 ? "day" : "days"}`}
            </div>
          </div>
        </section>
      )}

      {isInitialLoading ? (
        <div
          data-testid="history-loading"
          aria-busy="true"
          className="space-y-4"
        >
          <div className="h-24 animate-pulse rounded-2xl border-2 border-[#E5E7EB] bg-[#F1F5F9]" />
          <div className="h-56 animate-pulse rounded-2xl border-2 border-[#E5E7EB] bg-[#F1F5F9]" />
        </div>
      ) : loadError ? (
        <div
          role="alert"
          className="rounded-2xl border-2 border-[#B91C1C] bg-[#FEF2F2] p-5 space-y-4"
        >
          <p className="font-bold text-[#7F1D1D] text-[1.05em]">{loadError}</p>
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="flex min-h-[56px] w-full items-center justify-center rounded-xl border-2 border-[#111827] bg-white px-5 font-bold text-[#111827] text-[1em] hover:bg-[#F3F4F6] cursor-pointer"
          >
            {t(language, "common.home")}
          </button>
        </div>
      ) : logs.length === 0 ? (
        <section
          data-testid="history-empty-card"
          className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-6 space-y-5 text-center"
        >
          <p className="font-bold text-[#111827] text-[1.2em]">
            {t(language, "client.history.noLogs")}
          </p>
          <button
            id="btn-history-start-checkin"
            type="button"
            onClick={() => onNavigate("daily-checkin")}
            className="flex min-h-[64px] w-full items-center justify-center gap-3 rounded-2xl bg-[#0F766E] px-6 py-4 font-bold text-white text-[1.1em] hover:bg-[#115E59] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#111827] cursor-pointer"
          >
            <ClipboardPlus className="h-6 w-6 shrink-0" aria-hidden="true" />
            <span>
              {language === "th"
                ? "เริ่มบันทึกอาการวันนี้"
                : t(language, "client.home.cta.startCheckin")}
            </span>
          </button>
        </section>
      ) : (
        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6">
          <div className="min-w-0 lg:col-span-5">
            <SevenDayPainChart
              dates={sevenDayDates}
              todayDate={todayDate}
              logsByDate={logsByDate}
              language={language}
            />
          </div>

          <section
            aria-labelledby="history-cards-heading"
            className="min-w-0 space-y-4 lg:col-span-7"
          >
            <h2
              id="history-cards-heading"
              className="font-bold text-[#111827] text-[1.2em]"
            >
              {language === "th"
                ? "รายการบันทึกรายวัน (ล่าสุดก่อน)"
                : "Daily Records (Newest First)"}
            </h2>

            <div className="space-y-4">
              {logs.map((log) => (
                <DailyLogCard
                  key={log.checkin.log_id || log.checkin.date}
                  log={log}
                  todayDate={todayDate}
                  yesterdayDate={yesterdayDate}
                  language={language}
                  onViewTodayHep={
                    log.checkin.date === todayDate
                      ? () => onNavigate("hep-plan")
                      : undefined
                  }
                />
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
