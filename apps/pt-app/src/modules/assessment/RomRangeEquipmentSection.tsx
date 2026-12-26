import * as React from "react";
import { Compass, PackageCheck, Shield } from "lucide-react";
import {
  BODY_POSITIONS,
  EXERCISE_EQUIPMENT,
  PAINFUL_ROM_RANGES,
  type BodyPosition,
  type ExerciseEquipment,
  type PainfulRomRange,
} from "@knee-oa/core-engine";
import type { Language } from "@knee-oa/ui-tokens";
import {
  formatBodyPosition,
  formatExerciseEquipment,
  formatPainfulRomRange,
} from "../../utils/clinicalFormatters";

export interface RomRangeEquipmentSectionProps {
  painfulRanges: PainfulRomRange[];
  painFreeFlexInput: string;
  painFreeFlexError?: string;
  availableEquipment: ExerciseEquipment[] | null;
  positionRestrictions: BodyPosition[];
  language: Language;
  onChangePainfulRanges: (next: PainfulRomRange[]) => void;
  onChangePainFreeFlex: (next: string) => void;
  onChangeAvailableEquipment: (next: ExerciseEquipment[] | null) => void;
  onChangePositionRestrictions: (next: BodyPosition[]) => void;
}

const HOME_NO_GEAR_PRESET: ExerciseEquipment[] = [
  "none",
  "chair",
  "wall",
  "towel_pillow",
];

function toggleItem<T extends string>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

