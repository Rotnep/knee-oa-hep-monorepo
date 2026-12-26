import * as React from "react";
import { AlertTriangle, CheckCircle2, HeartPulse, PencilLine } from "lucide-react";
import type { ConditionPlugin } from "@knee-oa/body-chart";
import {
  evaluateVitalSigns,
  normalizeVitalSigns,
  type AffectedSide,
  type ClinicalZoneFinding,
  type PTVitalSigns,
  type PainfulRomRange,
  type SymptomQuality,
} from "@knee-oa/core-engine";
import {
  FINDING_TYPE_LABELS,
  SYMPTOM_QUALITY_LABELS,
  ZONE_LABELS,
  getPainLevelMeta,
  t,
  type KneeZoneKey,
  type Language,
} from "@knee-oa/ui-tokens";
import { CLIENT_ROM_PAIN_LABELS, getPainLevelLabel } from "./Step3PainAndSymptoms";

export interface Step4ReviewSubmitProps {
  language: Language;
  plugin: ConditionPlugin;
  redFlagFever: boolean;
  redFlagSevereNightPain: boolean;
  acuteSwellingWarmth: boolean;
  vitalSigns?: PTVitalSigns | null;
  painZones: string[];
  painZonesBySide?: { left: string[]; right: string[] };
  bodyChartFindings?: ClinicalZoneFinding[];
  noPainSelected: boolean;
  nprs: number;
  symptomQualities: SymptomQuality[];
  painfulRomRanges?: PainfulRomRange[];
  dailyNote: string;
  onJumpToStep: (step: 1 | 2 | 3) => void;
}

function resolveZoneDisplayLabel(
  zoneId: string,
  plugin: ConditionPlugin,
  language: Language
): string {
  const fromPlugin = plugin.zones.find((z) => z.id === zoneId);
  if (fromPlugin) {
    return language === "th" ? fromPlugin.label_th : fromPlugin.label_en;
  }
  const fromTokens = ZONE_LABELS[zoneId as KneeZoneKey];
  if (fromTokens) {
    return language === "th" ? fromTokens.label_th : fromTokens.label_en;
  }
  return zoneId;
}

