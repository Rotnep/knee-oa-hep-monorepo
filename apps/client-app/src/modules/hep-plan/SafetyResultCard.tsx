import * as React from "react";
import {
  AlertTriangle,
  ClipboardPlus,
  PencilLine,
  PhoneCall,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import type { InferenceResult } from "@knee-oa/core-engine";
import { STATUS_LABELS, formatDisplayDate, t, type Language } from "@knee-oa/ui-tokens";

export interface EmptyHepStateProps {
  todayDate: string;
  language: Language;
  onStartCheckIn: () => void;
}

export function EmptyHepStateCard({
  todayDate,
  language,
  onStartCheckIn,
}: EmptyHepStateProps): React.ReactElement {
  return (
    <section
      data-testid="hep-empty-card"
      data-status="PENDING_CHECKIN"
      aria-labelledby="hep-empty-heading"
      className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 sm:p-6 shadow-xs space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#CBD5E1] bg-[#F1F5F9] px-4 py-2 font-bold text-[#111827] text-[1em]">
          {language === "th"
            ? STATUS_LABELS.PENDING_CHECKIN.client_label_th
            : STATUS_LABELS.PENDING_CHECKIN.client_label_en}
        </span>
        <span className="font-semibold text-[#374151] text-[1em]">
          {formatDisplayDate(todayDate, language, { style: "long" })}
        </span>
      </div>

      <div className="flex items-start gap-4">
        <div
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]"
        >
          <ClipboardPlus className="h-8 w-8" />
        </div>
        <div className="min-w-0 space-y-2">
          <h2
            id="hep-empty-heading"
            className="font-bold text-[#111827] text-[1.35em] leading-[1.35]"
          >
            {t(language, "client.hep.emptyTitle")}
          </h2>
          <p className="text-[#374151] text-[1em] leading-[1.6]">
            {t(language, "client.hep.emptyBody")}
          </p>
        </div>
      </div>

      <button
        id="btn-start-checkin-from-hep"
        type="button"
        onClick={onStartCheckIn}
        className="flex min-h-[64px] w-full items-center justify-center gap-3 rounded-2xl bg-[#0F766E] px-6 py-4 font-bold text-white text-[1.1em] shadow-sm transition-colors hover:bg-[#115E59] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#111827] cursor-pointer"
      >
        <ClipboardPlus className="h-6 w-6 shrink-0" aria-hidden="true" />
        <span>
          {language === "th"
            ? "เริ่มบันทึกอาการวันนี้"
            : "Start Today's Check-In"}
        </span>
      </button>
    </section>
  );
}

export interface SafetyAlertCardProps {
  status: "LOCK_HEP" | "REFER_PT_REASSESS";
  inference: InferenceResult;
  todayDate: string;
  language: Language;
  onEditCheckIn: () => void;
}

