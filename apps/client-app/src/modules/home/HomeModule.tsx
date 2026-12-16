import * as React from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ClipboardPlus,
  Dumbbell,
  PencilLine,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  getLocalDateString,
  useDataRepository,
  type DailyLogRecord,
  type PatientOverview,
} from "@knee-oa/shared-storage";
import {
  STATUS_LABELS,
  formatDisplayDate,
  getPainLevelMeta,
  t,
  type Language,
  type PatientStatusKey,
} from "@knee-oa/ui-tokens";
import type { ClientModuleProps } from "../../types";

function formatPatientGreeting(
  overview: PatientOverview | null,
  language: Language
): string {
  if (!overview) {
    return language === "th"
      ? "สวัสดีค่ะ/ครับ ยินดีต้อนรับ"
      : "Hello and Welcome";
  }

  if (language === "th") {
    const rawName = overview.patient.full_name_th.trim();
    if (!rawName) {
      return "สวัสดีค่ะ/ครับ ยินดีต้อนรับ";
    }
    if (/^(คุณ|นาย|นางสาว|นาง|ด\.ช\.|ด\.ญ\.|นพ\.|พญ\.|ภญ\.|กภ\.)/.test(rawName)) {
      return `สวัสดีค่ะ/ครับ ${rawName}`;
    }
    if (/^[A-Za-z0-9]/.test(rawName)) {
      return `สวัสดีค่ะ/ครับ คุณ ${rawName}`;
    }
    return `สวัสดีค่ะ/ครับ คุณ${rawName}`;
  }

  return overview.patient.full_name_en.trim()
    ? `Hello, ${overview.patient.full_name_en.trim()}`
    : "Hello and Welcome";
}

function getPainBandLabel(nprs: number, language: Language): string {
  if (nprs <= 0) {
    return language === "th" ? "ไม่ปวด" : "No Pain";
  }
  if (nprs <= 3) {
    return language === "th" ? "ปวดเล็กน้อย" : "Mild";
  }
  if (nprs <= 6) {
    return language === "th" ? "ปวดปานกลาง" : "Moderate";
  }
  return language === "th" ? "ปวดมาก" : "Severe";
}

function getAffectedSideLabel(
  side: string | null | undefined,
  language: Language
): string | null {
  if (!side) return null;
  if (side === "left") return language === "th" ? "เข่าซ้าย" : "Left Knee";
  if (side === "right") return language === "th" ? "เข่าขวา" : "Right Knee";
  if (side === "bilateral") {
    return language === "th" ? "เข่าทั้งสองข้าง" : "Both Knees";
  }
  return null;
}

