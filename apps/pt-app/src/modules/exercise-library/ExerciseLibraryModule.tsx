import * as React from "react";
import {
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Pin,
  PinOff,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  EXERCISE_EQUIPMENT,
  MUSCLE_WORK_RANGES,
  getAllExercises,
  type Exercise,
  type ExerciseEquipment,
  type ExerciseTargetMuscle,
  type ExerciseTier,
  type MovementType,
  type MuscleWorkRange,
  type PTAbsoluteOrders,
  type PTBaselineAssessment,
} from "@knee-oa/core-engine";
import { useDataRepository, type PatientProfile } from "@knee-oa/shared-storage";
import { TIER_DESCRIPTIONS, t, type Language } from "@knee-oa/ui-tokens";
import type { PTModuleProps } from "../../types";
import {
  formatBodyPosition,
  formatExerciseEquipment,
  formatKineticChain,
  formatMovementType,
  formatMuscleWorkRange,
  formatTargetMuscle,
} from "../../utils/clinicalFormatters";

type GroupByMode = "movement" | "tier";
type EquipmentFilterValue = "all" | "bodyweight_home" | ExerciseEquipment;

const TIER_LIST: ExerciseTier[] = [1, 2, 3, 4];
const HOME_EQUIPMENT_SET = new Set<ExerciseEquipment>([
  "none",
  "chair",
  "wall",
  "towel_pillow",
]);

const TARGET_MUSCLE_OPTIONS: ExerciseTargetMuscle[] = [
  "quadriceps",
  "hamstrings",
  "hip_abductors",
  "hip_adductors",
  "hip_extensors",
  "calves",
  "mobility",
  "balance",
];

