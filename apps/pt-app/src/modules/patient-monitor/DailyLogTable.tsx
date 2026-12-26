import * as React from "react";
import {
  CheckCircle2,
  Flame,
  GitBranch,
  HeartPulse,
  MessageSquareText,
  ShieldAlert,
} from "lucide-react";
import {
  evaluateVitalSigns,
  normalizeVitalSigns,
} from "@knee-oa/core-engine";
import type { DailyLogRecord } from "@knee-oa/shared-storage";
import {
  FINDING_TYPE_LABELS,
  STATUS_LABELS,
  SYMPTOM_QUALITY_LABELS,
  ZONE_LABELS,
  formatDisplayDate,
  getPainLevelMeta,
  t,
  type KneeZoneKey,
  type Language,
  type SymptomQualityKey,
} from "@knee-oa/ui-tokens";
import {
  formatClinicalStatus,
  formatPainfulRomRange,
  formatVitalStatusLabel,
} from "../../utils/clinicalFormatters";

export interface DailyLogTableProps {
  logs: DailyLogRecord[];
  language: Language;
  highlightedDate?: string | null;
  onInspectAudit?: () => void;
}

export function DailyLogTable({
  logs,
  language,
  highlightedDate,
  onInspectAudit,
}: DailyLogTableProps): React.ReactElement {
  return (
    <section
      className="rounded-xl border border-slate-200 bg-white shadow-xs"
      data-testid="daily-log-table-section"
    >
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            {language === "th"
              ? "บันทึกอาการประจำวันย้อนหลัง"
              : "Daily Symptom & Adherence Log"}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {language === "th"
              ? `เรียงจากวันล่าสุด (${logs.length} รายการ)`
              : `Most recent entries first (${logs.length} record${logs.length === 1 ? "" : "s"})`}
          </p>
        </div>

        {onInspectAudit && (
          <button
            type="button"
            onClick={onInspectAudit}
            className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>{t(language, "pt.nav.audit")}</span>
          </button>
        )}
      </div>

      {logs.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-slate-500">
          {language === "th"
            ? "ยังไม่มีประวัติการเช็กอาการในช่วงเวลาที่เลือก"
            : "No daily check-in records found in the selected date range."}
        </div>
      ) : (
        <div className="grid grid-cols-1 divide-y divide-slate-100 xl:grid-cols-2 xl:gap-4 xl:divide-y-0 xl:p-5">
          {logs.map((record) => {
            const { checkin, inference } = record;
            const painMeta = getPainLevelMeta(checkin.nprs);
            const statusMeta = STATUS_LABELS[inference.status];

            const recommendedIds = new Set(
              inference.recommended_exercises.map((ex) => ex.id)
            );
            const completedCount = checkin.completed_exercise_ids.filter((id) =>
              recommendedIds.has(id)
            ).length;
            const totalRecommended = inference.recommended_exercises.length;
            const isAllCompleted =
              inference.status === "CLEARED" &&
              totalRecommended > 0 &&
              completedCount >= totalRecommended;
            const isHighlighted = highlightedDate === checkin.date;

            const hasAnyFlag =
              checkin.red_flag_fever ||
              checkin.red_flag_severe_night_pain ||
              checkin.acute_swelling_warmth;

            return (
              <article
                key={checkin.log_id || checkin.date}
                data-testid={`daily-log-row-${checkin.date}`}
                className={`p-4 transition-colors sm:p-5 xl:rounded-xl xl:border xl:border-slate-200 ${
                  isHighlighted
                    ? "bg-teal-50/50"
                    : inference.status === "LOCK_HEP"
                      ? "bg-red-50/25"
                      : inference.status === "REFER_PT_REASSESS"
                        ? "bg-amber-50/25"
                        : "bg-white"
                }`}
              >
                {/* Row 1: Date + Clinical Status */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900">
                    {formatDisplayDate(checkin.date, language, { style: "long" })}
                  </h4>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
                    style={{
                      backgroundColor: statusMeta.bg,
                      color: statusMeta.text,
                      borderColor: statusMeta.border,
                    }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: statusMeta.ptColor }}
                    />
                    <span>{formatClinicalStatus(inference.status, language)}</span>
                  </span>
                </div>

                {/* Row 2: Paired Pain Score + HEP Adherence */}
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs">
                    <span className="font-medium text-slate-600">
                      {language === "th" ? "ระดับความปวด" : "Pain Score"}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-bold tabular-nums ${
                        checkin.nprs >= 7 ? "ring-1 ring-red-400" : ""
                      }`}
                      style={{
                        backgroundColor: painMeta.bg,
                        color: painMeta.text,
                        borderColor: painMeta.border,
                      }}
                    >
                      {checkin.nprs} / 10
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs">
                    <span className="font-medium text-slate-600">
                      {language === "th" ? "การฝึกกายภาพบำบัด" : "Exercise Completion"}
                    </span>
                    {inference.status === "CLEARED" ? (
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-bold tabular-nums ${
                          isAllCompleted
                            ? "bg-emerald-50 text-emerald-700"
                            : completedCount > 0
                              ? "bg-teal-50 text-teal-700"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {isAllCompleted && <CheckCircle2 className="h-3.5 w-3.5" />}
                        <span>
                          {completedCount} / {totalRecommended}{" "}
                          {language === "th"
                            ? `ท่า (ระดับ ${inference.effective_max_tier})`
                            : `done (Level ${inference.effective_max_tier})`}
                        </span>
                      </span>
                    ) : (
                      <span className="font-medium text-slate-500">
                        {language === "th" ? "พักการฝึกชั่วคราว" : "Training Paused"}
                      </span>
                    )}
                  </div>
                </div>

                {/* Vertical Clinical Details */}
                <div className="mt-3 space-y-2 text-xs">
                  {/* Warning Signs */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium text-slate-500">
                      {language === "th" ? "อาการเตือนสำคัญ:" : "Safety Screening:"}
                    </span>
                    {!hasAnyFlag ? (
                      <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600">
                        {language === "th" ? "ไม่พบอาการผิดปกติ" : "None reported"}
                      </span>
                    ) : (
                      <>
                        {checkin.red_flag_fever && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 font-semibold text-red-700">
                            <ShieldAlert className="h-3 w-3" />
                            {language === "th" ? "มีไข้" : "Fever"}
                          </span>
                        )}
                        {checkin.red_flag_severe_night_pain && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 font-semibold text-red-700">
                            <ShieldAlert className="h-3 w-3" />
                            {language === "th"
                              ? "ปวดกลางคืนรุนแรง"
                              : "Severe Night Pain"}
                          </span>
                        )}
                        {checkin.acute_swelling_warmth && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                            <Flame className="h-3 w-3" />
                            {language === "th"
                              ? "ข้อเข่าบวมอุ่นเฉียบพลัน"
                              : "Acute Knee Swelling / Warmth"}
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {/* Pain Zones / Body Chart Findings */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium text-slate-500">
                      {language === "th" ? "บริเวณที่ปวด:" : "Pain Zones:"}
                    </span>
                    {Array.isArray(checkin.body_chart_findings) &&
                    checkin.body_chart_findings.length > 0 ? (
                      checkin.body_chart_findings.map((f, idx) => {
                        const typeMeta = FINDING_TYPE_LABELS[f.finding_type];
                        const zoneEntry = ZONE_LABELS[f.zone as KneeZoneKey];
                        const zoneLabel = zoneEntry
                          ? language === "th"
                            ? zoneEntry.short_th
                            : zoneEntry.short_en
                          : f.zone;
                        const sideLabel =
                          f.side === "left"
                            ? language === "th"
                              ? "ซ้าย"
                              : "Left"
                            : f.side === "right"
                              ? language === "th"
                                ? "ขวา"
                                : "Right"
                              : f.side === "bilateral"
                                ? language === "th"
                                  ? "สองข้าง"
                                  : "Both"
                                : null;
                        const sevLabel =
                          f.severity === "mild"
                            ? language === "th"
                              ? "เล็กน้อย"
                              : "Mild"
                            : f.severity === "severe"
                              ? language === "th"
                                ? "รุนแรง"
                                : "Severe"
                              : f.severity === "moderate"
                                ? language === "th"
                                  ? "ปานกลาง"
                                  : "Moderate"
                                : null;
                        return (
                          <span
                            key={`${f.zone}-${f.side ?? "r"}-${f.finding_type}-${idx}`}
                            className="inline-flex flex-wrap items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                            style={{
                              backgroundColor: typeMeta.badgeBg,
                              color: typeMeta.badgeText,
                              border: `1px solid ${typeMeta.badgeBorder}`,
                            }}
                          >
                            <span
                              className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: typeMeta.dotColor }}
                            />
                            <span>{zoneLabel}</span>
                            {sideLabel ? <span>({sideLabel})</span> : null}
                            <span>·</span>
                            <span>
                              {language === "th"
                                ? typeMeta.label_th
                                : typeMeta.label_en}
                            </span>
                            {sevLabel ? (
                              <span className="rounded bg-white/80 px-1 text-[10px] font-medium">
                                {sevLabel}
                              </span>
                            ) : null}
                            {f.note?.trim() ? (
                              <span className="font-normal italic">
                                “{f.note.trim()}”
                              </span>
                            ) : null}
                          </span>
                        );
                      })
                    ) : checkin.pain_zones.length === 0 ? (
                      <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                        {language === "th" ? "ไม่ปวด" : "No pain"}
                      </span>
                    ) : (
                      checkin.pain_zones.map((zone) => {
                        const entry = ZONE_LABELS[zone as KneeZoneKey];
                        return (
                          <span
                            key={zone}
                            className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100/80 px-2 py-0.5 font-medium text-slate-700"
                          >
                            {entry
                              ? language === "th"
                                ? entry.short_th
                                : entry.short_en
                              : zone}
                          </span>
                        );
                      })
                    )}
                  </div>

                  {/* Symptom Qualities */}
                  {checkin.symptom_qualities.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium text-slate-500">
                        {language === "th" ? "ลักษณะอาการ:" : "Symptom Qualities:"}
                      </span>
                      {checkin.symptom_qualities.map((q) => {
                        const entry =
                          SYMPTOM_QUALITY_LABELS[q as SymptomQualityKey];
                        const isNeuro = entry?.isNeuroScreen ?? false;
                        return (
                          <span
                            key={q}
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 font-medium ${
                              isNeuro
                                ? "border-amber-300 bg-amber-50 font-semibold text-amber-800"
                                : "border-slate-200 bg-white text-slate-700"
                            }`}
                          >
                            {entry
                              ? language === "th"
                                ? entry.label_th
                                : entry.label_en
                              : q}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Patient-Reported Painful ROM Ranges */}
                  {checkin.painful_rom_ranges &&
                    checkin.painful_rom_ranges.length > 0 && (
                      <div
                        data-testid={`monitor-log-rom-pain-${checkin.date}`}
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        <span className="font-medium text-slate-500">
                          {language === "th"
                            ? "ช่วงมุมที่เจ็บ:"
                            : "Painful Ranges:"}
                        </span>
                        {checkin.painful_rom_ranges.map((r) => (
                          <span
                            key={r}
                            className="inline-flex items-center rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 font-medium text-amber-900"
                          >
                            {formatPainfulRomRange(r, language)}
                          </span>
                        ))}
                      </div>
                    )}

                  {/* Patient-Recorded Vital Signs */}
                  {(() => {
                    const dailyVitals = normalizeVitalSigns(checkin.vital_signs);
                    if (!dailyVitals) return null;
                    const vEval = evaluateVitalSigns(dailyVitals);
                    const parts: string[] = [];
                    if (
                      dailyVitals.bp_systolic != null ||
                      dailyVitals.bp_diastolic != null
                    ) {
                      parts.push(
                        language === "th"
                          ? `ความดัน ${dailyVitals.bp_systolic ?? "—"}/${dailyVitals.bp_diastolic ?? "—"} mmHg`
                          : `BP ${dailyVitals.bp_systolic ?? "—"}/${dailyVitals.bp_diastolic ?? "—"} mmHg`
                      );
                    }
                    if (dailyVitals.heart_rate_bpm != null) {
                      parts.push(
                        language === "th"
                          ? `ชีพจร ${dailyVitals.heart_rate_bpm} ครั้ง/นาที`
                          : `HR ${dailyVitals.heart_rate_bpm} bpm`
                      );
                    }
                    if (dailyVitals.temp_c != null) {
                      parts.push(
                        language === "th"
                          ? `อุณหภูมิ ${dailyVitals.temp_c}°C`
                          : `Temp ${dailyVitals.temp_c}°C`
                      );
                    }
                    if (dailyVitals.spo2_pct != null) {
                      parts.push(
                        language === "th"
                          ? `SpO₂ ${dailyVitals.spo2_pct}%`
                          : `SpO₂ ${dailyVitals.spo2_pct}%`
                      );
                    }
                    if (dailyVitals.resp_rate_bpm != null) {
                      parts.push(
                        language === "th"
                          ? `หายใจ ${dailyVitals.resp_rate_bpm} ครั้ง/นาที`
                          : `RR ${dailyVitals.resp_rate_bpm} /min`
                      );
                    }
                    if (parts.length === 0) return null;
                    const pillClass =
                      vEval.status === "danger"
                        ? "border-red-200 bg-red-50 text-red-800"
                        : vEval.status === "caution"
                          ? "border-amber-300 bg-amber-50 text-amber-900"
                          : "border-emerald-200 bg-emerald-50 text-emerald-800";
                    return (
                      <div
                        data-testid={`monitor-log-vitals-${checkin.date}`}
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        <span className="font-medium text-slate-500">
                          {language === "th"
                            ? "สัญญาณชีพที่ผู้ป่วยบันทึก:"
                            : "Patient Vital Signs:"}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold ${pillClass}`}
                        >
                          <HeartPulse className="h-3 w-3 shrink-0" />
                          <span>{formatVitalStatusLabel(vEval.status, language)}</span>
                        </span>
                        {parts.map((part) => (
                          <span
                            key={part}
                            className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-700"
                          >
                            {part}
                          </span>
                        ))}
                      </div>
                    );
                  })()}

                  {/* Daily Note */}
                  {checkin.daily_note && checkin.daily_note.trim() !== "" && (
                    <div className="flex items-start gap-1.5 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-slate-700">
                      <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{checkin.daily_note}</span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
