import * as React from "react";
import {
  Activity,
  AlertOctagon,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  GitBranch,
  TrendingUp,
} from "lucide-react";
import { getConditionPlugin } from "@knee-oa/body-chart";
import {
  computeAdherenceSummary,
  getLocalDateString,
  getRelativeLocalDateString,
  parseLocalDateString,
  useDataRepository,
  type DailyLogRecord,
  type PatientOverview,
} from "@knee-oa/shared-storage";
import {
  STATUS_LABELS,
  formatDisplayDate,
  getPainLevelMeta,
  t,
} from "@knee-oa/ui-tokens";
import type { PTModuleProps } from "../../types";
import {
  formatClinicalStatus,
  formatPatientChartCode,
} from "../../utils/clinicalFormatters";
import { NprsTrajectoryChart } from "./NprsTrajectoryChart";
import { SymptomDistributionCards } from "./SymptomDistributionCards";
import { DailyLogTable } from "./DailyLogTable";

type RangeDays = 7 | 14 | 30;
const RANGE_OPTIONS: RangeDays[] = [7, 14, 30];

function resolveDateWindow(
  fetchedLogs: DailyLogRecord[],
  rangeDays: RangeDays
): {
  calendarDates: string[];
  logsInRange: DailyLogRecord[];
} {
  const todayStr = getLocalDateString();
  const newestLogDate = fetchedLogs[0]?.checkin.date;

  let anchorDate = new Date();
  if (newestLogDate) {
    const thirtyDaysAgo = getRelativeLocalDateString(-30);
    if (newestLogDate < thirtyDaysAgo || newestLogDate > todayStr) {
      anchorDate = parseLocalDateString(newestLogDate) ?? new Date();
    }
  }

  const endDateStr = getLocalDateString(anchorDate);
  const startDateStr = getRelativeLocalDateString(-(rangeDays - 1), anchorDate);

  const calendarDates: string[] = [];
  for (let offset = -(rangeDays - 1); offset <= 0; offset += 1) {
    calendarDates.push(getRelativeLocalDateString(offset, anchorDate));
  }

  const logsInRange = fetchedLogs
    .filter(
      (log) => log.checkin.date >= startDateStr && log.checkin.date <= endDateStr
    )
    .sort((a, b) => b.checkin.date.localeCompare(a.checkin.date));

  return { calendarDates, logsInRange };
}

function isSafetyOrNeuroIncident(log: DailyLogRecord): boolean {
  const { checkin, inference } = log;
  return (
    inference.status === "LOCK_HEP" ||
    inference.status === "REFER_PT_REASSESS" ||
    checkin.red_flag_fever ||
    checkin.red_flag_severe_night_pain ||
    checkin.nprs >= 7 ||
    checkin.symptom_qualities.includes("numb") ||
    checkin.symptom_qualities.includes("radiating")
  );
}

