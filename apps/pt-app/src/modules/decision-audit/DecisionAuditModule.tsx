import * as React from "react";
import {
  Activity,
  Calendar,
  Cpu,
  FlaskConical,
  Info,
  RotateCcw,
} from "lucide-react";
import {
  evaluateKneeOAHEP,
  getDecisionTreeModel,
  type ClientDailyCheckIn,
  type ExerciseTier,
  type InferenceResult,
  type PTBaselineAssessment,
} from "@knee-oa/core-engine";
import { getConditionPlugin, type ConditionPlugin } from "@knee-oa/body-chart";
import {
  getLocalDateString,
  useDataRepository,
  type DailyLogRecord,
  type PatientOverview,
} from "@knee-oa/shared-storage";
import {
  STATUS_LABELS,
  formatDisplayDate,
  t,
  type Language,
} from "@knee-oa/ui-tokens";
import type { PTModuleProps } from "../../types";
import { SafetyGatePanel } from "./SafetyGatePanel";
import { AppliedDefaultsPanel } from "./AppliedDefaultsPanel";
import { DecisionPathTrace } from "./DecisionPathTrace";
import {
  CheckInSimulatorPanel,
  type SimulatorState,
} from "./CheckInSimulatorPanel";

function buildDefaultSimulatorState(
  baseline: PTBaselineAssessment | null,
  log: DailyLogRecord | null
): SimulatorState {
  const tier =
    baseline?.max_allowed_tier &&
    [1, 2, 3, 4].includes(Number(baseline.max_allowed_tier))
      ? (Number(baseline.max_allowed_tier) as ExerciseTier)
      : 1;

  if (!log) {
    return {
      nprs: 3,
      pain_zones: ["medial"],
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      max_allowed_tier: tier,
      omitOptionalBaselineDefaults: false,
    };
  }

  return {
    nprs: log.checkin.nprs,
    pain_zones: [...log.checkin.pain_zones],
    symptom_qualities: [...log.checkin.symptom_qualities],
    red_flag_fever: log.checkin.red_flag_fever,
    red_flag_severe_night_pain: log.checkin.red_flag_severe_night_pain,
    acute_swelling_warmth: log.checkin.acute_swelling_warmth,
    max_allowed_tier: tier,
    omitOptionalBaselineDefaults: false,
  };
}

function resolveConditionPluginSafe(conditionId: string): ConditionPlugin | null {
  try {
    return getConditionPlugin(conditionId);
  } catch {
    try {
      return getConditionPlugin("knee_oa");
    } catch {
      return null;
    }
  }
}