export function Step4ReviewSubmit({
  language,
  plugin,
  redFlagFever,
  redFlagSevereNightPain,
  acuteSwellingWarmth,
  vitalSigns,
  painZones,
  painZonesBySide,
  bodyChartFindings,
  noPainSelected,
  nprs,
  symptomQualities,
  painfulRomRanges = [],
  dailyNote,
  onJumpToStep,
}: Step4ReviewSubmitProps): React.JSX.Element {
  const normalizedVitals = React.useMemo(
    () => normalizeVitalSigns(vitalSigns),
    [vitalSigns]
  );
  const vitalsEval = React.useMemo(
    () => evaluateVitalSigns(normalizedVitals),
    [normalizedVitals]
  );
  const hasAnySafetyAlert =
    redFlagFever ||
    redFlagSevereNightPain ||
    acuteSwellingWarmth ||
    vitalsEval.status === "danger" ||
    vitalsEval.status === "caution";
  const painMeta = getPainLevelMeta(nprs);
  const painLevelText = getPainLevelLabel(painMeta.level, language);

  const safetyItems = [
    {
      id: "fever",
      question: t(language, "client.wizard.step1.fever.question"),
      value: redFlagFever,
      isRedFlag: true,
    },
    {
      id: "night-pain",
      question: t(language, "client.wizard.step1.nightPain.question"),
      value: redFlagSevereNightPain,
      isRedFlag: true,
    },
    {
      id: "swelling",
      question: t(language, "client.wizard.step1.swelling.question"),
      value: acuteSwellingWarmth,
      isRedFlag: false,
    },
  ];

  const vitalParts: string[] = [];
  if (normalizedVitals) {
    if (
      normalizedVitals.bp_systolic != null ||
      normalizedVitals.bp_diastolic != null
    ) {
      vitalParts.push(
        language === "th"
          ? `ความดัน ${normalizedVitals.bp_systolic ?? "—"}/${normalizedVitals.bp_diastolic ?? "—"} mmHg`
          : `BP ${normalizedVitals.bp_systolic ?? "—"}/${normalizedVitals.bp_diastolic ?? "—"} mmHg`
      );
    }
    if (normalizedVitals.heart_rate_bpm != null) {
      vitalParts.push(
        language === "th"
          ? `ชีพจร ${normalizedVitals.heart_rate_bpm} ครั้ง/นาที`
          : `HR ${normalizedVitals.heart_rate_bpm} bpm`
      );
    }
    if (normalizedVitals.temp_c != null) {
      vitalParts.push(
        language === "th"
          ? `อุณหภูมิ ${normalizedVitals.temp_c}°C`
          : `Temp ${normalizedVitals.temp_c}°C`
      );
    }
    if (normalizedVitals.spo2_pct != null) {
      vitalParts.push(`SpO₂ ${normalizedVitals.spo2_pct}%`);
    }
    if (normalizedVitals.resp_rate_bpm != null) {
      vitalParts.push(
        language === "th"
          ? `หายใจ ${normalizedVitals.resp_rate_bpm} ครั้ง/นาที`
          : `RR ${normalizedVitals.resp_rate_bpm}/min`
      );
    }
  }

  const zoneLabels = painZones.map((zoneId) =>
    resolveZoneDisplayLabel(zoneId, plugin, language)
  );

  const symptomLabels = symptomQualities.map((q) => {
    const entry = SYMPTOM_QUALITY_LABELS[q];
    return language === "th" ? entry.label_th : entry.label_en;
  });

  const trimmedNote = dailyNote.trim();

  return (
    <section
      aria-labelledby="step4-heading"
      data-testid="wizard-step-4"
      className="flex flex-col gap-4"
    >
      {/* Header */}
      <div className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 space-y-2">
        <h2
          id="step4-heading"
          className="text-[1.35em] font-bold leading-[1.45] text-[#111827]"
        >
          {t(language, "client.wizard.step4.title")}
        </h2>
        <p className="text-[1em] font-normal leading-[1.6] text-[#1F2937]">
          {t(language, "client.wizard.step4.subtitle")}
        </p>
      </div>

      {/* Review Card 1: Safety Questions */}
      <div
        data-testid="review-safety-card"
        className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <h3 className="text-[1.15em] font-bold text-[#111827]">
              {t(language, "client.wizard.step4.safetySummary")}
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1 text-[1em] font-bold text-[#111827] ${
                hasAnySafetyAlert
                  ? "border-[#991B1B] bg-[#FEF2F2]"
                  : "border-[#065F46] bg-[#ECFDF5]"
              }`}
            >
              {hasAnySafetyAlert ? (
                <AlertTriangle
                  className="h-5 w-5 shrink-0 text-[#991B1B]"
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-[#065F46]"
                  aria-hidden="true"
                />
              )}
              <span>
                {hasAnySafetyAlert
                  ? t(language, "client.wizard.step4.hasAlert")
                  : t(language, "client.wizard.step4.allNo")}
              </span>
            </span>
          </div>

          <button
            id="btn-review-edit-step1"
            type="button"
            onClick={() => onJumpToStep(1)}
            className="min-h-[56px] rounded-xl border-2 border-[#374151] bg-[#FAFBF9] px-4 py-2.5 text-[1em] font-bold text-[#111827] hover:border-[#115E59] hover:bg-[#F0FDFA] inline-flex items-center gap-2 cursor-pointer"
          >
            <PencilLine className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t(language, "common.edit")}</span>
          </button>
        </div>

        <ul className="flex flex-col gap-3">
          {safetyItems.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] bg-[#FAFBF9] px-4 py-3"
            >
              <span className="min-w-0 flex-1 text-[1em] font-semibold text-[#111827] break-words">
                {item.question}
              </span>
              <span
                className={`inline-flex items-center rounded-xl border-2 px-3.5 py-1 text-[1em] font-bold ${
                  item.value
                    ? item.isRedFlag
                      ? "border-[#7F1D1D] bg-[#991B1B] text-white"
                      : "border-[#78350F] bg-[#92400E] text-white"
                    : "border-[#065F46] bg-[#ECFDF5] text-[#065F46]"
                }`}
              >
                {item.value
                  ? t(language, "common.yes")
                  : t(language, "common.no")}
              </span>
            </li>
          ))}

          <li
            data-testid="review-vitals-row"
            className="flex flex-col gap-2 rounded-xl border border-[#E5E7EB] bg-[#FAFBF9] px-4 py-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-[1em] font-semibold text-[#111827]">
                <HeartPulse
                  className="h-5 w-5 shrink-0 text-[#115E59]"
                  aria-hidden="true"
                />
                <span>{t(language, "client.vitals.reviewLabel")}</span>
              </span>
              <span
                className={`inline-flex items-center rounded-xl border-2 px-3 py-1 text-[0.95em] font-bold ${
                  vitalsEval.status === "danger"
                    ? "border-[#991B1B] bg-[#FEF2F2] text-[#991B1B]"
                    : vitalsEval.status === "caution"
                      ? "border-[#92400E] bg-[#FFFBEB] text-[#92400E]"
                      : vitalsEval.status === "normal"
                        ? "border-[#065F46] bg-[#ECFDF5] text-[#065F46]"
                        : "border-[#CBD5E1] bg-white text-[#374151]"
                }`}
              >
                {t(language, `client.vitals.status.${vitalsEval.status}`)}
              </span>
            </div>
            {vitalParts.length > 0 && (
              <p className="text-[0.95em] font-semibold text-[#1F2937] break-words">
                {vitalParts.join(" · ")}
              </p>
            )}
          </li>
        </ul>
      </div>

      {/* Review Card 2: Pain Zones */}
      <div
        data-testid="review-zones-card"
        className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
          <h3 className="text-[1.15em] font-bold text-[#111827]">
            {t(language, "client.wizard.step4.zonesSummary")}
          </h3>
          <button
            id="btn-review-edit-step2"
            type="button"
            onClick={() => onJumpToStep(2)}
            className="min-h-[56px] rounded-xl border-2 border-[#374151] bg-[#FAFBF9] px-4 py-2.5 text-[1em] font-bold text-[#111827] hover:border-[#115E59] hover:bg-[#F0FDFA] inline-flex items-center gap-2 cursor-pointer"
          >
            <PencilLine className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t(language, "common.edit")}</span>
          </button>
        </div>

        {bodyChartFindings && bodyChartFindings.length > 0 ? (
          <div className="flex flex-col gap-3">
            {(["right", "left", "bilateral"] as AffectedSide[]).map((side) => {
              const sideFindings = bodyChartFindings.filter(
                (f) => (f.side ?? "right") === side
              );
              if (sideFindings.length === 0) return null;
              const sideHeading =
                side === "right"
                  ? language === "th"
                    ? "เข่าขวา"
                    : "Right Knee"
                  : side === "left"
                    ? language === "th"
                      ? "เข่าซ้าย"
                      : "Left Knee"
                    : language === "th"
                      ? "ทั้งสองข้าง"
                      : "Both Knees";
              return (
                <div key={side} className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-lg border-2 border-[#115E59] bg-[#F0FDFA] px-3 py-1.5 text-[0.95em] font-bold text-[#115E59]">
                    {sideHeading}
                  </span>
                  {sideFindings.map((f, idx) => {
                    const meta = FINDING_TYPE_LABELS[f.finding_type];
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
                        key={`${side}-${f.zone}-${f.finding_type}-${idx}`}
                        className="inline-flex flex-wrap items-center gap-1.5 rounded-xl px-3.5 py-2 text-[0.95em] font-bold"
                        style={{
                          backgroundColor: meta.badgeBg,
                          color: meta.badgeText,
                          border: `2px solid ${meta.badgeBorder}`,
                        }}
                      >
                        <span
                          className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: meta.dotColor }}
                        />
                        <span>{resolveZoneDisplayLabel(f.zone, plugin, language)}</span>
                        <span>·</span>
                        <span>{language === "th" ? meta.label_th : meta.label_en}</span>
                        {sevLabel ? (
                          <span className="rounded bg-white/80 px-1.5 py-0.5 text-[0.85em] font-semibold">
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
              );
            })}
          </div>
        ) : painZonesBySide &&
        (painZonesBySide.right.length > 0 || painZonesBySide.left.length > 0) ? (
          <div className="flex flex-col gap-3">
            {(["right", "left"] as const).map((side) => {
              const sideZones = painZonesBySide[side];
              if (sideZones.length === 0) return null;
              const sideHeading =
                side === "right"
                  ? language === "th"
                    ? "เข่าขวา"
                    : "Right Knee"
                  : language === "th"
                    ? "เข่าซ้าย"
                    : "Left Knee";
              return (
                <div key={side} className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-lg border-2 border-[#115E59] bg-[#F0FDFA] px-3 py-1.5 text-[0.95em] font-bold text-[#115E59]">
                    {sideHeading}
                  </span>
                  {sideZones.map((zoneId) => (
                    <span
                      key={`${side}-${zoneId}`}
                      className="inline-flex items-center rounded-xl border-2 border-[#B91C1C] bg-[#FEF2F2] px-4 py-2 text-[1em] font-bold text-[#111827]"
                    >
                      {resolveZoneDisplayLabel(zoneId, plugin, language)}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        ) : zoneLabels.length > 0 ? (
          <div className="flex flex-wrap gap-3">
            {zoneLabels.map((label) => (
              <span
                key={label}
                className="inline-flex items-center rounded-xl border-2 border-[#B91C1C] bg-[#FEF2F2] px-4 py-2 text-[1em] font-bold text-[#111827]"
              >
                {label}
              </span>
            ))}
          </div>
        ) : (
          <div
            className={`inline-flex w-fit items-center rounded-xl border-2 px-4 py-2 text-[1em] font-bold text-[#111827] ${
              noPainSelected
                ? "border-[#065F46] bg-[#ECFDF5]"
                : "border-[#9CA3AF] bg-[#F3F4F6]"
            }`}
          >
            {noPainSelected
              ? t(language, "client.wizard.step2.noPainToday")
              : t(language, "client.wizard.step2.noneSelected")}
          </div>
        )}
      </div>

      {/* Review Card 3: Pain Level, Symptom Quality & Note */}
      <div
        data-testid="review-pain-card"
        className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] pb-3">
          <h3 className="text-[1.15em] font-bold text-[#111827]">
            {t(language, "client.wizard.step4.painSummary")}
          </h3>
          <button
            id="btn-review-edit-step3"
            type="button"
            onClick={() => onJumpToStep(3)}
            className="min-h-[56px] rounded-xl border-2 border-[#374151] bg-[#FAFBF9] px-4 py-2.5 text-[1em] font-bold text-[#111827] hover:border-[#115E59] hover:bg-[#F0FDFA] inline-flex items-center gap-2 cursor-pointer"
          >
            <PencilLine className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t(language, "common.edit")}</span>
          </button>
        </div>

        <div className="flex flex-col gap-4">
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 px-4 py-3.5"
            style={{
              backgroundColor: painMeta.bg,
              borderColor: painMeta.border,
            }}
          >
            <span className="text-[1.05em] font-bold text-[#111827] pastel-badge-ink">
              {nprs} / 10 ({painLevelText})
            </span>
          </div>

          <div className="space-y-2">
            <div className="text-[1em] font-bold text-[#1F2937]">
              {t(language, "client.wizard.step4.qualitySummary")}
            </div>
            {symptomLabels.length > 0 ? (
              <div className="flex flex-wrap gap-3">
                {symptomLabels.map((label) => (
                  <span
                    key={label}
                    className="inline-flex items-center rounded-xl border-2 border-[#115E59] bg-[#F0FDFA] px-4 py-2 text-[1em] font-bold text-[#111827]"
                  >
                    {label}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[1em] font-semibold text-[#1F2937]">
                {t(language, "common.none")}
              </p>
            )}
          </div>

          {painfulRomRanges.length > 0 && (
            <div
              data-testid="review-rom-pain-row"
              className="space-y-2 border-t border-[#E5E7EB] pt-3"
            >
              <div className="text-[1em] font-bold text-[#1F2937]">
                {language === "th"
                  ? "จังหวะการขยับเข่าที่รู้สึกปวด"
                  : "Painful Movement Ranges"}
              </div>
              <div className="flex flex-wrap gap-2.5">
                {painfulRomRanges.map((range) => (
                  <span
                    key={range}
                    className="inline-flex items-center rounded-xl border-2 border-[#92400E] bg-[#FFFBEB] px-4 py-2 text-[1em] font-bold text-[#111827]"
                  >
                    {language === "th"
                      ? CLIENT_ROM_PAIN_LABELS[range].th
                      : CLIENT_ROM_PAIN_LABELS[range].en}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5 border-t border-[#E5E7EB] pt-3">
            <div className="text-[1em] font-bold text-[#1F2937]">
              {t(language, "client.wizard.step4.noteSummary")}
            </div>
            <p className="text-[1em] font-medium text-[#111827] break-words">
              {trimmedNote || t(language, "common.none")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
