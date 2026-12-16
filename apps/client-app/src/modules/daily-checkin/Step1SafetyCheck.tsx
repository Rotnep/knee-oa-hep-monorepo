import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HeartPulse,
  Info,
  ShieldAlert,
} from "lucide-react";
import {
  evaluateVitalSigns,
  normalizeVitalSigns,
  type PTVitalSigns,
} from "@knee-oa/core-engine";
import { t, type Language } from "@knee-oa/ui-tokens";

export interface ClientVitalSignsDraft {
  bp_systolic: string;
  bp_diastolic: string;
  heart_rate_bpm: string;
  temp_c: string;
  spo2_pct: string;
  resp_rate_bpm: string;
}

export const EMPTY_CLIENT_VITAL_SIGNS_DRAFT: ClientVitalSignsDraft = {
  bp_systolic: "",
  bp_diastolic: "",
  heart_rate_bpm: "",
  temp_c: "",
  spo2_pct: "",
  resp_rate_bpm: "",
};

export function clientVitalSignsValueToDraft(
  vitals?: PTVitalSigns | null
): ClientVitalSignsDraft {
  if (!vitals) return { ...EMPTY_CLIENT_VITAL_SIGNS_DRAFT };
  return {
    bp_systolic: vitals.bp_systolic != null ? String(vitals.bp_systolic) : "",
    bp_diastolic:
      vitals.bp_diastolic != null ? String(vitals.bp_diastolic) : "",
    heart_rate_bpm:
      vitals.heart_rate_bpm != null ? String(vitals.heart_rate_bpm) : "",
    temp_c: vitals.temp_c != null ? String(vitals.temp_c) : "",
    spo2_pct: vitals.spo2_pct != null ? String(vitals.spo2_pct) : "",
    resp_rate_bpm:
      vitals.resp_rate_bpm != null ? String(vitals.resp_rate_bpm) : "",
  };
}

function parseOptionalNumericInput(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed === "") return undefined;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : NaN;
}

export function validateClientVitalSignsDraft(
  draft: ClientVitalSignsDraft,
  language: Language
): string[] {
  const errors: string[] = [];
  const sbp = parseOptionalNumericInput(draft.bp_systolic);
  const dbp = parseOptionalNumericInput(draft.bp_diastolic);
  const hr = parseOptionalNumericInput(draft.heart_rate_bpm);
  const temp = parseOptionalNumericInput(draft.temp_c);
  const spo2 = parseOptionalNumericInput(draft.spo2_pct);
  const rr = parseOptionalNumericInput(draft.resp_rate_bpm);

  if (sbp !== undefined && (Number.isNaN(sbp) || sbp < 50 || sbp > 260)) {
    errors.push(
      language === "th"
        ? "ความดันตัวบนควรอยู่ระหว่าง 50–260 mmHg"
        : "Systolic BP must be between 50 and 260 mmHg."
    );
  }
  if (dbp !== undefined && (Number.isNaN(dbp) || dbp < 30 || dbp > 160)) {
    errors.push(
      language === "th"
        ? "ความดันตัวล่างควรอยู่ระหว่าง 30–160 mmHg"
        : "Diastolic BP must be between 30 and 160 mmHg."
    );
  }
  if (hr !== undefined && (Number.isNaN(hr) || hr < 25 || hr > 220)) {
    errors.push(
      language === "th"
        ? "ชีพจรควรอยู่ระหว่าง 25–220 ครั้ง/นาที"
        : "Heart rate must be between 25 and 220 bpm."
    );
  }
  if (temp !== undefined && (Number.isNaN(temp) || temp < 34 || temp > 43)) {
    errors.push(
      language === "th"
        ? "อุณหภูมิร่างกายควรอยู่ระหว่าง 34–43 °C"
        : "Temperature must be between 34 and 43 °C."
    );
  }
  if (spo2 !== undefined && (Number.isNaN(spo2) || spo2 < 50 || spo2 > 100)) {
    errors.push(
      language === "th"
        ? "ออกซิเจนปลายนิ้วควรอยู่ระหว่าง 50–100%"
        : "SpO₂ must be between 50% and 100%."
    );
  }
  if (rr !== undefined && (Number.isNaN(rr) || rr < 6 || rr > 50)) {
    errors.push(
      language === "th"
        ? "อัตราการหายใจควรอยู่ระหว่าง 6–50 ครั้ง/นาที"
        : "Respiratory rate must be between 6 and 50 breaths/min."
    );
  }
  return errors;
}