function sameEquipmentSet(
  a: ExerciseEquipment[] | null,
  b: ExerciseEquipment[]
): boolean {
  if (!a || a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((eq) => setA.has(eq));
}

export function RomRangeEquipmentSection({
  painfulRanges,
  painFreeFlexInput,
  painFreeFlexError,
  availableEquipment,
  positionRestrictions,
  language,
  onChangePainfulRanges,
  onChangePainFreeFlex,
  onChangeAvailableEquipment,
  onChangePositionRestrictions,
}: RomRangeEquipmentSectionProps): React.JSX.Element {
  const isUnrestricted = !availableEquipment || availableEquipment.length === 0;
  const isBodyweightOnly = sameEquipmentSet(availableEquipment, ["none"]);
  const isHomePreset = sameEquipmentSet(availableEquipment, HOME_NO_GEAR_PRESET);

  const handleToggleEquipment = (eq: ExerciseEquipment): void => {
    if (!availableEquipment || availableEquipment.length === 0) {
      onChangeAvailableEquipment([eq]);
      return;
    }
    const next = toggleItem(availableEquipment, eq);
    onChangeAvailableEquipment(next.length > 0 ? next : null);
  };

  return (
    <section
      data-testid="rom-range-equipment-section"
      className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-5"
    >
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[#0F766E] border border-teal-200">
          <Compass className="h-4 w-4" />
        </div>
        <div className="space-y-0.5 min-w-0">
          <h2 className="text-base font-bold text-[#0F172A]">
            {language === "th"
              ? "ช่วงมุมข้อที่กระตุ้นปวด อุปกรณ์ และข้อจำกัดท่าทาง"
              : "Painful ROM Ranges, Equipment & Position Limits"}
          </h2>
          <p className="text-xs text-[#475569]">
            {language === "th"
              ? "ไม่บังคับกรอก — เว้นว่างได้หากไม่มีข้อจำกัด ระบบจะเลือกท่าจากคลังให้ปลอดภัยและเน้นท่าไม่ใช้อุปกรณ์เป็นหลัก"
              : "Optional blank-safe constraints — used to filter the exercise library while prioritizing bodyweight options."}
          </p>
        </div>
      </div>

      {/* 1. ROM Guidance Mode Selector */}
      {(() => {
        const hasCustomRom =
          painfulRanges.length > 0 || painFreeFlexInput.trim() !== "";
        return (
          <div className="space-y-2">
            <div className="text-xs font-bold text-[#0F172A]">
              {language === "th"
                ? "แนวทางการกำหนดช่วงการขยับข้อเข่าสำหรับผู้ป่วย"
                : "Patient ROM Guidance Mode"}
            </div>
            <div
              role="group"
              aria-label={
                language === "th"
                  ? "เลือกรูปแบบการแนะนำช่วงการขยับ"
                  : "ROM guidance mode"
              }
              className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            >
              <button
                type="button"
                data-testid="rom-mode-comfort"
                aria-pressed={!hasCustomRom}
                onClick={() => {
                  onChangePainfulRanges([]);
                  onChangePainFreeFlex("");
                }}
                className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                  !hasCustomRom
                    ? "border-[#0D9488] bg-teal-50 text-teal-950 ring-1 ring-teal-300"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {language === "th"
                  ? "ให้ผู้ป่วยทำเท่าที่ไหวโดยไม่เจ็บ (ค่าเริ่มต้น)"
                  : "Comfort-Guided / Pain-Free ROM (Default)"}
              </button>
              <button
                type="button"
                data-testid="rom-mode-custom"
                aria-pressed={hasCustomRom}
                onClick={() => {
                  if (!hasCustomRom) {
                    const el = document.getElementById("input-pain-free-flex-max");
                    el?.focus();
                  }
                }}
                className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                  hasCustomRom
                    ? "border-amber-500 bg-amber-50 text-amber-950 ring-1 ring-amber-300"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {language === "th"
                  ? "ระบุช่วงมุมที่เจ็บ / จำกัดองศาเฉพาะเคส"
                  : "Custom ROM / Angle Limits"}
              </button>
            </div>
          </div>
        );
      })()}

      {/* 2. Painful ROM Ranges */}
      <div className="space-y-2">
        <div className="text-xs font-bold text-[#0F172A]">
          {language === "th"
            ? "ช่วงมุมการเคลื่อนไหวที่ผู้ป่วยปวดหรือเสียดสี (เลือกได้หลายข้อ)"
            : "Painful Movement / ROM Ranges (Multi-select)"}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PAINFUL_ROM_RANGES.map((range) => {
            const active = painfulRanges.includes(range);
            return (
              <button
                key={range}
                type="button"
                data-testid={`rom-range-chip-${range}`}
                aria-pressed={active}
                onClick={() =>
                  onChangePainfulRanges(toggleItem(painfulRanges, range))
                }
                className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "border-amber-500 bg-amber-50 text-amber-950 ring-1 ring-amber-300"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {formatPainfulRomRange(range, language)}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Pain-Free Knee Flexion Cap */}
      <div className="space-y-1.5 max-w-xs">
        <label
          htmlFor="input-pain-free-flex-max"
          className="block text-xs font-bold text-[#0F172A]"
        >
          {language === "th"
            ? "มุมงอเข่าสูงสุดที่ทำได้โดยไม่ปวด (องศา)"
            : "Max Pain-Free Knee Flexion (degrees)"}
        </label>
        <input
          id="input-pain-free-flex-max"
          type="number"
          inputMode="numeric"
          min={0}
          max={145}
          value={painFreeFlexInput}
          onChange={(e) => onChangePainFreeFlex(e.target.value)}
          placeholder={
            language === "th" ? "เว้นว่างได้ (เช่น 60)" : "Optional (e.g. 60)"
          }
          className={`w-full rounded-lg border px-3 py-2 text-xs text-[#0F172A] focus:outline-none ${
            painFreeFlexError
              ? "border-rose-400 bg-rose-50/40 focus:border-rose-500"
              : "border-slate-300 bg-white focus:border-[#0D9488]"
          }`}
        />
        {painFreeFlexError ? (
          <p className="text-[11px] font-semibold text-rose-700">
            {painFreeFlexError}
          </p>
        ) : (
          <p className="text-[11px] text-[#64748B]">
            {language === "th"
              ? "ระบบจะเลี่ยงท่าที่ต้องงอเข่าเกินองศาที่ระบุ (0–145°)"
              : "Exercises bending beyond this angle are automatically swapped (0–145°)."}
          </p>
        )}
      </div>

      {/* 3. Available Home Equipment */}
      <div className="space-y-2.5 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
          <PackageCheck className="h-3.5 w-3.5 text-[#0F766E]" />
          <span>
            {language === "th"
              ? "อุปกรณ์ที่ผู้ป่วยมีที่บ้าน"
              : "Available Home Equipment"}
          </span>
        </div>

        {/* Quick 1-click Presets */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            data-testid="equipment-preset-unrestricted"
            aria-pressed={isUnrestricted}
            onClick={() => onChangeAvailableEquipment(null)}
            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
              isUnrestricted
                ? "border-[#0D9488] bg-[#0D9488] text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {language === "th"
              ? "ไม่จำกัด (เน้นไม่ใช้อุปกรณ์)"
              : "Unrestricted (Bodyweight-First)"}
          </button>
          <button
            type="button"
            data-testid="equipment-preset-none"
            aria-pressed={isBodyweightOnly}
            onClick={() => onChangeAvailableEquipment(["none"])}
            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
              isBodyweightOnly
                ? "border-[#0D9488] bg-[#0D9488] text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {language === "th" ? "ไม่ใช้อุปกรณ์เลย" : "Bodyweight Only"}
          </button>
          <button
            type="button"
            data-testid="equipment-preset-home"
            aria-pressed={isHomePreset}
            onClick={() => onChangeAvailableEquipment([...HOME_NO_GEAR_PRESET])}
            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
              isHomePreset
                ? "border-[#0D9488] bg-[#0D9488] text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {language === "th"
              ? "ของใช้ในบ้าน (ไม่มีแรงต้าน/แท่น)"
              : "Household Items (No Band/Step)"}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {EXERCISE_EQUIPMENT.map((eq) => {
            const active = availableEquipment?.includes(eq) ?? false;
            return (
              <button
                key={eq}
                type="button"
                data-testid={`equipment-chip-${eq}`}
                aria-pressed={active}
                onClick={() => handleToggleEquipment(eq)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "border-teal-600 bg-teal-50 text-teal-950"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {formatExerciseEquipment(eq, language)}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Body Position Restrictions */}
      <div className="space-y-2 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
          <Shield className="h-3.5 w-3.5 text-[#0F766E]" />
          <span>
            {language === "th"
              ? "ท่าทางที่ควรหลีกเลี่ยง (เช่น นอนราบไม่ได้ หรือยืนทรงตัวยาก)"
              : "Positions to Avoid (e.g. cannot lie prone or supine)"}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {BODY_POSITIONS.map((pos) => {
            const active = positionRestrictions.includes(pos);
            return (
              <button
                key={pos}
                type="button"
                data-testid={`position-restrict-chip-${pos}`}
                aria-pressed={active}
                onClick={() =>
                  onChangePositionRestrictions(
                    toggleItem(positionRestrictions, pos)
                  )
                }
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "border-rose-400 bg-rose-50 text-rose-900"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {formatBodyPosition(pos, language)}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
