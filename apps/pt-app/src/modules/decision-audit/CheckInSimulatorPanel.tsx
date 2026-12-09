import * as React from "react";
import { FlaskConical, RotateCcw, ShieldAlert, Sparkles } from "lucide-react";
import {
  KNEE_ZONES,
  SYMPTOM_QUALITIES,
  type ExerciseTier,
  type InferenceResult,
  type KneeZone,
  type SymptomQuality,
} from "@knee-oa/core-engine";
import {
  STATUS_LABELS,
  SYMPTOM_QUALITY_LABELS,
  TIER_DESCRIPTIONS,
  ZONE_LABELS,
  getPainLevelMeta,
  t,
  type ExerciseTierKey,
  type KneeZoneKey,
  type Language,
  type SymptomQualityKey,
} from "@knee-oa/ui-tokens";
import { formatClinicalStatus } from "../../utils/clinicalFormatters";

export interface SimulatorState {
  nprs: number;
  pain_zones: KneeZone[];
  symptom_qualities: SymptomQuality[];
  red_flag_fever: boolean;
  red_flag_severe_night_pain: boolean;
  acute_swelling_warmth: boolean;
  max_allowed_tier: ExerciseTier;
  omitOptionalBaselineDefaults: boolean;
}

export interface CheckInSimulatorPanelProps {
  simState: SimulatorState;
  isSimulating: boolean;
  simulatedResult: InferenceResult;
  language: Language;
  onUpdate: (patch: Partial<SimulatorState>) => void;
  onResetToLatestLog: () => void;
}

const TIER_OPTIONS: ExerciseTier[] = [1, 2, 3, 4];

