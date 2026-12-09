import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { ClientDailyCheckIn, InferenceResult } from "@knee-oa/core-engine";
import { STATUS_LABELS, type Language } from "@knee-oa/ui-tokens";
import {
  formatClinicalStatus,
  formatClinicalUrgency,
  formatSafetyTriggerFactor,
} from "../../utils/clinicalFormatters";

export interface SafetyGatePanelProps {
  result: InferenceResult;
  checkIn: ClientDailyCheckIn;
  language: Language;
}

export function SafetyGatePanel({
  result,
  checkIn,
  language,
}: SafetyGatePanelProps): React.ReactElement {
  const { safety_gate: gate } = result;
  const statusMeta = STATUS_LABELS[gate.status];
  const isLock = gate.status === "LOCK_HEP";
  const isRefer = gate.status === "REFER_PT_REASSESS";

  const rawGuidance = language === "th" ? gate.guidance_th : gate.guidance_en;
  const guidance =
    rawGuidance && rawGuidance.includes(">=")
      ? isLock
        ? language === "th"
          ? "ควรงดออกกำลังกายด้วยตนเองชั่วคราว เนื่องจากพบสัญญาณเตือนสำคัญ กรุณาให้แพทย์หรือนักกายภาพบำบัดตรวจประเมินอาการก่อนเริ่มฝึก"
          : "Pause home exercises temporarily due to safety warning signs. Please evaluate clinically before resuming."
        : isRefer
          ? language === "th"
            ? "พบอาการชาหรือปวดร้าวลงขา ควรตรวจประเมินทางระบบประสาทและแยกโรคก่อนปรับโปรแกรมฝึก"
            : "Numbness or radiating leg pain reported. Perform a clinical neurological screen before continuing home exercises."
          : rawGuidance
      : rawGuidance;
  const precautionMsg =
    language === "th"
      ? gate.precaution_message_th
      : gate.precaution_message_en;

  const hasNumbOrRadiating =
    checkIn.symptom_qualities.includes("numb") ||
    checkIn.symptom_qualities.includes("radiating");

  const ruleChecks = [
    {
      id: "fever",
      label:
        language === "th" ? "มีไข้หรือตัวร้อนร่วมด้วย" : "Systemic Fever",
      value: checkIn.red_flag_fever
        ? language === "th"
          ? "พบอาการ"
          : "Present"
        : language === "th"
          ? "ไม่พบอาการ"
          : "Absent",
      triggered: checkIn.red_flag_fever,
      rule:
        language === "th"
          ? "สัญญาณอันตราย — งดฝึกชั่วคราว"
          : "Red Flag — Hold Exercise",
    },
    {
      id: "night_pain",
      label:
        language === "th"
          ? "ปวดเข่าตอนกลางคืนรุนแรง"
          : "Severe Night Pain",
      value: checkIn.red_flag_severe_night_pain
        ? language === "th"
          ? "พบอาการ"
          : "Present"
        : language === "th"
          ? "ไม่พบอาการ"
          : "Absent",
      triggered: checkIn.red_flag_severe_night_pain,
      rule:
        language === "th"
          ? "สัญญาณอันตราย — งดฝึกชั่วคราว"
          : "Red Flag — Hold Exercise",
    },
    {
      id: "nprs_7",
      label:
        language === "th"
          ? "ระดับความปวดตั้งแต่ 7 คะแนนขึ้นไป"
          : "Severe Pain Intensity (7/10 or higher)",
      value: `${checkIn.nprs}/10`,
      triggered: checkIn.nprs >= 7,
      rule:
        language === "th"
          ? "เกณฑ์งดฝึกชั่วคราว"
          : "Safety Hold Threshold",
    },
    {
      id: "neuro",
      label:
        language === "th"
          ? "อาการชาหรือปวดร้าวลงขา"
          : "Numbness or Radiating Leg Pain",
      value: hasNumbOrRadiating
        ? [
            checkIn.symptom_qualities.includes("numb")
              ? language === "th"
                ? "ชา"
                : "Numbness"
              : null,
            checkIn.symptom_qualities.includes("radiating")
              ? language === "th"
                ? "ปวดร้าวลงขา"
                : "Radiating"
              : null,
          ]
            .filter(Boolean)
            .join(", ")
        : language === "th"
          ? "ไม่พบอาการ"
          : "None",
      triggered: hasNumbOrRadiating,
      rule:
        language === "th"
          ? "ส่งนักกายภาพบำบัดประเมินซ้ำ"
          : "Clinician Reassessment Needed",
    },
    {
      id: "swelling",
      label:
        language === "th"
          ? "ข้อเข่าบวม แดง หรืออุ่นร้อนเฉียบพลัน"
          : "Acute Knee Swelling / Warmth",
      value: checkIn.acute_swelling_warmth
        ? language === "th"
          ? "พบอาการ"
          : "Present"
        : language === "th"
          ? "ไม่พบอาการ"
          : "Absent",
      triggered: checkIn.acute_swelling_warmth,
      rule:
        language === "th"
          ? "ข้อควรระวัง — จำกัดท่าฝึกไม่เกินระดับ 1"
          : "Precaution — Limit to Tier 1",
    },
  ];

  return (
    <section
      className={`rounded-xl border bg-white p-5 shadow-xs ${
        isLock
          ? "border-red-300"
          : isRefer
            ? "border-amber-300"
            : "border-slate-200"
      }`}
      data-testid="stage1-safety-gate-panel"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              gate.passed
                ? "bg-emerald-50 text-emerald-700"
                : isLock
                  ? "bg-red-50 text-red-600"
                  : "bg-amber-50 text-amber-600"
            }`}
          >
            {gate.passed ? (
              <ShieldCheck className="h-5 w-5" />
            ) : (
              <ShieldAlert className="h-5 w-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-900">
                {language === "th"
                  ? "การคัดกรองความปลอดภัยทางคลินิก"
                  : "Clinical Safety Screening"}
              </h3>
              <span
                data-testid="safety-gate-passed-badge"
                className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold"
                style={{
                  backgroundColor: statusMeta.bg,
                  color: statusMeta.text,
                  borderColor: statusMeta.border,
                }}
              >
                {formatClinicalStatus(gate.status, language)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {language === "th"
                ? "ตรวจสอบสัญญาณอันตรายทางคลินิกก่อนคัดเลือกท่ากายภาพบำบัดทุกครั้ง"
                : "Clinical red-flag and symptom checks always run before exercise selection."}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex w-fit items-center rounded-md border px-2.5 py-1 text-xs font-semibold ${
            gate.urgency === "URGENT"
              ? "border-red-200 bg-red-50 text-red-700"
              : gate.urgency === "MODERATE"
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          {language === "th" ? "ระดับความเร่งด่วน:" : "Clinical Priority:"}{" "}
          {formatClinicalUrgency(gate.urgency, language)}
        </span>
      </div>

      {/* Triggered Factors */}
      {gate.triggered_factors.length > 0 && (
        <div
          className={`mt-4 rounded-lg border p-3.5 ${
            isLock
              ? "border-red-200 bg-red-50/70"
              : "border-amber-200 bg-amber-50/70"
          }`}
          data-testid="safety-gate-triggers"
        >
          <div className="text-xs font-bold text-slate-800">
            {language === "th"
              ? "สัญญาณทางคลินิกที่ตรวจพบ"
              : "Detected Clinical Flags"}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {gate.triggered_factors.map((factor) => (
              <span
                key={factor}
                className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold ${
                  isLock
                    ? "border-red-300 bg-white text-red-700"
                    : "border-amber-300 bg-white text-amber-800"
                }`}
              >
                {formatSafetyTriggerFactor(factor, checkIn.nprs, language)}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Guidance Box */}
      <div
        className={`mt-4 rounded-lg border px-4 py-3 text-xs leading-relaxed ${
          isLock
            ? "border-red-200 bg-red-50 text-red-900"
            : isRefer
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : "border-emerald-200 bg-emerald-50/70 text-emerald-900"
        }`}
        data-testid="safety-gate-guidance"
      >
        <span className="font-semibold">
          {language === "th" ? "คำแนะนำทางคลินิก:" : "Clinical Guidance:"}{" "}
        </span>
        {guidance}
      </div>

      {/* Acute Swelling Precaution */}
      {gate.precaution_acute_swelling && precautionMsg && (
        <div
          className="mt-3 flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900"
          data-testid="safety-gate-acute-swelling"
        >
          <Flame className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <div className="font-bold">
              {language === "th"
                ? "ข้อควรระวัง: พบข้อเข่าบวม แดง หรืออุ่นร้อนเฉียบพลัน"
                : "Precaution Active: Acute Joint Swelling / Warmth"}
            </div>
            <p className="mt-1 leading-relaxed">{precautionMsg}</p>
          </div>
        </div>
      )}

      {/* Vertical Screening Checklist */}
      <div className="mt-4 flex flex-col gap-2">
        {ruleChecks.map((rc) => {
          const isWarningOnly = rc.id === "swelling";
          return (
            <div
              key={rc.id}
              className={`flex items-start justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs ${
                rc.triggered
                  ? isWarningOnly
                    ? "border-amber-200 bg-amber-50/50"
                    : "border-red-200 bg-red-50/50"
                  : "border-slate-200 bg-slate-50/60"
              }`}
            >
              <div className="min-w-0">
                <div className="font-medium text-slate-900">{rc.label}</div>
                <div className="mt-0.5 text-[11px] text-slate-600">
                  {rc.rule} · <strong className="text-slate-800">{rc.value}</strong>
                </div>
              </div>
              {rc.triggered ? (
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    isWarningOnly ? "text-amber-600" : "text-red-600"
                  }`}
                />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
