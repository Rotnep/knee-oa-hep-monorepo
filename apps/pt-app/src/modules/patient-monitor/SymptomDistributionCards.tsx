import * as React from "react";
import { AlertTriangle, MapPin, Sparkles } from "lucide-react";
import {
  KNEE_ZONES,
  SYMPTOM_QUALITIES,
  type PTBaselineAssessment,
} from "@knee-oa/core-engine";
import type { DailyLogRecord } from "@knee-oa/shared-storage";
import {
  SYMPTOM_QUALITY_LABELS,
  ZONE_LABELS,
  type KneeZoneKey,
  type Language,
  type SymptomQualityKey,
} from "@knee-oa/ui-tokens";

export interface SymptomDistributionCardsProps {
  logsInRange: DailyLogRecord[];
  baseline: PTBaselineAssessment | null;
  language: Language;
}

export function SymptomDistributionCards({
  logsInRange,
  baseline,
  language,
}: SymptomDistributionCardsProps): React.ReactElement {
  const totalLogs = logsInRange.length;

  const zoneFrequencies = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const z of KNEE_ZONES) {
      counts.set(z, 0);
    }
    let noPainDays = 0;

    for (const log of logsInRange) {
      if (log.checkin.pain_zones.length === 0) {
        noPainDays += 1;
      } else {
        const uniqueZones = new Set(log.checkin.pain_zones);
        for (const z of uniqueZones) {
          counts.set(z, (counts.get(z) ?? 0) + 1);
        }
      }
    }

    const items = Array.from(counts.entries()).map(([zoneId, count]) => {
      const meta = ZONE_LABELS[zoneId as KneeZoneKey];
      const pct = totalLogs > 0 ? Math.round((count / totalLogs) * 100) : 0;
      return {
        zoneId,
        label: meta
          ? language === "th"
            ? meta.label_th
            : meta.label_en
          : zoneId,
        count,
        pct,
      };
    });

    items.sort((a, b) => b.count - a.count);
    return { items, noPainDays };
  }, [logsInRange, totalLogs, language]);

  const qualityFrequencies = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of SYMPTOM_QUALITIES) {
      counts.set(q, 0);
    }

    for (const log of logsInRange) {
      const uniqueQualities = new Set(log.checkin.symptom_qualities);
      for (const q of uniqueQualities) {
        counts.set(q, (counts.get(q) ?? 0) + 1);
      }
    }

    const items = Array.from(counts.entries()).map(([qualityId, count]) => {
      const meta = SYMPTOM_QUALITY_LABELS[qualityId as SymptomQualityKey];
      const pct = totalLogs > 0 ? Math.round((count / totalLogs) * 100) : 0;
      return {
        qualityId,
        label: meta
          ? language === "th"
            ? meta.label_th
            : meta.label_en
          : qualityId,
        isNeuroScreen: meta?.isNeuroScreen ?? false,
        count,
        pct,
      };
    });

    items.sort((a, b) => b.count - a.count);
    return items;
  }, [logsInRange, totalLogs, language]);

  const newlyReportedZones = React.useMemo(() => {
    if (!baseline || !Array.isArray(baseline.pt_body_chart_findings)) {
      return [];
    }
    const baselineZoneSet = new Set(
      baseline.pt_body_chart_findings.map((f) => f.zone)
    );
    if (baselineZoneSet.size === 0) return [];
    return zoneFrequencies.items
      .filter((item) => item.count > 0 && !baselineZoneSet.has(item.zoneId as KneeZoneKey))
      .map((item) => item.label);
  }, [baseline, zoneFrequencies.items]);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
      {/* Body-Zone Frequency Card */}
      <section
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        data-testid="zone-frequency-card"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <MapPin className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {language === "th"
                  ? "ความถี่ตำแหน่งปวดที่ผู้ป่วยรายงาน"
                  : "Body-Zone Pain Frequency"}
              </h3>
              <p className="text-xs text-slate-500">
                {language === "th"
                  ? `จาก ${totalLogs} วันที่มีการเช็กอาการ`
                  : `Across ${totalLogs} logged check-in(s)`}
              </p>
            </div>
          </div>
          {zoneFrequencies.noPainDays > 0 && (
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              {language === "th"
                ? `ไม่ปวด ${zoneFrequencies.noPainDays} วัน`
                : `${zoneFrequencies.noPainDays} pain-free day(s)`}
            </span>
          )}
        </div>

        {totalLogs === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            {language === "th"
              ? "ยังไม่มีข้อมูลตำแหน่งปวดในช่วงเวลานี้"
              : "No pain zone entries in this range."}
          </p>
        ) : (
          <div className="space-y-3">
            {zoneFrequencies.items.map((item) => (
              <div key={item.zoneId} data-testid={`zone-freq-${item.zoneId}`}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">{item.label}</span>
                  <span className="tabular-nums text-slate-600">
                    {item.count}/{totalLogs}{" "}
                    {language === "th" ? "วัน" : item.count === 1 ? "day" : "days"} (
                    {item.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      item.zoneId === "diffuse" && item.count > 0
                        ? "bg-red-500"
                        : item.count > 0
                          ? "bg-teal-600"
                          : "bg-slate-200"
                    }`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {newlyReportedZones.length > 0 && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>
              {language === "th"
                ? `พบตำแหน่งที่ผู้ป่วยรายงานใหม่ซึ่งยังไม่เคยบันทึกในผลตรวจร่างกายตั้งต้น: ${newlyReportedZones.join(", ")}`
                : `Client reported new zone(s) not marked in baseline physical exam: ${newlyReportedZones.join(", ")}`}
            </span>
          </div>
        )}
      </section>

      {/* Symptom-Quality Frequency Card */}
      <section
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        data-testid="quality-frequency-card"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {language === "th"
                  ? "ความถี่ลักษณะอาการที่รายงาน"
                  : "Symptom-Quality Frequency"}
              </h3>
              <p className="text-xs text-slate-500">
                {language === "th"
                  ? "ช่วยคัดกรองอาการปวดตึงข้อ vs อาการทางระบบประสาท"
                  : "Distinguishes mechanical OA symptoms from neuro screen triggers"}
              </p>
            </div>
          </div>
        </div>

        {totalLogs === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            {language === "th"
              ? "ยังไม่มีข้อมูลลักษณะอาการในช่วงเวลานี้"
              : "No symptom quality entries in this range."}
          </p>
        ) : (
          <div className="space-y-3">
            {qualityFrequencies.map((item) => (
              <div key={item.qualityId} data-testid={`quality-freq-${item.qualityId}`}>
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-slate-800">{item.label}</span>
                    {item.isNeuroScreen && (
                      <span
                        className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          item.count > 0
                            ? "border border-amber-300 bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {language === "th" ? "คัดกรองระบบประสาท" : "Neuro Screen"}
                      </span>
                    )}
                  </div>
                  <span className="tabular-nums text-slate-600">
                    {item.count}/{totalLogs}{" "}
                    {language === "th" ? "วัน" : item.count === 1 ? "day" : "days"} (
                    {item.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      item.isNeuroScreen && item.count > 0
                        ? "bg-amber-500"
                        : item.qualityId === "sharp" && item.count > 0
                          ? "bg-rose-500"
                          : item.count > 0
                            ? "bg-slate-700"
                            : "bg-slate-200"
                    }`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
