import * as React from "react";
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FlaskConical,
  Printer,
  Share2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import {
  evaluateKneeOAHEP,
  type ClientDailyCheckIn,
  type ExerciseTier,
  type PTBaselineAssessment,
  type PTExerciseDosageOverride,
} from "@knee-oa/core-engine";
import {
  useDataRepository,
  type DailyLogRecord,
  type PatientOverview,
} from "@knee-oa/shared-storage";
import { formatDisplayDate, STATUS_LABELS, t } from "@knee-oa/ui-tokens";
import { SharePlanModal } from "../../components/SharePlanModal";
import type { PTModuleProps } from "../../types";
import {
  formatNullableMmtGrade,
  formatPatientChartCode,
} from "../../utils/clinicalFormatters";
import { AppliedDefaultsPanel } from "./AppliedDefaultsPanel";
import {
  CheckInSimulatorPanel,
  type SimulatorState,
} from "./CheckInSimulatorPanel";
import { DecisionPathTrace } from "./DecisionPathTrace";
import { SafetyGatePanel } from "./SafetyGatePanel";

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

export function DecisionAuditModule({
  activePatientId,
  onNavigate,
  language,
}: PTModuleProps): React.ReactElement {
  const { getPatientOverview, listDailyLogs, savePTBaseline, revision } =
    useDataRepository();

  const [overview, setOverview] = React.useState<PatientOverview | null>(null);
  const [logs, setLogs] = React.useState<DailyLogRecord[]>([]);
  const [selectedDate, setSelectedDate] = React.useState<string>("");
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
            err instanceof Error ? err.message : "Failed to load audit report."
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
  }, [activePatientId, getPatientOverview, listDailyLogs, revision]);

  const selectedLog = React.useMemo(() => {
    if (!selectedDate) return overview?.latestLog ?? logs[0] ?? null;
    return (
      logs.find((l) => l.checkin.date === selectedDate) ??
      overview?.latestLog ??
      null
    );
  }, [logs, selectedDate, overview]);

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
      date: selectedLog?.checkin.date ?? "2026-12-15",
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
        data-testid="pt-audit-skeleton"
        className="mx-auto max-w-6xl space-y-5"
      >
        <div className="h-36 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5" />
        <div className="h-48 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5" />
        <div className="h-56 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-5" />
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
      : storedInference ??
        evaluateKneeOAHEP(
          overview.baseline ?? { patient_id: activePatientId },
          null
        );

  const activeCheckIn = simulatorOpen
    ? simulatedCheckIn
    : selectedLog?.checkin ?? null;

  const displayName =
    language === "th"
      ? overview.patient.full_name_th
      : overview.patient.full_name_en;
  const statusLabel =
    language === "th"
      ? STATUS_LABELS[displayedResult.status].label_th
      : STATUS_LABELS[displayedResult.status].label_en;

  return (
    <div className="mx-auto max-w-6xl space-y-6" data-testid="decision-audit-module">
      {/* Header Control Card */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-lg font-bold text-[#0F172A]">
              {language === "th"
                ? `สรุปผลคัดกรองและท่าออกกำลังกาย: ${displayName}`
                : `Prescription & Screening Report: ${displayName}`}
            </h1>
            <p className="text-xs text-[#475569]">
              {language === "th"
                ? `รหัสเวชระเบียน ${formatPatientChartCode(overview.patient.patient_id)} · อายุ ${overview.patient.age} ปี`
                : `Chart ${formatPatientChartCode(overview.patient.patient_id)} · Age ${overview.patient.age}`}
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
                    ? "ทดลองปรับเงื่อนไข (Simulator)"
                    : "Open Scenario Simulator"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("assessment", activePatientId)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-teal-100 cursor-pointer"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              <span>
                {language === "th" ? "แก้ไขผลตรวจ" : "Edit Assessment"}
              </span>
            </button>
          </div>
        </div>

        {/* Concise Report Summary Grid */}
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
                ? "กำลังกล้ามเนื้อต้นขาด้านหน้า"
                : "Quadriceps MMT"}
            </span>
            <span className="mt-0.5 block font-bold text-[#0F172A]">
              {formatNullableMmtGrade(
                displayedResult.resolved_baseline.pt_mmt_quad,
                language
              )}
            </span>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <span className="text-[#64748B] block">
              {language === "th"
                ? "ระดับความปวดที่ใช้ประเมิน"
                : "Evaluated Daily Pain"}
            </span>
            <span className="mt-0.5 block font-bold text-[#0F172A]">
              {activeCheckIn
                ? `${activeCheckIn.nprs}/10`
                : language === "th"
                  ? "ยังไม่ได้บันทึกวันนี้"
                  : "Pending today"}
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

      {/* Active Simulation Notice Banner */}
      {simulatorOpen && (
        <div
          data-testid="simulation-active-banner"
          className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-300 bg-indigo-50 px-4 py-3 text-xs font-semibold text-indigo-950"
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
      )}

      {/* Interactive Simulator Panel */}
      {simulatorOpen && (
        <div className="no-print">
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

      {/* Stage 1 Safety Gate */}
      <SafetyGatePanel
        result={displayedResult}
        checkIn={activeCheckIn}
        isSimulated={simulatorOpen}
        language={language}
      />

      {/* Recorded Clinical Snapshot & Blank Fields */}
      <AppliedDefaultsPanel
        result={displayedResult}
        checkIn={activeCheckIn}
        language={language}
      />

      {/* Stage 2 Reasoning & Stage 3 Exercises */}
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

export default DecisionAuditModule;
