import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  HeartPulse,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import {
  ASSESSMENT_PRIORITIES,
  KNEE_ZONES,
  MOVEMENT_RESTRICTIONS,
  SYMPTOM_QUALITIES,
  type AssessmentPriority,
  type ExerciseTier,
  type InferenceResult,
  type KneeZone,
  type MovementRestriction,
  type SymptomQuality,
} from "@knee-oa/core-engine";
import { STATUS_LABELS, type Language } from "@knee-oa/ui-tokens";
import {
  formatAssessmentPriority,
  formatMovementRestriction,
} from "../../utils/clinicalFormatters";

export interface SimulatorState {
  nprs: number;
  pain_zones: KneeZone[];
  symptom_qualities: SymptomQuality[];
  red_flag_fever: boolean;
  red_flag_severe_night_pain: boolean;
  acute_swelling_warmth: boolean;
  max_allowed_tier: ExerciseTier;
  omit_pt_exam_use_defaults: boolean;
  pt_primary_priority: AssessmentPriority | null;
  movement_restriction: MovementRestriction;
  simulate_vital_danger: boolean;
}

export interface CheckInSimulatorPanelProps {
  simState: SimulatorState;
  result: InferenceResult;
  onUpdate: (patch: Partial<SimulatorState>) => void;
  onReset: () => void;
  language: Language;
}

const ZONE_LABELS: Record<KneeZone, { th: string; en: string }> = {
  anterior: { th: "ด้านหน้าข้อเข่า", en: "Anterior" },
  medial: { th: "ด้านในข้อเข่า", en: "Medial" },
  lateral: { th: "ด้านนอกข้อเข่า", en: "Lateral" },
  posterior: { th: "ด้านหลังข้อเข่า", en: "Posterior" },
  diffuse: { th: "ทั่วข้อเข่า", en: "Diffuse" },
};

const QUALITY_LABELS: Record<SymptomQuality, { th: string; en: string }> = {
  sharp: { th: "ปวดแปลบ", en: "Sharp" },
  dull: { th: "ปวดตื้อ", en: "Dull" },
  tight: { th: "ตึงข้อเข่า", en: "Tight" },
  numb: { th: "ชาขา/เข่า", en: "Numb" },
  radiating: { th: "ปวดร้าวลงขา", en: "Radiating" },
};

const TIERS: ExerciseTier[] = [1, 2, 3, 4];