export function DecisionAuditModule({
  activePatientId,
  onNavigate,
  language,
}: PTModuleProps): React.ReactElement {
  const repo = useDataRepository();
  const [overview, setOverview] = React.useState<PatientOverview | null>(null);
  const [baseline, setBaseline] = React.useState<PTBaselineAssessment | null>(null);
  const [logs, setLogs] = React.useState<DailyLogRecord[]>([]);
  const [selectedLogDate, setSelectedLogDate] = React.useState<string>("");
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  const [simulatorMode, setSimulatorMode] = React.useState<boolean>(false);
  const [simState, setSimState] = React.useState<SimulatorState>(() =>
    buildDefaultSimulatorState(null, null)
  );

  const treeModel = React.useMemo(() => getDecisionTreeModel(), []);

  React.useEffect(() => {
    let cancelled = false;

    const loadAuditData = async (): Promise<void> => {
      if (!activePatientId) {
        setOverview(null);
        setBaseline(null);
        setLogs([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      try {
        const [loadedOverview, loadedBaseline, loadedLogs] = await Promise.all([
          repo.getPatientOverview(activePatientId),
          repo.getPTBaseline(activePatientId),
          repo.listDailyLogs(activePatientId, { limit: 14 }),
        ]);
        if (cancelled) return;

        setOverview(loadedOverview);
        setBaseline(loadedBaseline);
        setLogs(loadedLogs);

        const latest = loadedLogs[0] ?? loadedOverview?.latestLog ?? null;
        setSelectedLogDate(latest?.checkin.date ?? "");
        setSimulatorMode(false);
        setSimState(buildDefaultSimulatorState(loadedBaseline, latest));
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load decision audit data."
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadAuditData();

    return () => {
      cancelled = true;
    };
  }, [repo, activePatientId, repo.revision]);

  const activeLog: DailyLogRecord | null = React.useMemo(() => {
    if (logs.length === 0) return overview?.latestLog ?? null;
    if (selectedLogDate) {
      const found = logs.find((l) => l.checkin.date === selectedLogDate);
      if (found) return found;
    }
    return logs[0];
  }, [logs, selectedLogDate, overview?.latestLog]);

  const conditionId =
    baseline?.condition_id || overview?.patient.condition_id || "knee_oa";

  const plugin = React.useMemo(
    () => resolveConditionPluginSafe(conditionId),
    [conditionId]
  );

  const runEngine = React.useCallback(
    (
      targetBaseline: Partial<PTBaselineAssessment> | null | undefined,
      targetCheckIn: ClientDailyCheckIn
    ): InferenceResult => {
      if (plugin) {
        return plugin.engineRunner(targetBaseline, targetCheckIn);
      }
      return evaluateKneeOAHEP(targetBaseline, targetCheckIn);
    },
    [plugin]
  );

  const { simulatedCheckIn, simulatedResult } = React.useMemo(() => {
    const simulatedBaseline: Partial<PTBaselineAssessment> = simState.omitOptionalBaselineDefaults
      ? {
          patient_id: activePatientId || "sim_patient",
          condition_id: conditionId,
          max_allowed_tier: simState.max_allowed_tier,
        }
      : {
          ...(baseline ?? {
            patient_id: activePatientId || "sim_patient",
            condition_id: conditionId,
          }),
          patient_id: activePatientId || "sim_patient",
          condition_id: conditionId,
          max_allowed_tier: simState.max_allowed_tier,
        };

    const checkIn: ClientDailyCheckIn = {
      log_id: "sim_checkin",
      patient_id: activePatientId || "sim_patient",
      date: activeLog?.checkin.date ?? getLocalDateString(),
      pain_zones: [...simState.pain_zones],
      nprs: simState.nprs,
      symptom_qualities: [...simState.symptom_qualities],
      red_flag_fever: simState.red_flag_fever,
      red_flag_severe_night_pain: simState.red_flag_severe_night_pain,
      acute_swelling_warmth: simState.acute_swelling_warmth,
      completed_exercise_ids: [],
    };

    const result = runEngine(simulatedBaseline, checkIn);
    return { simulatedCheckIn: checkIn, simulatedResult: result };
  }, [
    simState,
    baseline,
    activePatientId,
    conditionId,
    activeLog?.checkin.date,
    runEngine,
  ]);

  const fallbackPreview = React.useMemo(() => {
    if (activeLog) return null;
    const defaultCheckIn: ClientDailyCheckIn = {
      log_id: "preview_no_checkin",
      patient_id: activePatientId || "preview_patient",
      date: getLocalDateString(),
      pain_zones: ["anterior"],
      nprs: 3,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      completed_exercise_ids: [],
    };
    return {
      checkIn: defaultCheckIn,
      result: runEngine(baseline, defaultCheckIn),
    };
  }, [activeLog, activePatientId, baseline, runEngine]);

  const handleUpdateSimulator = React.useCallback(
    (patch: Partial<SimulatorState>) => {
      setSimulatorMode(true);
      setSimState((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const handleResetToLatestLog = React.useCallback(() => {
    const latest = logs[0] ?? overview?.latestLog ?? null;
    setSelectedLogDate(latest?.checkin.date ?? "");
    setSimState(buildDefaultSimulatorState(baseline, latest));
    setSimulatorMode(false);
  }, [logs, overview?.latestLog, baseline]);

  const handleToggleSimulator = React.useCallback(() => {
    setSimulatorMode((prev) => {
      const next = !prev;
      if (next && typeof document !== "undefined") {
        const panelEl = document.getElementById("simulator-sandbox-panel");
        panelEl?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
      }
      return next;
    });
  }, []);

  if (isLoading && !overview) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        {t(language, "common.loading")}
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

  const displayedCheckIn = simulatorMode
    ? simulatedCheckIn
    : activeLog?.checkin ?? fallbackPreview!.checkIn;
  const displayedResult = simulatorMode
    ? simulatedResult
    : activeLog?.inference ?? fallbackPreview!.result;

  const statusMeta = STATUS_LABELS[displayedResult.status];
  const conditionName = plugin
    ? language === "th"
      ? plugin.name_th
      : plugin.name_en
    : conditionId;

  return (
    <div className="space-y-6" data-testid="decision-audit-module">
      {/* Page Title & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              {t(language, "pt.audit.title")}
            </h2>
            <span
              className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold"
              style={{
                backgroundColor: statusMeta.bg,
                color: statusMeta.text,
                borderColor: statusMeta.border,
              }}
            >
              {displayedResult.status}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {language === "th"
              ? overview.patient.full_name_th
              : overview.patient.full_name_en}{" "}
            (<span className="font-mono text-xs">{overview.patient.patient_id}</span>) ·{" "}
            {conditionName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {logs.length > 0 && !simulatorMode && (
            <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-2xs">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <label htmlFor="audit-log-date-select" className="text-slate-500">
                {language === "th" ? "บันทึกวันที่:" : "Log Date:"}
              </label>
              <select
                id="audit-log-date-select"
                value={activeLog?.checkin.date ?? ""}
                onChange={(e) => setSelectedLogDate(e.target.value)}
                className="bg-transparent font-semibold text-slate-800 outline-none"
              >
                {logs.map((l) => (
                  <option key={l.checkin.date} value={l.checkin.date}>
                    {formatDisplayDate(l.checkin.date, language)} ({l.inference.status})
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigate("patient-monitor", activePatientId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Activity className="h-3.5 w-3.5 text-teal-600" />
            <span>{language === "th" ? "ติดตามอาการ" : "Symptom Monitor"}</span>
          </button>

          <button
            id="btn-toggle-simulator"
            type="button"
            aria-pressed={simulatorMode}
            onClick={handleToggleSimulator}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
              simulatorMode
                ? "border-teal-600 bg-teal-600 text-white shadow-xs"
                : "border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-100"
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            <span>
              {simulatorMode
                ? language === "th"
                  ? "โหมดจำลองทำงานอยู่ (สลับดูจริง)"
                  : "Simulation Active (View Stored Log)"
                : language === "th"
                  ? "Simulate Check-In Sandbox"
                  : "Simulate Check-In"}
            </span>
          </button>
        </div>
      </div>

      {/* Model Provenance Header */}
      <section
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
        data-testid="model-provenance-header"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Cpu className="h-4 w-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  {language === "th"
                    ? "Hybrid Pipeline: Stage 1 Deterministic Safety Gate → Stage 2 Multi-Label CART Decision Tree"
                    : "Hybrid Pipeline: Stage 1 Deterministic Safety Gate → Stage 2 Multi-Label CART Decision Tree"}
                </h3>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                  v{treeModel.version}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                {language === "th"
                  ? treeModel.description_th
                  : treeModel.description_en}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono">
              model: <strong>{treeModel.model_id}</strong>
            </span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono">
              source: <strong>{treeModel.trained_from ?? "knee_hep_xy_train.csv"}</strong>
            </span>
            {treeModel.cleared_training_samples !== undefined && (
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1">
                {treeModel.cleared_training_samples}/
                {treeModel.total_dataset_rows ?? treeModel.cleared_training_samples}{" "}
                cleared rows
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Active Mode Notice Banner */}
      {simulatorMode ? (
        <div
          data-testid="simulation-active-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-300 bg-teal-50 px-4 py-3 text-xs text-teal-950"
        >
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 shrink-0 text-teal-700" />
            <span>
              <strong>
                {language === "th"
                  ? "กำลังแสดงผลจาก Simulate Check-In Sandbox (ยังไม่บันทึก):"
                  : "Viewing Live Simulated Evaluation (Not Saved):"}
              </strong>{" "}
              {language === "th"
                ? `NPRS ${simulatedCheckIn.nprs}/10 · เพดานจำลอง Tier ${simState.max_allowed_tier}`
                : `NPRS ${simulatedCheckIn.nprs}/10 · Simulated Max Tier ${simState.max_allowed_tier}`}
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetToLatestLog}
            className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 font-semibold text-teal-800 shadow-2xs ring-1 ring-teal-300 hover:bg-teal-100"
          >
            <RotateCcw className="h-3 w-3" />
            <span>
              {language === "th"
                ? "กลับไปใช้บันทึกล่าสุด"
                : "Reset to Patient's Latest Log"}
            </span>
          </button>
        </div>
      ) : (
        !activeLog && (
          <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
            <span>
              {language === "th"
                ? "ผู้ป่วยรายนี้ยังไม่มีบันทึกอาการรายวัน — กำลังแสดงตัวอย่างจาก PT Baseline และค่าตั้งต้น หรือทดลองจำลองอาการได้ที่แผงด้านขวา"
                : "This patient has no submitted daily check-in yet — previewing baseline evaluation with default check-in inputs, or adjust values in the Simulate Check-In Sandbox."}
            </span>
          </div>
        )
      )}

      {/* 2-Column Audit Workspace: Left (Stage 1 + Defaults + Stage 2 Trace), Right (Always-Accessible Simulator Sandbox) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <SafetyGatePanel
            result={displayedResult}
            checkIn={displayedCheckIn}
            language={language}
          />

          <AppliedDefaultsPanel result={displayedResult} language={language} />

          <DecisionPathTrace
            result={displayedResult}
            treeModel={treeModel}
            language={language}
          />
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-6">
            <CheckInSimulatorPanel
              simState={simState}
              isSimulating={simulatorMode}
              simulatedResult={simulatedResult}
              language={language}
              onUpdate={handleUpdateSimulator}
              onResetToLatestLog={handleResetToLatestLog}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default DecisionAuditModule;
