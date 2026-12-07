import * as React from "react";
import { CheckCircle2, Flame, GitBranch, MessageSquareText, ShieldAlert } from "lucide-react";
import type { DailyLogRecord } from "@knee-oa/shared-storage";
import {
  STATUS_LABELS,
  SYMPTOM_QUALITY_LABELS,
  ZONE_LABELS,
  formatDisplayDate,
  getPainLevelMeta,
  type KneeZoneKey,
  type Language,
  type SymptomQualityKey,
} from "@knee-oa/ui-tokens";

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
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            {language === "th"
              ? "ตารางบันทึกอาการรายวัน"
              : "Full Daily Check-In Log Table"}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {language === "th"
              ? `เรียงจากวันล่าสุด (${logs.length} รายการ)`
              : `Reverse-chronological daily history (${logs.length} record${logs.length === 1 ? "" : "s"})`}
          </p>
        </div>

        {onInspectAudit && (
          <button
            type="button"
            onClick={onInspectAudit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>
              {language === "th"
                ? "เปิดดูใน Decision Audit"
                : "Inspect in Decision Audit"}
            </span>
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
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3">
                  {language === "th" ? "วันที่" : "Date"}
                </th>
                <th className="px-4 py-3">
                  {language === "th"
                    ? "Red Flags / บวมอุ่น"
                    : "Red Flags / Acute Swelling"}
                </th>
                <th className="px-4 py-3">
                  {language === "th" ? "ตำแหน่งปวด" : "Pain Zones"}
                </th>
                <th className="px-4 py-3">NPRS</th>
                <th className="px-4 py-3">
                  {language === "th" ? "ลักษณะอาการ" : "Symptom Qualities"}
                </th>
                <th className="px-4 py-3">
                  {language === "th" ? "สถานะ Engine" : "Engine Status"}
                </th>
                <th className="px-5 py-3 text-right">
                  {language === "th" ? "ท่าที่ฝึก (X / Y)" : "Exercises (X / Y)"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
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
                  <tr
                    key={checkin.log_id || checkin.date}
                    data-testid={`daily-log-row-${checkin.date}`}
                    className={`transition-colors ${
                      isHighlighted
                        ? "bg-teal-50/50"
                        : inference.status === "LOCK_HEP"
                          ? "bg-red-50/25 hover:bg-red-50/40"
                          : inference.status === "REFER_PT_REASSESS"
                            ? "bg-amber-50/25 hover:bg-amber-50/40"
                            : "hover:bg-slate-50/80"
                    }`}
                  >
                    {/* Date + optional daily_note */}
                    <td className="px-5 py-3.5 align-top">
                      <div className="font-medium text-slate-900">
                        {formatDisplayDate(checkin.date, language)}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {checkin.date}
                      </div>
                      {checkin.daily_note && checkin.daily_note.trim() !== "" && (
                        <div className="mt-1.5 flex items-start gap-1 text-xs text-slate-600">
                          <MessageSquareText className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                          <span className="line-clamp-2 max-w-[200px]">
                            {checkin.daily_note}
                          </span>
                        </div>
                      )}
                    </td>

                    {/* Red Flags / Acute Swelling */}
                    <td className="px-4 py-3.5 align-top">
                      {!hasAnyFlag ? (
                        <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-500">
                          {language === "th" ? "ไม่มี" : "None"}
                        </span>
                      ) : (
                        <div className="flex flex-col gap-1">
                          {checkin.red_flag_fever && (
                            <span className="inline-flex w-fit items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                              <ShieldAlert className="h-3 w-3" />
                              {language === "th" ? "มีไข้" : "Fever"}
                            </span>
                          )}
                          {checkin.red_flag_severe_night_pain && (
                            <span className="inline-flex w-fit items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                              <ShieldAlert className="h-3 w-3" />
                              {language === "th"
                                ? "ปวดกลางคืนรุนแรง"
                                : "Severe Night Pain"}
                            </span>
                          )}
                          {checkin.acute_swelling_warmth && (
                            <span className="inline-flex w-fit items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                              <Flame className="h-3 w-3" />
                              {language === "th"
                                ? "บวมอุ่นเฉียบพลัน"
                                : "Acute Swelling/Warmth"}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Pain Zones */}
                    <td className="px-4 py-3.5 align-top">
                      {checkin.pain_zones.length === 0 ? (
                        <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                          {language === "th" ? "ไม่ปวด" : "No pain"}
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {checkin.pain_zones.map((zone) => {
                            const entry = ZONE_LABELS[zone as KneeZoneKey];
                            return (
                              <span
                                key={zone}
                                className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100/80 px-2 py-0.5 text-xs font-medium text-slate-700"
                              >
                                {entry
                                  ? language === "th"
                                    ? entry.short_th
                                    : entry.short_en
                                  : zone}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </td>

                    {/* NPRS Badge */}
                    <td className="px-4 py-3.5 align-top">
                      <span
                        className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-bold tabular-nums ${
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
                    </td>

                    {/* Symptom Qualities */}
                    <td className="px-4 py-3.5 align-top">
                      {checkin.symptom_qualities.length === 0 ? (
                        <span className="text-xs text-slate-400">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {checkin.symptom_qualities.map((q) => {
                            const entry =
                              SYMPTOM_QUALITY_LABELS[q as SymptomQualityKey];
                            const isNeuro = entry?.isNeuroScreen ?? false;
                            return (
                              <span
                                key={q}
                                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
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
                    </td>

                    {/* Engine Status */}
                    <td className="px-4 py-3.5 align-top">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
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
                        <span>{inference.status}</span>
                      </span>
                      <div className="mt-1 text-[11px] text-slate-500">
                        {language === "th" ? statusMeta.label_th : statusMeta.label_en}
                      </div>
                    </td>

                    {/* Exercises Completed (X / Y) */}
                    <td className="px-5 py-3.5 text-right align-top">
                      {inference.status === "CLEARED" ? (
                        <div className="inline-flex flex-col items-end">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                              isAllCompleted
                                ? "bg-emerald-50 text-emerald-700"
                                : completedCount > 0
                                  ? "bg-teal-50 text-teal-700"
                                  : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {isAllCompleted && <CheckCircle2 className="h-3.5 w-3.5" />}
                            <span>
                              {completedCount} / {totalRecommended}
                            </span>
                          </span>
                          <span className="mt-0.5 text-[11px] text-slate-400">
                            {language === "th"
                              ? `เพดาน Tier ${inference.effective_max_tier}`
                              : `Cap Tier ${inference.effective_max_tier}`}
                          </span>
                        </div>
                      ) : (
                        <div className="inline-flex flex-col items-end">
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500 tabular-nums">
                            0 / 0
                          </span>
                          <span className="mt-0.5 text-[11px] text-slate-400">
                            {language === "th" ? "งดฝึก" : "Paused"}
                          </span>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
