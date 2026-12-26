import * as React from "react";
import { CheckCircle2, ClipboardEdit } from "lucide-react";
import { getConditionPlugin, type ConditionPlugin } from "@knee-oa/body-chart";
import type {
  AffectedSide,
  ClinicalZoneFinding,
  KneeZone,
  PainZonesBySide,
  PainfulRomRange,
  SymptomQuality,
} from "@knee-oa/core-engine";
import {
  getLocalDateString,
  useDataRepository,
  type DailyLogRecord,
  type PatientOverview,
} from "@knee-oa/shared-storage";
import {
  formatDisplayDate,
  getClientBodyFontSizePx,
  t,
} from "@knee-oa/ui-tokens";
import type { ClientModuleProps } from "../../types";
import {
  EMPTY_CLIENT_VITAL_SIGNS_DRAFT,
  Step1SafetyCheck,
  clientVitalSignsDraftToValue,
  clientVitalSignsValueToDraft,
  validateClientVitalSignsDraft,
  type ClientVitalSignsDraft,
} from "./Step1SafetyCheck";
import { Step2BodyChart } from "./Step2BodyChart";
import { Step3PainAndSymptoms } from "./Step3PainAndSymptoms";
import { Step4ReviewSubmit } from "./Step4ReviewSubmit";

type WizardStep = 1 | 2 | 3 | 4;

function resolvePluginSafe(conditionId: string): ConditionPlugin {
  try {
    return getConditionPlugin(conditionId);
  } catch {
    return getConditionPlugin("knee_oa");
  }
}

function scrollPageToTop(): void {
  if (
    typeof window === "undefined" ||
    typeof window.scrollTo !== "function" ||
    (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent))
  ) {
    return;
  }
  try {
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch {
    window.scrollTo(0, 0);
  }
}

