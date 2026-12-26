import * as React from "react";
import { ClipboardList, CheckCircle2 } from "lucide-react";
import type { ClientDailyCheckIn, InferenceResult } from "@knee-oa/core-engine";
import { t, type Language } from "@knee-oa/ui-tokens";
import {
  formatAssessmentPriority,
  formatBodyPosition,
  formatDeformity,
  formatExerciseEquipment,
  formatLldType,
  formatMovementRestriction,
  formatNullableMmtGrade,
  formatPainfulRomRange,
  formatPostOpPhase,
  formatSurgicalProcedure,
  formatUnmeasuredFieldLabel,
  formatVitalStatusLabel,
} from "../../utils/clinicalFormatters";

export interface AppliedDefaultsPanelProps {
  result: InferenceResult;
  checkIn?: ClientDailyCheckIn | null;
  language: Language;
}

export function AppliedDefaultsPanel({
  result,
  checkIn,
  language,
}: AppliedDefaultsPanelProps): React.ReactElement {
  const { resolved_baseline: resolved } = result;
  const unmeasured_fields = result.unmeasured_fields ?? [];
  const vital_signs_eval = result.vital_signs_eval ?? {
    status: "not_measured" as const,
    danger_flags: [],
    caution_flags: [],
  };
  const notRecorded = t(language, "pt.common.notRecorded");

  const tightnessDisplay = React.useMemo(() => {
    const val = resolved.pt_muscle_tight;
    if (val === null || val === undefined) return notRecorded;
    if (val === false || val === "none") {
      return language === "th" ? "ไม่ตึงตัว" : "None";
    }
    if (val === "mild") return language === "th" ? "ตึงเล็กน้อย" : "Mild";
    if (val === true || val === "moderate") {
      return language === "th" ? "ตึงปานกลาง" : "Moderate";
    }
    if (val === "severe") return language === "th" ? "ตึงมาก" : "Severe";
    return notRecorded;
  }, [resolved.pt_muscle_tight, language, notRecorded]);

  const vitalsSummaryText = React.useMemo(() => {
    const daily = checkIn?.vital_signs;
    const base = resolved.pt_vital_signs;
    const hasDaily =
      Boolean(daily) &&
      (daily?.bp_systolic != null ||
        daily?.bp_diastolic != null ||
        daily?.heart_rate_bpm != null ||
        daily?.temp_c != null ||
        daily?.spo2_pct != null ||
        daily?.resp_rate_bpm != null);
    const merged = hasDaily
      ? {
          bp_systolic: daily?.bp_systolic ?? base?.bp_systolic,
          bp_diastolic: daily?.bp_diastolic ?? base?.bp_diastolic,
          heart_rate_bpm: daily?.heart_rate_bpm ?? base?.heart_rate_bpm,
          temp_c: daily?.temp_c ?? base?.temp_c,
          spo2_pct: daily?.spo2_pct ?? base?.spo2_pct,
          resp_rate_bpm: daily?.resp_rate_bpm ?? base?.resp_rate_bpm,
        }
      : base;
    if (!merged) return notRecorded;
    const parts: string[] = [];
    if (merged.bp_systolic != null || merged.bp_diastolic != null) {
      parts.push(
        language === "th"
          ? `ความดัน ${merged.bp_systolic ?? "—"}/${merged.bp_diastolic ?? "—"}`
          : `BP ${merged.bp_systolic ?? "—"}/${merged.bp_diastolic ?? "—"}`
      );
    }
    if (merged.heart_rate_bpm != null) {
      parts.push(
        language === "th"
          ? `ชีพจร ${merged.heart_rate_bpm}`
          : `HR ${merged.heart_rate_bpm}`
      );
    }
    if (merged.temp_c != null) {
      parts.push(
        language === "th" ? `อุณหภูมิ ${merged.temp_c}°` : `Temp ${merged.temp_c}°`
      );
    }
    if (merged.spo2_pct != null) {
      parts.push(
        language === "th"
          ? `ออกซิเจน ${merged.spo2_pct}%`
          : `SpO₂ ${merged.spo2_pct}%`
      );
    }
    if (merged.resp_rate_bpm != null) {
      parts.push(
        language === "th"
          ? `หายใจ ${merged.resp_rate_bpm}`
          : `RR ${merged.resp_rate_bpm}`
      );
    }
    if (parts.length === 0) return notRecorded;
    const sourceTag = hasDaily
      ? language === "th"
        ? "ผู้ป่วยบันทึกวันนี้ · "
        : "Patient today · "
      : "";
    return `${sourceTag}${formatVitalStatusLabel(vital_signs_eval.status, language)} (${parts.join(" · ")})`;
  }, [
    checkIn?.vital_signs,
    resolved.pt_vital_signs,
    vital_signs_eval.status,
    language,
    notRecorded,
  ]);

  const ptPinnedCount = (result.pt_pinned_ids ?? []).length;
  const ptExcludedCount = (result.pt_excluded_ids ?? []).length;

  const snapshotItems: Array<{ key: string; label: string; value: string }> = [
    {
      key: "mmt_quad",
      label: t(language, "pt.mmt.quad"),
      value: formatNullableMmtGrade(resolved.pt_mmt_quad, language),
    },
    {
      key: "mmt_hamstring",
      label: t(language, "pt.mmt.hamstring"),
      value: formatNullableMmtGrade(resolved.pt_mmt_hamstring, language),
    },
    {
      key: "mmt_hip_abd",
      label: t(language, "pt.mmt.hipAbd"),
      value: formatNullableMmtGrade(resolved.pt_mmt_hip_abd, language),
    },
    {
      key: "mmt_hip_ext",
      label: t(language, "pt.mmt.hipExt"),
      value: formatNullableMmtGrade(resolved.pt_mmt_hip_ext, language),
    },
    {
      key: "mmt_calf",
      label: t(language, "pt.mmt.calf"),
      value: formatNullableMmtGrade(resolved.pt_mmt_calf, language),
    },
    {
      key: "arom",
      label: language === "th" ? "มุมงอเข่าทำเอง (AROM)" : "AROM Flexion",
      value:
        resolved.pt_arom_flex != null
          ? `${resolved.pt_arom_flex}°`
          : notRecorded,
    },
    {
      key: "prom",
      label: language === "th" ? "มุมงอเข่าช่วยทำ (PROM)" : "PROM Flexion",
      value:
        resolved.pt_prom_flex != null
          ? `${resolved.pt_prom_flex}°`
          : notRecorded,
    },
    {
      key: "tightness",
      label: language === "th" ? "ความตึงตัวกล้ามเนื้อ" : "Muscle Tightness",
      value: tightnessDisplay,
    },
    {
      key: "stairs",
      label:
        language === "th" ? "ปวดขณะขึ้นลงบันได" : "Stair-Climbing Pain",
      value:
        resolved.pt_func_pain_stairs_score != null
          ? `${resolved.pt_func_pain_stairs_score}/10`
          : notRecorded,
    },
    {
      key: "ceiling",
      label: language === "th" ? "เพดานความหนักที่ตั้งไว้" : "Clinician Ceiling",
      value:
        resolved.max_allowed_tier != null
          ? language === "th"
            ? `ระดับ ${resolved.max_allowed_tier}`
            : `Tier ${resolved.max_allowed_tier}`
          : notRecorded,
    },
    {
      key: "vitals",
      label: language === "th" ? "สัญญาณชีพ" : "Vital Signs",
      value: vitalsSummaryText,
    },
    {
      key: "deformity",
      label: language === "th" ? "แนวโครงสร้างข้อเข่า" : "Alignment / Deformity",
      value: resolved.pt_deformity
        ? `${formatDeformity(resolved.pt_deformity, language)}${
            resolved.pt_deformity_note?.trim()
              ? ` — ${resolved.pt_deformity_note.trim()}`
              : ""
          }`
        : notRecorded,
    },
    {
      key: "lld",
      label: language === "th" ? "ความยาวขา" : "Leg Length (LLD)",
      value: resolved.pt_lld
        ? `${formatLldType(resolved.pt_lld.type, language)}${
            resolved.pt_lld.diff_cm != null
              ? ` (${resolved.pt_lld.diff_cm} ${language === "th" ? "ซม." : "cm"})`
              : ""
          }`
        : notRecorded,
    },
    {
      key: "surgical",
      label: language === "th" ? "ประวัติผ่าตัดข้อเข่า" : "Surgical History",
      value: resolved.pt_surgical_history?.procedure
        ? `${formatSurgicalProcedure(resolved.pt_surgical_history.procedure, language)}${
            resolved.pt_surgical_history.post_op_phase
              ? ` · ${formatPostOpPhase(resolved.pt_surgical_history.post_op_phase, language)}`
              : ""
          }`
        : notRecorded,
    },
    {
      key: "priority",
      label: language === "th" ? "เป้าหมายหลัก" : "Primary Priority",
      value: formatAssessmentPriority(resolved.pt_primary_priority, language),
    },
    {
      key: "pt_absolute",
      label: language === "th" ? "คำสั่งเฉพาะ PT" : "PT Absolute Orders",
      value: result.pt_override_active
        ? language === "th"
          ? `${formatMovementRestriction(resolved.pt_absolute?.movement_restriction, language)} · ปักหมุด ${ptPinnedCount} · งด ${ptExcludedCount}`
          : `${formatMovementRestriction(resolved.pt_absolute?.movement_restriction, language)} · Pinned ${ptPinnedCount} · Excluded ${ptExcludedCount}`
        : language === "th"
          ? "ไม่มีคำสั่งเพิ่มเติม"
          : "None",
    },
    {
      key: "rom_ranges",
      label:
        language === "th"
          ? "ช่วงมุมข้อที่กระตุ้นปวด"
          : "Painful ROM & Flexion Cap",
      value: (() => {
        const mergedRanges = Array.from(
          new Set([
            ...(resolved.pt_painful_ranges ?? []),
            ...(checkIn?.painful_rom_ranges ?? []),
          ])
        );
        const parts: string[] = [];
        if (mergedRanges.length > 0) {
          parts.push(
            mergedRanges
              .map((r) => formatPainfulRomRange(r, language))
              .join(", ")
          );
        }
        if (resolved.pt_pain_free_flex_max_deg != null) {
          parts.push(
            language === "th"
              ? `งอเข่าไม่เกิน ${resolved.pt_pain_free_flex_max_deg}°`
              : `Max flex ${resolved.pt_pain_free_flex_max_deg}°`
          );
        }
        return parts.length > 0 ? parts.join(" · ") : notRecorded;
      })(),
    },
    {
      key: "equipment",
      label:
        language === "th" ? "อุปกรณ์ที่ใช้ฝึกที่บ้าน" : "Home Equipment Profile",
      value:
        resolved.pt_available_equipment &&
        resolved.pt_available_equipment.length > 0
          ? resolved.pt_available_equipment
              .map((eq) => formatExerciseEquipment(eq, language))
              .join(", ")
          : language === "th"
            ? "ไม่จำกัด (เน้นไม่ใช้อุปกรณ์ก่อน)"
            : "Unrestricted (Bodyweight-First)",
    },
    {
      key: "positions",
      label:
        language === "th" ? "ข้อจำกัดท่าทางร่างกาย" : "Position Restrictions",
      value:
        resolved.pt_position_restrictions &&
        resolved.pt_position_restrictions.length > 0
          ? resolved.pt_position_restrictions
              .map((pos) => formatBodyPosition(pos, language))
              .join(", ")
          : notRecorded,
    },
  ];

  return (
    <section
      data-testid="applied-defaults-panel"
      className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4.5 w-4.5 text-[#0F766E]" />
          <h2 className="text-base font-bold text-[#0F172A]">
            {language === "th"
              ? "ข้อมูลผลการตรวจร่างกายที่บันทึกไว้"
              : "Recorded Clinical Assessment Snapshot"}
          </h2>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-900">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>
            {language === "th"
              ? "ไม่เติมค่าสมมติแทนรายการว่าง"
              : "Blank-safe (Zero synthetic defaults)"}
          </span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {snapshotItems.map((item) => (
          <div
            key={item.key}
            className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
          >
            <div className="text-[#64748B] font-medium">{item.label}</div>
            <div className="mt-0.5 font-semibold text-[#0F172A]">
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {unmeasured_fields.length > 0 && (
        <div
          data-testid="audit-unmeasured-section"
          className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-xs space-y-2"
        >
          <div className="font-semibold text-[#334155]">
            {language === "th"
              ? `รายการที่ยังไม่ได้บันทึก (${unmeasured_fields.length} รายการ — เว้นว่างและใช้เส้นทางคัดกรองที่ปลอดภัย):`
              : `Unmeasured Fields (${unmeasured_fields.length} left blank — safe routing used):`}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {unmeasured_fields.map((field) => (
              <span
                key={field}
                data-testid={`audit-unmeasured-${field}`}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#475569]"
              >
                {formatUnmeasuredFieldLabel(field, language)}: {notRecorded}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
