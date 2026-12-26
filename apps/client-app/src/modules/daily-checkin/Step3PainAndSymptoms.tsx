import * as React from "react";
import { AlertTriangle, Check, ShieldAlert } from "lucide-react";
import {
  PAINFUL_ROM_RANGES,
  SYMPTOM_QUALITIES,
  type PainfulRomRange,
  type SymptomQuality,
} from "@knee-oa/core-engine";
import {
  SYMPTOM_QUALITY_LABELS,
  getPainLevelMeta,
  t,
  type Language,
} from "@knee-oa/ui-tokens";

export const CLIENT_ROM_PAIN_LABELS: Record<
  PainfulRomRange,
  { th: string; en: string }
> = {
  inner_range: {
    th: "ตอนเหยียดเข่าใกล้ตรงสุด",
    en: "When nearly straightening the knee",
  },
  mid_range: {
    th: "ตอนงอหรือเหยียดเข่าช่วงกลาง",
    en: "During mid-range bending or straightening",
  },
  outer_range: {
    th: "ตอนเริ่มขยับเข่าช่วงแรก หรือตอนเหยียดยืดขา",
    en: "At the start of moving or stretching the knee",
  },
  deep_flexion: {
    th: "ตอนงอเข่ามาก (เช่น ลุกนั่งเก้าอี้เตี้ย)",
    en: "When bending the knee deeply (e.g. low chair)",
  },
};

export interface Step3PainAndSymptomsProps {
  language: Language;
  nprs: number;
  symptomQualities: SymptomQuality[];
  painfulRomRanges?: PainfulRomRange[];
  dailyNote: string;
  onChangeNprs: (value: number) => void;
  onToggleSymptomQuality: (quality: SymptomQuality) => void;
  onTogglePainfulRomRange?: (range: PainfulRomRange) => void;
  onChangeDailyNote: (value: string) => void;
}

const NPRS_VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function getPainLevelLabel(
  level: "none" | "mild" | "moderate" | "severe",
  language: Language
): string {
  switch (level) {
    case "none":
      return t(language, "client.wizard.step3.painAnchorNone");
    case "mild":
      return t(language, "client.wizard.step3.painAnchorMild");
    case "moderate":
      return t(language, "client.wizard.step3.painAnchorModerate");
    case "severe":
      return t(language, "client.wizard.step3.painAnchorSevere");
  }
}

function getSelectedSolidColor(
  level: "none" | "mild" | "moderate" | "severe"
): { bg: string; border: string } {
  switch (level) {
    case "none":
    case "mild":
      return { bg: "#065F46", border: "#064E3B" };
    case "moderate":
      return { bg: "#92400E", border: "#78350F" };
    case "severe":
      return { bg: "#991B1B", border: "#7F1D1D" };
  }
}