export function DailyCheckInModule({
  activePatientId,
  language,
  fontScale,
  onNavigate,
}: ClientModuleProps): React.ReactElement {
  const { getPatientOverview, getTodayLog, submitDailyCheckIn, revision } =
    useDataRepository();

  const todayDate = getLocalDateString();
  const bodyFontPx = getClientBodyFontSizePx(fontScale);

  const [step, setStep] = React.useState<WizardStep>(1);
  const [overview, setOverview] = React.useState<PatientOverview | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isEditingExisting, setIsEditingExisting] =
    React.useState<boolean>(false);

  // Form State
  const [redFlagFever, setRedFlagFever] = React.useState<boolean | null>(null);
  const [redFlagSevereNightPain, setRedFlagSevereNightPain] =
    React.useState<boolean | null>(null);
  const [acuteSwellingWarmth, setAcuteSwellingWarmth] =
    React.useState<boolean | null>(null);
  const [stepValidationError, setStepValidationError] =
    React.useState<string | null>(null);
  const [vitalSignsDraft, setVitalSignsDraft] =
    React.useState<ClientVitalSignsDraft>({
      ...EMPTY_CLIENT_VITAL_SIGNS_DRAFT,
    });
  const [vitalSignsErrors, setVitalSignsErrors] = React.useState<string[]>([]);
  const [painZones, setPainZones] = React.useState<string[]>([]);
  const [painZonesBySide, setPainZonesBySide] = React.useState<
    PainZonesBySide | undefined
  >(undefined);
  const [bodyChartFindings, setBodyChartFindings] = React.useState<
    ClinicalZoneFinding[]
  >([]);
  const [noPainSelected, setNoPainSelected] = React.useState<boolean>(false);
  const [nprs, setNprs] = React.useState<number>(0);
  const [symptomQualities, setSymptomQualities] = React.useState<
    SymptomQuality[]
  >([]);
  const [painfulRomRanges, setPainfulRomRanges] = React.useState<
    PainfulRomRange[]
  >([]);
  const [dailyNote, setDailyNote] = React.useState<string>("");

  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const prevPatientIdRef = React.useRef<string | null>(null);
  const lastLogJsonRef = React.useRef<string | null>(null);
  const isDirtyRef = React.useRef<boolean>(false);

  const hydrateFromTodayLog = React.useCallback(
    (log: DailyLogRecord | null) => {
      if (!log) {
        setIsEditingExisting(false);
        setRedFlagFever(null);
        setRedFlagSevereNightPain(null);
        setAcuteSwellingWarmth(null);
        setStepValidationError(null);
        setVitalSignsDraft({ ...EMPTY_CLIENT_VITAL_SIGNS_DRAFT });
        setVitalSignsErrors([]);
        setPainZones([]);
        setPainZonesBySide(undefined);
        setBodyChartFindings([]);
        setNoPainSelected(false);
        setNprs(0);
        setSymptomQualities([]);
        setPainfulRomRanges([]);
        setDailyNote("");
        return;
      }

      const c = log.checkin;
      setIsEditingExisting(true);
      setRedFlagFever(Boolean(c.red_flag_fever));
      setRedFlagSevereNightPain(Boolean(c.red_flag_severe_night_pain));
      setAcuteSwellingWarmth(Boolean(c.acute_swelling_warmth));
      setStepValidationError(null);
      setVitalSignsDraft(clientVitalSignsValueToDraft(c.vital_signs));
      setVitalSignsErrors([]);
      setPainZones([...c.pain_zones]);
      setPainZonesBySide(
        c.pain_zones_by_side
          ? {
              left: [...c.pain_zones_by_side.left],
              right: [...c.pain_zones_by_side.right],
            }
          : undefined
      );
      if (Array.isArray(c.body_chart_findings) && c.body_chart_findings.length > 0) {
        setBodyChartFindings(c.body_chart_findings.map((f) => ({ ...f })));
      } else if (
        c.pain_zones_by_side &&
        (c.pain_zones_by_side.left.length > 0 ||
          c.pain_zones_by_side.right.length > 0)
      ) {
        const leftSet = new Set(c.pain_zones_by_side.left);
        const rightSet = new Set(c.pain_zones_by_side.right);
        const ordered = Array.from(
          new Set([...c.pain_zones_by_side.right, ...c.pain_zones_by_side.left])
        );
        setBodyChartFindings(
          ordered.map((zone) => {
            const onRight = rightSet.has(zone);
            const onLeft = leftSet.has(zone);
            const side: AffectedSide =
              onRight && onLeft ? "bilateral" : onRight ? "right" : "left";
            return {
              zone,
              side,
              finding_type: "pain",
              severity: "moderate",
            };
          })
        );
      } else if (c.pain_zones.length > 0) {
        setBodyChartFindings(
          Array.from(new Set(c.pain_zones)).map((zone) => ({
            zone,
            side: "bilateral" as AffectedSide,
            finding_type: "pain",
            severity: "moderate",
          }))
        );
      } else {
        setBodyChartFindings([]);
      }
      setNoPainSelected(c.pain_zones.length === 0 && c.nprs === 0);
      setNprs(
        typeof c.nprs === "number" && Number.isFinite(c.nprs)
          ? Math.min(10, Math.max(0, Math.round(c.nprs)))
          : 0
      );
      setSymptomQualities([...c.symptom_qualities]);
      setPainfulRomRanges(
        Array.isArray(c.painful_rom_ranges) ? [...c.painful_rom_ranges] : []
      );
      setDailyNote(c.daily_note ?? "");
    },
    []
  );

  React.useEffect(() => {
    let cancelled = false;

    const loadPatientState = async (): Promise<void> => {
      if (!activePatientId) {
        setOverview(null);
        hydrateFromTodayLog(null);
        setIsLoading(false);
        return;
      }

      const isPatientSwitch = prevPatientIdRef.current !== activePatientId;
      if (isPatientSwitch) {
        isDirtyRef.current = false;
        lastLogJsonRef.current = null;
        setStep(1);
        setSubmitError(null);
        setStepValidationError(null);
        setIsSubmitting(false);
        setIsLoading(true);
      }

      try {
        const [loadedOverview, loadedTodayLog] = await Promise.all([
          getPatientOverview(activePatientId, todayDate),
          getTodayLog(activePatientId, todayDate),
        ]);
        if (cancelled) return;

        setOverview(loadedOverview);
        const serializedLog = JSON.stringify(loadedTodayLog ?? null);
        if (
          isPatientSwitch ||
          (!isDirtyRef.current && lastLogJsonRef.current !== serializedLog)
        ) {
          hydrateFromTodayLog(loadedTodayLog);
          lastLogJsonRef.current = serializedLog;
        }
        prevPatientIdRef.current = activePatientId;
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadPatientState();
    return () => {
      cancelled = true;
    };
  }, [
    activePatientId,
    todayDate,
    revision,
    getPatientOverview,
    getTodayLog,
    hydrateFromTodayLog,
  ]);

  const conditionId = overview?.patient.condition_id || "knee_oa";
  const plugin = React.useMemo(
    () => resolvePluginSafe(conditionId),
    [conditionId]
  );

  const markDirty = (): void => {
    isDirtyRef.current = true;
    if (submitError) {
      setSubmitError(null);
    }
    if (stepValidationError) {
      setStepValidationError(null);
    }
  };

  const handleChangeFever = (val: boolean): void => {
    markDirty();
    setRedFlagFever(val);
  };

  const handleChangeNightPain = (val: boolean): void => {
    markDirty();
    setRedFlagSevereNightPain(val);
  };

  const handleChangeSwelling = (val: boolean): void => {
    markDirty();
    setAcuteSwellingWarmth(val);
  };

  const handleChangeZones = (zones: string[]): void => {
    markDirty();
    setPainZones(zones);
    if (zones.length > 0) {
      setNoPainSelected(false);
    }
  };

  const handleChangeZonesBySide = (bySide: {
    left: string[];
    right: string[];
  }): void => {
    markDirty();
    const cleanLeft = Array.from(new Set(bySide.left)) as KneeZone[];
    const cleanRight = Array.from(new Set(bySide.right)) as KneeZone[];
    setPainZonesBySide({ left: cleanLeft, right: cleanRight });
    const merged = Array.from(new Set([...cleanRight, ...cleanLeft]));
    setPainZones(merged);
    if (merged.length > 0) {
      setNoPainSelected(false);
    }
  };

  const handleChangeBodyChartFindings = (
    nextFindings: ClinicalZoneFinding[]
  ): void => {
    markDirty();
    const cloned = nextFindings.map((f) => ({ ...f }));
    setBodyChartFindings(cloned);
    const left: KneeZone[] = [];
    const right: KneeZone[] = [];
    const fallbackSide: AffectedSide =
      overview?.baseline?.affected_side ?? "right";
    for (const f of cloned) {
      const s = f.side ?? fallbackSide;
      if (s === "left" || s === "bilateral") {
        if (!left.includes(f.zone)) left.push(f.zone);
      }
      if (s === "right" || s === "bilateral") {
        if (!right.includes(f.zone)) right.push(f.zone);
      }
    }
    setPainZonesBySide({ left, right });
    const merged = Array.from(new Set([...right, ...left]));
    setPainZones(merged);
    if (merged.length > 0) {
      setNoPainSelected(false);
    }
  };

  const handleSelectNoPain = (): void => {
    markDirty();
    setNoPainSelected(true);
    setPainZones([]);
    setPainZonesBySide({ left: [], right: [] });
    setBodyChartFindings([]);
    setNprs(0);
  };

  const handleChangeNprs = (value: number): void => {
    markDirty();
    setNprs(value);
    if (value > 0 && noPainSelected) {
      setNoPainSelected(false);
    }
  };

  const handleToggleSymptomQuality = (quality: SymptomQuality): void => {
    markDirty();
    setSymptomQualities((prev) =>
      prev.includes(quality)
        ? prev.filter((item) => item !== quality)
        : [...prev, quality]
    );
  };

  const handleTogglePainfulRomRange = (range: PainfulRomRange): void => {
    markDirty();
    setPainfulRomRanges((prev) =>
      prev.includes(range)
        ? prev.filter((item) => item !== range)
        : [...prev, range]
    );
  };

  const handleChangeDailyNote = (value: string): void => {
    markDirty();
    setDailyNote(value);
  };

  const handleChangeVitalSignsDraft = (next: ClientVitalSignsDraft): void => {
    markDirty();
    setVitalSignsDraft(next);
    setVitalSignsErrors(validateClientVitalSignsDraft(next, language));
  };

  const handlePrevStep = (): void => {
    setStepValidationError(null);
    if (step === 1) {
      onNavigate("home");
      return;
    }
    setStep((prev) => (prev > 1 ? ((prev - 1) as WizardStep) : 1));
    scrollPageToTop();
  };

  const handleNextStep = (): void => {
    if (step === 1) {
      if (
        redFlagFever === null ||
        redFlagSevereNightPain === null ||
        acuteSwellingWarmth === null
      ) {
        setStepValidationError(
          language === "th"
            ? "กรุณาตอบคำถามคัดกรองความปลอดภัยให้ครบทั้ง 3 ข้อก่อนดำเนินการต่อ"
            : "Please answer all 3 safety screening questions before continuing."
        );
        scrollPageToTop();
        return;
      }
      const errs = validateClientVitalSignsDraft(vitalSignsDraft, language);
      if (errs.length > 0) {
        setVitalSignsErrors(errs);
        return;
      }
      setVitalSignsErrors([]);
      setStepValidationError(null);
    } else if (step === 2) {
      if (painZones.length === 0 && !noPainSelected) {
        setStepValidationError(
          language === "th"
            ? "กรุณาเลือกตำแหน่งที่ปวดอย่างน้อย 1 ตำแหน่ง หรือกดปุ่ม 'วันนี้ไม่ปวด'"
            : "Please select at least one pain area or tap 'No pain today'."
        );
        scrollPageToTop();
        return;
      }
      setStepValidationError(null);
    }

    if (step < 4) {
      setStep((prev) => (prev < 4 ? ((prev + 1) as WizardStep) : 4));
      scrollPageToTop();
    }
  };

  const handleJumpToStep = (targetStep: 1 | 2 | 3): void => {
    setStepValidationError(null);
    setStep(targetStep);
    scrollPageToTop();
  };

  const handleSubmitCheckIn = async (): Promise<void> => {
    if (!activePatientId || isSubmitting) return;
    if (
      redFlagFever === null ||
      redFlagSevereNightPain === null ||
      acuteSwellingWarmth === null
    ) {
      setStepValidationError(
        language === "th"
          ? "กรุณาตอบคำถามคัดกรองความปลอดภัยให้ครบทั้ง 3 ข้อก่อนส่งข้อมูล"
          : "Please answer all 3 safety screening questions before submitting."
      );
      setStep(1);
      scrollPageToTop();
      return;
    }
    const errs = validateClientVitalSignsDraft(vitalSignsDraft, language);
    if (errs.length > 0) {
      setVitalSignsErrors(errs);
      setStep(1);
      scrollPageToTop();
      return;
    }
    setVitalSignsErrors([]);
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const vitalSignsValue = clientVitalSignsDraftToValue(vitalSignsDraft);
      await submitDailyCheckIn({
        patient_id: activePatientId,
        date: todayDate,
        pain_zones: painZones as KneeZone[],
        ...(painZonesBySide &&
        (painZonesBySide.left.length > 0 || painZonesBySide.right.length > 0)
          ? {
              pain_zones_by_side: {
                left: [...painZonesBySide.left],
                right: [...painZonesBySide.right],
              },
            }
          : {}),
        ...(bodyChartFindings.length > 0
          ? {
              body_chart_findings: bodyChartFindings.map((f) => ({ ...f })),
            }
          : {}),
        ...(painfulRomRanges.length > 0
          ? { painful_rom_ranges: [...painfulRomRanges] }
          : {}),
        nprs,
        symptom_qualities: symptomQualities,
        red_flag_fever: redFlagFever,
        red_flag_severe_night_pain: redFlagSevereNightPain,
        acute_swelling_warmth: acuteSwellingWarmth,
        ...(vitalSignsValue ? { vital_signs: vitalSignsValue } : {}),
        daily_note: dailyNote.trim(),
      });
      isDirtyRef.current = false;
      onNavigate("hep-plan");
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : language === "th"
            ? "ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง"
            : "Could not save check-in. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const formattedDate = formatDisplayDate(todayDate, language, {
    style: "short",
  });

  if (isLoading && !overview) {
    return (
      <div
        className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-6 shadow-sm text-[#111827]"
        style={{ fontSize: `${bodyFontPx}px`, lineHeight: 1.6 }}
      >
        <p className="text-[1em] font-bold text-[#111827]">
          {t(language, "common.loading")}
        </p>
      </div>
    );
  }

  return (
    <div
      data-testid="daily-checkin-wizard"
      data-font-scale={fontScale}
      className="mx-auto flex flex-col gap-5 w-full max-w-full overflow-x-hidden lg:max-w-3xl text-[#111827]"
      style={{
        fontSize: `${bodyFontPx}px`,
        lineHeight: 1.6,
      }}
    >
      {/* Progress Header Card */}
      <header className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            id="wizard-progress-label"
            data-testid="wizard-progress"
            className="inline-flex items-center rounded-xl bg-[#115E59] px-4 py-2 text-[1.05em] font-bold text-white"
          >
            {t(language, "client.wizard.progress", { step })}
          </span>

          <span className="text-[1em] font-semibold text-[#1F2937]">
            {formattedDate}
          </span>
        </div>

        {/* 4-Segment Progress Bar */}
        <div
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={4}
          aria-label={t(language, "client.wizard.progress", { step })}
          className="grid grid-cols-4 gap-3"
        >
          {([1, 2, 3, 4] as const).map((stepNum) => {
            const isCompleted = stepNum < step;
            const isCurrent = stepNum === step;
            return (
              <div
                key={stepNum}
                className="flex flex-col items-center gap-1.5"
              >
                <div
                  className="h-3.5 w-full rounded-full border transition-colors"
                  style={{
                    backgroundColor: isCurrent
                      ? "#115E59"
                      : isCompleted
                        ? "#065F46"
                        : "#E5E7EB",
                    borderColor: isCurrent
                      ? "#0F4C47"
                      : isCompleted
                        ? "#064E3B"
                        : "#9CA3AF",
                  }}
                />
                <span
                  className={`text-[1em] font-bold ${
                    isCurrent || isCompleted
                      ? "text-[#111827]"
                      : "text-[#374151]"
                  }`}
                >
                  {stepNum}
                </span>
              </div>
            );
          })}
        </div>

        {isEditingExisting && (
          <div className="flex items-center gap-2.5 rounded-xl border-2 border-[#115E59] bg-[#F0FDFA] px-4 py-2.5 text-[1em] font-bold text-[#111827]">
            <ClipboardEdit
              className="h-5 w-5 shrink-0 text-[#115E59]"
              aria-hidden="true"
            />
            <span>
              {language === "th"
                ? "กำลังแก้ไขอาการที่บันทึกไว้แล้ววันนี้"
                : "Updating today's saved check-in"}
            </span>
          </div>
        )}
      </header>

      {/* Active Single-Focus Wizard Step */}
      {step === 1 && (
        <Step1SafetyCheck
          language={language}
          redFlagFever={redFlagFever}
          redFlagSevereNightPain={redFlagSevereNightPain}
          acuteSwellingWarmth={acuteSwellingWarmth}
          vitalSignsDraft={vitalSignsDraft}
          vitalSignsErrors={vitalSignsErrors}
          stepError={stepValidationError}
          onChangeFever={handleChangeFever}
          onChangeNightPain={handleChangeNightPain}
          onChangeSwelling={handleChangeSwelling}
          onChangeVitalSignsDraft={handleChangeVitalSignsDraft}
        />
      )}

      {step === 2 && (
        <Step2BodyChart
          language={language}
          fontScale={fontScale}
          plugin={plugin}
          selectedZones={painZones}
          selectedZonesBySide={painZonesBySide}
          findings={bodyChartFindings}
          affectedSide={overview?.baseline?.affected_side ?? undefined}
          noPainSelected={noPainSelected}
          stepError={stepValidationError}
          onChangeZones={handleChangeZones}
          onChangeBySide={handleChangeZonesBySide}
          onChangeFindings={handleChangeBodyChartFindings}
          onSelectNoPain={handleSelectNoPain}
        />
      )}

      {step === 3 && (
        <Step3PainAndSymptoms
          language={language}
          nprs={nprs}
          symptomQualities={symptomQualities}
          painfulRomRanges={painfulRomRanges}
          dailyNote={dailyNote}
          onChangeNprs={handleChangeNprs}
          onToggleSymptomQuality={handleToggleSymptomQuality}
          onTogglePainfulRomRange={handleTogglePainfulRomRange}
          onChangeDailyNote={handleChangeDailyNote}
        />
      )}

      {step === 4 && (
        <Step4ReviewSubmit
          language={language}
          plugin={plugin}
          redFlagFever={Boolean(redFlagFever)}
          redFlagSevereNightPain={Boolean(redFlagSevereNightPain)}
          acuteSwellingWarmth={Boolean(acuteSwellingWarmth)}
          vitalSigns={clientVitalSignsDraftToValue(vitalSignsDraft)}
          painZones={painZones}
          painZonesBySide={painZonesBySide}
          bodyChartFindings={bodyChartFindings}
          noPainSelected={noPainSelected}
          nprs={nprs}
          symptomQualities={symptomQualities}
          painfulRomRanges={painfulRomRanges}
          dailyNote={dailyNote}
          onJumpToStep={handleJumpToStep}
        />
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-[#991B1B] bg-[#FEF2F2] p-4 text-[1em] font-bold text-[#111827]"
        >
          {submitError}
        </div>
      )}

      {/* Clear Labeled Navigation / Submit Bar */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch gap-4 pt-1">
        <button
          id="btn-wizard-prev"
          type="button"
          onClick={handlePrevStep}
          disabled={isSubmitting}
          className="min-h-[56px] w-full sm:w-auto sm:min-w-[180px] rounded-2xl border-2 border-[#111827] bg-white px-5 py-3.5 text-[1.05em] font-bold text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-60 flex items-center justify-center gap-2.5 cursor-pointer"
          style={{ minHeight: "56px" }}
        >
          <span>
            {step === 1
              ? t(language, "common.cancel")
              : t(language, "common.back")}
          </span>
        </button>

        {step < 4 ? (
          <button
            id="btn-wizard-next"
            type="button"
            onClick={handleNextStep}
            className="min-h-[62px] w-full sm:flex-1 rounded-2xl bg-[#115E59] hover:bg-[#0F4C47] px-6 py-4 text-[1.15em] font-bold text-white shadow-md flex items-center justify-center gap-2.5 cursor-pointer"
            style={{ minHeight: "62px" }}
          >
            <span>{t(language, "common.next")}</span>
          </button>
        ) : (
          <button
            id="btn-submit-checkin"
            type="button"
            onClick={() => void handleSubmitCheckIn()}
            disabled={isSubmitting}
            className="min-h-[64px] w-full sm:flex-1 rounded-2xl bg-[#065F46] hover:bg-[#064E3B] disabled:opacity-70 px-6 py-4 text-[1.15em] font-bold text-white shadow-md flex items-center justify-center gap-3 cursor-pointer"
            style={{ minHeight: "64px" }}
          >
            <CheckCircle2 className="h-7 w-7 shrink-0" aria-hidden="true" />
            <span>
              {isSubmitting
                ? language === "th"
                  ? "กำลังบันทึกข้อมูล..."
                  : "Saving..."
                : t(language, "client.wizard.submit")}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