export function CheckInSimulatorPanel({
  simState,
  result,
  onUpdate,
  onReset,
  language,
}: CheckInSimulatorPanelProps): React.ReactElement {
  const statusMeta = STATUS_LABELS[result.status];
  const badgeText =
    language === "th" ? statusMeta.label_th : statusMeta.label_en;

  const toggleZone = (zone: KneeZone): void => {
    const exists = simState.pain_zones.includes(zone);
    onUpdate({
      pain_zones: exists
        ? simState.pain_zones.filter((z) => z !== zone)
        : [...simState.pain_zones, zone],
    });
  };

  const toggleQuality = (quality: SymptomQuality): void => {
    const exists = simState.symptom_qualities.includes(quality);
    onUpdate({
      symptom_qualities: exists
        ? simState.symptom_qualities.filter((q) => q !== quality)
        : [...simState.symptom_qualities, quality],
    });
  };

  return (
    <section
      id="simulator-sandbox-panel"
      data-testid="simulator-panel"
      className="rounded-xl border border-[#CBD5E1] bg-white p-4 sm:p-5 shadow-xs space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4.5 w-4.5 text-[#0F766E]" />
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              {language === "th"
                ? "ทดลองปรับเงื่อนไขอาการและแผนฟื้นฟู (Sandbox)"
                : "Interactive Clinical Scenario Simulator"}
            </h2>
            <p className="text-xs text-[#475569]">
              {language === "th"
                ? "ทดสอบผลกระทบต่อการคัดกรองและท่าออกกำลังกายโดยไม่เปลี่ยนแปลงข้อมูลจริงของผู้ป่วย"
                : "Experiment with symptoms, priorities, and vital alerts safely without mutating saved patient records."}
            </p>
          </div>
        </div>

        <button
          type="button"
          id="btn-reset-simulator"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>
            {language === "th" ? "รีเซ็ตค่าจำลอง" : "Reset Simulation"}
          </span>
        </button>
      </div>

      {/* Live Output Bar */}
      <div
        data-testid="simulator-live-output"
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-xs ${
          result.status === "CLEARED"
            ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
            : result.status === "LOCK_HEP"
              ? "border-rose-300 bg-rose-50 text-rose-950"
              : "border-amber-300 bg-amber-50 text-amber-950"
        }`}
      >
        <div className="flex items-center gap-2">
          {result.status === "CLEARED" ? (
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-700" />
          ) : result.status === "LOCK_HEP" ? (
            <ShieldAlert className="h-4.5 w-4.5 text-rose-700" />
          ) : (
            <AlertTriangle className="h-4.5 w-4.5 text-amber-700" />
          )}
          <span className="font-bold text-sm">{badgeText}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-semibold">
          <span>
            {language === "th"
              ? `เพดานใช้งาน: ระดับ ${result.effective_max_tier}`
              : `Active Ceiling: Tier ${result.effective_max_tier}`}
          </span>
          <span>·</span>
          <span>
            {language === "th"
              ? `ท่าฝึกที่แนะนำ: ${result.recommended_exercises.length} ท่า`
              : `Prescribed: ${result.recommended_exercises.length} exercises`}
          </span>
        </div>
      </div>

      {/* Pain Slider + Quick Pills */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-[#334155]">
          <span>
            {language === "th"
              ? "จำลองระดับความปวดวันนี้ (0–10)"
              : "Simulated Daily Pain Score (0–10)"}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[#0F172A]">
            {simState.nprs}/10
          </span>
        </div>
        <input
          id="sim-nprs-range"
          type="range"
          min={0}
          max={10}
          value={simState.nprs}
          onChange={(e) => onUpdate({ nprs: Number(e.target.value) })}
          className="w-full accent-[#0D9488]"
        />
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-11">
          {Array.from({ length: 11 }, (_, score) => (
            <button
              key={score}
              type="button"
              id={`sim-nprs-${score}`}
              onClick={() => onUpdate({ nprs: score })}
              className={`rounded-md border py-1 text-xs font-bold cursor-pointer ${
                simState.nprs === score
                  ? "border-[#0D9488] bg-[#0D9488] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {score}
            </button>
          ))}
        </div>
      </div>

      {/* Simulated Safety Tier Ceiling */}
      <div className="space-y-2">
        <span className="block text-xs font-bold text-[#334155]">
          {language === "th"
            ? "จำลองเพดานความหนักท่าฝึกที่อนุญาต"
            : "Simulated Clinician Tier Ceiling"}
        </span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TIERS.map((tier) => {
            const selected = simState.max_allowed_tier === tier;
            return (
              <button
                key={tier}
                type="button"
                id={`sim-tier-${tier}`}
                onClick={() => onUpdate({ max_allowed_tier: tier })}
                className={`rounded-lg border px-3 py-2 text-xs font-bold cursor-pointer ${
                  selected
                    ? "border-[#0D9488] bg-[#0D9488] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {language === "th" ? `ระดับ ${tier}` : `Tier ${tier}`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Assessment Priority & Movement Restriction */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="sim-priority-select"
            className="mb-1 block text-xs font-bold text-[#334155]"
          >
            {language === "th"
              ? "จำลองเป้าหมายหลักการฟื้นฟู"
              : "Simulated Primary Priority"}
          </label>
          <select
            id="sim-priority-select"
            value={simState.pt_primary_priority ?? ""}
            onChange={(e) =>
              onUpdate({
                pt_primary_priority: (e.target.value ||
                  null) as AssessmentPriority | null,
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#0F172A]"
          >
            <option value="">
              {language === "th" ? "ตามข้อมูลผู้ป่วย" : "Use patient baseline"}
            </option>
            {ASSESSMENT_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {formatAssessmentPriority(p, language)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="sim-restriction-select"
            className="mb-1 block text-xs font-bold text-[#334155]"
          >
            <SlidersHorizontal className="inline h-3.5 w-3.5 mr-1 text-[#0F766E]" />
            {language === "th"
              ? "จำลองการจำกัดรูปแบบท่าฝึก"
              : "Simulated Movement Restriction"}
          </label>
          <select
            id="sim-restriction-select"
            value={simState.movement_restriction}
            onChange={(e) =>
              onUpdate({
                movement_restriction: e.target.value as MovementRestriction,
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#0F172A]"
          >
            {MOVEMENT_RESTRICTIONS.map((mode) => (
              <option key={mode} value={mode}>
                {formatMovementRestriction(mode, language)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Zones & Symptom Qualities */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <span className="block text-xs font-bold text-[#334155]">
            {language === "th" ? "ตำแหน่งอาการปวด" : "Pain Zones"}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {KNEE_ZONES.map((zone) => {
              const active = simState.pain_zones.includes(zone);
              return (
                <button
                  key={zone}
                  type="button"
                  id={`sim-zone-${zone}`}
                  onClick={() => toggleZone(zone)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    active
                      ? "border-[#0F172A] bg-[#0F172A] text-white"
                      : "border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  {language === "th"
                    ? ZONE_LABELS[zone].th
                    : ZONE_LABELS[zone].en}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-bold text-[#334155]">
            {language === "th" ? "ลักษณะอาการ" : "Symptom Qualities"}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SYMPTOM_QUALITIES.map((q) => {
              const active = simState.symptom_qualities.includes(q);
              return (
                <button
                  key={q}
                  type="button"
                  id={`sim-quality-${q}`}
                  onClick={() => toggleQuality(q)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    active
                      ? "border-[#0F172A] bg-[#0F172A] text-white"
                      : "border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  {language === "th"
                    ? QUALITY_LABELS[q].th
                    : QUALITY_LABELS[q].en}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Warning & Blank-Exam Checkboxes */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <label
          htmlFor="sim-red-flag-fever"
          className="flex items-center gap-2 rounded-lg border border-slate-200 p-2.5 text-xs font-medium cursor-pointer"
        >
          <input
            id="sim-red-flag-fever"
            type="checkbox"
            checked={simState.red_flag_fever}
            onChange={(e) => onUpdate({ red_flag_fever: e.target.checked })}
            className="h-4 w-4 rounded"
          />
          <span>{language === "th" ? "มีไข้ / ตัวร้อน" : "Fever Red Flag"}</span>
        </label>

        <label
          htmlFor="sim-red-flag-night-pain"
          className="flex items-center gap-2 rounded-lg border border-slate-200 p-2.5 text-xs font-medium cursor-pointer"
        >
          <input
            id="sim-red-flag-night-pain"
            type="checkbox"
            checked={simState.red_flag_severe_night_pain}
            onChange={(e) =>
              onUpdate({ red_flag_severe_night_pain: e.target.checked })
            }
            className="h-4 w-4 rounded"
          />
          <span>
            {language === "th"
              ? "ปวดรุนแรงตอนกลางคืน"
              : "Severe Night Pain"}
          </span>
        </label>

        <label
          htmlFor="sim-acute-swelling"
          className="flex items-center gap-2 rounded-lg border border-slate-200 p-2.5 text-xs font-medium cursor-pointer"
        >
          <input
            id="sim-acute-swelling"
            type="checkbox"
            checked={simState.acute_swelling_warmth}
            onChange={(e) =>
              onUpdate({ acute_swelling_warmth: e.target.checked })
            }
            className="h-4 w-4 rounded"
          />
          <span>
            {language === "th"
              ? "เข่าบวม แดง หรืออุ่นร้อน"
              : "Acute Swelling / Warmth"}
          </span>
        </label>

        <label
          htmlFor="sim-vital-danger"
          className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50/40 p-2.5 text-xs font-medium text-rose-900 cursor-pointer"
        >
          <input
            id="sim-vital-danger"
            type="checkbox"
            checked={simState.simulate_vital_danger}
            onChange={(e) =>
              onUpdate({ simulate_vital_danger: e.target.checked })
            }
            className="h-4 w-4 rounded border-rose-400"
          />
          <HeartPulse className="h-3.5 w-3.5 text-rose-600 shrink-0" />
          <span>
            {language === "th"
              ? "จำลองสัญญาณชีพอันตราย"
              : "Simulate Vital Sign Danger"}
          </span>
        </label>

        <label
          htmlFor="sim-omit-defaults"
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs font-medium cursor-pointer sm:col-span-2"
        >
          <input
            id="sim-omit-defaults"
            type="checkbox"
            checked={simState.omit_pt_exam_use_defaults}
            onChange={(e) =>
              onUpdate({ omit_pt_exam_use_defaults: e.target.checked })
            }
            className="h-4 w-4 rounded"
          />
          <span>
            {language === "th"
              ? "จำลองผลตรวจร่างกายแบบเว้นว่าง (ไม่ระบุค่าตรวจร่างกาย)"
              : "Simulate Blank PT Exam (No PT measurements recorded)"}
          </span>
        </label>
      </div>
    </section>
  );
}
