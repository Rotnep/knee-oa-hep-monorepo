import * as React from "react";
import {
  Activity,
  AlertOctagon,
  ArrowLeft,
  Calendar,
  CalendarRange,
  CheckCircle2,
  ClipboardCheck,
  FlaskConical,
  MapPin,
  Printer,
  Share2,
  TrendingUp,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { getConditionPlugin } from "@knee-oa/body-chart";
import {
  evaluateKneeOAHEP,
  type AffectedSide,
  type ClientDailyCheckIn,
  type ClinicalFindingType,
  type ExerciseTier,
  type FindingSeverity,
  type PTBaselineAssessment,
  type PTExerciseDosageOverride,
} from "@knee-oa/core-engine";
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
  formatDisplayDate,
  getPainLevelMeta,
  STATUS_LABELS,
  t,
  ZONE_LABELS,
  type KneeZoneKey,
  type Language,
} from "@knee-oa/ui-tokens";
import { SharePlanModal } from "../../components/SharePlanModal";
import type { PTModuleProps } from "../../types";
import {
  formatNullableMmtGrade,
  formatPatientChartCode,
} from "../../utils/clinicalFormatters";
import { AssessmentHistoryPanel } from "../assessment/AssessmentHistoryPanel";
import { AppliedDefaultsPanel } from "../decision-audit/AppliedDefaultsPanel";
import {
  CheckInSimulatorPanel,
  type SimulatorState,
} from "../decision-audit/CheckInSimulatorPanel";
import { DecisionPathTrace } from "../decision-audit/DecisionPathTrace";
import { SafetyGatePanel } from "../decision-audit/SafetyGatePanel";
import { DailyLogTable } from "../patient-monitor/DailyLogTable";
import { NprsTrajectoryChart } from "../patient-monitor/NprsTrajectoryChart";
import { SymptomDistributionCards } from "../patient-monitor/SymptomDistributionCards";

type RangeDays = 7 | 14 | 30;
const RANGE_OPTIONS: RangeDays[] = [7, 14, 30];

const FINDING_TYPE_DISPLAY: Record<
  ClinicalFindingType,
  { th: string; en: string; bg: string; text: string; border: string }
> = {
  pain: {
    th: "ปวด",
    en: "Pain",
    bg: "#FEE2E2",
    text: "#B91C1C",
    border: "#FCA5A5",
  },
  tenderness: {
    th: "กดเจ็บ",
    en: "Tenderness",
    bg: "#FFEDD5",
    text: "#C2410C",
    border: "#FDBA74",
  },
  swelling: {
    th: "บวม / มีน้ำในข้อ",
    en: "Swelling / Effusion",
    bg: "#DBEAFE",
    text: "#1D4ED8",
    border: "#93C5FD",
  },
  tightness: {
    th: "กล้ามเนื้อตึงตัว",
    en: "Muscle Tightness",
    bg: "#FEF3C7",
    text: "#B45309",
    border: "#FCD34D",
  },
  numbness: {
    th: "ชา / เส้นประสาท",
    en: "Numbness",
    bg: "#F3E8FF",
    text: "#7E22CE",
    border: "#D8B4FE",
  },
};

const SEVERITY_DISPLAY: Record<FindingSeverity, { th: string; en: string }> = {
  mild: { th: "เล็กน้อย", en: "Mild" },
  moderate: { th: "ปานกลาง", en: "Moderate" },
  severe: { th: "รุนแรง", en: "Severe" },
};

const SIDE_DISPLAY: Record<AffectedSide, { th: string; en: string }> = {
  left: { th: "เข่าซ้าย", en: "Left Knee" },
  right: { th: "เข่าขวา", en: "Right Knee" },
  bilateral: { th: "ทั้งสองข้าง", en: "Bilateral" },
};

function getConditionLabel(conditionId: string, language: Language): string {
  try {
    const plugin = getConditionPlugin(conditionId);
    return language === "th" ? plugin.name_th : plugin.name_en;
  } catch {
    return conditionId || "Knee OA";
  }
}