export function HomeModule({
  activePatientId,
  language,
  onNavigate,
}: ClientModuleProps): React.ReactElement {
  const { getPatientOverview, getTodayLog, revision } = useDataRepository();

  const todayDate = getLocalDateString();
  const [overview, setOverview] = React.useState<PatientOverview | null>(null);
  const [todayLog, setTodayLog] = React.useState<DailyLogRecord | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);

  React.useEffect(() => {
    let cancelled = false;

    const loadHomeData = async (): Promise<void> => {
      if (!activePatientId) {
        setOverview(null);
        setTodayLog(null);
        setIsLoading(false);
        return;
      }

      try {
        const [loadedOverview, loadedTodayLog] = await Promise.all([
          getPatientOverview(activePatientId, todayDate),
          getTodayLog(activePatientId, todayDate),
        ]);
        if (cancelled) return;
        setOverview(loadedOverview);
        setTodayLog(loadedTodayLog);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadHomeData();
    return () => {
      cancelled = true;
    };
  }, [activePatientId, todayDate, revision, getPatientOverview, getTodayLog]);

  if (isLoading && !overview) {
    return (
      <div
        data-testid="home-loading"
        aria-busy="true"
        className="space-y-4"
      >
        <div className="h-32 animate-pulse rounded-2xl border-2 border-[#E5E7EB] bg-[#F1F5F9]" />
        <div className="h-44 animate-pulse rounded-2xl border-2 border-[#E5E7EB] bg-[#F1F5F9]" />
      </div>
    );
  }

  const formattedDate = formatDisplayDate(todayDate, language, {
    style: "long",
  });
  const greetingText = formatPatientGreeting(overview, language);
  const ptCeilingTier = overview?.baseline?.max_allowed_tier ?? 1;
  const affectedSideLabel = getAffectedSideLabel(
    overview?.baseline?.affected_side,
    language
  );

  const statusKey: PatientStatusKey = todayLog
    ? todayLog.inference.status
    : "PENDING_CHECKIN";
  const statusMeta = STATUS_LABELS[statusKey];
  const statusText =
    language === "th"
      ? statusMeta.client_label_th
      : statusMeta.client_label_en;

  const recommendedExercises = todayLog?.inference.recommended_exercises ?? [];
  const actualTodayTier =
    recommendedExercises.length > 0
      ? Math.max(...recommendedExercises.map((ex) => ex.tier))
      : todayLog?.inference.effective_max_tier ?? ptCeilingTier;

  const tierSummaryLabel = !todayLog
    ? language === "th"
      ? `เพดานท่าฝึกจากนักกายภาพฯ: ระดับ ${ptCeilingTier}`
      : `PT Ceiling: Tier ${ptCeilingTier}`
    : todayLog.inference.status === "CLEARED" && recommendedExercises.length > 0
      ? actualTodayTier !== ptCeilingTier
        ? language === "th"
          ? `ระดับท่าฝึกวันนี้: ระดับ ${actualTodayTier} (เพดาน PT: ระดับ ${ptCeilingTier})`
          : `Today's Exercises: Tier ${actualTodayTier} (PT Ceiling: Tier ${ptCeilingTier})`
        : language === "th"
          ? `ระดับท่าฝึกวันนี้: ระดับ ${actualTodayTier}`
          : `Today's Exercise Tier: Tier ${actualTodayTier}`
      : language === "th"
        ? `เพดานท่าฝึกจากนักกายภาพฯ: ระดับ ${ptCeilingTier}`
        : `PT Ceiling: Tier ${ptCeilingTier}`;

  const recommendedIdSet = new Set(recommendedExercises.map((ex) => ex.id));
  const completedCount = todayLog
    ? todayLog.checkin.completed_exercise_ids.filter((id) =>
        recommendedIdSet.has(id)
      ).length
    : 0;
  const totalCount = recommendedExercises.length;

  const painMeta = todayLog ? getPainLevelMeta(todayLog.checkin.nprs) : null;

  return (
    <div className="flex flex-col gap-3 sm:gap-5 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6">
      <div className="flex min-w-0 flex-col gap-3 sm:gap-5 lg:col-span-7">
      {/* Greeting & Friendly Date Card */}
      <section className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-4 shadow-sm sm:p-6 space-y-1.5 sm:space-y-3">
        <div className="flex items-center gap-2 text-[1rem] font-bold text-[#115E59]">
          <Calendar className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" aria-hidden="true" />
          <span data-testid="home-today-date">{formattedDate}</span>
        </div>

        <h1
          data-testid="home-greeting"
          className="text-[1.334rem] font-bold leading-tight text-[#111827] sm:text-[1.65rem] sm:leading-snug"
        >
          {greetingText}
        </h1>

        <p className="hidden text-[1rem] font-medium text-[#1F2937] sm:block">
          {t(language, "client.home.reassure")}
        </p>

        <div className="hidden flex-wrap items-center gap-3 pt-1 sm:flex">
          <span className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#9CA3AF] bg-[#FAFBF9] px-3.5 py-1.5 text-[1rem] font-semibold text-[#111827]">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#115E59]" aria-hidden="true" />
            <span>{tierSummaryLabel}</span>
          </span>

          {affectedSideLabel && (
            <span className="inline-flex min-h-[44px] items-center rounded-xl border border-[#9CA3AF] bg-[#FAFBF9] px-3.5 py-1.5 text-[1rem] font-semibold text-[#111827]">
              {affectedSideLabel}
            </span>
          )}
        </div>
      </section>

      {/* Giant Primary Action Card */}
      {!todayLog ? (
        <section
          data-testid="home-primary-card"
          data-status="PENDING_CHECKIN"
          className="rounded-2xl border-2 border-[#115E59] bg-white p-4 shadow-sm sm:p-6 space-y-3 sm:space-y-4"
        >
          <div className="space-y-1.5 sm:space-y-2">
            <h2 className="text-[1.25rem] font-bold leading-snug text-[#111827] sm:text-[1.3rem]">
              {language === "th"
                ? "ยังไม่ได้บันทึกอาการวันนี้"
                : "Start Today's Knee Check-In"}
            </h2>
            <p className="text-[1rem] text-[#1F2937]">
              {language === "th"
                ? "ตอบคำถามสั้นๆ 4 ขั้นตอน เพื่อเช็กความปลอดภัยและรับท่าออกกำลังกายที่เหมาะกับเข่าของคุณวันนี้"
                : "Complete 4 quick steps to confirm safety and unlock today's safe home exercises."}
            </p>
          </div>

          <button
            type="button"
            id="btn-start-checkin"
            onClick={() => onNavigate("daily-checkin")}
            className="flex min-h-[64px] w-full items-center justify-center gap-3 rounded-2xl bg-[#115E59] px-5 py-3.5 text-[1.15rem] font-bold text-white shadow-md hover:bg-[#0F4C47] cursor-pointer sm:px-6 sm:py-4"
          >
            <ClipboardPlus className="h-7 w-7 shrink-0" aria-hidden="true" />
            <span>
              {language === "th"
                ? "บันทึกอาการวันนี้"
                : "Start Today's Check-In"}
            </span>
            <ArrowRight className="h-6 w-6 shrink-0" aria-hidden="true" />
          </button>
        </section>
      ) : (
        <section
          data-testid="home-primary-card"
          data-status={todayLog.inference.status}
          className={`rounded-2xl border-2 p-4 shadow-sm sm:p-6 space-y-3 sm:space-y-4 ${
            todayLog.inference.status === "LOCK_HEP"
              ? "border-[#991B1B] bg-[#FEF2F2]"
              : todayLog.inference.status === "REFER_PT_REASSESS"
                ? "border-[#92400E] bg-[#FFFBEB]"
                : "border-[#065F46] bg-white"
          }`}
        >
          {todayLog.inference.status === "LOCK_HEP" && (
            <div className="flex items-start gap-3">
              <ShieldAlert
                className="mt-0.5 h-8 w-8 shrink-0 text-[#991B1B]"
                aria-hidden="true"
              />
              <div className="space-y-1.5">
                <h2 className="text-[1.25rem] font-bold leading-snug text-[#7F1D1D] sm:text-[1.3rem]">
                  {t(language, "client.lock.title")}
                </h2>
                <p className="text-[1rem] font-medium text-[#111827]">
                  {language === "th"
                    ? todayLog.inference.safety_gate.guidance_th
                    : todayLog.inference.safety_gate.guidance_en}
                </p>
              </div>
            </div>
          )}

          {todayLog.inference.status === "REFER_PT_REASSESS" && (
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-8 w-8 shrink-0 text-[#78350F]"
                aria-hidden="true"
              />
              <div className="space-y-1.5">
                <h2 className="text-[1.25rem] font-bold leading-snug text-[#78350F] sm:text-[1.3rem]">
                  {t(language, "client.refer.title")}
                </h2>
                <p className="text-[1rem] font-medium text-[#111827]">
                  {language === "th"
                    ? todayLog.inference.safety_gate.guidance_th
                    : todayLog.inference.safety_gate.guidance_en}
                </p>
              </div>
            </div>
          )}

          {todayLog.inference.status === "CLEARED" && (
            <div className="space-y-2 sm:space-y-3">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-8 w-8 shrink-0 text-[#065F46]"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h2 className="text-[1.25rem] font-bold leading-snug text-[#111827] sm:text-[1.3rem]">
                    {language === "th"
                      ? "บันทึกอาการวันนี้เรียบร้อยแล้ว"
                      : "Today's Check-In Complete"}
                  </h2>
                  <p className="text-[1rem] font-medium text-[#1F2937]">
                    {language === "th"
                      ? `มีท่าออกกำลังกายที่ปลอดภัยสำหรับคุณวันนี้ ${totalCount} ท่า`
                      : `${totalCount} safe exercises are ready for you today.`}
                  </p>
                </div>
              </div>

              {todayLog.inference.safety_gate.precaution_acute_swelling && (
                <div className="rounded-xl border-2 border-[#92400E] bg-[#FFFBEB] p-3.5 text-[1rem] font-semibold text-[#111827] sm:p-4">
                  {language === "th"
                    ? todayLog.inference.safety_gate.precaution_message_th
                    : todayLog.inference.safety_gate.precaution_message_en}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col gap-4 pt-0.5 sm:pt-1">
            <button
              type="button"
              id="btn-view-today-hep"
              onClick={() => onNavigate("hep-plan")}
              className={`flex min-h-[64px] w-full items-center justify-center gap-3 rounded-2xl px-5 py-3.5 text-[1.15rem] font-bold text-white shadow-md cursor-pointer sm:px-6 sm:py-4 ${
                todayLog.inference.status === "LOCK_HEP"
                  ? "bg-[#991B1B] hover:bg-[#7F1D1D]"
                  : todayLog.inference.status === "REFER_PT_REASSESS"
                    ? "bg-[#78350F] hover:bg-[#451A03]"
                    : "bg-[#065F46] hover:bg-[#064E3B]"
              }`}
            >
              <Dumbbell className="h-7 w-7 shrink-0" aria-hidden="true" />
              <span>
                {todayLog.inference.status === "LOCK_HEP"
                  ? language === "th"
                    ? "ดูคำแนะนำความปลอดภัยวันนี้"
                    : "View Today's Safety Alert"
                  : todayLog.inference.status === "REFER_PT_REASSESS"
                    ? language === "th"
                      ? "ดูคำแนะนำก่อนออกกำลังกาย"
                      : "View PT Reassessment Notice"
                    : language === "th"
                      ? "ดูท่าออกกำลังกายวันนี้"
                      : "View Today's Exercises"}
              </span>
              <ArrowRight className="h-6 w-6 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              id="btn-edit-today-checkin"
              onClick={() => onNavigate("daily-checkin")}
              className="flex min-h-[56px] w-full items-center justify-center gap-3 rounded-2xl border-2 border-[#111827] bg-white px-5 py-3 text-[1rem] font-bold text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
            >
              <PencilLine className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                {language === "th"
                  ? "แก้ไขอาการวันนี้"
                  : "Update Today's Check-In"}
              </span>
            </button>
          </div>
        </section>
      )}

      </div>

      {/* Quick Summary Strip */}
      <section
        aria-label={language === "th" ? "สรุปผลวันนี้" : "Today's Summary"}
        className="min-w-0 lg:col-span-5 rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 space-y-4"
      >
        <h2 className="text-[1.2rem] font-bold text-[#111827]">
          {language === "th" ? "สรุปอาการและท่าฝึกวันนี้" : "Today's Quick Summary"}
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {/* Pain Score Badge */}
          <div
            data-testid="home-pain-summary"
            className="flex flex-col justify-between gap-2 rounded-xl border-2 border-[#D1D5DB] bg-[#FAFBF9] p-4"
          >
            <div className="flex items-center gap-2 text-[1rem] font-bold text-[#1F2937]">
              <Activity className="h-5 w-5 shrink-0 text-[#115E59]" aria-hidden="true" />
              <span>
                {language === "th"
                  ? "ระดับความปวดวันนี้"
                  : "Today's Pain Level"}
              </span>
            </div>

            {todayLog && painMeta ? (
              <div className="flex flex-wrap items-center gap-2">
                <span
                  style={{
                    backgroundColor: painMeta.bg,
                    borderColor: painMeta.border,
                  }}
                  className="inline-flex items-center rounded-xl border-2 px-3.5 py-1.5 text-[1.1rem] font-bold text-[#111827] pastel-badge-ink"
                >
                  {`${todayLog.checkin.nprs} / 10`}
                </span>
                <span className="text-[1rem] font-bold text-[#111827]">
                  ({getPainBandLabel(todayLog.checkin.nprs, language)})
                </span>
              </div>
            ) : (
              <p className="text-[1rem] font-bold text-[#1F2937]">
                {t(language, "client.home.summary.notLogged")}
              </p>
            )}
          </div>

          {/* Safety Status Pill */}
          <div
            data-testid="home-status-summary"
            className="flex flex-col justify-between gap-2 rounded-xl border-2 border-[#D1D5DB] bg-[#FAFBF9] p-4"
          >
            <span className="text-[1rem] font-bold text-[#1F2937]">
              {language === "th" ? "สถานะความปลอดภัย" : "Safety Status"}
            </span>
            <div>
              <span
                style={{
                  backgroundColor: statusMeta.bg,
                  borderColor: statusMeta.border,
                }}
                className="inline-flex items-center rounded-xl border-2 px-3.5 py-1.5 text-[1rem] font-bold text-[#111827] pastel-badge-ink"
              >
                {statusText}
              </span>
            </div>
          </div>

          {/* Exercise Completion Count */}
          <div
            data-testid="home-exercise-summary"
            className="flex flex-col gap-3 rounded-xl border-2 border-[#D1D5DB] bg-[#FAFBF9] p-4 sm:col-span-2 lg:col-span-1"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-[1rem] font-bold text-[#1F2937]">
                <Dumbbell className="h-5 w-5 shrink-0 text-[#115E59]" aria-hidden="true" />
                <span>
                  {language === "th"
                    ? "ความคืบหน้าท่าออกกำลังกาย"
                    : "Exercise Progress"}
                </span>
              </span>

              <span className="text-[1.1rem] font-bold text-[#111827]">
                {!todayLog
                  ? language === "th"
                    ? "ทำแล้ว 0 จาก 0 ท่า"
                    : "Completed 0 of 0 exercises"
                  : todayLog.inference.status === "CLEARED"
                    ? t(language, "client.home.summary.exercisesProgress", {
                        done: completedCount,
                        total: totalCount,
                      })
                    : t(language, "client.home.summary.exercisesPaused")}
              </span>
            </div>

            {todayLog && todayLog.inference.status === "CLEARED" && totalCount > 0 && (
              <div
                aria-hidden="true"
                className="h-4 w-full overflow-hidden rounded-full border border-[#9CA3AF] bg-[#E5E7EB]"
              >
                <div
                  className="h-full rounded-full bg-[#065F46] transition-all duration-300"
                  style={{
                    width: `${Math.round((completedCount / totalCount) * 100)}%`,
                  }}
                />
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          id="btn-home-history"
          onClick={() => onNavigate("daily-history")}
          className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-[#374151] bg-white px-5 py-3 text-[1rem] font-bold text-[#111827] hover:border-[#115E59] hover:bg-[#F0FDFA] cursor-pointer"
        >
          <CalendarDays className="h-5 w-5 shrink-0 text-[#115E59]" aria-hidden="true" />
          <span>
            {language === "th"
              ? "ดูประวัติอาการรายวันย้อนหลัง"
              : "View Daily Symptom History"}
          </span>
        </button>
      </section>
    </div>
  );
}