export function clientVitalSignsDraftToValue(
  draft: ClientVitalSignsDraft
): PTVitalSigns | undefined {
  const sbp = parseOptionalNumericInput(draft.bp_systolic);
  const dbp = parseOptionalNumericInput(draft.bp_diastolic);
  const hr = parseOptionalNumericInput(draft.heart_rate_bpm);
  const temp = parseOptionalNumericInput(draft.temp_c);
  const spo2 = parseOptionalNumericInput(draft.spo2_pct);
  const rr = parseOptionalNumericInput(draft.resp_rate_bpm);

  const raw: PTVitalSigns = {
    ...(sbp !== undefined && !Number.isNaN(sbp) ? { bp_systolic: sbp } : {}),
    ...(dbp !== undefined && !Number.isNaN(dbp) ? { bp_diastolic: dbp } : {}),
    ...(hr !== undefined && !Number.isNaN(hr) ? { heart_rate_bpm: hr } : {}),
    ...(temp !== undefined && !Number.isNaN(temp) ? { temp_c: temp } : {}),
    ...(spo2 !== undefined && !Number.isNaN(spo2) ? { spo2_pct: spo2 } : {}),
    ...(rr !== undefined && !Number.isNaN(rr) ? { resp_rate_bpm: rr } : {}),
  };

  return normalizeVitalSigns(raw) ?? undefined;
}

export function countDraftVitalSigns(draft: ClientVitalSignsDraft): number {
  return [
    draft.bp_systolic,
    draft.bp_diastolic,
    draft.heart_rate_bpm,
    draft.temp_c,
    draft.spo2_pct,
    draft.resp_rate_bpm,
  ].filter((v) => v.trim() !== "").length;
}

export interface Step1SafetyCheckProps {
  language: Language;
  redFlagFever: boolean | null;
  redFlagSevereNightPain: boolean | null;
  acuteSwellingWarmth: boolean | null;
  vitalSignsDraft?: ClientVitalSignsDraft;
  vitalSignsErrors?: string[];
  stepError?: string | null;
  onChangeFever: (value: boolean) => void;
  onChangeNightPain: (value: boolean) => void;
  onChangeSwelling: (value: boolean) => void;
  onChangeVitalSignsDraft?: (next: ClientVitalSignsDraft) => void;
}

interface SafetyQuestionCardProps {
  questionNumber: number;
  question: string;
  helpText: string;
  value: boolean | null;
  noButtonId: string;
  yesButtonId: string;
  language: Language;
  alertKind: "red_flag" | "precaution";
  alertText: string;
  onChange: (value: boolean) => void;
}

