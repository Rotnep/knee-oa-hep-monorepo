import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Dumbbell,
  HeartPulse,
  MapPin,
  ShieldAlert,
  Stethoscope,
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

export interface DailyLogCardProps {
  log: DailyLogRecord;
  todayDate: string;
  yesterdayDate: string;
  language: Language;
  onViewTodayHep?: () => void;
}

function getPainBadgeStyle(nprs: number): {
  bg: string;
  border: string;
  text: string;
} {
  const meta = getPainLevelMeta(nprs);
  if (meta.level === "severe") {
    return { bg: "#FEF2F2", border: "#B91C1C", text: "#7F1D1D" };
  }
  if (meta.level === "moderate") {
    return { bg: "#FFFBEB", border: "#B45309", text: "#78350F" };
  }
  return { bg: "#ECFDF5", border: "#047857", text: "#065F46" };
}

function getStatusBadgeStyle(status: DailyLogRecord["inference"]["status"]): {
  bg: string;
  border: string;
  text: string;
} {
  if (status === "LOCK_HEP") {
    return { bg: "#FEF2F2", border: "#B91C1C", text: "#7F1D1D" };
  }
  if (status === "REFER_PT_REASSESS") {
    return { bg: "#FFFBEB", border: "#B45309", text: "#78350F" };
  }
  return { bg: "#ECFDF5", border: "#047857", text: "#065F46" };
}