function buildInitialSimState(
  overview: PatientOverview | null,
  selectedLog: DailyLogRecord | null
): SimulatorState {
  const baseline = overview?.baseline;
  const maxTier: ExerciseTier =
    baseline?.max_allowed_tier &&
    [1, 2, 3, 4].includes(Number(baseline.max_allowed_tier))
      ? (Number(baseline.max_allowed_tier) as ExerciseTier)
      : 2;

  const checkin = selectedLog?.checkin;

  return {
    nprs: checkin?.nprs ?? 2,
    pain_zones: checkin?.pain_zones ? [...checkin.pain_zones] : ["medial"],
    symptom_qualities: checkin?.symptom_qualities
      ? [...checkin.symptom_qualities]
      : ["dull"],
    red_flag_fever: Boolean(checkin?.red_flag_fever),
    red_flag_severe_night_pain: Boolean(checkin?.red_flag_severe_night_pain),
    acute_swelling_warmth: Boolean(checkin?.acute_swelling_warmth),
    max_allowed_tier: maxTier,
    omit_pt_exam_use_defaults: false,
    pt_primary_priority: baseline?.pt_primary_priority ?? null,
    movement_restriction: baseline?.pt_absolute?.movement_restriction ?? "none",
    simulate_vital_danger: false,
  };
}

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