export function PatientMonitorModule({
  activePatientId,
  onNavigate,
  language,
}: PTModuleProps): React.ReactElement {
  const repo = useDataRepository();
  const [rangeDays, setRangeDays] = React.useState<RangeDays>(7);
  const [overview, setOverview] = React.useState<PatientOverview | null>(null);
  const [allFetchedLogs, setAllFetchedLogs] = React.useState<DailyLogRecord[]>([]);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);
  const [highlightedDate, setHighlightedDate] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    const loadMonitorData = async (): Promise<void> => {
      if (!activePatientId) {
        setOverview(null);
        setAllFetchedLogs([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        const [loadedOverview, loadedLogs] = await Promise.all([
          repo.getPatientOverview(activePatientId),
          repo.listDailyLogs(activePatientId, { limit: rangeDays }),
        ]);
        if (cancelled) return;
        setOverview(loadedOverview);
        setAllFetchedLogs(loadedLogs);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load daily symptom monitor data."
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadMonitorData();

    return () => {
      cancelled = true;
    };
  }, [repo, activePatientId, rangeDays, repo.revision]);

  const { calendarDates, logsInRange } = React.useMemo(
    () => resolveDateWindow(allFetchedLogs, rangeDays),
    [allFetchedLogs, rangeDays]
  );

  const adherenceSummary = React.useMemo(
    () =>
      computeAdherenceSummary(
        allFetchedLogs,
        rangeDays,
        calendarDates[calendarDates.length - 1],
        overview?.patient.created_at
      ),
    [allFetchedLogs, rangeDays, calendarDates, overview?.patient.created_at]
  );

  const summaryStats = React.useMemo(() => {
    if (logsInRange.length === 0) {
      return {
        avgNprs: null as number | null,
        peakNprs: null as number | null,
        incidentCount: 0,
        swellingCount: 0,
      };
    }

    let sum = 0;
    let peak = 0;
    let incidents = 0;
    let swelling = 0;

    for (const log of logsInRange) {
      sum += log.checkin.nprs;
      if (log.checkin.nprs > peak) {
        peak = log.checkin.nprs;
      }
      if (isSafetyOrNeuroIncident(log)) {
        incidents += 1;
      }
      if (log.checkin.acute_swelling_warmth) {
        swelling += 1;
      }
    }

    return {
      avgNprs: Math.round((sum / logsInRange.length) * 10) / 10,
      peakNprs: peak,
      incidentCount: incidents,
      swellingCount: swelling,
    };
  }, [logsInRange]);

  const conditionName = React.useMemo(() => {
    const condId = overview?.patient.condition_id || "knee_oa";
    try {
      const plugin = getConditionPlugin(condId);
      return language === "th" ? plugin.name_th : plugin.name_en;
    } catch {
      return condId;
    }
  }, [overview?.patient.condition_id, language]);

  if (isLoading && !overview) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={t(language, "common.loading")}
        data-testid="pt-monitor-skeleton"
        className="space-y-6"
      >
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-4"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white p-4" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        {error}
      </div>
    );
  }

  if (!activePatientId || !overview) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm font-medium text-slate-800">
          {language === "th"
            ? "ไม่พบข้อมูลผู้ป่วยที่เลือก"
            : "No active patient selected."}
        </p>
        <button
          type="button"
          onClick={() => onNavigate("dashboard")}
          className="mt-4 inline-flex items-center rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          {language === "th" ? "กลับไปที่หน้าหลัก" : "Return to Triage Dashboard"}
        </button>
      </div>
    );
  }

  const { patient, baseline, latestStatus, latestLog } = overview;
  const statusMeta = STATUS_LABELS[latestStatus];
  const peakMeta =
    summaryStats.peakNprs !== null ? getPainLevelMeta(summaryStats.peakNprs) : null;

  return (
    <div className="space-y-6" data-testid="patient-monitor-module">
      {/* Header + Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              {t(language, "pt.monitor.title")}
            </h2>
            <span
              className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
              style={{
                backgroundColor: statusMeta.bg,
                color: statusMeta.text,
                borderColor: statusMeta.border,
              }}
            >
              {formatClinicalStatus(latestStatus, language)}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {language === "th" ? patient.full_name_th : patient.full_name_en} (
            <span className="font-semibold text-slate-700 tabular-nums">
              {formatPatientChartCode(patient.patient_id)}
            </span>
            ) · {conditionName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Range Selector (7d / 14d / 30d) */}
          <div
            role="group"
            aria-label={language === "th" ? "เลือกช่วงเวลา" : "Select date range"}
            className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1 shadow-2xs"
          >
            <CalendarRange className="mx-1.5 h-4 w-4 shrink-0 text-slate-400" />
            {RANGE_OPTIONS.map((days) => {
              const isActive = rangeDays === days;
              const labelKey =
                days === 7
                  ? "pt.monitor.range.7d"
                  : days === 14
                    ? "pt.monitor.range.14d"
                    : "pt.monitor.range.30d";
              return (
                <button
                  key={days}
                  id={`btn-range-${days}d`}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setRangeDays(days)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    isActive
                      ? "bg-teal-600 text-white shadow-2xs"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {t(language, labelKey)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onNavigate("assessment", activePatientId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ClipboardCheck className="h-3.5 w-3.5 text-teal-600" />
            <span>
              {language === "th" ? "ประเมินและวางแผนฝึก" : "Assessment & Plan"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("decision-audit", activePatientId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 cursor-pointer"
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>{t(language, "pt.nav.audit")}</span>
          </button>
        </div>
      </div>

      {/* Notice if logs exist overall but none in the selected short window */}
      {logsInRange.length === 0 && allFetchedLogs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <span>
            {language === "th"
              ? `ไม่พบการเช็กอาการในช่วง ${rangeDays} วันล่าสุด (บันทึกล่าสุดเมื่อ ${formatDisplayDate(
                  allFetchedLogs[0].checkin.date,
                  language
                )})`
              : `No check-ins inside the last ${rangeDays} days (most recent log was ${formatDisplayDate(
                  allFetchedLogs[0].checkin.date,
                  language
                )}).`}
          </span>
          {rangeDays !== 30 && (
            <button
              type="button"
              onClick={() => setRangeDays(30)}
              className="rounded-md bg-amber-600 px-3 py-1 font-semibold text-white hover:bg-amber-700 cursor-pointer"
            >
              {language === "th" ? "ดูช่วง 30 วัน" : "Switch to 30 Days"}
            </button>
          )}
        </div>
      )}

      {/* Clinical Summary Strip (Synced to Selected Range) */}
      <section
        aria-label={
          language === "th"
            ? `สรุปผลทางคลินิก ${rangeDays} วัน`
            : `${rangeDays}-Day Clinical Summary`
        }
        className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
        data-testid="weekly-clinical-summary-strip"
      >
        {/* 1. Avg Pain */}
        <div
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          data-testid="kpi-avg-nprs"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {language === "th"
                ? `ความปวดเฉลี่ย (${rangeDays} วัน)`
                : `Avg Pain Score (${rangeDays}d)`}
            </span>
            <Activity className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold tabular-nums text-slate-900">
              {summaryStats.avgNprs !== null ? summaryStats.avgNprs.toFixed(1) : "—"}
            </span>
            <span className="text-xs text-slate-400">/ 10</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {language === "th"
              ? `เฉลี่ยจาก ${logsInRange.length} วันที่มีบันทึก`
              : `Across ${logsInRange.length} logged day(s)`}
          </p>
        </div>

        {/* 2. Peak Pain */}
        <div
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          data-testid="kpi-peak-nprs"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {language === "th"
                ? `ความปวดสูงสุด (${rangeDays} วัน)`
                : `Peak Pain Score (${rangeDays}d)`}
            </span>
            <TrendingUp
              className={`h-4 w-4 ${
                summaryStats.peakNprs !== null && summaryStats.peakNprs >= 7
                  ? "text-red-600"
                  : "text-amber-600"
              }`}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className={`text-2xl font-bold tabular-nums ${
                summaryStats.peakNprs !== null && summaryStats.peakNprs >= 7
                  ? "text-red-600"
                  : "text-slate-900"
              }`}
            >
              {summaryStats.peakNprs !== null ? summaryStats.peakNprs : "—"}
            </span>
            <span className="text-xs text-slate-400">/ 10</span>
            {peakMeta && summaryStats.peakNprs !== null && summaryStats.peakNprs >= 7 && (
              <span className="rounded bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                {language === "th" ? "ปวดสูง (งดฝึกชั่วคราว)" : "High Pain (Hold)"}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {latestLog
              ? language === "th"
                ? `ล่าสุด ${latestLog.checkin.nprs}/10 (${formatDisplayDate(
                    latestLog.checkin.date,
                    language
                  )})`
                : `Latest ${latestLog.checkin.nprs}/10 (${formatDisplayDate(
                    latestLog.checkin.date,
                    language
                  )})`
              : language === "th"
                ? "ยังไม่มีบันทึกอาการ"
                : "No check-ins yet"}
          </p>
        </div>

        {/* 3. Dynamic Range Adherence % */}
        <div
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          data-testid="kpi-adherence-7d"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {language === "th"
                ? `ความสม่ำเสมอ ${rangeDays} วัน`
                : `${rangeDays}-Day Adherence`}
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-bold tabular-nums text-slate-900">
              {adherenceSummary.pct}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${
                adherenceSummary.pct >= 75
                  ? "bg-emerald-600"
                  : adherenceSummary.pct >= 40
                    ? "bg-amber-500"
                    : "bg-slate-400"
              }`}
              style={{ width: `${adherenceSummary.pct}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {language === "th"
              ? `ฝึก ${adherenceSummary.loggedClearedDays}/${adherenceSummary.expectedDays} วันที่ควรฝึก`
              : `${adherenceSummary.loggedClearedDays}/${adherenceSummary.expectedDays} active days`}
          </p>
        </div>

        {/* 4. Warning Sign / Neuro Incident Count */}
        <div
          className={`rounded-xl border p-4 shadow-xs ${
            summaryStats.incidentCount > 0
              ? "border-red-200 bg-red-50/40"
              : "border-slate-200 bg-white"
          }`}
          data-testid="kpi-incident-count"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600">
              {language === "th"
                ? "วันพบสัญญาณเตือน / อาการทางประสาท"
                : "Warning Sign / Neuro Incidents"}
            </span>
            <AlertOctagon
              className={`h-4 w-4 ${
                summaryStats.incidentCount > 0 ? "text-red-600" : "text-slate-400"
              }`}
            />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold tabular-nums ${
                summaryStats.incidentCount > 0 ? "text-red-700" : "text-slate-900"
              }`}
            >
              {summaryStats.incidentCount}
            </span>
            <span className="text-xs text-slate-500">
              {language === "th"
                ? "วัน"
                : summaryStats.incidentCount === 1
                  ? "incident"
                  : "incidents"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {summaryStats.swellingCount > 0
              ? language === "th"
                ? `รวมอาการบวมอุ่นเฉียบพลัน ${summaryStats.swellingCount} วัน`
                : `${summaryStats.swellingCount} day(s) with acute swelling/warmth`
              : language === "th"
                ? "ไม่พบอาการบวมอุ่นเฉียบพลัน"
                : "No acute swelling flares in window"}
          </p>
        </div>
      </section>

      {/* Custom Responsive SVG NPRS Trajectory Chart */}
      <NprsTrajectoryChart
        calendarDates={calendarDates}
        logsInRange={logsInRange}
        rangeDays={rangeDays}
        language={language}
        onSelectDate={(date) => setHighlightedDate(date)}
      />

      {/* Body-Zone & Symptom-Quality Frequency Summary */}
      <SymptomDistributionCards
        logsInRange={logsInRange}
        baseline={baseline}
        language={language}
      />

      {/* Full Daily Log Table */}
      <DailyLogTable
        logs={logsInRange}
        language={language}
        highlightedDate={highlightedDate}
      />
    </div>
  );
}

export default PatientMonitorModule;
