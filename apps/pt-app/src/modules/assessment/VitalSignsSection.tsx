import * as React from "react";
import { AlertTriangle, HeartPulse, RotateCcw, ShieldAlert, CheckCircle2 } from "lucide-react";
import {
  evaluateVitalSigns,
  type PTVitalSigns,
} from "@knee-oa/core-engine";
import { t, type Language } from "@knee-oa/ui-tokens";

export interface VitalSignsDraft {
  bp_systolic: string;
  bp_diastolic: string;
  heart_rate_bpm: string;
  temp_c: string;
  spo2_pct: string;
  resp_rate_bpm: string;
}

export type VitalSignsValidationErrors = Partial<
  Record<keyof VitalSignsDraft, string>
>;

export const EMPTY_VITAL_SIGNS_DRAFT: VitalSignsDraft = {
  bp_systolic: "",
  bp_diastolic: "",
  heart_rate_bpm: "",
  temp_c: "",
  spo2_pct: "",
  resp_rate_bpm: "",
};

export function vitalSignsValueToDraft(
  vitals?: PTVitalSigns | null
): VitalSignsDraft {
  if (!vitals) return { ...EMPTY_VITAL_SIGNS_DRAFT };
  return {
    bp_systolic:
      vitals.bp_systolic !== undefined && vitals.bp_systolic !== null
        ? String(vitals.bp_systolic)
        : "",
    bp_diastolic:
      vitals.bp_diastolic !== undefined && vitals.bp_diastolic !== null
        ? String(vitals.bp_diastolic)
        : "",
    heart_rate_bpm:
      vitals.heart_rate_bpm !== undefined && vitals.heart_rate_bpm !== null
        ? String(vitals.heart_rate_bpm)
        : "",
    temp_c:
      vitals.temp_c !== undefined && vitals.temp_c !== null
        ? String(vitals.temp_c)
        : "",
    spo2_pct:
      vitals.spo2_pct !== undefined && vitals.spo2_pct !== null
        ? String(vitals.spo2_pct)
        : "",
    resp_rate_bpm:
      vitals.resp_rate_bpm !== undefined && vitals.resp_rate_bpm !== null
        ? String(vitals.resp_rate_bpm)
        : "",
  };
}

function parseOptionalNum(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : undefined;
}

export function vitalSignsDraftToValue(
  draft: VitalSignsDraft
): PTVitalSigns | undefined {
  const out: PTVitalSigns = {};
  const sbp = parseOptionalNum(draft.bp_systolic);
  const dbp = parseOptionalNum(draft.bp_diastolic);
  const hr = parseOptionalNum(draft.heart_rate_bpm);
  const temp = parseOptionalNum(draft.temp_c);
  const spo2 = parseOptionalNum(draft.spo2_pct);
  const rr = parseOptionalNum(draft.resp_rate_bpm);

  if (sbp !== undefined) out.bp_systolic = sbp;
  if (dbp !== undefined) out.bp_diastolic = dbp;
  if (hr !== undefined) out.heart_rate_bpm = hr;
  if (temp !== undefined) out.temp_c = temp;
  if (spo2 !== undefined) out.spo2_pct = spo2;
  if (rr !== undefined) out.resp_rate_bpm = rr;

  return Object.keys(out).length > 0 ? out : undefined;
}

const VITAL_BOUNDS: Record<
  keyof VitalSignsDraft,
  { min: number; max: number; unit: string }
> = {
  bp_systolic: { min: 50, max: 260, unit: "mmHg" },
  bp_diastolic: { min: 30, max: 160, unit: "mmHg" },
  heart_rate_bpm: { min: 25, max: 220, unit: "bpm" },
  temp_c: { min: 34, max: 42, unit: "°C" },
  spo2_pct: { min: 50, max: 100, unit: "%" },
  resp_rate_bpm: { min: 6, max: 50, unit: "/min" },
};

export function validateVitalSignsDraft(
  draft: VitalSignsDraft,
  language: Language
): VitalSignsValidationErrors {
  const errors: VitalSignsValidationErrors = {};
  (Object.keys(VITAL_BOUNDS) as Array<keyof VitalSignsDraft>).forEach((key) => {
    const raw = draft[key].trim();
    if (!raw) return;
    const num = Number(raw);
    const { min, max, unit } = VITAL_BOUNDS[key];
    if (!Number.isFinite(num) || num < min || num > max) {
      errors[key] =
        language === "th"
          ? `ระบุค่าระหว่าง ${min} ถึง ${max} ${unit}`
          : `Must be ${min}–${max} ${unit}`;
    }
  });
  return errors;
}

export interface VitalSignsSectionProps {
  draft: VitalSignsDraft;
  errors: VitalSignsValidationErrors;
  language: Language;
  onChange: (next: VitalSignsDraft) => void;
}