function SafetyQuestionCard({
  questionNumber,
  question,
  helpText,
  value,
  noButtonId,
  yesButtonId,
  language,
  alertKind,
  alertText,
  onChange,
}: SafetyQuestionCardProps): React.JSX.Element {
  const noSelected = value === false;
  const yesSelected = value === true;

  return (
    <div
      className={`rounded-2xl border-2 bg-white p-5 shadow-sm sm:p-6 flex flex-col gap-4 ${
        yesSelected
          ? alertKind === "red_flag"
            ? "border-[#991B1B]"
            : "border-[#92400E]"
          : noSelected
            ? "border-[#047857]"
            : "border-[#D1D5DB]"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#115E59] text-[1em] font-bold text-white"
        >
          {questionNumber}
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className="text-[1.15em] font-bold leading-[1.5] text-[#111827] break-words">
            {question}
          </h3>
          <p className="text-[1em] font-normal leading-[1.6] text-[#1F2937] break-words">
            {helpText}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <button
          id={noButtonId}
          type="button"
          aria-pressed={noSelected}
          onClick={() => onChange(false)}
          className={`min-h-[56px] w-full rounded-2xl px-4 py-3.5 text-[1.05em] font-bold flex items-center justify-center gap-2.5 cursor-pointer ${
            noSelected
              ? "border-[2.5px] border-[#064E3B] bg-[#065F46] text-white"
              : "border-2 border-[#065F46] bg-white text-[#065F46]"
          }`}
          style={{ minHeight: "56px" }}
        >
          <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>{t(language, "common.no")}</span>
        </button>

        <button
          id={yesButtonId}
          type="button"
          aria-pressed={yesSelected}
          onClick={() => onChange(true)}
          className={`min-h-[56px] w-full rounded-2xl px-4 py-3.5 text-[1.05em] font-bold flex items-center justify-center gap-2.5 cursor-pointer ${
            yesSelected
              ? "border-[2.5px] border-[#7F1D1D] bg-[#991B1B] text-white"
              : "border-2 border-[#991B1B] bg-white text-[#991B1B]"
          }`}
          style={{ minHeight: "56px" }}
        >
          <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>{t(language, "common.yes")}</span>
        </button>
      </div>

      {yesSelected && (
        <div
          role="status"
          className={`flex items-start gap-3 rounded-xl border-2 p-4 text-[1em] font-semibold leading-[1.6] text-[#111827] ${
            alertKind === "red_flag"
              ? "border-[#991B1B] bg-[#FEF2F2]"
              : "border-[#92400E] bg-[#FFFBEB]"
          }`}
        >
          {alertKind === "red_flag" ? (
            <ShieldAlert
              className="mt-0.5 h-6 w-6 shrink-0 text-[#991B1B]"
              aria-hidden="true"
            />
          ) : (
            <Info
              className="mt-0.5 h-6 w-6 shrink-0 text-[#92400E]"
              aria-hidden="true"
            />
          )}
          <span className="min-w-0 break-words">{alertText}</span>
        </div>
      )}
    </div>
  );
}

export function Step1SafetyCheck({
  language,
  redFlagFever,
  redFlagSevereNightPain,
  acuteSwellingWarmth,
  vitalSignsDraft,
  vitalSignsErrors,
  stepError,
  onChangeFever,
  onChangeNightPain,
  onChangeSwelling,
  onChangeVitalSignsDraft,
}: Step1SafetyCheckProps): React.JSX.Element {
  const activeDraft = vitalSignsDraft ?? EMPTY_CLIENT_VITAL_SIGNS_DRAFT;
  const filledCount = countDraftVitalSigns(activeDraft);
  const [vitalsExpanded, setVitalsExpanded] = React.useState<boolean>(
    () => filledCount > 0 || Boolean(vitalSignsErrors && vitalSignsErrors.length > 0)
  );

  React.useEffect(() => {
    if (filledCount > 0 || (vitalSignsErrors && vitalSignsErrors.length > 0)) {
      setVitalsExpanded(true);
    }
  }, [filledCount, vitalSignsErrors]);

  const parsedVitals = React.useMemo(
    () => clientVitalSignsDraftToValue(activeDraft),
    [activeDraft]
  );
  const liveErrors = React.useMemo(
    () =>
      vitalSignsErrors && vitalSignsErrors.length > 0
        ? vitalSignsErrors
        : validateClientVitalSignsDraft(activeDraft, language),
    [vitalSignsErrors, activeDraft, language]
  );
  const liveEval = React.useMemo(
    () => evaluateVitalSigns(parsedVitals ?? null),
    [parsedVitals]
  );

  const updateVitalField = (
    key: keyof ClientVitalSignsDraft,
    value: string
  ): void => {
    if (!onChangeVitalSignsDraft) return;
    onChangeVitalSignsDraft({
      ...activeDraft,
      [key]: value,
    });
  };

  return (
    <section
      aria-labelledby="step1-heading"
      data-testid="wizard-step-1"
      className="flex flex-col gap-4"
    >
      <div className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 space-y-2">
        <h2
          id="step1-heading"
          className="text-[1.35em] font-bold leading-[1.45] text-[#111827]"
        >
          {t(language, "client.wizard.step1.title")}
        </h2>
        <p className="text-[1em] font-normal leading-[1.6] text-[#1F2937]">
          {t(language, "client.wizard.step1.subtitle")}
        </p>
      </div>

      {stepError && (
        <div
          id="checkin-step1-error"
          data-testid="checkin-step1-error"
          role="alert"
          className="rounded-2xl border-2 border-[#991B1B] bg-[#FEF2F2] p-4 text-[1em] font-bold text-[#991B1B]"
        >
          {stepError}
        </div>
      )}

      <SafetyQuestionCard
        questionNumber={1}
        question={t(language, "client.wizard.step1.fever.question")}
        helpText={t(language, "client.wizard.step1.fever.help")}
        value={redFlagFever}
        noButtonId="btn-fever-no"
        yesButtonId="btn-fever-yes"
        language={language}
        alertKind="red_flag"
        alertText={
          language === "th"
            ? "บันทึกว่ามีไข้แล้ว — เพื่อความปลอดภัย ระบบจะแนะนำให้งดออกกำลังกายวันนี้และพักผ่อนให้หายดีก่อน"
            : "Fever noted — for your safety, today's plan will pause home exercises so you can rest."
        }
        onChange={onChangeFever}
      />

      <SafetyQuestionCard
        questionNumber={2}
        question={t(language, "client.wizard.step1.nightPain.question")}
        helpText={t(language, "client.wizard.step1.nightPain.help")}
        value={redFlagSevereNightPain}
        noButtonId="btn-night-pain-no"
        yesButtonId="btn-night-pain-yes"
        language={language}
        alertKind="red_flag"
        alertText={
          language === "th"
            ? "บันทึกอาการปวดกลางคืนแล้ว — เพื่อความปลอดภัย ระบบจะแนะนำให้งดออกกำลังกายและปรึกษานักกายภาพบำบัดหรือแพทย์"
            : "Severe night pain noted — for your safety, today's plan will pause exercises and prompt you to contact your PT or doctor."
        }
        onChange={onChangeNightPain}
      />

      <SafetyQuestionCard
        questionNumber={3}
        question={t(language, "client.wizard.step1.swelling.question")}
        helpText={t(language, "client.wizard.step1.swelling.help")}
        value={acuteSwellingWarmth}
        noButtonId="btn-swelling-no"
        yesButtonId="btn-swelling-yes"
        language={language}
        alertKind="precaution"
        alertText={
          language === "th"
            ? "บันทึกอาการบวม/อุ่นร้อนแล้ว — ระบบจะปรับลดท่าฝึกให้อยู่ในระดับเบามาก (ระดับ 1) และแจ้งนักกายภาพบำบัด"
            : "Swelling or warmth noted — exercises will be kept to gentle Tier 1 rest/unloaded drills and your PT will be notified."
        }
        onChange={onChangeSwelling}
      />

      {/* Optional Daily Vital Signs Card */}
      <div
        data-testid="client-vitals-card"
        className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 flex flex-col gap-4"
      >
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F0FDFA] border-2 border-[#0F766E] text-[#115E59]"
          >
            <HeartPulse className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="text-[1.15em] font-bold leading-[1.45] text-[#111827] break-words">
              {t(language, "client.vitals.sectionTitle")}
            </h3>
            <p className="text-[0.95em] font-normal leading-[1.55] text-[#374151] break-words">
              {t(language, "client.vitals.sectionHint")}
            </p>
          </div>
        </div>

        <button
          id="btn-toggle-client-vitals"
          type="button"
          aria-expanded={vitalsExpanded}
          onClick={() => setVitalsExpanded((prev) => !prev)}
          className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border-2 border-[#0F766E] bg-[#F0FDFA] px-4 py-3 text-left text-[1.05em] font-bold text-[#115E59] hover:bg-[#CCFBF1] cursor-pointer"
          style={{ minHeight: "56px" }}
        >
          <span className="min-w-0 break-words">
            {vitalsExpanded
              ? t(language, "client.vitals.collapseBtn")
              : t(language, "client.vitals.expandBtn")}
          </span>
          {vitalsExpanded ? (
            <ChevronUp className="h-6 w-6 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-6 w-6 shrink-0" aria-hidden="true" />
          )}
        </button>

        {vitalsExpanded && (
          <div className="space-y-4 pt-1">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="input-client-bp-sys"
                  className="mb-1.5 block text-[1em] font-bold text-[#111827]"
                >
                  {t(language, "client.vitals.bpSystolic")}
                </label>
                <input
                  id="input-client-bp-sys"
                  type="number"
                  inputMode="numeric"
                  min={50}
                  max={260}
                  step={1}
                  value={activeDraft.bp_systolic}
                  onChange={(e) => updateVitalField("bp_systolic", e.target.value)}
                  placeholder={language === "th" ? "เช่น 120" : "e.g. 120"}
                  className="min-h-[56px] w-full rounded-xl border-2 border-[#9CA3AF] bg-white px-4 py-3 text-[1.05em] font-semibold text-[#111827]"
                />
              </div>

              <div>
                <label
                  htmlFor="input-client-bp-dia"
                  className="mb-1.5 block text-[1em] font-bold text-[#111827]"
                >
                  {t(language, "client.vitals.bpDiastolic")}
                </label>
                <input
                  id="input-client-bp-dia"
                  type="number"
                  inputMode="numeric"
                  min={30}
                  max={160}
                  step={1}
                  value={activeDraft.bp_diastolic}
                  onChange={(e) =>
                    updateVitalField("bp_diastolic", e.target.value)
                  }
                  placeholder={language === "th" ? "เช่น 80" : "e.g. 80"}
                  className="min-h-[56px] w-full rounded-xl border-2 border-[#9CA3AF] bg-white px-4 py-3 text-[1.05em] font-semibold text-[#111827]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="input-client-hr"
                  className="mb-1.5 block text-[1em] font-bold text-[#111827]"
                >
                  {t(language, "client.vitals.hr")}
                </label>
                <input
                  id="input-client-hr"
                  type="number"
                  inputMode="numeric"
                  min={25}
                  max={220}
                  step={1}
                  value={activeDraft.heart_rate_bpm}
                  onChange={(e) =>
                    updateVitalField("heart_rate_bpm", e.target.value)
                  }
                  placeholder={language === "th" ? "เช่น 72" : "e.g. 72"}
                  className="min-h-[56px] w-full rounded-xl border-2 border-[#9CA3AF] bg-white px-4 py-3 text-[1.05em] font-semibold text-[#111827]"
                />
              </div>

              <div>
                <label
                  htmlFor="input-client-temp"
                  className="mb-1.5 block text-[1em] font-bold text-[#111827]"
                >
                  {t(language, "client.vitals.temp")}
                </label>
                <input
                  id="input-client-temp"
                  type="number"
                  inputMode="decimal"
                  min={34}
                  max={43}
                  step={0.1}
                  value={activeDraft.temp_c}
                  onChange={(e) => updateVitalField("temp_c", e.target.value)}
                  placeholder={language === "th" ? "เช่น 36.6" : "e.g. 36.6"}
                  className="min-h-[56px] w-full rounded-xl border-2 border-[#9CA3AF] bg-white px-4 py-3 text-[1.05em] font-semibold text-[#111827]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="input-client-spo2"
                  className="mb-1.5 block text-[1em] font-bold text-[#111827]"
                >
                  {t(language, "client.vitals.spo2")}
                </label>
                <input
                  id="input-client-spo2"
                  type="number"
                  inputMode="numeric"
                  min={50}
                  max={100}
                  step={1}
                  value={activeDraft.spo2_pct}
                  onChange={(e) => updateVitalField("spo2_pct", e.target.value)}
                  placeholder={language === "th" ? "เช่น 98" : "e.g. 98"}
                  className="min-h-[56px] w-full rounded-xl border-2 border-[#9CA3AF] bg-white px-4 py-3 text-[1.05em] font-semibold text-[#111827]"
                />
              </div>

              <div>
                <label
                  htmlFor="input-client-rr"
                  className="mb-1.5 block text-[1em] font-bold text-[#111827]"
                >
                  {t(language, "client.vitals.rr")}
                </label>
                <input
                  id="input-client-rr"
                  type="number"
                  inputMode="numeric"
                  min={6}
                  max={50}
                  step={1}
                  value={activeDraft.resp_rate_bpm}
                  onChange={(e) =>
                    updateVitalField("resp_rate_bpm", e.target.value)
                  }
                  placeholder={language === "th" ? "เช่น 16" : "e.g. 16"}
                  className="min-h-[56px] w-full rounded-xl border-2 border-[#9CA3AF] bg-white px-4 py-3 text-[1.05em] font-semibold text-[#111827]"
                />
              </div>
            </div>

            {liveErrors.length > 0 && (
              <div
                role="alert"
                data-testid="client-vitals-validation-error"
                className="rounded-xl border-2 border-[#991B1B] bg-[#FEF2F2] p-4 text-[1em] font-semibold text-[#111827] space-y-1"
              >
                <div className="flex items-center gap-2 font-bold text-[#991B1B]">
                  <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{t(language, "client.vitals.validationError")}</span>
                </div>
                <ul className="list-disc pl-5 text-[0.95em]">
                  {liveErrors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {liveErrors.length === 0 && liveEval.status !== "not_measured" && (
              <div
                role="status"
                data-testid="client-vitals-live-status"
                className={`rounded-xl border-2 p-4 text-[1em] font-semibold leading-[1.55] text-[#111827] space-y-1.5 ${
                  liveEval.status === "danger"
                    ? "border-[#991B1B] bg-[#FEF2F2]"
                    : liveEval.status === "caution"
                      ? "border-[#92400E] bg-[#FFFBEB]"
                      : "border-[#065F46] bg-[#ECFDF5]"
                }`}
              >
                <div className="flex items-start gap-2.5 font-bold">
                  {liveEval.status === "danger" ? (
                    <ShieldAlert
                      className="mt-0.5 h-6 w-6 shrink-0 text-[#991B1B]"
                      aria-hidden="true"
                    />
                  ) : liveEval.status === "caution" ? (
                    <AlertTriangle
                      className="mt-0.5 h-6 w-6 shrink-0 text-[#92400E]"
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCircle2
                      className="mt-0.5 h-6 w-6 shrink-0 text-[#065F46]"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {t(language, `client.vitals.status.${liveEval.status}`)}
                  </span>
                </div>
                {(liveEval.danger_flags.length > 0 ||
                  liveEval.caution_flags.length > 0) && (
                  <ul className="list-disc pl-6 text-[0.95em] space-y-1">
                    {liveEval.danger_flags.map((f, i) => (
                      <li key={`d-${i}`}>
                        {language === "th" ? f.message_th : f.message_en}
                      </li>
                    ))}
                    {liveEval.caution_flags.map((f, i) => (
                      <li key={`c-${i}`}>
                        {language === "th" ? f.message_th : f.message_en}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