export function SafetyAlertCard({
  status,
  inference,
  todayDate,
  language,
  onEditCheckIn,
}: SafetyAlertCardProps): React.ReactElement {
  const isLock = status === "LOCK_HEP";
  const { safety_gate } = inference;

  const triggers =
    language === "th" ? safety_gate.triggers_th : safety_gate.triggers_en;
  const guidance =
    language === "th" ? safety_gate.guidance_th : safety_gate.guidance_en;
  const swellingMessage =
    language === "th"
      ? safety_gate.precaution_message_th
      : safety_gate.precaution_message_en;

  const isNoSafeMatch =
    safety_gate.rule_triggered === "high_pain_no_safe_exercise" ||
    safety_gate.rule_triggered === "no_suitable_exercise";

  const title =
    safety_gate.rule_triggered === "pt_clinical_hold"
      ? language === "th"
        ? "นักกายภาพบำบัดแนะนำให้พักการออกกำลังกายชั่วคราว"
        : "Your Physical Therapist Placed Exercises on Hold"
      : safety_gate.rule_triggered === "vital_sign_red_flag"
        ? language === "th"
          ? "สัญญาณชีพวันนี้ยังไม่พร้อมออกกำลังกาย"
          : "Vital Signs Require Rest Today"
        : safety_gate.rule_triggered === "surgical_red_flag"
          ? language === "th"
            ? "พบอาการหลังผ่าตัดที่ต้องให้แพทย์หรือนักกายภาพฯ ตรวจ"
            : "Post-Surgical Warning Signs Detected"
          : isNoSafeMatch
            ? language === "th"
              ? "วันนี้ยังไม่มีท่าฝึกที่เหมาะและปลอดภัย — แนะนำให้พักเข่าก่อน"
              : "No Safe Exercise Match Today — Rest Recommended"
            : isLock
              ? t(language, "client.lock.title")
              : t(language, "client.refer.title");
  const subtitle =
    safety_gate.rule_triggered === "pt_clinical_hold"
      ? language === "th"
        ? "กรุณาพักข้อเข่าตามคำสั่งนักกายภาพบำบัดและรอตรวจติดตามอาการในครั้งถัดไป"
        : "Please rest your knee as advised by your physical therapist before resuming."
      : safety_gate.rule_triggered === "vital_sign_red_flag"
        ? language === "th"
          ? "สัญญาณชีพอยู่ในเกณฑ์ที่ควรพักและปรึกษาแพทย์หรือพยาบาลผู้ดูแล"
          : "Current vital signs are outside safe exercise range. Please rest and notify your care team."
        : safety_gate.rule_triggered === "surgical_red_flag"
          ? language === "th"
            ? "กรุณางดการฝึกและติดต่อแพทย์หรือนักกายภาพบำบัดเพื่อประเมินแผลหรืออาการบวม"
            : "Please pause home exercises and contact your surgical or PT care team promptly."
          : isNoSafeMatch
            ? language === "th"
              ? "เพื่อไม่ให้ฝืนข้อเข่าหรือกระตุ้นอาการเจ็บ ระบบจึงแนะนำให้พักในวันนี้และแจ้งนักกายภาพบำบัดเพื่อปรับท่าฝึก"
              : "To protect your knee from aggravating pain, rest is advised today. Let your physical therapist adjust your plan."
            : isLock
              ? t(language, "client.lock.subtitle")
              : t(language, "client.refer.subtitle");
  const triggersLabel = isLock
    ? t(language, "client.lock.triggersLabel")
    : t(language, "client.refer.triggersLabel");
  const actionBody = isLock
    ? t(language, "client.lock.actionBody")
    : t(language, "client.refer.actionBody");

  const cardClasses = isLock
    ? "border-[3px] border-[#B91C1C] bg-[#FEF2F2]"
    : "border-[3px] border-[#B45309] bg-[#FFFBEB]";

  const accentBadgeClasses = isLock
    ? "border-2 border-[#B91C1C] bg-[#B91C1C] text-white"
    : "border-2 border-[#B45309] bg-[#B45309] text-white";

  const headingTextClass = isLock ? "text-[#7F1D1D]" : "text-[#78350F]";
  const innerBorderClass = isLock ? "border-[#B91C1C]" : "border-[#B45309]";

  return (
    <section
      data-testid={`safety-alert-${status}`}
      data-status={status}
      role="alert"
      aria-labelledby="safety-alert-heading"
      className={`rounded-2xl p-5 sm:p-6 shadow-sm space-y-5 ${cardClasses}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <span
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-bold text-[1em] ${accentBadgeClasses}`}
        >
          {isLock ? (
            <ShieldAlert className="h-6 w-6 shrink-0" aria-hidden="true" />
          ) : (
            <Stethoscope className="h-6 w-6 shrink-0" aria-hidden="true" />
          )}
          <span>
            {isLock
              ? language === "th"
                ? STATUS_LABELS.LOCK_HEP.client_label_th
                : STATUS_LABELS.LOCK_HEP.client_label_en
              : language === "th"
                ? STATUS_LABELS.REFER_PT_REASSESS.client_label_th
                : STATUS_LABELS.REFER_PT_REASSESS.client_label_en}
          </span>
        </span>
        <span className="font-semibold text-[#111827] text-[1em]">
          {formatDisplayDate(todayDate, language, { style: "long" })}
        </span>
      </div>

      <div className="space-y-2">
        <h2
          id="safety-alert-heading"
          className={`font-bold text-[1.45em] leading-[1.3] ${headingTextClass}`}
        >
          {title}
        </h2>
        <p className="font-medium text-[#111827] text-[1.05em] leading-[1.6]">
          {subtitle}
        </p>
      </div>

      {triggers.length > 0 && (
        <div
          className={`rounded-xl border-2 bg-white p-4 sm:p-5 space-y-3 ${innerBorderClass}`}
        >
          <h3 className={`font-bold text-[1em] ${headingTextClass}`}>
            {triggersLabel}
          </h3>
          <ul className="space-y-2.5" data-testid="safety-triggers-list">
            {triggers.map((trigger, idx) => (
              <li
                key={`${idx}-${trigger}`}
                className="flex items-start gap-3 font-semibold text-[#111827] text-[1em] leading-[1.5]"
              >
                <AlertTriangle
                  className={`mt-1 h-5 w-5 shrink-0 ${headingTextClass}`}
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">{trigger}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {guidance && (
        <div
          className={`rounded-xl border-2 bg-white p-4 sm:p-5 space-y-2 ${innerBorderClass}`}
        >
          <p className="font-semibold text-[#111827] text-[1em] leading-[1.6]">
            {guidance}
          </p>
        </div>
      )}

      {safety_gate.precaution_acute_swelling && (
        <div className="rounded-xl border-2 border-[#B45309] bg-[#FFFBEB] p-4 sm:p-5 space-y-1.5">
          <p className="font-bold text-[#78350F] text-[1em]">
            {t(language, "client.hep.swellingNoticeTitle")}
          </p>
          <p className="text-[#111827] text-[1em] leading-[1.6]">
            {safety_gate.status === "CLEARED"
              ? swellingMessage
              : language === "th"
                ? "งดท่าออกกำลังกายทุกชนิดชั่วคราว แนะนำพักเข่า ยกขาสูง ประคบเย็น และติดต่อนักกายภาพบำบัดหรือแพทย์"
                : "All exercises are paused today. Rest your knee, elevate the leg, apply a cold pack if advised, and contact your clinician."}
          </p>
        </div>
      )}

      <div
        className={`rounded-xl border-2 bg-white p-4 sm:p-5 space-y-2 ${innerBorderClass}`}
      >
        <div className="flex items-center gap-2.5">
          <PhoneCall
            className={`h-6 w-6 shrink-0 ${headingTextClass}`}
            aria-hidden="true"
          />
          <h3 className={`font-bold text-[1.05em] ${headingTextClass}`}>
            {isLock
              ? t(language, "client.lock.actionTitle")
              : language === "th"
                ? "คำแนะนำถัดไป"
                : "What to Do Next"}
          </h3>
        </div>
        <p className="text-[#111827] text-[1em] leading-[1.6]">{actionBody}</p>
      </div>

      <button
        id="btn-edit-checkin-from-hep"
        type="button"
        onClick={onEditCheckIn}
        className="flex min-h-[56px] w-full items-center justify-center gap-3 rounded-2xl border-2 border-[#111827] bg-white px-5 py-3.5 font-bold text-[#111827] text-[1em] transition-colors hover:bg-[#F3F4F6] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#111827] cursor-pointer"
      >
        <PencilLine className="h-6 w-6 shrink-0" aria-hidden="true" />
        <span>
          {language === "th"
            ? "แก้ไขอาการวันนี้"
            : t(language, "client.result.recheckButton")}
        </span>
      </button>
    </section>
  );
}
