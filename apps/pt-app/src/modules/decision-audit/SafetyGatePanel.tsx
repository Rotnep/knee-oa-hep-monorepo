import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HeartPulse,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { ClientDailyCheckIn, InferenceResult } from "@knee-oa/core-engine";
import { STATUS_LABELS, type Language } from "@knee-oa/ui-tokens";
import { formatVitalStatusLabel } from "../../utils/clinicalFormatters";

export interface SafetyGatePanelProps {
  result: InferenceResult;
  checkIn?: ClientDailyCheckIn | null;
  isSimulated?: boolean;
  language: Language;
}

export function SafetyGatePanel({
  result,
  checkIn,
  isSimulated = false,
  language,
}: SafetyGatePanelProps): React.ReactElement {
  const { safety_gate } = result;
  const vital_signs_eval = result.vital_signs_eval ?? {
    status: "not_measured" as const,
    danger_flags: [],
    caution_flags: [],
  };
  const triggers =
    language === "th"
      ? (safety_gate?.triggers_th ?? [])
      : (safety_gate?.triggers_en ?? []);
  const guidance =
    language === "th"
      ? (safety_gate?.guidance_th ?? "")
      : (safety_gate?.guidance_en ?? "");
  const rawPrecautions =
    language === "th"
      ? (result.clinical_precautions_th ?? [])
      : (result.clinical_precautions_en ?? []);
  const uniquePrecautions = Array.from(
    new Set(rawPrecautions.map((s) => s.trim()).filter(Boolean))
  );

  const acuteMsg = (
    language === "th"
      ? safety_gate.precaution_message_th
      : safety_gate.precaution_message_en
  )?.trim();

  const displayGuidance =
    safety_gate.passed &&
    safety_gate.precaution_acute_swelling &&
    acuteMsg &&
    guidance.trim() === acuteMsg
      ? language === "th"
        ? "ผ่านการคัดกรองเบื้องต้น แต่ต้องปฏิบัติตามคำแนะนำดูแลเข่าบวมด้านล่าง"
        : "Cleared initial safety screen; follow the acute swelling precaution below."
      : safety_gate.passed &&
          uniquePrecautions.length > 0 &&
          uniquePrecautions.some((p) => guidance.includes(p))
        ? language === "th"
          ? "ผ่านการคัดกรองเบื้องต้น สามารถฝึกได้ภายใต้ข้อควรระวังเพิ่มเติมด้านล่าง"
          : "Cleared initial safety screen; follow the active clinical precautions listed below."
        : guidance;

  const statusMeta = STATUS_LABELS[safety_gate.status];
  const badgeText =
    language === "th" ? statusMeta.label_th : statusMeta.label_en;

  const hasNeuroFlag =
    Boolean(checkIn?.symptom_qualities.includes("numb")) ||
    Boolean(checkIn?.symptom_qualities.includes("radiating"));

  const checkItems: Array<{
    key: string;
    label: string;
    flagged: boolean;
    valueText: string;
    severity?: "danger" | "caution";
  }> = [
    {
      key: "pt_hold",
      label:
        language === "th"
          ? "คำสั่งพักการฝึกโดยนักกายภาพฯ"
          : "PT Clinical Hold Order",
      flagged: safety_gate.rule_triggered === "pt_clinical_hold",
      valueText:
        safety_gate.rule_triggered === "pt_clinical_hold"
          ? language === "th"
            ? "เปิดคำสั่งพักฝึก"
            : "Active Hold"
          : language === "th"
            ? "ไม่มีคำสั่งพัก"
            : "None",
      severity: "danger",
    },
    {
      key: "vital_signs",
      label:
        language === "th"
          ? "การคัดกรองสัญญาณชีพ"
          : "Vital Signs Screening",
      flagged:
        vital_signs_eval.status === "danger" ||
        vital_signs_eval.status === "caution",
      valueText: formatVitalStatusLabel(vital_signs_eval.status, language),
      severity: vital_signs_eval.status === "danger" ? "danger" : "caution",
    },
    {
      key: "surgical_flag",
      label:
        language === "th"
          ? "สัญญาณเตือนแผลผ่าตัด / ลิ่มเลือดอุดตัน"
          : "Post-Op Wound / DVT Screen",
      flagged: safety_gate.rule_triggered === "surgical_red_flag",
      valueText:
        safety_gate.rule_triggered === "surgical_red_flag"
          ? language === "th"
            ? "พบสัญญาณอันตราย"
            : "Danger Flagged"
          : language === "th"
            ? "ปกติ / ไม่พบ"
            : "Clear",
      severity: "danger",
    },
    {
      key: "pain_red_flags",
      label:
        language === "th"
          ? "ไข้ ปวดกลางคืนรุนแรง หรือปวดสูงมาก"
          : "Fever, Severe Night Pain & High Pain",
      flagged:
        Boolean(checkIn?.red_flag_fever) ||
        Boolean(checkIn?.red_flag_severe_night_pain) ||
        (checkIn?.nprs ?? 0) >= 7 ||
        safety_gate.rule_triggered === "high_pain_no_safe_exercise" ||
        safety_gate.rule_triggered === "no_suitable_exercise",
      valueText: checkIn
        ? safety_gate.passed && checkIn.nprs >= 7
          ? language === "th"
            ? `ความปวด ${checkIn.nprs}/10 (คัดเฉพาะท่าเบาระดับ 1)`
            : `Pain ${checkIn.nprs}/10 (Gentle Tier 1 Trial)`
          : language === "th"
            ? `ความปวด ${checkIn.nprs}/10`
            : `Pain ${checkIn.nprs}/10`
        : isSimulated
          ? language === "th"
            ? "จำลองเกณฑ์"
            : "Simulated"
          : language === "th"
            ? "รอผู้ป่วยคัดกรอง"
            : "Pending Check-In",
      severity:
        safety_gate.passed && (checkIn?.nprs ?? 0) >= 7
          ? "caution"
          : safety_gate.rule_triggered === "no_suitable_exercise"
            ? "caution"
            : "danger",
    },
    {
      key: "neuro",
      label:
        language === "th"
          ? "อาการชาหรือปวดร้าวลงขา"
          : "Numbness or Radiating Pain",
      flagged: hasNeuroFlag,
      valueText: !checkIn && !isSimulated
        ? language === "th"
          ? "รอผู้ป่วยคัดกรอง"
          : "Pending Check-In"
        : hasNeuroFlag
          ? language === "th"
            ? "พบอาการทางระบบประสาท"
            : "Detected"
          : language === "th"
            ? "ไม่พบ"
            : "Clear",
      severity: "caution",
    },
  ];

  const cardTheme = safety_gate.passed
    ? "border-emerald-200 bg-white"
    : safety_gate.status === "LOCK_HEP"
      ? "border-rose-300 bg-rose-50/40"
      : "border-amber-300 bg-amber-50/40";

  return (
    <section
      data-testid="stage1-safety-gate-panel"
      className={`rounded-xl border p-4 sm:p-5 shadow-xs space-y-4 ${cardTheme}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {safety_gate.passed ? (
            <ShieldCheck className="h-5 w-5 text-emerald-700" />
          ) : (
            <ShieldAlert className="h-5 w-5 text-rose-700" />
          )}
          <h2 className="text-base font-bold text-[#0F172A]">
            {language === "th"
              ? "1. การคัดกรองความปลอดภัยทางคลินิก"
              : "1. Clinical Safety Screening Gate"}
          </h2>
        </div>

        <span
          data-testid="safety-gate-passed-badge"
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
            safety_gate.passed
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : safety_gate.status === "LOCK_HEP"
                ? "border-rose-300 bg-rose-100 text-rose-900"
                : "border-amber-300 bg-amber-100 text-amber-900"
          }`}
        >
          {safety_gate.passed ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5" />
          )}
          <span>{badgeText}</span>
        </span>
      </div>

      {/* Concise Safety Screen Rows */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {checkItems.map((item) => (
          <div
            key={item.key}
            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
              item.flagged
                ? item.severity === "danger"
                  ? "border-rose-300 bg-rose-50 text-rose-900"
                  : "border-amber-300 bg-amber-50 text-amber-900"
                : "border-slate-200 bg-slate-50/70 text-[#334155]"
            }`}
          >
            <span className="font-medium">{item.label}</span>
            <span className="font-bold whitespace-nowrap">{item.valueText}</span>
          </div>
        ))}
      </div>

      {/* Triggered Factors */}
      {triggers.length > 0 && (
        <div
          data-testid="safety-gate-triggers"
          className="rounded-lg border border-rose-200 bg-white p-3 text-xs text-rose-900 space-y-1"
        >
          <div className="font-bold">
            {language === "th"
              ? "ปัจจัยเสี่ยงที่ตรวจพบ:"
              : "Detected Risk Triggers:"}
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {triggers.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Guidance Summary */}
      <div
        data-testid="safety-gate-guidance"
        className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-[#1E293B]"
      >
        <span className="font-bold mr-1">
          {language === "th" ? "คำแนะนำทางคลินิก:" : "Clinical Guidance:"}
        </span>
        <span>{displayGuidance}</span>
      </div>

      {/* Swelling Flag */}
      {safety_gate.precaution_acute_swelling && (
        <div
          data-testid="safety-gate-acute-swelling"
          className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
          <span>
            {language === "th"
              ? safety_gate.precaution_message_th
              : safety_gate.precaution_message_en}
          </span>
        </div>
      )}

      {/* Additional Clinical Precautions (Vitals caution, Post-op, Deformity, LLD) */}
      {uniquePrecautions.length > 0 && (
        <div
          data-testid="safety-gate-clinical-precautions"
          className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-950 space-y-1"
        >
          <div className="flex items-center gap-1.5 font-bold">
            <HeartPulse className="h-3.5 w-3.5 text-amber-700" />
            <span>
              {language === "th"
                ? "ข้อควรระวังเพิ่มเติมสำหรับแผนฝึกวันนี้"
                : "Additional Active Clinical Precautions"}
            </span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {uniquePrecautions.map((msg, idx) => (
              <li key={idx}>{msg}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