export function DailyLogCard({
  log,
  todayDate,
  yesterdayDate,
  language,
  onViewTodayHep,
}: DailyLogCardProps): React.ReactElement {
  const { checkin, inference } = log;
  const isToday = checkin.date === todayDate;
  const isYesterday = checkin.date === yesterdayDate;

  const painStyle = getPainBadgeStyle(checkin.nprs);
  const statusStyle = getStatusBadgeStyle(inference.status);
  const statusEntry = STATUS_LABELS[inference.status];

  const zoneText =
    checkin.pain_zones.length > 0
      ? checkin.pain_zones
          .map((zone) => {
            const entry = ZONE_LABELS[zone as KneeZoneKey];
            if (!entry) return zone;
            return language === "th" ? entry.label_th : entry.label_en;
          })
          .join(", ")
      : language === "th"
        ? "ไม่มีบริเวณที่ปวด"
        : "No pain areas";

  const qualityText =
    checkin.symptom_qualities.length > 0
      ? checkin.symptom_qualities
          .map((q) => {
            const entry = SYMPTOM_QUALITY_LABELS[q as SymptomQualityKey];
            if (!entry) return q;
            return language === "th" ? entry.label_th : entry.label_en;
          })
          .join(", ")
      : null;

  const recommendedIds = new Set(
    inference.recommended_exercises.map((ex) => ex.id)
  );
  const completedCount = checkin.completed_exercise_ids.filter((id) =>
    recommendedIds.has(id)
  ).length;
  const totalCount = inference.recommended_exercises.length;
  const isCleared = inference.status === "CLEARED";

  return (
    <article
      data-testid={`history-log-card-${checkin.date}`}
      data-status={inference.status}
      className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 sm:p-6 shadow-xs space-y-4"
    >
      {/* Date & Pain Score Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            {isToday && (
              <span className="inline-flex items-center rounded-full border-2 border-[#0F766E] bg-[#F0FDFA] px-3 py-0.5 font-bold text-[#115E59] text-[1em]">
                {t(language, "common.today")}
              </span>
            )}
            {!isToday && isYesterday && (
              <span className="inline-flex items-center rounded-full border-2 border-[#CBD5E1] bg-[#F1F5F9] px-3 py-0.5 font-bold text-[#111827] text-[1em]">
                {t(language, "common.yesterday")}
              </span>
            )}
          </div>
          <h3 className="font-bold text-[#111827] text-[1.15em] leading-[1.35] break-words">
            {formatDisplayDate(checkin.date, language, { style: "long" })}
          </h3>
        </div>

        <span
          data-testid={`history-nprs-badge-${checkin.date}`}
          className="inline-flex items-center rounded-xl border-2 px-4 py-2 font-bold text-[1.05em]"
          style={{
            backgroundColor: painStyle.bg,
            borderColor: painStyle.border,
            color: painStyle.text,
          }}
        >
          {language === "th"
            ? `ความปวด ${checkin.nprs}/10`
            : `Pain ${checkin.nprs}/10`}
        </span>
      </div>

      {/* Status Badge & Acute Swelling Flag */}
      <div className="flex flex-wrap items-center gap-3">
        <span
          data-testid={`history-status-badge-${checkin.date}`}
          className="inline-flex items-center gap-2 rounded-full border-2 px-4 py-1.5 font-bold text-[1em]"
          style={{
            backgroundColor: statusStyle.bg,
            borderColor: statusStyle.border,
            color: statusStyle.text,
          }}
        >
          {inference.status === "LOCK_HEP" ? (
            <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
          ) : inference.status === "REFER_PT_REASSESS" ? (
            <Stethoscope className="h-5 w-5 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          )}
          <span>
            {language === "th"
              ? statusEntry.client_label_th
              : statusEntry.client_label_en}
          </span>
        </span>

        {checkin.acute_swelling_warmth && (
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#B45309] bg-[#FFFBEB] px-3.5 py-1.5 font-bold text-[#78350F] text-[1em]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {language === "th" ? "เข่าบวม/อุ่นร้อน" : "Swelling / Warmth"}
            </span>
          </span>
        )}
      </div>

      {/* Zones, Symptom Quality & Exercises Completed */}
      <div className="space-y-3 rounded-xl border border-[#E5E7EB] bg-[#FAFBF9] p-4">
        <div className="flex items-start gap-2.5">
          <MapPin
            className="mt-1 h-5 w-5 shrink-0 text-[#0F766E]"
            aria-hidden="true"
          />
          <div className="min-w-0 space-y-2 text-[1em] leading-[1.55] break-words">
            <div>
              <span className="font-bold text-[#111827]">
                {language === "th" ? "ตำแหน่งที่ปวด: " : "Pain Areas: "}
              </span>
              <span className="text-[#111827]">{zoneText}</span>
            </div>
            {Array.isArray(checkin.body_chart_findings) &&
              checkin.body_chart_findings.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {checkin.body_chart_findings.map((f, idx) => {
                    const meta = FINDING_TYPE_LABELS[f.finding_type];
                    const zoneEntry = ZONE_LABELS[f.zone as KneeZoneKey];
                    const zoneLabel = zoneEntry
                      ? language === "th"
                        ? zoneEntry.label_th
                        : zoneEntry.label_en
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
                            : "";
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
                        className="inline-flex flex-wrap items-center gap-1.5 rounded-full px-3 py-1 text-[0.88em] font-bold"
                        style={{
                          backgroundColor: meta.badgeBg,
                          color: meta.badgeText,
                          border: `1px solid ${meta.badgeBorder}`,
                        }}
                      >
                        <span
                          className="inline-block h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: meta.dotColor }}
                        />
                        <span>{zoneLabel}</span>
                        {sideLabel ? <span>({sideLabel})</span> : null}
                        <span>·</span>
                        <span>{language === "th" ? meta.label_th : meta.label_en}</span>
                        {sevLabel ? (
                          <span className="rounded bg-white/80 px-1.5 text-[0.88em] font-semibold">
                            {sevLabel}
                          </span>
                        ) : null}
                        {f.note?.trim() ? (
                          <span className="font-normal italic">“{f.note.trim()}”</span>
                        ) : null}
                      </span>
                    );
                  })}
                </div>
              )}
          </div>
        </div>

        {qualityText && (
          <div className="text-[1em] leading-[1.55] break-words pl-7">
            <span className="font-bold text-[#111827]">
              {language === "th" ? "ลักษณะอาการ: " : "Symptom Feel: "}
            </span>
            <span className="text-[#111827]">{qualityText}</span>
          </div>
        )}

        {checkin.painful_rom_ranges && checkin.painful_rom_ranges.length > 0 && (
          <div className="text-[1em] leading-[1.55] break-words pl-7">
            <span className="font-bold text-[#111827]">
              {language === "th" ? "จังหวะที่ปวด: " : "Painful Movement: "}
            </span>
            <span className="text-[#111827]">
              {checkin.painful_rom_ranges
                .map((r) => {
                  const labels: Record<string, { th: string; en: string }> = {
                    inner_range: {
                      th: "ตอนเหยียดเข่าใกล้ตรงสุด",
                      en: "When nearly straightening",
                    },
                    mid_range: {
                      th: "ตอนงอหรือเหยียดช่วงกลาง",
                      en: "During mid-range bending",
                    },
                    outer_range: {
                      th: "ตอนเหยียดตึงสุด",
                      en: "When stretching fully",
                    },
                    deep_flexion: {
                      th: "ตอนงอเข่ามาก",
                      en: "During deep bending",
                    },
                  };
                  const entry = labels[r];
                  return entry
                    ? language === "th"
                      ? entry.th
                      : entry.en
                    : r;
                })
                .join(", ")}
            </span>
          </div>
        )}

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
            parts.push(`SpO₂ ${dailyVitals.spo2_pct}%`);
          }
          if (dailyVitals.resp_rate_bpm != null) {
            parts.push(
              language === "th"
                ? `หายใจ ${dailyVitals.resp_rate_bpm} ครั้ง/นาที`
                : `RR ${dailyVitals.resp_rate_bpm}/min`
            );
          }
          if (parts.length === 0) return null;
          return (
            <div
              data-testid={`history-vitals-${checkin.date}`}
              className="flex items-start gap-2.5"
            >
              <HeartPulse
                className="mt-1 h-5 w-5 shrink-0 text-[#0F766E]"
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-1 text-[1em] leading-[1.55] break-words">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#111827]">
                    {t(language, "client.vitals.reviewLabel")}:
                  </span>
                  <span
                    className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-[0.9em] font-bold ${
                      vEval.status === "danger"
                        ? "border-[#991B1B] bg-[#FEF2F2] text-[#991B1B]"
                        : vEval.status === "caution"
                          ? "border-[#92400E] bg-[#FFFBEB] text-[#92400E]"
                          : "border-[#065F46] bg-[#ECFDF5] text-[#065F46]"
                    }`}
                  >
                    {t(language, `client.vitals.status.${vEval.status}`)}
                  </span>
                </div>
                <div className="text-[#111827]">{parts.join(" · ")}</div>
              </div>
            </div>
          );
        })()}

        <div className="flex items-start gap-2.5">
          <Dumbbell
            className="mt-1 h-5 w-5 shrink-0 text-[#047857]"
            aria-hidden="true"
          />
          <div
            data-testid={`history-exercises-${checkin.date}`}
            className="min-w-0 font-bold text-[#111827] text-[1em] leading-[1.55]"
          >
            {isCleared ? (
              <span>
                {language === "th"
                  ? `ท่าออกกำลังกาย: ${completedCount} / ${totalCount} ท่า`
                  : `Exercises Completed: ${completedCount} / ${totalCount}`}
              </span>
            ) : (
              <span>
                {language === "th"
                  ? `0 / 0 ท่า (${t(language, "client.history.pausedDay")})`
                  : `0 / 0 (${t(language, "client.history.pausedDay")})`}
              </span>
            )}
          </div>
        </div>
      </div>

      {checkin.daily_note && checkin.daily_note.trim() && (
        <div className="rounded-xl border border-[#D1D5DB] bg-[#FAFBF9] p-3.5 text-[#111827] text-[1em] leading-[1.55] break-words">
          <span className="font-bold">
            {language === "th" ? "บันทึกเพิ่มเติม: " : "Note: "}
          </span>
          <span>{checkin.daily_note}</span>
        </div>
      )}

      {isToday && onViewTodayHep && (
        <button
          id="btn-history-view-today-hep"
          type="button"
          onClick={onViewTodayHep}
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#0F766E] bg-[#F0FDFA] px-5 py-3 font-bold text-[#115E59] text-[1em] hover:bg-[#CCFBF1] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#111827] cursor-pointer"
        >
          <Dumbbell className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{t(language, "client.home.cta.viewHep")}</span>
        </button>
      )}
    </article>
  );
}