export function VitalSignsSection({
  draft,
  errors,
  language,
  onChange,
}: VitalSignsSectionProps): React.ReactElement {
  const parsedVitals = React.useMemo(
    () => vitalSignsDraftToValue(draft),
    [draft]
  );
  const evaluation = React.useMemo(
    () => evaluateVitalSigns(parsedVitals ?? null),
    [parsedVitals]
  );

  const hasAnyValue = Object.values(draft).some((v) => v.trim() !== "");

  const updateField = (key: keyof VitalSignsDraft, val: string): void => {
    onChange({ ...draft, [key]: val });
  };

  const fields: Array<{
    key: keyof VitalSignsDraft;
    label: string;
    placeholder: string;
    step?: string;
  }> = [
    {
      key: "bp_systolic",
      label: t(language, "pt.vitals.bpSystolic"),
      placeholder: language === "th" ? "เช่น 120" : "e.g. 120",
    },
    {
      key: "bp_diastolic",
      label: t(language, "pt.vitals.bpDiastolic"),
      placeholder: language === "th" ? "เช่น 80" : "e.g. 80",
    },
    {
      key: "heart_rate_bpm",
      label: t(language, "pt.vitals.hr"),
      placeholder: language === "th" ? "เช่น 72" : "e.g. 72",
    },
    {
      key: "temp_c",
      label: t(language, "pt.vitals.temp"),
      placeholder: language === "th" ? "เช่น 36.6" : "e.g. 36.6",
      step: "0.1",
    },
    {
      key: "spo2_pct",
      label: t(language, "pt.vitals.spo2"),
      placeholder: language === "th" ? "เช่น 98" : "e.g. 98",
    },
    {
      key: "resp_rate_bpm",
      label: t(language, "pt.vitals.rr"),
      placeholder: language === "th" ? "เช่น 16" : "e.g. 16",
    },
  ];

  const badgeStyle =
    evaluation.status === "danger"
      ? "border-rose-300 bg-rose-50 text-rose-900"
      : evaluation.status === "caution"
        ? "border-amber-300 bg-amber-50 text-amber-900"
        : evaluation.status === "normal"
          ? "border-emerald-300 bg-emerald-50 text-emerald-900"
          : "border-slate-200 bg-slate-50 text-slate-600";

  return (
    <section
      data-testid="vital-signs-section"
      className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HeartPulse className="h-4.5 w-4.5 text-[#0F766E]" />
          <h2 className="text-base font-bold text-[#0F172A]">
            {t(language, "pt.vitals.title")}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span
            data-testid="vital-signs-status-badge"
            data-vital-status={evaluation.status}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeStyle}`}
          >
            {evaluation.status === "danger" && (
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            )}
            {evaluation.status === "caution" && (
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            )}
            {evaluation.status === "normal" && (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{t(language, `pt.vitals.status.${evaluation.status}`)}</span>
          </span>

          {hasAnyValue && (
            <button
              type="button"
              id="btn-clear-vital-signs"
              onClick={() => onChange({ ...EMPTY_VITAL_SIGNS_DRAFT })}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{language === "th" ? "ล้างค่า" : "Clear"}</span>
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-[#475569]">
        {language === "th"
          ? "บันทึกเฉพาะค่าที่ตรวจวัดจริง หากยังไม่ได้วัดสามารถเว้นว่างไว้ได้ ระบบจะไม่เติมค่าสมมติแทน"
          : "Enter only measured readings. Leave unmeasured fields blank — no synthetic defaults will be filled."}
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((field) => {
          const err = errors[field.key];
          return (
            <div key={field.key} className="space-y-1">
              <label
                htmlFor={`input-vital-${field.key}`}
                className="block text-xs font-semibold text-[#334155]"
              >
                {field.label}
              </label>
              <input
                id={`input-vital-${field.key}`}
                type="number"
                inputMode="decimal"
                step={field.step ?? "any"}
                value={draft[field.key]}
                onChange={(e) => updateField(field.key, e.target.value)}
                placeholder={field.placeholder}
                className={`w-full rounded-lg border px-3 py-2 text-sm text-[#0F172A] focus:outline-none ${
                  err
                    ? "border-rose-400 bg-rose-50"
                    : "border-slate-300 bg-white focus:border-[#0D9488]"
                }`}
              />
              {err && (
                <p className="text-[11px] font-medium text-rose-700">{err}</p>
              )}
            </div>
          );
        })}
      </div>

      {evaluation.danger_flags.length > 0 && (
        <div
          role="alert"
          data-testid="vital-signs-danger-alert"
          className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900 space-y-1"
        >
          <div className="flex items-center gap-1.5 font-bold">
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-700" />
            <span>
              {language === "th"
                ? "พบสัญญาณชีพอันตราย: เมื่อบันทึกผล ระบบจะงดออกกำลังกายที่บ้านชั่วคราวทันที"
                : "Danger sign detected: saving this assessment will immediately place the home exercise plan on hold."}
            </span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {evaluation.danger_flags.map((flag) => (
              <li key={flag.code}>
                {language === "th" ? flag.message_th : flag.message_en} (
                {flag.value_display})
              </li>
            ))}
          </ul>
        </div>
      )}

      {evaluation.caution_flags.length > 0 && (
        <div
          data-testid="vital-signs-caution-alert"
          className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-1"
        >
          <div className="flex items-center gap-1.5 font-bold">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              {language === "th"
                ? "สัญญาณชีพอยู่ในช่วงเฝ้าระวัง: จำกัดความหนักท่าฝึกไม่เกินระดับ 2"
                : "Vital sign caution: exercise intensity is automatically capped at Tier 2."}
            </span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {evaluation.caution_flags.map((flag) => (
              <li key={flag.code}>
                {language === "th" ? flag.message_th : flag.message_en} (
                {flag.value_display})
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
