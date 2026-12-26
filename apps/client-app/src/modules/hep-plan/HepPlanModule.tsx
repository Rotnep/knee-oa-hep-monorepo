import * as React from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  HeartPulse,
  PencilLine,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getConditionPlugin } from "@knee-oa/body-chart";
import {
  evaluateVitalSigns,
  normalizeVitalSigns,
} from "@knee-oa/core-engine";
import {
  getLocalDateString,
  useDataRepository,
  type DailyLogRecord,
  type PatientOverview,
} from "@knee-oa/shared-storage";
import {
  STATUS_LABELS,
  formatDisplayDate,
  getClientBodyFontSizePx,
  getPainLevelMeta,
  t,
} from "@knee-oa/ui-tokens";
import type { ClientModuleProps } from "../../types";
import { ExerciseCard } from "./ExerciseCard";
import { EmptyHepStateCard, SafetyAlertCard } from "./SafetyResultCard";

export function HepPlanModule({
  activePatientId,
  language,
  fontScale,
  onNavigate,
}: ClientModuleProps): React.ReactElement {
  const {
    getTodayLog,
    getPatientOverview,
    toggleExerciseCompletion,
    revision,
  } = useDataRepository();

  const todayDate = getLocalDateString();
  const bodyFontSizePx = getClientBodyFontSizePx(fontScale);

  const [todayLog, setTodayLog] = React.useState<DailyLogRecord | null>(null);
  const [overview, setOverview] = React.useState<PatientOverview | null>(null);
  const [isInitialLoading, setIsInitialLoading] = React.useState<boolean>(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [toggleError, setToggleError] = React.useState<string | null>(null);
  const [pendingExerciseId, setPendingExerciseId] = React.useState<
    string | null
  >(null);

  const hasLoadedOnceRef = React.useRef<boolean>(false);
  const lastPatientIdRef = React.useRef<string>(activePatientId);

  React.useEffect(() => {
    if (lastPatientIdRef.current !== activePatientId) {
      hasLoadedOnceRef.current = false;
      lastPatientIdRef.current = activePatientId;
    }

    let cancelled = false;

    const loadData = async (): Promise<void> => {
      if (!activePatientId) {
        setTodayLog(null);
        setOverview(null);
        setIsInitialLoading(false);
        return;
      }

      if (!hasLoadedOnceRef.current) {
        setIsInitialLoading(true);
      }
      setLoadError(null);

      try {
        const [loadedLog, loadedOverview] = await Promise.all([
          getTodayLog(activePatientId, todayDate),
          getPatientOverview(activePatientId, todayDate),
        ]);
        if (cancelled) return;
        setTodayLog(loadedLog);
        setOverview(loadedOverview);
        hasLoadedOnceRef.current = true;
      } catch (err) {
        if (cancelled) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : language === "th"
              ? "ไม่สามารถโหลดข้อมูลท่าออกกำลังกายวันนี้ได้"
              : "Unable to load today's exercise plan."
        );
      } finally {
        if (!cancelled) {
          setIsInitialLoading(false);
        }
      }
    };

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [activePatientId, todayDate, revision, getTodayLog, getPatientOverview, language]);

  const handleToggleExercise = async (exerciseId: string): Promise<void> => {
    if (!activePatientId || !todayLog) return;
    setToggleError(null);
    const previousLog = todayLog;
    const prevIds = todayLog.checkin.completed_exercise_ids;
    const nextIds = prevIds.includes(exerciseId)
      ? prevIds.filter((id) => id !== exerciseId)
      : [...prevIds, exerciseId];

    // Optimistic update for instant senior-friendly visual feedback
    setTodayLog({
      ...todayLog,
      checkin: {
        ...todayLog.checkin,
        completed_exercise_ids: nextIds,
      },
    });
    setPendingExerciseId(exerciseId);

    try {
      const updated = await toggleExerciseCompletion(
        activePatientId,
        todayDate,
        exerciseId
      );
      setTodayLog(updated);
    } catch (err) {
      setTodayLog(previousLog);
      setToggleError(
        err instanceof Error
          ? err.message
          : language === "th"
            ? "ไม่สามารถบันทึกสถานะท่าออกกำลังกายได้ กรุณาลองใหม่อีกครั้ง"
            : "Could not save exercise completion. Please try again."
      );
    } finally {
      setPendingExerciseId(null);
    }
  };

  let conditionName = t(language, "common.conditionKneeOa");
  try {
    const plugin = getConditionPlugin(
      overview?.patient.condition_id || "knee_oa"
    );
    conditionName = language === "th" ? plugin.name_th : plugin.name_en;
  } catch {
    // Fallback to translated label if no condition plugin registered
  }

  const renderContent = (): React.ReactElement => {
    if (isInitialLoading) {
      return (
        <div
          data-testid="hep-loading"
          aria-busy="true"
          className="space-y-4"
        >
          <div className="h-28 animate-pulse rounded-2xl border-2 border-[#E5E7EB] bg-[#F1F5F9]" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="h-64 animate-pulse rounded-2xl border-2 border-[#E5E7EB] bg-[#F1F5F9]" />
            <div className="h-64 animate-pulse rounded-2xl border-2 border-[#E5E7EB] bg-[#F1F5F9]" />
          </div>
        </div>
      );
    }

    if (loadError) {
      return (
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
      );
    }

    if (!todayLog) {
      return (
        <EmptyHepStateCard
          todayDate={todayDate}
          language={language}
          onStartCheckIn={() => onNavigate("daily-checkin")}
        />
      );
    }

    const { checkin, inference } = todayLog;

    if (inference.status === "LOCK_HEP") {
      return (
        <SafetyAlertCard
          status="LOCK_HEP"
          inference={inference}
          todayDate={todayDate}
          language={language}
          onEditCheckIn={() => onNavigate("daily-checkin")}
        />
      );
    }

    if (inference.status === "REFER_PT_REASSESS") {
      return (
        <SafetyAlertCard
          status="REFER_PT_REASSESS"
          inference={inference}
          todayDate={todayDate}
          language={language}
          onEditCheckIn={() => onNavigate("daily-checkin")}
        />
      );
    }

    // CLEARED state
    const exercises = inference.recommended_exercises;
    const actualTodayTier =
      exercises.length > 0
        ? Math.max(...exercises.map((ex) => ex.tier))
        : inference.effective_max_tier;
    const completedSet = new Set(checkin.completed_exercise_ids);
    const completedCount = exercises.filter((ex) =>
      completedSet.has(ex.id)
    ).length;
    const totalCount = exercises.length;
    const progressPct =
      totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    const allDone = totalCount > 0 && completedCount === totalCount;
    const painMeta = getPainLevelMeta(checkin.nprs);
    const painTextColor =
      painMeta.level === "severe"
        ? "#7F1D1D"
        : painMeta.level === "moderate"
          ? "#78350F"
          : "#065F46";

    const swellingMessage =
      language === "th"
        ? inference.safety_gate.precaution_message_th
        : inference.safety_gate.precaution_message_en;

    return (
      <div data-status="CLEARED" className="space-y-5">
        {/* Status & PT Safety Ceiling Summary Card */}
        <section className="rounded-2xl border-2 border-[#047857] bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#047857] bg-[#ECFDF5] px-4 py-2 font-bold text-[#065F46] text-[1em]">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {language === "th"
                  ? STATUS_LABELS.CLEARED.client_label_th
                  : STATUS_LABELS.CLEARED.client_label_en}
              </span>
            </span>

            <span
              className="inline-flex items-center rounded-full border-2 px-4 py-2 font-bold text-[1em]"
              style={{
                backgroundColor: painMeta.bg,
                borderColor: painMeta.border,
                color: painTextColor,
              }}
            >
              {language === "th"
                ? `ระดับความปวดวันนี้ ${checkin.nprs}/10`
                : `Today's Pain ${checkin.nprs}/10`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span
              data-testid="pt-ceiling-badge"
              className="inline-flex items-center gap-2 rounded-xl border-2 border-[#0F766E] bg-[#F0FDFA] px-4 py-2 font-bold text-[#115E59] text-[1em]"
            >
              <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {language === "th"
                  ? inference.pt_max_allowed_tier != null
                    ? `ระดับท่าฝึกที่นักกายภาพบำบัดแนะนำ: ระดับ ${inference.pt_max_allowed_tier}`
                    : `ระดับท่าฝึกที่แนะนำวันนี้: ระดับ ${actualTodayTier}`
                  : inference.pt_max_allowed_tier != null
                    ? `PT-Recommended Intensity: Tier ${inference.pt_max_allowed_tier}`
                    : `Recommended Intensity Today: Tier ${actualTodayTier}`}
              </span>
            </span>

            {inference.pt_max_allowed_tier != null &&
              actualTodayTier < inference.pt_max_allowed_tier && (
                <span
                  data-testid="today-active-tier-badge"
                  className="inline-flex items-center rounded-xl border-2 border-[#B45309] bg-[#FFFBEB] px-4 py-2 font-bold text-[#78350F] text-[1em]"
                >
                  {language === "th"
                    ? `ระดับท่าฝึกวันนี้: ระดับ ${actualTodayTier}`
                    : `Today's Exercise Tier: Tier ${actualTodayTier}`}
                </span>
              )}

            {(() => {
              const dailyVitals = normalizeVitalSigns(checkin.vital_signs);
              if (!dailyVitals) return null;
              const vEval = evaluateVitalSigns(dailyVitals);
              const metrics: string[] = [];
              if (
                dailyVitals.bp_systolic != null ||
                dailyVitals.bp_diastolic != null
              ) {
                metrics.push(
                  `${dailyVitals.bp_systolic ?? "—"}/${dailyVitals.bp_diastolic ?? "—"} mmHg`
                );
              }
              if (dailyVitals.heart_rate_bpm != null) {
                metrics.push(
                  language === "th"
                    ? `ชีพจร ${dailyVitals.heart_rate_bpm}`
                    : `HR ${dailyVitals.heart_rate_bpm}`
                );
              }
              if (dailyVitals.temp_c != null) {
                metrics.push(`${dailyVitals.temp_c}°C`);
              }
              if (dailyVitals.spo2_pct != null) {
                metrics.push(`SpO₂ ${dailyVitals.spo2_pct}%`);
              }
              if (metrics.length === 0) return null;
              return (
                <span
                  data-testid="hep-today-vitals-badge"
                  className={`inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2 font-bold text-[1em] ${
                    vEval.status === "caution"
                      ? "border-[#B45309] bg-[#FFFBEB] text-[#78350F]"
                      : "border-[#047857] bg-[#ECFDF5] text-[#065F46]"
                  }`}
                >
                  <HeartPulse className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{metrics.join(" · ")}</span>
                </span>
              );
            })()}
          </div>
        </section>

        {/* Acute Swelling Precaution Banner (when flagged by check-in) */}
        {inference.safety_gate.precaution_acute_swelling && (
          <section
            data-testid="acute-swelling-precaution-banner"
            role="note"
            className="rounded-2xl border-[3px] border-[#B45309] bg-[#FFFBEB] p-5 sm:p-6 space-y-2.5"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-1 h-7 w-7 shrink-0 text-[#B45309]"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-2">
                <h2 className="font-bold text-[#78350F] text-[1.15em] leading-[1.35]">
                  {t(language, "client.hep.swellingNoticeTitle")}
                </h2>
                <p className="text-[#111827] text-[1em] leading-[1.6] break-words">
                  {swellingMessage || t(language, "client.hep.swellingNoticeBody")}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Additional Clinical Precautions (Vitals caution, Post-op, Deformity, LLD) */}
        {(() => {
          const rawPrecautions =
            language === "th"
              ? (inference.clinical_precautions_th ?? [])
              : (inference.clinical_precautions_en ?? []);
          const extraPrecautions = rawPrecautions.filter(
            (msg) => !swellingMessage || msg !== swellingMessage
          );
          if (extraPrecautions.length === 0) return null;
          return (
            <section
              data-testid="clinical-precautions-banner"
              role="note"
              className="rounded-2xl border-[3px] border-[#B45309] bg-[#FFFBEB] p-5 sm:p-6 space-y-2.5"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="mt-1 h-7 w-7 shrink-0 text-[#B45309]"
                  aria-hidden="true"
                />
                <div className="min-w-0 space-y-2">
                  <h2 className="font-bold text-[#78350F] text-[1.15em] leading-[1.35]">
                    {language === "th"
                      ? "ข้อควรระวังเพิ่มเติมจากนักกายภาพบำบัด"
                      : "Important Care Guidance From Your PT"}
                  </h2>
                  <ul className="list-disc pl-5 space-y-1.5 text-[#111827] text-[1em] leading-[1.6]">
                    {extraPrecautions.map((msg, idx) => (
                      <li key={idx}>{msg}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          );
        })()}

        {/* Reassuring Safety Reminder Banner */}
        <section
          data-testid="hep-safety-reminder"
          className="rounded-2xl border-2 border-[#0F766E] bg-[#F0FDFA] p-5 space-y-2"
        >
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-1 h-6 w-6 shrink-0 text-[#0F766E]"
              aria-hidden="true"
            />
            <p className="font-medium text-[#111827] text-[1em] leading-[1.6] break-words">
              {t(language, "client.hep.safetyBanner")}
            </p>
          </div>
        </section>

        {/* Completion Progress Summary */}
        <section
          data-testid="hep-progress-summary"
          className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 sm:p-6 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-[#111827] text-[1.15em]">
              {language === "th"
                ? `ทำแล้ว ${completedCount} จาก ${totalCount} ท่า`
                : `${completedCount} of ${totalCount} completed`}
            </h2>
            <span className="font-bold text-[#065F46] text-[1.05em]">
              {progressPct}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={completedCount}
            aria-valuemin={0}
            aria-valuemax={totalCount}
            aria-label={t(language, "client.hep.progressSummary", {
              done: completedCount,
              total: totalCount,
            })}
            className="h-4 w-full overflow-hidden rounded-full bg-[#E5E7EB]"
          >
            <div
              className="h-full rounded-full bg-[#047857] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {allDone && (
            <div
              data-testid="hep-all-done-banner"
              className="flex items-center gap-3 rounded-xl border-2 border-[#047857] bg-[#ECFDF5] p-4 font-bold text-[#065F46] text-[1em]"
            >
              <Sparkles className="h-6 w-6 shrink-0" aria-hidden="true" />
              <span>{t(language, "client.hep.allDoneBanner")}</span>
            </div>
          )}
        </section>

        {toggleError && (
          <div
            role="alert"
            className="rounded-2xl border-2 border-[#B91C1C] bg-[#FEF2F2] p-4 font-bold text-[#7F1D1D] text-[1em]"
          >
            {toggleError}
          </div>
        )}

        {/* 2-3 Exercise Cards */}
        <div
          className={`grid grid-cols-1 gap-5 ${
            exercises.length > 1 ? "lg:grid-cols-2 lg:items-stretch lg:gap-6" : ""
          }`}
        >
          {exercises.map((exercise, idx) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              index={idx}
              isCompleted={completedSet.has(exercise.id)}
              isToggling={pendingExerciseId === exercise.id}
              language={language}
              baseline={inference.resolved_baseline}
              onToggleComplete={(exId) => void handleToggleExercise(exId)}
            />
          ))}
        </div>

        {/* Vertical Footer Navigation Buttons */}
        <div className="flex flex-col gap-3.5 pt-2 sm:flex-row sm:gap-4">
          <button
            id="btn-edit-checkin-from-hep"
            type="button"
            onClick={() => onNavigate("daily-checkin")}
            className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-[#111827] bg-white px-5 py-3.5 font-bold text-[#111827] text-[1em] hover:bg-[#F3F4F6] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#111827] cursor-pointer"
          >
            <PencilLine className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              {language === "th"
                ? "แก้ไขอาการวันนี้"
                : t(language, "client.home.cta.editCheckin")}
            </span>
          </button>

          <button
            id="btn-view-history-from-hep"
            type="button"
            onClick={() => onNavigate("daily-history")}
            className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-[#0F766E] bg-[#F0FDFA] px-5 py-3.5 font-bold text-[#115E59] text-[1em] hover:bg-[#CCFBF1] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#111827] cursor-pointer"
          >
            <CalendarDays className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t(language, "client.nav.history")}</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      data-testid="hep-plan-module"
      style={{ fontSize: `${bodyFontSizePx}px`, lineHeight: 1.6 }}
      className="w-full max-w-full overflow-x-hidden space-y-5 text-[#111827]"
    >
      <header className="space-y-1.5">
        <h1 className="font-bold text-[#111827] text-[1.45em] leading-[1.3]">
          {t(language, "client.hep.title")}
        </h1>
        <p className="font-medium text-[#374151] text-[1em]">
          {formatDisplayDate(todayDate, language, { style: "long" })}
          {overview?.patient
            ? ` • ${
                language === "th"
                  ? overview.patient.full_name_th
                  : overview.patient.full_name_en
              }`
            : ""}
          {conditionName ? ` · ${conditionName}` : ""}
        </p>
      </header>

      {renderContent()}
    </div>
  );
}