export function Step3PainAndSymptoms({
  language,
  nprs,
  symptomQualities,
  painfulRomRanges = [],
  dailyNote,
  onChangeNprs,
  onToggleSymptomQuality,
  onTogglePainfulRomRange,
  onChangeDailyNote,
}: Step3PainAndSymptomsProps): React.JSX.Element {
  const activePainMeta = getPainLevelMeta(nprs);
  const activeLevelText = getPainLevelLabel(activePainMeta.level, language);
  const activeSolid = getSelectedSolidColor(activePainMeta.level);
  const selectedQualitySet = React.useMemo(
    () => new Set<SymptomQuality>(symptomQualities),
    [symptomQualities]
  );
  const selectedRangeSet = React.useMemo(
    () => new Set<PainfulRomRange>(painfulRomRanges),
    [painfulRomRanges]
  );

  const legendBands = [
    {
      label:
        language === "th" ? "0 = ไม่ปวด" : "0 = No Pain",
      bg: "#ECFDF5",
      border: "#6EE7B7",
      dot: "#065F46",
    },
    {
      label:
        language === "th" ? "1–3 = ปวดเล็กน้อย" : "1–3 = Mild",
      bg: "#ECFDF5",
      border: "#A7F3D0",
      dot: "#047857",
    },
    {
      label:
        language === "th" ? "4–6 = ปวดปานกลาง" : "4–6 = Moderate",
      bg: "#FFFBEB",
      border: "#FCD34D",
      dot: "#92400E",
    },
    {
      label:
        language === "th" ? "7–10 = ปวดมาก" : "7–10 = Severe",
      bg: "#FEF2F2",
      border: "#FCA5A5",
      dot: "#991B1B",
    },
  ];

  return (
    <section
      aria-labelledby="step3-heading"
      data-testid="wizard-step-3"
      className="flex flex-col gap-4"
    >
      {/* Section Header */}
      <div className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 space-y-2">
        <h2
          id="step3-heading"
          className="text-[1.35em] font-bold leading-[1.45] text-[#111827]"
        >
          {t(language, "client.wizard.step3.title")}
        </h2>
      </div>

      {/* Pain Level (0-10) */}
      <div className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 flex flex-col gap-4">
        <div className="space-y-1.5">
          <h3 className="text-[1.15em] font-bold leading-[1.45] text-[#111827]">
            {t(language, "client.wizard.step3.painLabel")}
          </h3>
          <p className="text-[1em] font-normal leading-[1.6] text-[#1F2937]">
            {t(language, "client.wizard.step3.painHint")}
          </p>
        </div>

        {/* Clear Legend Bands */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          aria-label={
            language === "th" ? "คำอธิบายระดับความปวด" : "Pain scale legend"
          }
        >
          {legendBands.map((band) => (
            <div
              key={band.label}
              className="flex items-center gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-[1em] font-bold text-[#111827] pastel-badge-ink"
              style={{
                backgroundColor: band.bg,
                borderColor: band.border,
              }}
            >
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0 rounded-full"
                style={{ backgroundColor: band.dot }}
              />
              <span className="min-w-0 break-words">{band.label}</span>
            </div>
          ))}
        </div>

        {/* Big Live Readout Badge */}
        <div
          data-testid="nprs-live-readout"
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 px-4 py-4"
          style={{
            backgroundColor: activePainMeta.bg,
            borderColor: activeSolid.bg,
          }}
        >
          <span className="text-[1.1em] font-bold text-[#111827] pastel-badge-ink">
            {t(language, "client.wizard.step3.painSelectedReadout", {
              score: nprs,
              level: activeLevelText,
            })}
          </span>
          <span
            className="inline-flex min-w-[76px] items-center justify-center rounded-xl px-4 py-1.5 text-[1.25em] font-bold text-white"
            style={{ backgroundColor: activeSolid.bg }}
          >
            {nprs} / 10
          </span>
        </div>

        {/* Segmented NPRS Selector Grid (0 - 10) */}
        <div
          role="group"
          aria-label={t(language, "client.wizard.step3.painLabel")}
          className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4"
        >
          {NPRS_VALUES.map((score) => {
            const isSelected = nprs === score;
            const meta = getPainLevelMeta(score);
            const solid = getSelectedSolidColor(meta.level);

            return (
              <button
                key={score}
                id={`btn-nprs-${score}`}
                type="button"
                aria-pressed={isSelected}
                aria-label={
                  language === "th"
                    ? `ระดับความปวด ${score} เต็ม 10 (${getPainLevelLabel(meta.level, language)})`
                    : `Pain level ${score} of 10 (${getPainLevelLabel(meta.level, language)})`
                }
                onClick={() => onChangeNprs(score)}
                className="min-h-[56px] w-full rounded-2xl px-3 py-3 text-[1.25em] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                style={{
                  minHeight: "56px",
                  backgroundColor: isSelected ? solid.bg : meta.bg,
                  color: isSelected ? "#FFFFFF" : "#111827",
                  border: isSelected
                    ? `3px solid ${solid.border}`
                    : `2px solid ${meta.border}`,
                  boxShadow: isSelected
                    ? "0 0 0 3px rgba(17, 24, 39, 0.16)"
                    : undefined,
                }}
              >
                <span>{score}</span>
              </button>
            );
          })}
        </div>

        {nprs >= 7 && (
          <div
            role="status"
            data-testid="step3-high-pain-banner"
            className={`flex items-start gap-3 rounded-xl border-2 p-4 text-[1em] font-semibold leading-[1.6] text-[#111827] ${
              nprs >= 9
                ? "border-[#991B1B] bg-[#FEF2F2]"
                : "border-[#B45309] bg-[#FFFBEB]"
            }`}
          >
            <ShieldAlert
              className={`mt-0.5 h-6 w-6 shrink-0 ${
                nprs >= 9 ? "text-[#991B1B]" : "text-[#B45309]"
              }`}
              aria-hidden="true"
            />
            <span>
              {nprs >= 9
                ? language === "th"
                  ? "ระดับความปวด 9–10 ถือว่าปวดรุนแรงมาก เพื่อความปลอดภัย ระบบจะแนะนำให้พักการออกกำลังกายในวันนี้"
                  : "A pain score of 9–10 indicates very severe pain. For your safety, today's home exercises will be paused."
                : language === "th"
                  ? "ระดับความปวด 7–8 ค่อนข้างสูง: หากเจ็บตั้งแต่ช่วงเริ่มขยับ หรือมีไข้/ปวดกลางคืน/เข่าบวมอุ่น ระบบจะแนะนำให้พักก่อน แต่หากไม่เจ็บช่วงเริ่มขยับ ระบบจะคัดเฉพาะท่าเบาที่ไม่ลงน้ำหนัก (หรือพักหากไม่มีท่าที่เหมาะสม)"
                  : "Pain 7–8 is quite high: if initial movement hurts (or fever, night pain, or swelling is present), exercises will be paused. Otherwise only ultra-gentle unloaded exercises are offered (or rest if none fit safely)."}
            </span>
          </div>
        )}
      </div>

      {/* Symptom Quality Cards */}
      <div className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 flex flex-col gap-4">
        <div className="space-y-1.5">
          <h3 className="text-[1.15em] font-bold leading-[1.45] text-[#111827]">
            {t(language, "client.wizard.step3.qualityLabel")}
          </h3>
          <p className="text-[1em] font-normal leading-[1.6] text-[#1F2937]">
            {t(language, "client.wizard.step3.qualityHint")}
          </p>
        </div>

        <div className="flex flex-col gap-4">
          {SYMPTOM_QUALITIES.map((quality) => {
            const entry = SYMPTOM_QUALITY_LABELS[quality];
            const selected = selectedQualitySet.has(quality);
            const label =
              language === "th" ? entry.label_th : entry.label_en;
            const description =
              language === "th" ? entry.description_th : entry.description_en;

            const activeBorder = entry.isNeuroScreen ? "#92400E" : "#065F46";

            return (
              <button
                key={quality}
                id={`btn-symptom-${quality}`}
                type="button"
                aria-pressed={selected}
                onClick={() => onToggleSymptomQuality(quality)}
                className={`min-h-[56px] w-full rounded-2xl px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer text-[#111827] ${
                  selected
                    ? entry.isNeuroScreen
                      ? "border-[2.5px] border-[#92400E] bg-[#FFFBEB]"
                      : "border-[2.5px] border-[#065F46] bg-[#ECFDF5]"
                    : "border-2 border-[#9CA3AF] bg-white"
                }`}
                style={{ minHeight: "56px" }}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[1.1em] font-bold leading-[1.4] text-[#111827] break-words">
                      {label}
                    </span>
                    {selected && entry.isNeuroScreen && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#92400E] bg-white px-2.5 py-0.5 text-[1em] font-bold text-[#78350F]">
                        <AlertTriangle
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {language === "th"
                            ? "แนะนำปรึกษานักกายภาพบำบัด"
                            : "Physical therapist check advised"}
                        </span>
                      </span>
                    )}
                  </div>
                  <p className="text-[1em] font-normal leading-[1.6] text-[#1F2937] break-words">
                    {description}
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2"
                  style={{
                    backgroundColor: selected ? activeBorder : "#FAFBF9",
                    borderColor: selected ? activeBorder : "#6B7280",
                    color: "#FFFFFF",
                  }}
                >
                  {selected ? <Check className="h-5 w-5" strokeWidth={3} /> : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Movement-Range Pain Check (Plain Warm Thai, Zero Jargon) */}
      {onTogglePainfulRomRange && (
        <div
          data-testid="step3-rom-pain-section"
          className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 flex flex-col gap-4"
        >
          <div className="space-y-1.5">
            <h3 className="text-[1.15em] font-bold leading-[1.45] text-[#111827]">
              {language === "th"
                ? "จังหวะการขยับเข่าที่รู้สึกปวด (ไม่บังคับ)"
                : "When Does Your Knee Hurt Most? (Optional)"}
            </h3>
            <p className="text-[1em] font-normal leading-[1.6] text-[#1F2937]">
              {language === "th"
                ? "หากมีจังหวะที่ขยับแล้วเจ็บหรือเสียว แตะเลือกได้ เพื่อให้ระบบจัดท่าที่ไม่ไปกระตุ้นอาการเจ็บ"
                : "Select any movement range that causes pain so we can pick gentler alternatives."}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {PAINFUL_ROM_RANGES.map((range) => {
              const selected = selectedRangeSet.has(range);
              const label =
                language === "th"
                  ? CLIENT_ROM_PAIN_LABELS[range].th
                  : CLIENT_ROM_PAIN_LABELS[range].en;

              return (
                <button
                  key={range}
                  id={`btn-rom-pain-${range}`}
                  data-testid={`btn-rom-pain-${range}`}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onTogglePainfulRomRange(range)}
                  className={`min-h-[56px] w-full rounded-2xl px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer text-[#111827] ${
                    selected
                      ? "border-[2.5px] border-[#92400E] bg-[#FFFBEB]"
                      : "border-2 border-[#9CA3AF] bg-white"
                  }`}
                >
                  <span className="min-w-0 flex-1 text-[1.05em] font-bold leading-[1.45] text-[#111827] break-words">
                    {label}
                  </span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2"
                    style={{
                      backgroundColor: selected ? "#92400E" : "#FAFBF9",
                      borderColor: selected ? "#92400E" : "#6B7280",
                      color: "#FFFFFF",
                    }}
                  >
                    {selected ? <Check className="h-5 w-5" strokeWidth={3} /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional Short Note */}
      <div className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 flex flex-col gap-3">
        <label
          htmlFor="input-daily-note"
          className="text-[1.1em] font-bold leading-[1.45] text-[#111827]"
        >
          {t(language, "client.wizard.step3.noteLabel")}
        </label>
        <textarea
          id="input-daily-note"
          rows={3}
          value={dailyNote}
          onChange={(e) => onChangeDailyNote(e.target.value)}
          placeholder={t(language, "client.wizard.step3.notePlaceholder")}
          className="w-full min-h-[104px] rounded-2xl border-2 border-[#6B7280] bg-white px-4 py-3 text-[1em] leading-[1.6] text-[#111827] placeholder:text-[#4B5563]"
        />
      </div>
    </section>
  );
}
