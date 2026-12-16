import * as React from "react";
import {
  Ban,
  Lock,
  Pin,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  MOVEMENT_RESTRICTIONS,
  getAllExercises,
  getExerciseById,
  type Exercise,
  type MovementRestriction,
  type PTAbsoluteOrders,
  type PTExerciseDosageOverride,
} from "@knee-oa/core-engine";
import { t, type Language } from "@knee-oa/ui-tokens";
import { formatMovementType } from "../../utils/clinicalFormatters";

export interface PTAbsoluteControlSectionProps {
  ptAbsolute: PTAbsoluteOrders;
  language: Language;
  onChange: (next: PTAbsoluteOrders) => void;
}

export function PTAbsoluteControlSection({
  ptAbsolute,
  language,
  onChange,
}: PTAbsoluteControlSectionProps): React.ReactElement {
  const allExercises = React.useMemo(() => getAllExercises(), []);
  const [exerciseSearch, setExerciseSearch] = React.useState<string>("");

  const pinnedIds = ptAbsolute.pinned_exercise_ids ?? [];
  const excludedIds = ptAbsolute.excluded_exercise_ids ?? [];
  const pinnedSet = new Set(pinnedIds);
  const excludedSet = new Set(excludedIds);
  const restriction = ptAbsolute.movement_restriction ?? "none";
  const customDosageMap = ptAbsolute.custom_dosage_by_exercise ?? {};

  const filteredExercises = React.useMemo(() => {
    const q = exerciseSearch.trim().toLowerCase();
    if (!q) return allExercises;
    return allExercises.filter((ex) =>
      `${ex.name_th} ${ex.name_en} ${ex.category}`.toLowerCase().includes(q)
    );
  }, [allExercises, exerciseSearch]);

  const togglePin = (exId: string): void => {
    const nextPinned = pinnedSet.has(exId)
      ? pinnedIds.filter((id) => id !== exId)
      : [...pinnedIds, exId];
    const nextExcluded = excludedIds.filter((id) => id !== exId);
    onChange({
      ...ptAbsolute,
      pinned_exercise_ids: nextPinned,
      excluded_exercise_ids: nextExcluded,
    });
  };

  const toggleExclude = (exId: string): void => {
    const nextExcluded = excludedSet.has(exId)
      ? excludedIds.filter((id) => id !== exId)
      : [...excludedIds, exId];
    const nextPinned = pinnedIds.filter((id) => id !== exId);
    onChange({
      ...ptAbsolute,
      pinned_exercise_ids: nextPinned,
      excluded_exercise_ids: nextExcluded,
    });
  };

  const updateDosageField = (
    exId: string,
    field: keyof PTExerciseDosageOverride,
    val: string
  ): void => {
    const nextMap = { ...customDosageMap };
    const prevObj = nextMap[exId] ?? {};
    const updatedObj: PTExerciseDosageOverride = {
      ...prevObj,
      [field]: val,
    };
    const hasNonEmpty = Object.values(updatedObj).some(
      (v) => typeof v === "string" && v.trim() !== ""
    );
    if (hasNonEmpty) {
      nextMap[exId] = updatedObj;
    } else {
      delete nextMap[exId];
    }
    onChange({
      ...ptAbsolute,
      custom_dosage_by_exercise: nextMap,
    });
  };

  return (
    <section
      data-testid="pt-absolute-control-section"
      className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-5"
    >
      <div className="flex items-center gap-2">
        <SlidersHorizontal className="h-4.5 w-4.5 text-[#0F766E]" />
        <h2 className="text-base font-bold text-[#0F172A]">
          {t(language, "pt.absolute.title")}
        </h2>
      </div>

      {/* 1. Clinical Hold Switch */}
      <div
        className={`rounded-xl border p-3.5 space-y-2.5 ${
          ptAbsolute.clinical_hold
            ? "border-rose-300 bg-rose-50"
            : "border-slate-200 bg-slate-50"
        }`}
      >
        <label
          htmlFor="toggle-pt-clinical-hold"
          className="flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Lock
              className={`h-4 w-4 ${
                ptAbsolute.clinical_hold ? "text-rose-700" : "text-slate-600"
              }`}
            />
            <span className="text-xs font-bold text-[#0F172A]">
              {t(language, "pt.absolute.clinicalHold")}
            </span>
          </div>
          <input
            id="toggle-pt-clinical-hold"
            type="checkbox"
            checked={ptAbsolute.clinical_hold === true}
            onChange={(e) =>
              onChange({
                ...ptAbsolute,
                clinical_hold: e.target.checked,
              })
            }
            className="h-4.5 w-4.5 rounded border-slate-400 text-rose-600"
          />
        </label>

        {ptAbsolute.clinical_hold && (
          <div className="space-y-1.5">
            <input
              id="input-clinical-hold-reason"
              type="text"
              value={ptAbsolute.clinical_hold_reason ?? ""}
              onChange={(e) =>
                onChange({
                  ...ptAbsolute,
                  clinical_hold_reason: e.target.value,
                })
              }
              placeholder={
                language === "th"
                  ? "ระบุเหตุผลการสั่งพักฝึก เช่น หลังฉีดยาเข้าข้อเข่า 48 ชม."
                  : "Reason for clinical hold (e.g. 48h rest post-injection)"
              }
              className="w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs text-[#0F172A]"
            />
            <p className="text-[11px] font-semibold text-rose-800">
              {language === "th"
                ? "คำสั่งนี้จะระงับท่าฝึกที่บ้านทั้งหมดทันที ไม่ว่าอาการรายวันของผู้ป่วยจะปวดน้อยหรือไม่ก็ตาม"
                : "This order immediately holds all home exercises regardless of the patient's daily pain score."}
            </p>
          </div>
        )}
      </div>

      {/* 2. Movement Restriction */}
      <div className="space-y-2">
        <span className="block text-xs font-bold text-[#334155]">
          {language === "th"
            ? "การจำกัดลักษณะท่าฝึกโดยเด็ดขาด (Movement Restriction)"
            : "Hard Movement Restriction"}
        </span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {MOVEMENT_RESTRICTIONS.map((mode: MovementRestriction) => {
            const active = restriction === mode;
            return (
              <button
                key={mode}
                type="button"
                id={`restriction-${mode}`}
                onClick={() =>
                  onChange({
                    ...ptAbsolute,
                    movement_restriction: mode,
                  })
                }
                className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold cursor-pointer ${
                  active
                    ? "border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {t(language, `pt.absolute.restriction.${mode}`)}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Pinned-Only Mode Toggle */}
      <label
        htmlFor="toggle-use-pinned-only"
        className="flex items-center justify-between gap-3 rounded-lg border border-teal-200 bg-[#F0FDFA] p-3 cursor-pointer"
      >
        <div className="space-y-0.5">
          <div className="text-xs font-bold text-[#0F766E]">
            {t(language, "pt.absolute.usePinnedOnly")}
          </div>
          <div className="text-[11px] text-[#475569]">
            {language === "th"
              ? "ข้ามการคัดเลือกอัตโนมัติและแสดงเฉพาะท่าที่นักกายภาพฯ ปักหมุดไว้ (ยังคงผ่านเกณฑ์คัดกรองสัญญาณอันตราย)"
              : "Bypass tree selection and deliver only PT-pinned exercises (Stage 1 safety gate still applies)."}
          </div>
        </div>
        <input
          id="toggle-use-pinned-only"
          type="checkbox"
          checked={ptAbsolute.use_pinned_only === true}
          onChange={(e) =>
            onChange({
              ...ptAbsolute,
              use_pinned_only: e.target.checked,
            })
          }
          className="h-4.5 w-4.5 shrink-0 rounded border-teal-400 text-[#0D9488]"
        />
      </label>

      {/* 4. Searchable 20-Exercise Picker */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#334155]">
            {language === "th"
              ? `เลือกปักหมุด / งดท่าฝึกเฉพาะบุคคล (${allExercises.length} ท่า)`
              : `Pin or Exclude Specific Exercises (${allExercises.length})`}
          </span>
          <span className="text-[11px] text-[#475569]">
            {language === "th"
              ? `ปักหมุด ${pinnedIds.length} · งด ${excludedIds.length}`
              : `Pinned ${pinnedIds.length} · Excluded ${excludedIds.length}`}
          </span>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            id="input-pt-absolute-exercise-search"
            type="text"
            value={exerciseSearch}
            onChange={(e) => setExerciseSearch(e.target.value)}
            placeholder={
              language === "th"
                ? "ค้นหาชื่อท่าเพื่อปักหมุดหรืองด..."
                : "Search exercise to pin or exclude..."
            }
            className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-[#0F172A]"
          />
        </div>

        <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
          {filteredExercises.map((ex: Exercise) => {
            const isPinned = pinnedSet.has(ex.id);
            const isExcluded = excludedSet.has(ex.id);
            return (
              <div
                key={ex.id}
                className="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-slate-50"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-[#0F172A] truncate">
                    {language === "th" ? ex.name_th : ex.name_en}
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    {language === "th"
                      ? `ระดับ ${ex.tier}`
                      : `Tier ${ex.tier}`}{" "}
                    · {formatMovementType(ex.movement_type, language)}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    id={`abs-pin-${ex.id}`}
                    onClick={() => togglePin(ex.id)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                      isPinned
                        ? "border-teal-600 bg-teal-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-teal-50"
                    }`}
                  >
                    <Pin className="h-3 w-3" />
                    <span>{language === "th" ? "ปักหมุด" : "Pin"}</span>
                  </button>
                  <button
                    type="button"
                    id={`abs-exclude-${ex.id}`}
                    onClick={() => toggleExclude(ex.id)}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                      isExcluded
                        ? "border-rose-600 bg-rose-600 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-rose-50"
                    }`}
                  >
                    <Ban className="h-3 w-3" />
                    <span>{language === "th" ? "งด" : "Exclude"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Pinned Exercises with Custom Dosage Editor */}
      {pinnedIds.length > 0 && (
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-[#0F766E]">
            {language === "th"
              ? "ท่าที่ปักหมุดและปรับขนาดการฝึกเฉพาะรายบุคคล"
              : "Pinned Exercises & Custom Dosage"}
          </div>
          {pinnedIds.map((exId) => {
            const ex = getExerciseById(exId);
            const dosage = customDosageMap[exId] ?? {};
            return (
              <div
                key={exId}
                data-testid={`pinned-dosage-card-${exId}`}
                className="rounded-lg border border-teal-200 bg-teal-50/40 p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#0F172A]">
                    {ex
                      ? language === "th"
                        ? ex.name_th
                        : ex.name_en
                      : language === "th"
                        ? "ท่าที่เลือก"
                        : "Selected exercise"}
                  </div>
                  <button
                    type="button"
                    onClick={() => togglePin(exId)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-rose-700 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>{language === "th" ? "นำออก" : "Remove"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`custom-dosage-reps-${exId}`}
                      className="mb-1 block text-[11px] font-semibold text-[#334155]"
                    >
                      {language === "th" ? "จำนวนครั้ง (ครั้ง)" : "Reps (count)"}
                    </label>
                    <input
                      id={`custom-dosage-reps-${exId}`}
                      type="text"
                      value={dosage.reps ?? ""}
                      onChange={(e) =>
                        updateDosageField(exId, "reps", e.target.value)
                      }
                      placeholder={
                        language === "th" ? "เช่น 10 ครั้ง" : "e.g. 10 reps"
                      }
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`custom-dosage-sets-${exId}`}
                      className="mb-1 block text-[11px] font-semibold text-[#334155]"
                    >
                      {language === "th" ? "จำนวนเซต (เซต)" : "Sets"}
                    </label>
                    <input
                      id={`custom-dosage-sets-${exId}`}
                      type="text"
                      value={dosage.sets ?? ""}
                      onChange={(e) =>
                        updateDosageField(exId, "sets", e.target.value)
                      }
                      placeholder={
                        language === "th" ? "เช่น 2–3 เซต" : "e.g. 2–3 sets"
                      }
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`custom-dosage-hold-${exId}`}
                      className="mb-1 block text-[11px] font-semibold text-[#334155]"
                    >
                      {language === "th" ? "ค้างท่า (วินาที)" : "Hold (sec)"}
                    </label>
                    <input
                      id={`custom-dosage-hold-${exId}`}
                      type="text"
                      value={dosage.hold ?? ""}
                      onChange={(e) =>
                        updateDosageField(exId, "hold", e.target.value)
                      }
                      placeholder={
                        language === "th" ? "เช่น 5–10 วินาที" : "e.g. 5–10 sec"
                      }
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`custom-dosage-freq-${exId}`}
                      className="mb-1 block text-[11px] font-semibold text-[#334155]"
                    >
                      {language === "th"
                        ? "ความถี่ (ต่อวัน/สัปดาห์)"
                        : "Frequency"}
                    </label>
                    <input
                      id={`custom-dosage-freq-${exId}`}
                      type="text"
                      value={dosage.freq ?? ""}
                      onChange={(e) =>
                        updateDosageField(exId, "freq", e.target.value)
                      }
                      placeholder={
                        language === "th" ? "เช่น วันละ 2 รอบ" : "e.g. 2x/day"
                      }
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor={`custom-dosage-precaution-${exId}`}
                    className="mb-1 block text-[11px] font-semibold text-[#334155]"
                  >
                    {language === "th"
                      ? "ข้อควรระวังเพิ่มเติม"
                      : "Extra Precaution Note"}
                  </label>
                  <input
                    id={`custom-dosage-precaution-${exId}`}
                    type="text"
                    value={dosage.precaution_note ?? ""}
                    onChange={(e) =>
                      updateDosageField(exId, "precaution_note", e.target.value)
                    }
                    placeholder={
                      language === "th"
                        ? "เช่น หยุดหากปวดเข่า > 4/10"
                        : "e.g. Stop if pain > 4/10"
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 6. Excluded Exercises Chips */}
      {excludedIds.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-rose-800">
            {language === "th"
              ? "ท่าที่สั่งงดสำหรับผู้ป่วยรายนี้"
              : "Excluded Exercises"}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {excludedIds.map((exId) => {
              const ex = getExerciseById(exId);
              return (
                <span
                  key={exId}
                  className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-900"
                >
                  <span>
                    {ex
                      ? language === "th"
                        ? ex.name_th
                        : ex.name_en
                      : language === "th"
                        ? "ท่าที่งด"
                        : "Excluded"}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleExclude(exId)}
                    aria-label={language === "th" ? "ยกเลิกการงด" : "Remove exclusion"}
                    className="rounded-full p-0.5 hover:bg-rose-200 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