export function CheckInSimulatorPanel({
  simState,
  isSimulating,
  simulatedResult,
  language,
  onUpdate,
  onResetToLatestLog,
}: CheckInSimulatorPanelProps): React.ReactElement {
  const painMeta = getPainLevelMeta(simState.nprs);
  const statusMeta = STATUS_LABELS[simulatedResult.status];

  const toggleZone = (zone: KneeZone): void => {
    const exists = simState.pain_zones.includes(zone);
    const next = exists
      ? simState.pain_zones.filter((z) => z !== zone)
      : [...simState.pain_zones, zone];
    onUpdate({ pain_zones: next });
  };

  const toggleQuality = (quality: SymptomQuality): void => {
    const exists = simState.symptom_qualities.includes(quality);
    const next = exists
      ? simState.symptom_qualities.filter((q) => q !== quality)
      : [...simState.symptom_qualities, quality];
    onUpdate({ symptom_qualities: next });
  };

  return (
    <aside
      id="simulator-sandbox-panel"
      data-testid="simulator-panel"
      aria-label={t(language, "pt.audit.simulatorTitle")}
      className={`rounded-xl border bg-white p-5 shadow-xs transition ${
        isSimulating
          ? "border-teal-500 ring-2 ring-teal-500/15"
          : "border-slate-200"
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-2.5">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              isSimulating
                ? "bg-teal-600 text-white"
                : "bg-teal-50 text-teal-700"
            }`}
          >
            <FlaskConical className="h-4 w-4" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                {t(language, "pt.audit.simulatorTitle")}
              </h3>
              {isSimulating && (
                <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold tracking-wide text-teal-800">
                  {language === "th" ? "กำลังจำลองผล" : "Simulation Active"}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {language === "th"
                ? "ทดลองปรับอาการผู้ป่วยเพื่อดูคำแนะนำทางคลินิกทันที โดยไม่กระทบประวัติจริง"
                : "Preview clinical exercise adjustments without altering saved patient records."}
            </p>
          </div>
        </div>
      </div>

      {/* Live Output Summary Banner */}
      <div
        className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
        data-testid="simulator-live-output"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-wide text-slate-600">
            {language === "th" ? "ผลจำลองเบื้องต้น" : "Simulated Clinical Result"}
          </span>
          <span
            className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold"
            style={{
              backgroundColor: statusMeta.bg,
              color: statusMeta.text,
              borderColor: statusMeta.border,
            }}
          >
            {formatClinicalStatus(simulatedResult.status, language)}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-700">
          <span>
            <strong>{simulatedResult.recommended_exercises.length}</strong>{" "}
            {language === "th" ? "ท่าที่แนะนำ" : "exercise(s)"}
          </span>
          <span className="text-slate-300">•</span>
          <span>
            {language === "th" ? "ระดับความหนักสูงสุด:" : "Active Ceiling:"}{" "}
            <strong>
              {language === "th"
                ? `ระดับ ${simulatedResult.effective_max_tier}`
                : `Tier ${simulatedResult.effective_max_tier}`}
            </strong>
          </span>
          {simulatedResult.was_tier_capped && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
              {language === "th" ? "ปรับลดตามเพดาน" : "Ceiling Applied"}
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 space-y-5">
        {/* 1. Pain Score Slider + Quick Buttons */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label
              htmlFor="sim-nprs-range"
              className="text-xs font-semibold text-slate-800"
            >
              {language === "th"
                ? "ระดับความปวด (0–10 คะแนน)"
                : "Simulated Pain Score (0–10)"}
            </label>
            <span
              className="inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold tabular-nums"
              style={{
                backgroundColor: painMeta.bg,
                color: painMeta.text,
                borderColor: painMeta.border,
              }}
            >
              {simState.nprs} / 10
              {simState.nprs >= 7
                ? language === "th"
                  ? " · เกณฑ์งดฝึก"
                  : " · Safety Hold"
                : ""}
            </span>
          </div>

          <input
            id="sim-nprs-range"
            type="range"
            min={0}
            max={10}
            step={1}
            value={simState.nprs}
            onChange={(e) => onUpdate({ nprs: Number(e.target.value) })}
            className="h-2 w-full cursor-pointer accent-teal-600"
          />

          <div className="mt-2 grid grid-cols-6 gap-1.5 sm:grid-cols-11">
            {Array.from({ length: 11 }, (_, score) => {
              const selected = simState.nprs === score;
              const isDanger = score >= 7;
              return (
                <button
                  key={score}
                  id={`sim-nprs-${score}`}
                  type="button"
                  onClick={() => onUpdate({ nprs: score })}
                  className={`rounded py-1.5 text-center text-xs font-bold tabular-nums transition ${
                    selected
                      ? isDanger
                        ? "bg-red-600 text-white"
                        : "bg-teal-600 text-white"
                      : isDanger
                        ? "border border-red-200 bg-red-50/60 text-red-700 hover:bg-red-100"
                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {score}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Simulated Max Allowed Tier */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              {language === "th"
                ? "จำลองเพดานระดับความหนัก (ระดับ 1–4)"
                : "Simulated Intensity Ceiling (Tier 1–4)"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {TIER_OPTIONS.map((tier) => {
              const selected = simState.max_allowed_tier === tier;
              const meta = TIER_DESCRIPTIONS[tier as ExerciseTierKey];
              return (
                <button
                  key={tier}
                  id={`sim-tier-${tier}`}
                  type="button"
                  title={language === "th" ? meta.title_th : meta.title_en}
                  onClick={() => onUpdate({ max_allowed_tier: tier })}
                  className={`rounded-lg border px-3 py-2 text-center text-xs font-bold transition ${
                    selected
                      ? "border-teal-600 bg-teal-600 text-white shadow-2xs"
                      : "border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/50"
                  }`}
                >
                  {language === "th" ? `ระดับ ${tier}` : `Tier ${tier}`}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Warning Signs & Acute Swelling */}
        <div>
          <span className="mb-2 block text-xs font-semibold text-slate-800">
            {language === "th"
              ? "สัญญาณเตือนอันตราย & อาการบวมอุ่น"
              : "Clinical Warning Signs & Acute Swelling"}
          </span>
          <div className="space-y-2">
            <label
              htmlFor="sim-red-flag-fever"
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 text-xs transition ${
                simState.red_flag_fever
                  ? "border-red-300 bg-red-50 text-red-900"
                  : "border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center gap-2 font-medium">
                <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
                <span>
                  {language === "th"
                    ? "มีไข้หรือตัวร้อนร่วมด้วย"
                    : "Systemic Fever"}
                </span>
              </span>
              <input
                id="sim-red-flag-fever"
                type="checkbox"
                checked={simState.red_flag_fever}
                onChange={(e) => onUpdate({ red_flag_fever: e.target.checked })}
                className="h-4 w-4 accent-red-600"
              />
            </label>

            <label
              htmlFor="sim-red-flag-night-pain"
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 text-xs transition ${
                simState.red_flag_severe_night_pain
                  ? "border-red-300 bg-red-50 text-red-900"
                  : "border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center gap-2 font-medium">
                <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
                <span>
                  {language === "th"
                    ? "ปวดเข่ามากตอนกลางคืนจนนอนไม่หลับ"
                    : "Severe Night Pain"}
                </span>
              </span>
              <input
                id="sim-red-flag-night-pain"
                type="checkbox"
                checked={simState.red_flag_severe_night_pain}
                onChange={(e) =>
                  onUpdate({ red_flag_severe_night_pain: e.target.checked })
                }
                className="h-4 w-4 accent-red-600"
              />
            </label>

            <label
              htmlFor="sim-acute-swelling"
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 text-xs transition ${
                simState.acute_swelling_warmth
                  ? "border-amber-300 bg-amber-50 text-amber-900"
                  : "border-slate-200 bg-slate-50/60 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center gap-2 font-medium">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                <span>
                  {language === "th"
                    ? "ข้อเข่าบวม แดง หรืออุ่นร้อนเฉียบพลัน"
                    : "Acute Knee Swelling / Warmth"}
                </span>
              </span>
              <input
                id="sim-acute-swelling"
                type="checkbox"
                checked={simState.acute_swelling_warmth}
                onChange={(e) =>
                  onUpdate({ acute_swelling_warmth: e.target.checked })
                }
                className="h-4 w-4 accent-amber-600"
              />
            </label>
          </div>
        </div>

        {/* 4. Pain Zones */}
        <div>
          <span className="mb-2 block text-xs font-semibold text-slate-800">
            {language === "th" ? "บริเวณที่ปวด" : "Pain Locations"}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {KNEE_ZONES.map((zone) => {
              const active = simState.pain_zones.includes(zone);
              const meta = ZONE_LABELS[zone as KneeZoneKey];
              return (
                <button
                  key={zone}
                  id={`sim-zone-${zone}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleZone(zone)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-teal-600 bg-teal-50 text-teal-800"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {meta
                    ? language === "th"
                      ? meta.short_th
                      : meta.short_en
                    : zone}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Symptom Qualities */}
        <div>
          <span className="mb-2 block text-xs font-semibold text-slate-800">
            {language === "th" ? "ลักษณะอาการ" : "Symptom Characteristics"}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SYMPTOM_QUALITIES.map((quality) => {
              const active = simState.symptom_qualities.includes(quality);
              const meta = SYMPTOM_QUALITY_LABELS[quality as SymptomQualityKey];
              const isNeuro = meta?.isNeuroScreen ?? false;
              return (
                <button
                  key={quality}
                  id={`sim-quality-${quality}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleQuality(quality)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? isNeuro
                        ? "border-amber-500 bg-amber-50 font-semibold text-amber-900"
                        : "border-teal-600 bg-teal-50 text-teal-800"
                      : isNeuro
                        ? "border-amber-200 bg-white text-amber-800 hover:bg-amber-50/50"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {meta
                    ? language === "th"
                      ? meta.label_th
                      : meta.label_en
                    : quality}
                  {isNeuro && " *"}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            {language === "th"
              ? "* อาการชาหรือปวดร้าวลงขา จะแจ้งเตือนให้นักกายภาพบำบัดประเมินซ้ำก่อนฝึก"
              : "* Selecting numbness or radiating leg pain recommends clinician reassessment."}
          </p>
        </div>

        {/* 6. Preview Conservative Defaults Toggle */}
        <label
          htmlFor="sim-omit-defaults"
          className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-700"
        >
          <span>
            {language === "th"
              ? "จำลองกรณีเว้นว่างค่าตรวจร่างกาย (ใช้ค่าตั้งต้นเชิงปลอดภัย)"
              : "Simulate omitted baseline exam values (use conservative defaults)"}
          </span>
          <input
            id="sim-omit-defaults"
            type="checkbox"
            checked={simState.omitOptionalBaselineDefaults}
            onChange={(e) =>
              onUpdate({ omitOptionalBaselineDefaults: e.target.checked })
            }
            className="h-4 w-4 shrink-0 accent-teal-600"
          />
        </label>

        {/* Reset to Patient's Latest Log */}
        <div className="border-t border-slate-100 pt-3">
          <button
            id="btn-reset-simulator"
            type="button"
            onClick={onResetToLatestLog}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>
              {language === "th"
                ? "รีเซ็ตกลับเป็นบันทึกล่าสุดของผู้ป่วย"
                : "Reset to Patient's Latest Log"}
            </span>
          </button>
          <p className="mt-2 text-center text-[11px] text-slate-400">
            {language === "th"
              ? "การทดลองจำลองผลไม่เปลี่ยนแปลงข้อมูลจริงของผู้ป่วย"
              : "Simulated previews never overwrite saved patient records."}
          </p>
        </div>
      </div>
    </aside>
  );
}
