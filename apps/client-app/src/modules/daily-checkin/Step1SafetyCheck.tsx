import * as React from "react";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import { t, type Language } from "@knee-oa/ui-tokens";

export interface Step1SafetyCheckProps {
  language: Language;
  redFlagFever: boolean;
  redFlagSevereNightPain: boolean;
  acuteSwellingWarmth: boolean;
  onChangeFever: (value: boolean) => void;
  onChangeNightPain: (value: boolean) => void;
  onChangeSwelling: (value: boolean) => void;
}

interface SafetyQuestionCardProps {
  questionNumber: number;
  question: string;
  helpText: string;
  value: boolean;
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
  const noSelected = !value;
  const yesSelected = value;

  return (
    <div
      className="rounded-2xl border-2 bg-white p-5 shadow-sm sm:p-6 flex flex-col gap-4"
      style={{
        borderColor: yesSelected
          ? alertKind === "red_flag"
            ? "#991B1B"
            : "#92400E"
          : "#D1D5DB",
      }}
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
          className="min-h-[56px] w-full rounded-2xl px-4 py-3.5 text-[1.05em] font-bold flex items-center justify-center gap-2.5 cursor-pointer"
          style={{
            minHeight: "56px",
            backgroundColor: noSelected ? "#065F46" : "#FFFFFF",
            color: noSelected ? "#FFFFFF" : "#065F46",
            border: noSelected ? "2.5px solid #064E3B" : "2px solid #065F46",
          }}
        >
          <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>{t(language, "common.no")}</span>
        </button>

        <button
          id={yesButtonId}
          type="button"
          aria-pressed={yesSelected}
          onClick={() => onChange(true)}
          className="min-h-[56px] w-full rounded-2xl px-4 py-3.5 text-[1.05em] font-bold flex items-center justify-center gap-2.5 cursor-pointer"
          style={{
            minHeight: "56px",
            backgroundColor: yesSelected ? "#991B1B" : "#FFFFFF",
            color: yesSelected ? "#FFFFFF" : "#991B1B",
            border: yesSelected ? "2.5px solid #7F1D1D" : "2px solid #991B1B",
          }}
        >
          <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>{t(language, "common.yes")}</span>
        </button>
      </div>

      {yesSelected && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border-2 p-4 text-[1em] font-semibold leading-[1.6] text-[#111827]"
          style={{
            backgroundColor: alertKind === "red_flag" ? "#FEF2F2" : "#FFFBEB",
            borderColor: alertKind === "red_flag" ? "#991B1B" : "#92400E",
          }}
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
  onChangeFever,
  onChangeNightPain,
  onChangeSwelling,
}: Step1SafetyCheckProps): React.JSX.Element {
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
    </section>
  );
}