export function ExerciseLibraryModule({
  activePatientId,
  onNavigate,
  language,
}: PTModuleProps): React.JSX.Element {
  const { getPatient, getPTBaseline, savePTBaseline, revision } =
    useDataRepository();

  const allExercises = React.useMemo(() => getAllExercises(), []);
  const [patient, setPatient] = React.useState<PatientProfile | null>(null);
  const [baseline, setBaseline] = React.useState<PTBaselineAssessment | null>(
    null
  );
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [movementFilter, setMovementFilter] = React.useState<
    "all" | MovementType
  >("all");
  const [tierFilter, setTierFilter] = React.useState<"all" | ExerciseTier>(
    "all"
  );
  const [muscleFilter, setMuscleFilter] = React.useState<
    "all" | ExerciseTargetMuscle
  >("all");
  const [romRangeFilter, setRomRangeFilter] = React.useState<
    "all" | MuscleWorkRange
  >("all");
  const [equipmentFilter, setEquipmentFilter] =
    React.useState<EquipmentFilterValue>("all");
  const [groupBy, setGroupBy] = React.useState<GroupByMode>("movement");
  const [mobileFiltersOpen, setMobileFiltersOpen] =
    React.useState<boolean>(false);
  const [expandedStepsIds, setExpandedStepsIds] = React.useState<
    Record<string, boolean>
  >({});
  const [savingAction, setSavingAction] = React.useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function loadActivePatient(): Promise<void> {
      if (!activePatientId) {
        if (!cancelled) {
          setPatient(null);
          setBaseline(null);
        }
        return;
      }
      const [pat, base] = await Promise.all([
        getPatient(activePatientId),
        getPTBaseline(activePatientId),
      ]);
      if (!cancelled) {
        setPatient(pat);
        setBaseline(base);
      }
    }
    void loadActivePatient();
    return () => {
      cancelled = true;
    };
  }, [activePatientId, getPatient, getPTBaseline, revision]);

  const pinnedIds = React.useMemo(
    () => baseline?.pt_absolute?.pinned_exercise_ids ?? [],
    [baseline]
  );
  const excludedIds = React.useMemo(
    () => baseline?.pt_absolute?.excluded_exercise_ids ?? [],
    [baseline]
  );
  const pinnedSet = React.useMemo(() => new Set(pinnedIds), [pinnedIds]);
  const excludedSet = React.useMemo(() => new Set(excludedIds), [excludedIds]);

  const isolatedTotal = React.useMemo(
    () => allExercises.filter((e) => e.movement_type === "isolated").length,
    [allExercises]
  );
  const compoundTotal = React.useMemo(
    () => allExercises.filter((e) => e.movement_type === "compound").length,
    [allExercises]
  );
  const homeNoGearTotal = React.useMemo(
    () => allExercises.filter((e) => HOME_EQUIPMENT_SET.has(e.equipment)).length,
    [allExercises]
  );

  const filteredExercises = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allExercises.filter((ex) => {
      if (movementFilter !== "all" && ex.movement_type !== movementFilter) {
        return false;
      }
      if (tierFilter !== "all" && ex.tier !== tierFilter) {
        return false;
      }
      if (
        muscleFilter !== "all" &&
        !ex.target_muscles.includes(muscleFilter)
      ) {
        return false;
      }
      if (romRangeFilter !== "all" && ex.muscle_work_range !== romRangeFilter) {
        return false;
      }
      if (equipmentFilter === "bodyweight_home") {
        if (!HOME_EQUIPMENT_SET.has(ex.equipment)) return false;
      } else if (equipmentFilter !== "all" && ex.equipment !== equipmentFilter) {
        return false;
      }
      if (q) {
        const hay = `${ex.name_th} ${ex.name_en} ${ex.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    allExercises,
    movementFilter,
    tierFilter,
    muscleFilter,
    romRangeFilter,
    equipmentFilter,
    searchQuery,
  ]);

  const groupedSections = React.useMemo((): Array<{
    key: string;
    title: string;
    subtitle: string;
    items: Exercise[];
  }> => {
    if (groupBy === "movement") {
      const iso = filteredExercises.filter(
        (e) => e.movement_type === "isolated"
      );
      const comp = filteredExercises.filter(
        (e) => e.movement_type === "compound"
      );
      const sections: Array<{
        key: string;
        title: string;
        subtitle: string;
        items: Exercise[];
      }> = [];
      if (iso.length > 0) {
        sections.push({
          key: "isolated",
          title:
            language === "th"
              ? "กลุ่มท่าแยกกล้ามเนื้อเฉพาะจุด (Isolated Movements)"
              : "Isolated Movements",
          subtitle:
            language === "th"
              ? "เน้นกระตุ้นและเพิ่มกำลังกล้ามเนื้อเฉพาะมัด ลดแรงกดต่อข้อเข่า"
              : "Targeted single-joint or muscle-specific control with lower joint shear",
          items: iso,
        });
      }
      if (comp.length > 0) {
        sections.push({
          key: "compound",
          title:
            language === "th"
              ? "กลุ่มท่าหลายข้อต่อและใช้งานจริง (Compound & Functional)"
              : "Compound & Functional Movements",
          subtitle:
            language === "th"
              ? "ฝึกประสานงานหลายข้อต่อ การลงน้ำหนัก และการทรงตัวสำหรับกิจวัตรประจำวัน"
              : "Multi-joint kinetic chain, weight-bearing, and functional balance integration",
          items: comp,
        });
      }
      return sections;
    }

    return TIER_LIST.map((tier) => {
      const items = filteredExercises.filter((e) => e.tier === tier);
      const meta = TIER_DESCRIPTIONS[tier];
      return {
        key: `tier-${tier}`,
        title: language === "th" ? meta.short_th : meta.short_en,
        subtitle: language === "th" ? meta.description_th : meta.description_en,
        items,
      };
    }).filter((sec) => sec.items.length > 0);
  }, [filteredExercises, groupBy, language]);

  const updatePatientExercisePreference = async (
    exercise: Exercise,
    action: "toggle_pin" | "toggle_exclude"
  ): Promise<void> => {
    if (!patient) return;
    setSavingAction(true);
    setFeedbackMsg(null);
    try {
      const currentAbs: PTAbsoluteOrders = {
        ...(baseline?.pt_absolute ?? {}),
      };
      let nextPinned = [...(currentAbs.pinned_exercise_ids ?? [])];
      let nextExcluded = [...(currentAbs.excluded_exercise_ids ?? [])];

      if (action === "toggle_pin") {
        if (nextPinned.includes(exercise.id)) {
          nextPinned = nextPinned.filter((id) => id !== exercise.id);
        } else {
          nextPinned.push(exercise.id);
          nextExcluded = nextExcluded.filter((id) => id !== exercise.id);
        }
      } else {
        if (nextExcluded.includes(exercise.id)) {
          nextExcluded = nextExcluded.filter((id) => id !== exercise.id);
        } else {
          nextExcluded.push(exercise.id);
          nextPinned = nextPinned.filter((id) => id !== exercise.id);
        }
      }

      const nextAbs: PTAbsoluteOrders = {
        ...currentAbs,
        pinned_exercise_ids: nextPinned,
        excluded_exercise_ids: nextExcluded,
      };

      const saved = await savePTBaseline({
        ...(baseline ?? {}),
        patient_id: patient.patient_id,
        condition_id: baseline?.condition_id ?? patient.condition_id ?? "knee_oa",
        pt_absolute: nextAbs,
      });
      setBaseline(saved);

      const exTitle = language === "th" ? exercise.name_th : exercise.name_en;
      if (action === "toggle_pin") {
        const nowPinned = nextPinned.includes(exercise.id);
        setFeedbackMsg(
          language === "th"
            ? nowPinned
              ? `ปักหมุดท่า "${exTitle}" ให้ ${patient.full_name_th} แล้ว`
              : `ถอนหมุดท่า "${exTitle}" ออกแล้ว`
            : nowPinned
              ? `Pinned "${exTitle}" for ${patient.full_name_en}`
              : `Unpinned "${exTitle}"`
        );
      } else {
        const nowExcluded = nextExcluded.includes(exercise.id);
        setFeedbackMsg(
          language === "th"
            ? nowExcluded
              ? `ตั้งค่างดท่า "${exTitle}" สำหรับ ${patient.full_name_th} แล้ว`
              : `ยกเลิกการงดท่า "${exTitle}" แล้ว`
            : nowExcluded
              ? `Excluded "${exTitle}" for ${patient.full_name_en}`
              : `Restored "${exTitle}"`
        );
      }
    } finally {
      setSavingAction(false);
    }
  };

  return (
    <div
      data-testid="exercise-library-module"
      className="mx-auto max-w-7xl space-y-5"
    >
      {/* Top Header & Summary Strip */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 sm:p-5 shadow-xs space-y-3 sm:space-y-4">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E] border border-teal-200">
              <Dumbbell className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#0F172A] leading-tight">
                {t(language, "pt.exercises.title")}
              </h1>
              <p className="hidden sm:block text-sm text-[#475569]">
                {t(language, "pt.exercises.subtitle")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-[#0F172A]">
              {language === "th"
                ? `ทั้งหมด ${allExercises.length} ท่า`
                : `${allExercises.length} Exercises`}
            </span>
            <span className="hidden sm:inline-flex items-center rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-900">
              {language === "th"
                ? `แยกกล้ามเนื้อ ${isolatedTotal} ท่า`
                : `Isolated ${isolatedTotal}`}
            </span>
            <span className="hidden sm:inline-flex items-center rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-900">
              {language === "th"
                ? `หลายข้อต่อ ${compoundTotal} ท่า`
                : `Compound ${compoundTotal}`}
            </span>
            <span className="inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-emerald-900">
              {language === "th"
                ? `ไม่ใช้อุปกรณ์/ของใช้ในบ้าน ${homeNoGearTotal} ท่า`
                : `${homeNoGearTotal} Home / No-Gear`}
            </span>
            {patient && (
              <button
                type="button"
                onClick={() => onNavigate("assessment", patient.patient_id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D9488] bg-[#F0FDFA] px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-[#0F766E] hover:bg-teal-100 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate max-w-[180px] sm:max-w-none">
                  {language === "th"
                    ? `${patient.full_name_th}: ปักหมุด ${pinnedIds.length} · งด ${excludedIds.length}`
                    : `${patient.full_name_en}: Pinned ${pinnedIds.length} · Excluded ${excludedIds.length}`}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-3 md:grid md:grid-cols-12 md:gap-3 md:pt-4">
          {/* Search Input + Mobile Filters Toggle */}
          <div className="flex items-center gap-2 md:col-span-4">
            <div className="relative flex flex-1 items-center">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                id="input-exercise-library-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  language === "th"
                    ? "ค้นหาชื่อท่า (ไทย/อังกฤษ)..."
                    : "Search exercises by name..."
                }
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-[#0F172A] focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <button
              type="button"
              data-testid="btn-toggle-library-filters"
              aria-expanded={mobileFiltersOpen}
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className={`md:hidden inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                mobileFiltersOpen ||
                movementFilter !== "all" ||
                tierFilter !== "all" ||
                muscleFilter !== "all" ||
                romRangeFilter !== "all" ||
                equipmentFilter !== "all"
                  ? "border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]"
                  : "border-slate-300 bg-white text-[#0F172A]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{language === "th" ? "ตัวกรอง" : "Filters"}</span>
            </button>
          </div>

          {/* Movement Type Filter Pills */}
          <div
            className={`${mobileFiltersOpen ? "flex" : "hidden"} md:flex flex-wrap items-center gap-1.5 md:col-span-4`}
          >
            {(["all", "isolated", "compound"] as const).map((mode) => {
              const active = movementFilter === mode;
              const label =
                mode === "all"
                  ? t(language, "pt.exercises.filterAll")
                  : mode === "isolated"
                    ? t(language, "pt.exercises.filterIsolated")
                    : t(language, "pt.exercises.filterCompound");
              return (
                <button
                  key={mode}
                  type="button"
                  data-testid={`filter-movement-${mode}`}
                  onClick={() => setMovementFilter(mode)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "border-[#0D9488] bg-[#0D9488] text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Target Muscle & Group Mode */}
          <div
            className={`${mobileFiltersOpen ? "flex" : "hidden"} md:flex flex-wrap items-center gap-2 md:col-span-4 md:justify-end`}
          >
            <select
              id="select-library-muscle"
              aria-label={
                language === "th" ? "กรองตามกลุ่มกล้ามเนื้อ" : "Filter by target muscle"
              }
              value={muscleFilter}
              onChange={(e) =>
                setMuscleFilter(e.target.value as "all" | ExerciseTargetMuscle)
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
            >
              <option value="all">
                {language === "th" ? "ทุกกลุ่มกล้ามเนื้อ" : "All Target Muscles"}
              </option>
              {TARGET_MUSCLE_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {formatTargetMuscle(m, language)}
                </option>
              ))}
            </select>

            <button
              type="button"
              id="btn-toggle-group-mode"
              onClick={() =>
                setGroupBy((prev) =>
                  prev === "movement" ? "tier" : "movement"
                )
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
            >
              {groupBy === "movement"
                ? t(language, "pt.exercises.groupMovement")
                : t(language, "pt.exercises.groupTier")}
            </button>
          </div>
        </div>

        {/* Tier, ROM Range & Equipment Filter Row */}
        <div
          className={`${mobileFiltersOpen ? "flex" : "hidden"} md:flex flex-wrap items-center justify-between gap-2.5`}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-[#475569] mr-1">
              {language === "th" ? "ระดับความหนัก:" : "Tier Filter:"}
            </span>
            <button
              type="button"
              onClick={() => setTierFilter("all")}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                tierFilter === "all"
                  ? "border-[#0F172A] bg-[#0F172A] text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t(language, "pt.exercises.filterAll")}
            </button>
            {TIER_LIST.map((tier) => (
              <button
                key={tier}
                type="button"
                data-testid={`filter-tier-${tier}`}
                onClick={() => setTierFilter(tier)}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  tierFilter === tier
                    ? "border-[#0F172A] bg-[#0F172A] text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {language === "th" ? `ระดับ ${tier}` : `Tier ${tier}`}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              id="select-library-rom-range"
              data-testid="select-library-rom-range"
              aria-label={
                language === "th" ? "กรองตามช่วงมุมการเคลื่อนไหว" : "Filter by ROM range"
              }
              value={romRangeFilter}
              onChange={(e) =>
                setRomRangeFilter(e.target.value as "all" | MuscleWorkRange)
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
            >
              <option value="all">
                {language === "th" ? "ทุกช่วงมุมข้อ (ROM)" : "All ROM Ranges"}
              </option>
              {MUSCLE_WORK_RANGES.map((range) => (
                <option key={range} value={range}>
                  {formatMuscleWorkRange(range, language)}
                </option>
              ))}
            </select>

            <select
              id="select-library-equipment"
              data-testid="select-library-equipment"
              aria-label={
                language === "th" ? "กรองตามอุปกรณ์" : "Filter by equipment"
              }
              value={equipmentFilter}
              onChange={(e) =>
                setEquipmentFilter(e.target.value as EquipmentFilterValue)
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
            >
              <option value="all">
                {language === "th" ? "ทุกอุปกรณ์" : "All Equipment"}
              </option>
              <option value="bodyweight_home">
                {language === "th"
                  ? "ไม่ใช้อุปกรณ์ / ของใช้ในบ้าน"
                  : "Bodyweight / Household Only"}
              </option>
              {EXERCISE_EQUIPMENT.map((eq) => (
                <option key={eq} value={eq}>
                  {formatExerciseEquipment(eq, language)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {feedbackMsg && (
          <div
            role="status"
            data-testid="library-action-feedback"
            className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{feedbackMsg}</span>
          </div>
        )}
      </section>

      {/* Grouped Exercise Cards */}
      {groupedSections.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          {language === "th"
            ? "ไม่พบท่าออกกำลังกายที่ตรงกับเงื่อนไขที่เลือก"
            : "No exercises match the selected filters."}
        </div>
      ) : (
        groupedSections.map((section) => (
          <section key={section.key} className="space-y-3">
            <div className="flex flex-col gap-0.5 px-1">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#0F172A]">
                  {section.title}
                </h2>
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
                  {section.items.length}
                </span>
              </div>
              <p className="text-xs text-[#475569]">{section.subtitle}</p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {section.items.map((ex) => {
                const isPinned = pinnedSet.has(ex.id);
                const isExcluded = excludedSet.has(ex.id);
                const showSteps = Boolean(expandedStepsIds[ex.id]);
                const steps = language === "th" ? ex.steps_th : ex.steps_en;
                const primaryName =
                  language === "th" ? ex.name_th : ex.name_en;
                const secondaryName =
                  language === "th" ? ex.name_en : ex.name_th;

                return (
                  <article
                    key={ex.id}
                    data-testid={`library-card-${ex.id}`}
                    className={`flex flex-col justify-between rounded-xl border bg-white p-4 shadow-xs transition-colors ${
                      isPinned
                        ? "border-teal-400 ring-1 ring-teal-200"
                        : isExcluded
                          ? "border-rose-300 bg-rose-50/30"
                          : "border-[#E2E8F0]"
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Header Badges */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-bold text-slate-800">
                            {language === "th"
                              ? `ระดับ ${ex.tier}`
                              : `Tier ${ex.tier}`}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                              ex.movement_type === "isolated"
                                ? "border-sky-200 bg-sky-50 text-sky-900"
                                : "border-violet-200 bg-violet-50 text-violet-900"
                            }`}
                          >
                            {formatMovementType(ex.movement_type, language)}
                          </span>
                          <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            {formatKineticChain(ex.kinetic_chain, language)}
                          </span>
                        </div>

                        {isPinned && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                            <Pin className="h-3 w-3" />
                            <span>
                              {language === "th" ? "ปักหมุดแล้ว" : "Pinned"}
                            </span>
                          </span>
                        )}
                        {isExcluded && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                            <Ban className="h-3 w-3" />
                            <span>
                              {language === "th" ? "งดท่านี้" : "Excluded"}
                            </span>
                          </span>
                        )}
                      </div>

                      {/* Illustration */}
                      {ex.image_url && (
                        <div className="overflow-hidden rounded-lg border border-slate-100 bg-[#F8FAFC] p-2">
                          <img
                            src={ex.image_url}
                            alt={
                              language === "th"
                                ? ex.image_alt_th
                                : ex.image_alt_en
                            }
                            className="mx-auto h-32 w-full object-contain"
                          />
                        </div>
                      )}

                      {/* Names */}
                      <div>
                        <h3 className="text-sm font-bold text-[#0F172A] leading-snug">
                          {primaryName}
                        </h3>
                        <p className="text-xs text-[#475569]">{secondaryName}</p>
                      </div>

                      {/* Target Muscles */}
                      <div className="flex flex-wrap gap-1">
                        {ex.target_muscles.map((muscle) => (
                          <span
                            key={muscle}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            {formatTargetMuscle(muscle, language)}
                          </span>
                        ))}
                      </div>

                      {/* Biomechanics Range, Equipment & Position Tags */}
                      <div className="flex flex-wrap gap-1">
                        <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                          {formatMuscleWorkRange(ex.muscle_work_range, language)}{" "}
                          · {ex.knee_flexion_arc_deg[0]}°–{ex.knee_flexion_arc_deg[1]}°
                        </span>
                        <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-900">
                          {formatExerciseEquipment(ex.equipment, language)}
                        </span>
                        <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {formatBodyPosition(ex.body_position, language)}
                        </span>
                      </div>

                      {/* Dosage & Precaution */}
                      <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs space-y-1">
                        <div className="font-semibold text-[#0F172A]">
                          {language === "th"
                            ? `${ex.dosage_badges.reps_th} · ${ex.dosage_badges.sets_th} · ${ex.dosage_badges.freq_th}`
                            : `${ex.dosage_badges.reps_en} · ${ex.dosage_badges.sets_en} · ${ex.dosage_badges.freq_en}`}
                        </div>
                        <div className="text-[#475569]">
                          {language === "th" ? ex.precaution_th : ex.precaution}
                        </div>
                      </div>

                      {/* Expandable Steps */}
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedStepsIds((prev) => ({
                              ...prev,
                              [ex.id]: !prev[ex.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
                        >
                          {showSteps ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {showSteps
                              ? language === "th"
                                ? "ซ่อนวิธีปฏิบัติ"
                                : "Hide Instructions"
                              : language === "th"
                                ? `ดูวิธีปฏิบัติ (${steps.length} ขั้นตอน)`
                                : `View Instructions (${steps.length} steps)`}
                          </span>
                        </button>

                        {showSteps && (
                          <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-[#334155]">
                            {steps.map((st, idx) => (
                              <li key={idx}>{st}</li>
                            ))}
                          </ol>
                        )}
                      </div>
                    </div>

                    {/* Active Patient Pin / Exclude Actions */}
                    {patient && (
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          disabled={savingAction}
                          data-testid={`btn-pin-${ex.id}`}
                          onClick={() =>
                            void updatePatientExercisePreference(
                              ex,
                              "toggle_pin"
                            )
                          }
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                            isPinned
                              ? "border-teal-600 bg-teal-600 text-white hover:bg-teal-700"
                              : "border-teal-200 bg-teal-50 text-teal-900 hover:bg-teal-100"
                          }`}
                        >
                          {isPinned ? (
                            <PinOff className="h-3.5 w-3.5" />
                          ) : (
                            <Pin className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {isPinned
                              ? t(language, "pt.exercises.unpin")
                              : t(language, "pt.exercises.pin")}
                          </span>
                        </button>

                        <button
                          type="button"
                          disabled={savingAction}
                          data-testid={`btn-exclude-${ex.id}`}
                          onClick={() =>
                            void updatePatientExercisePreference(
                              ex,
                              "toggle_exclude"
                            )
                          }
                          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                            isExcluded
                              ? "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                              : "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100"
                          }`}
                        >
                          {isExcluded ? (
                            <RotateCcw className="h-3.5 w-3.5" />
                          ) : (
                            <Ban className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {isExcluded
                              ? t(language, "pt.exercises.restore")
                              : t(language, "pt.exercises.exclude")}
                          </span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