export function PatientSummaryModule({
  activePatientId,
  onNavigate,
  language,
}: PTModuleProps): React.ReactElement {
  const { getPatientOverview, listDailyLogs, savePTBaseline, revision } =
    useDataRepository();

  const [overview, setOverview] = React.useState<PatientOverview | null>(null);
  const [logs, setLogs] = React.useState<DailyLogRecord[]>([]);
  const [selectedDate, setSelectedDate] = React.useState<string>("");
  const [rangeDays, setRangeDays] = React.useState<RangeDays>(7);
  const [highlightedDate, setHighlightedDate] = React.useState<string | null>(
    null
  );
  const [simulatorOpen, setSimulatorOpen] = React.useState<boolean>(false);
  const [shareOpen, setShareOpen] = React.useState<boolean>(false);
  const [dosageToastMsg, setDosageToastMsg] = React.useState<string | null>(
    null
  );
  const [simState, setSimState] = React.useState<SimulatorState>(() =>
    buildInitialSimState(null, null)
  );
  const [loading, setLoading] = React.useState<boolean>(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const loadedPatientRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function loadData(): Promise<void> {
      const isPatientSwitch = loadedPatientRef.current !== activePatientId;
      if (isPatientSwitch) {
        setLoading(true);
        setDosageToastMsg(null);
        setHighlightedDate(null);
        setSimulatorOpen(false);
      }
      setLoadError(null);
      loadedPatientRef.current = activePatientId;

      try {
        if (!activePatientId) {
          if (!cancelled) {
            setOverview(null);
            setLogs([]);
            setLoading(false);
          }
          return;
        }

        const [ov, patientLogs] = await Promise.all([
          getPatientOverview(activePatientId),
          listDailyLogs(activePatientId),
        ]);

        if (cancelled) return;
        setOverview(ov);
        const sortedLogs = [...patientLogs].sort((a, b) =>
          b.checkin.date.localeCompare(a.checkin.date)
        );
        setLogs(sortedLogs);

        const defaultDate =
          ov?.latestLog?.checkin.date ?? sortedLogs[0]?.checkin.date ?? "";
        setSelectedDate(defaultDate);
        const defaultLog =
          sortedLogs.find((l) => l.checkin.date === defaultDate) ??
          ov?.latestLog ??
          null;
        setSimState(buildInitialSimState(ov, defaultLog));
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : language === "th"
                ? "ไม่สามารถโหลดข้อมูลสรุปผู้ป่วยได้"
                : "Failed to load patient clinical summary."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [activePatientId, getPatientOverview, listDailyLogs, revision, language]);

  const selectedLog = React.useMemo(() => {
    if (!selectedDate) return overview?.latestLog ?? logs[0] ?? null;
    return (
      logs.find((l) => l.checkin.date === selectedDate) ??
      overview?.latestLog ??
      null
    );
  }, [logs, selectedDate, overview]);

  const { calendarDates, logsInRange } = React.useMemo(
    () => resolveDateWindow(logs, rangeDays),
    [logs, rangeDays]
  );

  const adherenceSummary = React.useMemo(
    () =>
      computeAdherenceSummary(
        logs,
        rangeDays,
        calendarDates[calendarDates.length - 1],
        overview?.patient.created_at
      ),
    [logs, rangeDays, calendarDates, overview?.patient.created_at]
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

  const handleDateChange = (date: string): void => {
    setSelectedDate(date);
    const found = logs.find((l) => l.checkin.date === date) ?? null;
    setSimState(buildInitialSimState(overview, found));
  };

  const handleSaveInlineDosage = async (
    exerciseId: string,
    override: PTExerciseDosageOverride | null
  ): Promise<void> => {
    if (!overview) return;
    const base = overview.baseline ?? {
      patient_id: activePatientId,
      condition_id: overview.patient.condition_id ?? "knee_oa",
    };
    const existingAbs = { ...(base.pt_absolute ?? {}) };
    const existingDosage = { ...(existingAbs.custom_dosage_by_exercise ?? {}) };

    if (override) {
      existingDosage[exerciseId] = override;
    } else {
      delete existingDosage[exerciseId];
    }

    const nextAbs = { ...existingAbs };
    if (Object.keys(existingDosage).length > 0) {
      nextAbs.custom_dosage_by_exercise = existingDosage;
    } else {
      delete nextAbs.custom_dosage_by_exercise;
    }

    await savePTBaseline({
      ...base,
      patient_id: activePatientId,
      condition_id:
        base.condition_id ?? overview.patient.condition_id ?? "knee_oa",
      pt_absolute: Object.keys(nextAbs).length > 0 ? nextAbs : null,
    });

    setDosageToastMsg(
      language === "th"
        ? "อัปเดตขนาดท่าฝึกสำหรับแผนวันนี้เรียบร้อยแล้ว"
        : "Updated exercise dosage for today's prescription."
    );
  };

  const handleSwapExercise = async (
    oldId: string,
    newId: string
  ): Promise<void> => {
    if (!overview) return;
    const base = overview.baseline ?? {
      patient_id: activePatientId,
      condition_id: overview.patient.condition_id ?? "knee_oa",
    };
    const existingAbs = { ...(base.pt_absolute ?? {}) };
    const nextPinned = Array.from(
      new Set([
        ...(existingAbs.pinned_exercise_ids ?? []).filter((id) => id !== oldId),
        newId,
      ])
    );
    const nextExcluded = Array.from(
      new Set([
        ...(existingAbs.excluded_exercise_ids ?? []).filter(
          (id) => id !== newId
        ),
        oldId,
      ])
    );

    await savePTBaseline({
      ...base,
      patient_id: activePatientId,
      condition_id:
        base.condition_id ?? overview.patient.condition_id ?? "knee_oa",
      pt_absolute: {
        ...existingAbs,
        pinned_exercise_ids: nextPinned,
        excluded_exercise_ids: nextExcluded,
      },
    });

    setDosageToastMsg(
      language === "th"
        ? "สลับเป็นท่าทดแทนที่เลือกและอัปเดตแผนวันนี้แล้ว"
        : "Swapped to selected alternative exercise for today's plan."
    );
  };

  const simulatedBaseline: Partial<PTBaselineAssessment> = React.useMemo(() => {
    const base = overview?.baseline;
    const baseAbs = base?.pt_absolute ?? {};
    const nextAbs = {
      ...baseAbs,
      movement_restriction: simState.movement_restriction,
    };

    if (simState.omit_pt_exam_use_defaults) {
      return {
        patient_id: activePatientId || "sim_pat",
        condition_id: base?.condition_id ?? "knee_oa",
        affected_side: base?.affected_side,
        pt_body_chart_findings: base?.pt_body_chart_findings ?? [],
        max_allowed_tier: simState.max_allowed_tier,
        pt_primary_priority: simState.pt_primary_priority,
        pt_vital_signs: simState.simulate_vital_danger
          ? { bp_systolic: 185, bp_diastolic: 112 }
          : null,
        pt_absolute: nextAbs,
      };
    }

    return {
      ...(base ?? { patient_id: activePatientId || "sim_pat" }),
      max_allowed_tier: simState.max_allowed_tier,
      pt_primary_priority:
        simState.pt_primary_priority ?? base?.pt_primary_priority ?? null,
      pt_vital_signs: simState.simulate_vital_danger
        ? { bp_systolic: 185, bp_diastolic: 112 }
        : (base?.pt_vital_signs ?? null),
      pt_absolute: nextAbs,
    };
  }, [overview?.baseline, simState, activePatientId]);

  const simulatedCheckIn: ClientDailyCheckIn = React.useMemo(
    () => ({
      log_id: selectedLog?.checkin.log_id ?? "sim_log",
      patient_id: activePatientId || "sim_pat",
      date: selectedLog?.checkin.date ?? getLocalDateString(),
      pain_zones: simState.pain_zones,
      nprs: simState.nprs,
      symptom_qualities: simState.symptom_qualities,
      red_flag_fever: simState.red_flag_fever,
      red_flag_severe_night_pain: simState.red_flag_severe_night_pain,
      acute_swelling_warmth: simState.acute_swelling_warmth,
      completed_exercise_ids: [],
    }),
    [selectedLog, activePatientId, simState]
  );

  const simulatedResult = React.useMemo(() => {
    if (!simulatorOpen) return null;
    return evaluateKneeOAHEP(simulatedBaseline, simulatedCheckIn);
  }, [simulatorOpen, simulatedBaseline, simulatedCheckIn]);

  if (loading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={t(language, "common.loading")}
        data-testid="pt-summary-skeleton"
        className="mx-auto max-w-6xl space-y-5"
      >
        <div className="h-40 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5" />
        <div className="h-52 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5" />
        <div className="h-64 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        {loadError}
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-[#E2E8F0] bg-white p-8 text-center space-y-3">
        <UserX className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="text-base font-bold text-[#0F172A]">
          {language === "th" ? "ไม่พบข้อมูลผู้ป่วย" : "Patient Not Found"}
        </h2>
        <button
          type="button"
          onClick={() => onNavigate("dashboard")}
          className="rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          {language === "th" ? "กลับหน้ารายชื่อผู้ป่วย" : "Back to Overview"}
        </button>
      </div>
    );
  }

  const storedInference = selectedLog?.inference ?? null;
  const displayedResult =
    simulatorOpen && simulatedResult
      ? simulatedResult
      : (storedInference ??
        evaluateKneeOAHEP(
          overview.baseline ?? { patient_id: activePatientId },
          null
        ));

  const activeCheckIn = simulatorOpen
    ? simulatedCheckIn
    : (selectedLog?.checkin ?? null);

  const displayName =
    language === "th"
      ? overview.patient.full_name_th
      : overview.patient.full_name_en;
  const conditionLabel = getConditionLabel(
    overview.patient.condition_id || "knee_oa",
    language
  );
  const sideLabel = overview.baseline?.affected_side
    ? language === "th"
      ? SIDE_DISPLAY[overview.baseline.affected_side].th
      : SIDE_DISPLAY[overview.baseline.affected_side].en
    : language === "th"
      ? "ยังไม่ระบุข้าง"
      : "Side not set";
  const statusLabel =
    language === "th"
      ? STATUS_LABELS[displayedResult.status].label_th
      : STATUS_LABELS[displayedResult.status].label_en;
  const peakMeta =
    summaryStats.peakNprs !== null
      ? getPainLevelMeta(summaryStats.peakNprs)
      : null;

  const bodyFindings = overview.baseline?.pt_body_chart_findings ?? [];
  const symptomSummary = overview.baseline?.pt_symptom_summary?.trim() ?? "";
  const clinicalNotes = overview.baseline?.clinical_notes?.trim() ?? "";
  const hasClinicalNotesCard =
    bodyFindings.length > 0 ||
    symptomSummary.length > 0 ||
    clinicalNotes.length > 0;
  const assessmentHistory = overview.baseline?.assessment_history ?? [];

  return (
    <div
      className="mx-auto max-w-6xl space-y-6"
      data-testid="patient-summary-module"
    >
      {/* Unified Header + Quick Actions + 4-Card Clinical Snapshot */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-1.5 min-w-0">
            <button
              type="button"
              id="btn-back-to-dashboard"
              data-testid="btn-back-to-dashboard"
              onClick={() => onNavigate("dashboard")}
              className="no-print inline-flex items-center gap-1.5 rounded-md text-xs font-semibold text-[#0F766E] hover:text-[#115E59] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {language === "th" ? "กลับหน้ารายชื่อผู้ป่วย" : "All Patients"}
              </span>
            </button>
            <h1 className="text-lg font-bold text-[#0F172A]">
              {language === "th"
                ? `ข้อมูลสรุปผู้ป่วย: ${displayName}`
                : `Patient Clinical Summary: ${displayName}`}
            </h1>
            <p className="text-xs text-[#475569]">
              {language === "th"
                ? `รหัสเวชระเบียน ${formatPatientChartCode(overview.patient.patient_id)} · อายุ ${overview.patient.age} ปี · ${conditionLabel} · ${sideLabel}`
                : `Chart ${formatPatientChartCode(overview.patient.patient_id)} · Age ${overview.patient.age} · ${conditionLabel} · ${sideLabel}`}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            {logs.length > 0 && (
              <div className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-slate-400" />
                <select
                  id="audit-log-date-select"
                  value={selectedDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
                >
                  {logs.map((rec) => (
                    <option key={rec.checkin.date} value={rec.checkin.date}>
                      {formatDisplayDate(rec.checkin.date, language)} (
                      {language === "th"
                        ? `ปวด ${rec.checkin.nprs}/10`
                        : `Pain ${rec.checkin.nprs}/10`}
                      )
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              id="btn-summary-edit-assessment"
              data-testid="btn-summary-edit-assessment"
              onClick={() => onNavigate("assessment", activePatientId)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E] cursor-pointer"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              <span>
                {language === "th" ? "บันทึก / แก้ไขผลตรวจ" : "Edit Assessment"}
              </span>
            </button>

            <button
              type="button"
              id="btn-audit-print"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5 text-slate-600" />
              <span>{language === "th" ? "พิมพ์ / PDF" : "Print / PDF"}</span>
            </button>

            <button
              type="button"
              id="btn-audit-share"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5 text-[#0F766E]" />
              <span>
                {language === "th" ? "แชร์ลิงก์ / QR" : "Share QR / Link"}
              </span>
            </button>

            <button
              type="button"
              id="btn-toggle-simulator"
              onClick={() => setSimulatorOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                simulatorOpen
                  ? "border-[#0D9488] bg-[#0D9488] text-white"
                  : "border-slate-300 bg-white text-[#0F172A] hover:bg-slate-50"
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>
                {simulatorOpen
                  ? language === "th"
                    ? "ปิดโหมดทดลอง"
                    : "Close Simulator"
                  : language === "th"
                    ? "ทดลองปรับเงื่อนไข"
                    : "Scenario Simulator"}
              </span>
            </button>
          </div>
        </div>

        {/* 4-Card Clinical Snapshot Strip */}
        <div
          data-testid="clinical-report-summary"
          className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-4 text-xs"
        >
          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <span className="text-[#64748B] block">
              {language === "th" ? "สถานะคัดกรองวันนี้" : "Screening Status"}
            </span>
            <span className="mt-0.5 block font-bold text-[#0F172A]">
              {statusLabel}
            </span>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <span className="text-[#64748B] block">
              {language === "th" ? "จำนวนท่าที่จ่ายวันนี้" : "Prescribed Count"}
            </span>
            <span className="mt-0.5 block font-bold text-[#0F172A]">
              {language === "th"
                ? `${displayedResult.recommended_exercises.length} ท่า (เพดานระดับ ${displayedResult.effective_max_tier})`
                : `${displayedResult.recommended_exercises.length} exercises (Active Tier ${displayedResult.effective_max_tier})`}
            </span>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <span className="text-[#64748B] block">
              {language === "th"
                ? "กำลังหน้าขา / ความปวดวันนี้"
                : "Quad MMT / Daily Pain"}
            </span>
            <span className="mt-0.5 block font-bold text-[#0F172A]">
              {formatNullableMmtGrade(
                displayedResult.resolved_baseline.pt_mmt_quad,
                language
              )}{" "}
              ·{" "}
              {activeCheckIn
                ? `${activeCheckIn.nprs}/10`
                : language === "th"
                  ? "ยังไม่ได้บันทึกวันนี้"
                  : "Pending today"}
            </span>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <span className="text-[#64748B] block">
              {language === "th"
                ? "ความสม่ำเสมอ 7 วัน"
                : "7-Day Adherence"}
            </span>
            <span className="mt-0.5 block font-bold text-[#0F172A] tabular-nums">
              {overview.adherence7dPct}%
            </span>
          </div>

          {displayedResult.recommended_exercises.length > 0 && (
            <div className="rounded-lg border border-teal-100 bg-teal-50/50 p-3 sm:col-span-2 lg:col-span-4">
              <span className="text-[#0F766E] font-semibold mr-1.5">
                {language === "th"
                  ? "ท่าออกกำลังกายที่จ่ายวันนี้:"
                  : "Prescribed Exercises:"}
              </span>
              <span className="font-bold text-[#0F172A]">
                {displayedResult.recommended_exercises
                  .map((ex) => (language === "th" ? ex.name_th : ex.name_en))
                  .join(", ")}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Active Simulation Notice & Panel */}
      {simulatorOpen && (
        <div className="no-print space-y-4">
          <div
            data-testid="simulation-active-banner"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-300 bg-indigo-50 px-4 py-3 text-xs font-semibold text-indigo-950"
          >
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-indigo-700" />
              <span>
                {language === "th"
                  ? "กำลังแสดงผลจากการจำลองสถานการณ์ (ข้อมูลจริงของผู้ป่วยยังไม่ถูกเปลี่ยนแปลง)"
                  : "Showing simulated scenario results (stored patient records remain unchanged)."}
              </span>
            </div>
            <span>
              {language === "th"
                ? `ความปวด ${simulatedCheckIn.nprs}/10 · เพดานจำลองระดับ ${simState.max_allowed_tier}`
                : `Pain ${simulatedCheckIn.nprs}/10 · Simulated Max Tier ${simState.max_allowed_tier}`}
            </span>
          </div>
          <CheckInSimulatorPanel
            simState={simState}
            result={displayedResult}
            onUpdate={(patch) =>
              setSimState((prev) => ({ ...prev, ...patch }))
            }
            onReset={() => {
              setSimState(buildInitialSimState(overview, selectedLog));
              setSimulatorOpen(false);
            }}
            language={language}
          />
        </div>
      )}

      {/* PART A: Today's Safety Screening, Clinical Reasoning & Prescribed Exercises */}
      <SafetyGatePanel
        result={displayedResult}
        checkIn={activeCheckIn}
        isSimulated={simulatorOpen}
        language={language}
      />

      <DecisionPathTrace
        result={displayedResult}
        language={language}
        customDosageMap={
          overview.baseline?.pt_absolute?.custom_dosage_by_exercise ?? {}
        }
        canEditDosage={!simulatorOpen}
        onSaveDosage={handleSaveInlineDosage}
        swapBaseline={overview.baseline}
        swapCheckIn={activeCheckIn}
        canSwapExercise={!simulatorOpen}
        onSwapExercise={handleSwapExercise}
      />

      {/* PART B: Recorded Physical Exam, Body Chart Findings & Assessment History */}
      <AppliedDefaultsPanel
        result={displayedResult}
        checkIn={activeCheckIn}
        language={language}
      />

      {hasClinicalNotesCard && (
        <section
          data-testid="summary-body-findings-card"
          className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#0F766E]" />
            <h2 className="text-base font-bold text-[#0F172A]">
              {language === "th"
                ? "ตำแหน่งอาการและบันทึกทางคลินิก"
                : "Knee Findings & Clinical Notes"}
            </h2>
          </div>

          {bodyFindings.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {bodyFindings.map((finding, idx) => {
                const zoneMeta = ZONE_LABELS[finding.zone as KneeZoneKey];
                const zoneLabel = zoneMeta
                  ? language === "th"
                    ? zoneMeta.label_th
                    : zoneMeta.label_en
                  : finding.zone;
                const typeMeta = FINDING_TYPE_DISPLAY[finding.finding_type];
                const typeLabel = typeMeta
                  ? language === "th"
                    ? typeMeta.th
                    : typeMeta.en
                  : finding.finding_type;
                const sideText = finding.side
                  ? language === "th"
                    ? SIDE_DISPLAY[finding.side].th
                    : SIDE_DISPLAY[finding.side].en
                  : sideLabel;
                const sevText = finding.severity
                  ? language === "th"
                    ? SEVERITY_DISPLAY[finding.severity].th
                    : SEVERITY_DISPLAY[finding.severity].en
                  : null;
                return (
                  <div
                    key={`${finding.zone}-${finding.side ?? "base"}-${finding.finding_type}-${idx}`}
                    style={{
                      backgroundColor: typeMeta?.bg ?? "#F1F5F9",
                      color: typeMeta?.text ?? "#0F172A",
                      borderColor: typeMeta?.border ?? "#CBD5E1",
                    }}
                    className="inline-flex flex-wrap items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs"
                  >
                    <span className="font-bold">{typeLabel}</span>
                    <span>·</span>
                    <span className="font-semibold">{zoneLabel}</span>
                    <span className="opacity-80">({sideText})</span>
                    {sevText && (
                      <span className="rounded bg-white/80 px-1.5 py-0.5 text-[11px] font-semibold">
                        {sevText}
                      </span>
                    )}
                    {finding.note && (
                      <span className="italic opacity-90">
                        — {finding.note}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {(symptomSummary || clinicalNotes) && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
              {symptomSummary && (
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 space-y-1">
                  <div className="font-semibold text-[#475569]">
                    {language === "th"
                      ? "สรุปลักษณะอาการโดยรวม"
                      : "Symptom Summary"}
                  </div>
                  <p className="text-[#0F172A] leading-relaxed">
                    {symptomSummary}
                  </p>
                </div>
              )}
              {clinicalNotes && (
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 space-y-1">
                  <div className="font-semibold text-[#475569]">
                    {language === "th"
                      ? "บันทึกเพิ่มเติมสำหรับนักกายภาพฯ"
                      : "Clinical Notes & Goals"}
                  </div>
                  <p className="text-[#0F172A] leading-relaxed">
                    {clinicalNotes}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {assessmentHistory.length > 0 && (
        <AssessmentHistoryPanel
          history={assessmentHistory}
          language={language}
          currentAssessedAt={overview.baseline?.assessed_at}
        />
      )}

      {/* PART C: Daily Pain Trajectory, Adherence & Check-In History */}
      <section className="space-y-5 border-t border-[#E2E8F0] pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              {language === "th"
                ? "แนวโน้มความปวดและประวัติบันทึกอาการรายวัน"
                : "Daily Pain Trends & Symptom Check-In History"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {language === "th"
                ? "ติดตามระดับความปวดเทียบเกณฑ์ปลอดภัย ความถี่ตำแหน่งที่มีอาการ และรายการบันทึกย้อนหลัง"
                : "Track daily pain intensity against safety thresholds, symptom patterns, and check-in logs."}
            </p>
          </div>

          <div
            role="group"
            aria-label={
              language === "th" ? "เลือกช่วงเวลา" : "Select date range"
            }
            className="no-print inline-flex items-center self-start rounded-lg border border-slate-200 bg-white p-1 shadow-2xs"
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
        </div>

        {logsInRange.length === 0 && logs.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <span>
              {language === "th"
                ? `ไม่พบการเช็กอาการในช่วง ${rangeDays} วันล่าสุด (บันทึกล่าสุดเมื่อ ${formatDisplayDate(
                    logs[0].checkin.date,
                    language
                  )})`
                : `No check-ins inside the last ${rangeDays} days (most recent log was ${formatDisplayDate(
                    logs[0].checkin.date,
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

        <section
          aria-label={
            language === "th"
              ? `สรุปผลทางคลินิก ${rangeDays} วัน`
              : `${rangeDays}-Day Clinical Summary`
          }
          className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
          data-testid="weekly-clinical-summary-strip"
        >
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
                {summaryStats.avgNprs !== null
                  ? summaryStats.avgNprs.toFixed(1)
                  : "—"}
              </span>
              <span className="text-xs text-slate-400">/ 10</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {language === "th"
                ? `เฉลี่ยจาก ${logsInRange.length} วันที่มีบันทึก`
                : `Across ${logsInRange.length} logged day(s)`}
            </p>
          </div>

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
              {peakMeta &&
                summaryStats.peakNprs !== null &&
                summaryStats.peakNprs >= 7 && (
                  <span className="rounded bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                    {language === "th"
                      ? "ปวดสูง (งดฝึกชั่วคราว)"
                      : "High Pain (Hold)"}
                  </span>
                )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {overview.latestLog
                ? language === "th"
                  ? `ล่าสุด ${overview.latestLog.checkin.nprs}/10 (${formatDisplayDate(
                      overview.latestLog.checkin.date,
                      language
                    )})`
                  : `Latest ${overview.latestLog.checkin.nprs}/10 (${formatDisplayDate(
                      overview.latestLog.checkin.date,
                      language
                    )})`
                : language === "th"
                  ? "ยังไม่มีบันทึกอาการ"
                  : "No check-ins yet"}
            </p>
          </div>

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
                  summaryStats.incidentCount > 0
                    ? "text-red-600"
                    : "text-slate-400"
                }`}
              />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`text-2xl font-bold tabular-nums ${
                  summaryStats.incidentCount > 0
                    ? "text-red-700"
                    : "text-slate-900"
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

        <NprsTrajectoryChart
          calendarDates={calendarDates}
          logsInRange={logsInRange}
          rangeDays={rangeDays}
          language={language}
          onSelectDate={(date) => setHighlightedDate(date)}
        />

        <SymptomDistributionCards
          logsInRange={logsInRange}
          baseline={overview.baseline}
          language={language}
        />

        <DailyLogTable
          logs={logsInRange}
          language={language}
          highlightedDate={highlightedDate}
        />
      </section>

      <SharePlanModal
        open={shareOpen}
        patientId={overview.patient.patient_id}
        patientName={displayName}
        language={language}
        onClose={() => setShareOpen(false)}
        onPrint={() => window.print()}
      />

      {dosageToastMsg && (
        <div
          role="status"
          data-testid="audit-dosage-save-toast"
          className="no-print fixed bottom-4 right-4 z-40 flex items-center gap-2.5 rounded-xl border border-emerald-300 bg-emerald-600 px-4 py-3 text-xs font-semibold text-white shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-100" />
          <span>{dosageToastMsg}</span>
          <button
            type="button"
            onClick={() => setDosageToastMsg(null)}
            aria-label={language === "th" ? "ปิดแจ้งเตือน" : "Dismiss"}
            className="rounded p-1 text-emerald-100 hover:bg-emerald-700 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default PatientSummaryModule;
