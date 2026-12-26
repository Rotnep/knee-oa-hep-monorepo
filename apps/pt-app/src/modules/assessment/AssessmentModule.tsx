import * as React from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  GitBranch,
  Save,
  ShieldAlert,
  UserX,
  X,
} from "lucide-react";
import {
  evaluateVitalSigns,
  resolveBaselineWithDefaults,
  type AffectedSide,
  type AssessmentPriority,
  type BodyPosition,
  type ClinicalZoneFinding,
  type DeformityType,
  type ExerciseEquipment,
  type ExerciseTier,
  type FindingSeverity,
  type MuscleTightnessLevel,
  type PTAbsoluteOrders,
  type PTBaselineAssessment,
  type PainfulRomRange,
} from "@knee-oa/core-engine";
import { getConditionPlugin } from "@knee-oa/body-chart";
import {
  useDataRepository,
  type PatientOverview,
  type SavePTBaselineInput,
} from "@knee-oa/shared-storage";
import { formatDisplayDate, t, type Language } from "@knee-oa/ui-tokens";
import {
  ClinicalBaselineBadges,
  StatusBadge,
} from "../../components/StatusBadge";
import type { PTModuleProps } from "../../types";
import { AssessmentHistoryPanel } from "./AssessmentHistoryPanel";
import {
  AssessmentPrioritySection,
  type MovementPreference,
} from "./AssessmentPrioritySection";
import { FindingsSummaryList } from "./FindingsSummaryList";
import { PTAbsoluteControlSection } from "./PTAbsoluteControlSection";
import {
  PhysicalExamSection,
  type MmtFieldKey,
  type PhysicalExamValidationErrors,
} from "./PhysicalExamSection";
import { RomRangeEquipmentSection } from "./RomRangeEquipmentSection";
import {
  SafetyCeilingSection,
  type ExamExtraDraft,
} from "./SafetyCeilingSection";
import {
  EMPTY_LLD_DRAFT,
  EMPTY_SURGICAL_DRAFT,
  StructuralSurgicalSection,
  lldDraftToValue,
  lldValueToDraft,
  surgicalDraftToValue,
  surgicalValueToDraft,
  validateStructuralSurgicalDraft,
  type LldDraft,
  type SurgicalDraft,
} from "./StructuralSurgicalSection";
import {
  EMPTY_VITAL_SIGNS_DRAFT,
  VitalSignsSection,
  validateVitalSignsDraft,
  vitalSignsDraftToValue,
  vitalSignsValueToDraft,
  type VitalSignsDraft,
} from "./VitalSignsSection";

const MANAGED_EXTRA_KEYS = new Set([
  "__clinical_v2",
  "effusion_grade",
  "joint_effusion",
  "crepitus",
  "gait_pattern",
  "special_tests",
]);

const EMPTY_MMT_STATE: Record<MmtFieldKey, number | null> = {
  pt_mmt_quad: null,
  pt_mmt_hamstring: null,
  pt_mmt_hip_abd: null,
  pt_mmt_hip_ext: null,
  pt_mmt_calf: null,
};

function normalizeMuscleTightness(
  raw: MuscleTightnessLevel | null | undefined
): "none" | "mild" | "moderate" | "severe" | null {
  if (raw === undefined || raw === null) return null;
  if (raw === false || raw === "none") return "none";
  if (raw === "mild") return "mild";
  if (raw === true || raw === "moderate") return "moderate";
  if (raw === "severe") return "severe";
  return null;
}

function normalizeStairsPain(
  raw: number | boolean | null | undefined
): number | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === "boolean") return raw ? 5 : 0;
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.min(10, Math.max(0, Math.round(raw)));
  }
  return null;
}

function extractExamExtra(
  raw: Record<string, unknown> | undefined | null
): {
  draft: ExamExtraDraft;
  preservedEntries: Array<[string, unknown]>;
} {
  const source =
    raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};

  const effusionVal = source.effusion_grade ?? source.joint_effusion ?? "";
  const crepitusVal = source.crepitus ?? "";
  const gaitVal = source.gait_pattern ?? "";
  const specialVal = source.special_tests ?? "";

  const preservedEntries = Object.entries(source).filter(
    ([key, val]) => !MANAGED_EXTRA_KEYS.has(key) && val !== undefined
  );

  return {
    draft: {
      effusion_grade:
        typeof effusionVal === "string"
          ? effusionVal
          : String(effusionVal || ""),
      crepitus:
        typeof crepitusVal === "string" ? crepitusVal : String(crepitusVal || ""),
      gait_pattern:
        typeof gaitVal === "string" ? gaitVal : String(gaitVal || ""),
      special_tests:
        typeof specialVal === "string" ? specialVal : String(specialVal || ""),
    },
    preservedEntries,
  };
}

function parseOptionalBoundedNumber(
  rawInput: string,
  min: number,
  max: number,
  language: Language
): { value: number | undefined; error?: string } {
  const trimmed = rawInput.trim();
  if (trimmed === "") {
    return { value: undefined };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < min || num > max) {
    return {
      value: undefined,
      error:
        language === "th"
          ? `กรุณาระบุค่าระหว่าง ${min} ถึง ${max}°`
          : `Enter a value between ${min}° and ${max}°`,
    };
  }
  return { value: num };
}

function cleanPtAbsoluteForSave(
  abs: PTAbsoluteOrders
): PTAbsoluteOrders | undefined {
  const out: PTAbsoluteOrders = {};
  if (abs.clinical_hold) {
    out.clinical_hold = true;
    if (abs.clinical_hold_reason?.trim()) {
      out.clinical_hold_reason = abs.clinical_hold_reason.trim();
    }
  }
  if (abs.movement_restriction && abs.movement_restriction !== "none") {
    out.movement_restriction = abs.movement_restriction;
  }
  if (abs.pinned_exercise_ids && abs.pinned_exercise_ids.length > 0) {
    out.pinned_exercise_ids = [...abs.pinned_exercise_ids];
  }
  if (abs.excluded_exercise_ids && abs.excluded_exercise_ids.length > 0) {
    out.excluded_exercise_ids = [...abs.excluded_exercise_ids];
  }
  if (abs.use_pinned_only) {
    out.use_pinned_only = true;
  }
  if (
    abs.custom_dosage_by_exercise &&
    Object.keys(abs.custom_dosage_by_exercise).length > 0
  ) {
    out.custom_dosage_by_exercise = abs.custom_dosage_by_exercise;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function AssessmentModule({
  activePatientId,
  onNavigate,
  language,
}: PTModuleProps): React.JSX.Element {
  const { getPatientOverview, getPTBaseline, savePTBaseline, revision } =
    useDataRepository();

  const [overview, setOverview] = React.useState<PatientOverview | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  // Form state synced with loaded baseline (unmeasured fields remain null/blank)
  const [affectedSide, setAffectedSide] =
    React.useState<AffectedSide | null>(null);
  const [findings, setFindings] = React.useState<ClinicalZoneFinding[]>([]);
  const [symptomSummary, setSymptomSummary] = React.useState<string>("");

  const [mmtValues, setMmtValues] = React.useState<
    Record<MmtFieldKey, number | null>
  >({ ...EMPTY_MMT_STATE });
  const [aromFlexInput, setAromFlexInput] = React.useState<string>("");
  const [promFlexInput, setPromFlexInput] = React.useState<string>("");
  const [muscleTight, setMuscleTight] = React.useState<
    "none" | "mild" | "moderate" | "severe" | null
  >(null);
  const [funcPainStairs, setFuncPainStairs] = React.useState<number | null>(
    null
  );

  // Extended clinical v2 fields
  const [vitalSignsDraft, setVitalSignsDraft] =
    React.useState<VitalSignsDraft>({ ...EMPTY_VITAL_SIGNS_DRAFT });
  const [deformity, setDeformity] = React.useState<DeformityType | null>(null);
  const [deformitySeverity, setDeformitySeverity] =
    React.useState<FindingSeverity | null>(null);
  const [deformityNote, setDeformityNote] = React.useState<string>("");
  const [lldDraft, setLldDraft] = React.useState<LldDraft>({
    ...EMPTY_LLD_DRAFT,
  });
  const [surgicalDraft, setSurgicalDraft] = React.useState<SurgicalDraft>({
    ...EMPTY_SURGICAL_DRAFT,
  });
  const [primaryPriority, setPrimaryPriority] =
    React.useState<AssessmentPriority | null>(null);
  const [secondaryPriority, setSecondaryPriority] =
    React.useState<AssessmentPriority | null>(null);
  const [movementPreference, setMovementPreference] =
    React.useState<MovementPreference | null>(null);
  const [painfulRanges, setPainfulRanges] = React.useState<PainfulRomRange[]>(
    []
  );
  const [painFreeFlexInput, setPainFreeFlexInput] = React.useState<string>("");
  const [availableEquipment, setAvailableEquipment] = React.useState<
    ExerciseEquipment[] | null
  >(null);
  const [positionRestrictions, setPositionRestrictions] = React.useState<
    BodyPosition[]
  >([]);
  const [ptAbsolute, setPtAbsolute] = React.useState<PTAbsoluteOrders>({});

  const [maxAllowedTier, setMaxAllowedTier] =
    React.useState<ExerciseTier | null>(null);
  const [tierRationale, setTierRationale] = React.useState<string>("");
  const [clinicalNotes, setClinicalNotes] = React.useState<string>("");
  const [examExtra, setExamExtra] = React.useState<ExamExtraDraft>({
    effusion_grade: "",
    crepitus: "",
    gait_pattern: "",
    special_tests: "",
  });
  const [preservedExtraEntries, setPreservedExtraEntries] = React.useState<
    Array<[string, unknown]>
  >([]);

  const [isSaving, setIsSaving] = React.useState<boolean>(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [saveSuccessInfo, setSaveSuccessInfo] = React.useState<{
    assessedAt: string;
    tier: ExerciseTier | null;
    unmeasuredCount: number;
    vitalStatus: string;
    ptHoldActive: boolean;
  } | null>(null);

  const loadedPatientRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function loadPatientAssessment(): Promise<void> {
      const isPatientSwitch = loadedPatientRef.current !== activePatientId;
      // Only blank the form on patient switch; revision bumps refresh in place
      // so scroll position and the save toast survive saving.
      if (isPatientSwitch) {
        setIsLoading(true);
        setSaveSuccessInfo(null);
        setSaveError(null);
      }
      setLoadError(null);
      loadedPatientRef.current = activePatientId;

      try {
        if (!activePatientId) {
          if (!cancelled) {
            setOverview(null);
            setIsLoading(false);
          }
          return;
        }

        const [ov, baseline] = await Promise.all([
          getPatientOverview(activePatientId),
          getPTBaseline(activePatientId),
        ]);

        if (cancelled) return;

        setOverview(ov);

        if (ov) {
          setAffectedSide(baseline?.affected_side ?? null);
          setFindings(baseline?.pt_body_chart_findings ?? []);
          setSymptomSummary(baseline?.pt_symptom_summary ?? "");

          setMmtValues({
            pt_mmt_quad:
              baseline?.pt_mmt_quad !== undefined &&
              baseline?.pt_mmt_quad !== null
                ? baseline.pt_mmt_quad
                : null,
            pt_mmt_hamstring:
              baseline?.pt_mmt_hamstring !== undefined &&
              baseline?.pt_mmt_hamstring !== null
                ? baseline.pt_mmt_hamstring
                : null,
            pt_mmt_hip_abd:
              baseline?.pt_mmt_hip_abd !== undefined &&
              baseline?.pt_mmt_hip_abd !== null
                ? baseline.pt_mmt_hip_abd
                : null,
            pt_mmt_hip_ext:
              baseline?.pt_mmt_hip_ext !== undefined &&
              baseline?.pt_mmt_hip_ext !== null
                ? baseline.pt_mmt_hip_ext
                : null,
            pt_mmt_calf:
              baseline?.pt_mmt_calf !== undefined &&
              baseline?.pt_mmt_calf !== null
                ? baseline.pt_mmt_calf
                : null,
          });

          setAromFlexInput(
            baseline?.pt_arom_flex !== undefined &&
              baseline?.pt_arom_flex !== null
              ? String(baseline.pt_arom_flex)
              : ""
          );
          setPromFlexInput(
            baseline?.pt_prom_flex !== undefined &&
              baseline?.pt_prom_flex !== null
              ? String(baseline.pt_prom_flex)
              : ""
          );
          setMuscleTight(normalizeMuscleTightness(baseline?.pt_muscle_tight));
          setFuncPainStairs(normalizeStairsPain(baseline?.pt_func_pain_stairs));

          setVitalSignsDraft(vitalSignsValueToDraft(baseline?.pt_vital_signs));
          setDeformity(baseline?.pt_deformity ?? null);
          setDeformitySeverity(baseline?.pt_deformity_severity ?? null);
          setDeformityNote(baseline?.pt_deformity_note ?? "");
          setLldDraft(lldValueToDraft(baseline?.pt_lld));
          setSurgicalDraft(surgicalValueToDraft(baseline?.pt_surgical_history));
          setPrimaryPriority(baseline?.pt_primary_priority ?? null);
          setSecondaryPriority(baseline?.pt_secondary_priority ?? null);
          setMovementPreference(baseline?.pt_movement_preference ?? null);
          setPainfulRanges(
            Array.isArray(baseline?.pt_painful_ranges)
              ? [...baseline.pt_painful_ranges]
              : []
          );
          setPainFreeFlexInput(
            baseline?.pt_pain_free_flex_max_deg !== undefined &&
              baseline?.pt_pain_free_flex_max_deg !== null
              ? String(baseline.pt_pain_free_flex_max_deg)
              : ""
          );
          setAvailableEquipment(
            Array.isArray(baseline?.pt_available_equipment) &&
              baseline.pt_available_equipment.length > 0
              ? [...baseline.pt_available_equipment]
              : null
          );
          setPositionRestrictions(
            Array.isArray(baseline?.pt_position_restrictions)
              ? [...baseline.pt_position_restrictions]
              : []
          );
          setPtAbsolute(baseline?.pt_absolute ?? {});

          setMaxAllowedTier(baseline?.max_allowed_tier ?? null);
          setTierRationale(baseline?.tier_rationale ?? "");
          setClinicalNotes(baseline?.clinical_notes ?? "");

          const extracted = extractExamExtra(baseline?.pt_exam_extra);
          setExamExtra(extracted.draft);
          setPreservedExtraEntries(extracted.preservedEntries);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Failed to load patient assessment."
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadPatientAssessment();
    return () => {
      cancelled = true;
    };
  }, [activePatientId, getPatientOverview, getPTBaseline, revision]);

  const aromParsed = React.useMemo(
    () => parseOptionalBoundedNumber(aromFlexInput, 0, 145, language),
    [aromFlexInput, language]
  );
  const promParsed = React.useMemo(
    () => parseOptionalBoundedNumber(promFlexInput, 0, 150, language),
    [promFlexInput, language]
  );
  const painFreeFlexParsed = React.useMemo(
    () => parseOptionalBoundedNumber(painFreeFlexInput, 0, 145, language),
    [painFreeFlexInput, language]
  );

  const examErrors: PhysicalExamValidationErrors = React.useMemo(
    () => ({
      arom: aromParsed.error,
      prom: promParsed.error,
    }),
    [aromParsed.error, promParsed.error]
  );

  const vitalErrors = React.useMemo(
    () => validateVitalSignsDraft(vitalSignsDraft, language),
    [vitalSignsDraft, language]
  );

  const structuralError = React.useMemo(
    () => validateStructuralSurgicalDraft(lldDraft, surgicalDraft, language),
    [lldDraft, surgicalDraft, language]
  );

  const hasValidationErrors = Boolean(
    examErrors.arom ||
      examErrors.prom ||
      painFreeFlexParsed.error ||
      Object.keys(vitalErrors).length > 0 ||
      structuralError
  );

  const vitalSignsValue = React.useMemo(
    () => vitalSignsDraftToValue(vitalSignsDraft),
    [vitalSignsDraft]
  );
  const vitalSignsEval = React.useMemo(
    () => evaluateVitalSigns(vitalSignsValue ?? null),
    [vitalSignsValue]
  );

  const draftBaselineForPreview: Partial<PTBaselineAssessment> = React.useMemo(
    () => ({
      patient_id: activePatientId || "draft",
      condition_id: overview?.patient.condition_id ?? "knee_oa",
      affected_side: affectedSide,
      pt_mmt_quad: mmtValues.pt_mmt_quad,
      pt_mmt_hamstring: mmtValues.pt_mmt_hamstring,
      pt_mmt_hip_abd: mmtValues.pt_mmt_hip_abd,
      pt_mmt_hip_ext: mmtValues.pt_mmt_hip_ext,
      pt_mmt_calf: mmtValues.pt_mmt_calf,
      pt_arom_flex: aromParsed.error ? null : (aromParsed.value ?? null),
      pt_prom_flex: promParsed.error ? null : (promParsed.value ?? null),
      pt_muscle_tight: muscleTight,
      pt_func_pain_stairs: funcPainStairs,
      pt_deformity: deformity,
      pt_deformity_severity: deformitySeverity,
      pt_lld: lldDraftToValue(lldDraft) ?? null,
      pt_surgical_history: surgicalDraftToValue(surgicalDraft) ?? null,
      pt_vital_signs: vitalSignsValue ?? null,
      pt_primary_priority: primaryPriority,
      pt_secondary_priority: secondaryPriority,
      pt_movement_preference: movementPreference,
      pt_painful_ranges: painfulRanges,
      pt_pain_free_flex_max_deg: painFreeFlexParsed.error
        ? null
        : (painFreeFlexParsed.value ?? null),
      pt_available_equipment: availableEquipment,
      pt_position_restrictions: positionRestrictions,
      pt_absolute: cleanPtAbsoluteForSave(ptAbsolute) ?? null,
      max_allowed_tier: maxAllowedTier,
      pt_body_chart_findings: findings,
      pt_symptom_summary: symptomSummary,
    }),
    [
      activePatientId,
      overview?.patient.condition_id,
      affectedSide,
      mmtValues,
      aromParsed,
      promParsed,
      muscleTight,
      funcPainStairs,
      deformity,
      deformitySeverity,
      lldDraft,
      surgicalDraft,
      vitalSignsValue,
      primaryPriority,
      secondaryPriority,
      movementPreference,
      painfulRanges,
      painFreeFlexParsed,
      availableEquipment,
      positionRestrictions,
      ptAbsolute,
      maxAllowedTier,
      findings,
      symptomSummary,
    ]
  );

  const resolvedPreview = React.useMemo(
    () => resolveBaselineWithDefaults(draftBaselineForPreview),
    [draftBaselineForPreview]
  );

  const buildSavePayload = (): SavePTBaselineInput => {
    const nextExtra: Record<string, unknown> = Object.fromEntries(
      preservedExtraEntries
    );
    if (examExtra.effusion_grade.trim()) {
      nextExtra.effusion_grade = examExtra.effusion_grade.trim();
    }
    if (examExtra.crepitus.trim()) {
      nextExtra.crepitus = examExtra.crepitus.trim();
    }
    if (examExtra.gait_pattern.trim()) {
      nextExtra.gait_pattern = examExtra.gait_pattern.trim();
    }
    if (examExtra.special_tests.trim()) {
      nextExtra.special_tests = examExtra.special_tests.trim();
    }

    const payload: SavePTBaselineInput = {
      patient_id: activePatientId,
      condition_id: overview?.patient.condition_id ?? "knee_oa",
      pt_body_chart_findings: findings,
      pt_symptom_summary: symptomSummary.trim(),
      pt_exam_extra: nextExtra,
      tier_rationale: tierRationale.trim(),
      clinical_notes: clinicalNotes.trim(),
      pt_painful_ranges: [...painfulRanges],
      pt_pain_free_flex_max_deg:
        painFreeFlexParsed.value !== undefined ? painFreeFlexParsed.value : null,
      pt_available_equipment:
        availableEquipment && availableEquipment.length > 0
          ? [...availableEquipment]
          : null,
      pt_position_restrictions: [...positionRestrictions],
    };

    if (affectedSide !== null) payload.affected_side = affectedSide;
    if (maxAllowedTier !== null) payload.max_allowed_tier = maxAllowedTier;
    if (mmtValues.pt_mmt_quad !== null) {
      payload.pt_mmt_quad = mmtValues.pt_mmt_quad;
    }
    if (mmtValues.pt_mmt_hamstring !== null) {
      payload.pt_mmt_hamstring = mmtValues.pt_mmt_hamstring;
    }
    if (mmtValues.pt_mmt_hip_abd !== null) {
      payload.pt_mmt_hip_abd = mmtValues.pt_mmt_hip_abd;
    }
    if (mmtValues.pt_mmt_hip_ext !== null) {
      payload.pt_mmt_hip_ext = mmtValues.pt_mmt_hip_ext;
    }
    if (mmtValues.pt_mmt_calf !== null) {
      payload.pt_mmt_calf = mmtValues.pt_mmt_calf;
    }
    if (aromParsed.value !== undefined) {
      payload.pt_arom_flex = aromParsed.value;
    }
    if (promParsed.value !== undefined) {
      payload.pt_prom_flex = promParsed.value;
    }
    if (muscleTight !== null) {
      payload.pt_muscle_tight = muscleTight;
    }
    if (funcPainStairs !== null) {
      payload.pt_func_pain_stairs = funcPainStairs;
    }
    if (deformity !== null) {
      payload.pt_deformity = deformity;
    }
    if (deformitySeverity !== null && deformity !== null && deformity !== "none") {
      payload.pt_deformity_severity = deformitySeverity;
    }
    if (deformityNote.trim()) {
      payload.pt_deformity_note = deformityNote.trim();
    }

    payload.pt_lld = lldDraftToValue(lldDraft) ?? null;

    const cleanedSurgical = surgicalDraftToValue(surgicalDraft);
    if (cleanedSurgical) payload.pt_surgical_history = cleanedSurgical;

    if (vitalSignsValue) payload.pt_vital_signs = vitalSignsValue;

    if (primaryPriority !== null) {
      payload.pt_primary_priority = primaryPriority;
    }
    if (secondaryPriority !== null) {
      payload.pt_secondary_priority = secondaryPriority;
    }
    if (movementPreference !== null) {
      payload.pt_movement_preference = movementPreference;
    }

    const cleanedAbs = cleanPtAbsoluteForSave(ptAbsolute);
    if (cleanedAbs) payload.pt_absolute = cleanedAbs;

    return payload;
  };

  const handleSave = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!overview || hasValidationErrors) return;

    setIsSaving(true);
    setSaveError(null);
    setSaveSuccessInfo(null);

    try {
      const payload = buildSavePayload();
      const saved = await savePTBaseline(payload);
      setSaveSuccessInfo({
        assessedAt: saved.assessed_at ?? new Date().toISOString(),
        tier: saved.max_allowed_tier ?? null,
        unmeasuredCount: resolvedPreview.unmeasured_fields.length,
        vitalStatus: vitalSignsEval.status,
        ptHoldActive: Boolean(saved.pt_absolute?.clinical_hold),
      });
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : language === "th"
            ? "เกิดข้อผิดพลาดในการบันทึกผลประเมิน"
            : "Failed to save assessment."
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={t(language, "common.loading")}
        data-testid="pt-assessment-skeleton"
        className="mx-auto max-w-7xl grid grid-cols-1 gap-5 lg:grid-cols-12"
      >
        <div className="space-y-4 lg:col-span-7">
          <div className="h-32 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-4" />
          <div className="h-64 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-4" />
        </div>
        <div className="space-y-4 lg:col-span-5">
          <div className="h-44 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-4" />
          <div className="h-44 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-4" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        {loadError}
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-[#E2E8F0] bg-white p-8 text-center space-y-3">
        <UserX className="mx-auto h-10 w-10 text-slate-400" />
        <h2 className="text-base font-bold text-[#0F172A]">
          {language === "th"
            ? "ไม่พบข้อมูลผู้ป่วยที่เลือก"
            : "Selected Patient Not Found"}
        </h2>
        <button
          type="button"
          onClick={() => onNavigate("dashboard")}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          <span>
            {language === "th"
              ? "กลับหน้ารายชื่อผู้ป่วย"
              : "Back to Patient Overview"}
          </span>
        </button>
      </div>
    );
  }

  const plugin = getConditionPlugin(overview.patient.condition_id ?? "knee_oa");
  const PTBodyChartComponent = plugin?.PTBodyChart;
  const displaySide: AffectedSide = affectedSide ?? "right";

  const hasSafetyHaltingAlert =
    vitalSignsEval.status === "danger" ||
    ptAbsolute.clinical_hold === true ||
    surgicalDraft.wound_or_dvt_flag === true;

  return (
    <form
      onSubmit={(e) => void handleSave(e)}
      data-testid="pt-assessment-module"
      className="mx-auto max-w-7xl space-y-5 pb-10"
    >
      {/* Compact Module Heading & Clinical Status Strip (avoids repeating PatientContextHeader patient name) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <h1 className="text-sm sm:text-base font-bold text-[#0F172A]">
            {language === "th"
              ? "แบบตรวจร่างกายและวางแผนการฝึก"
              : "Clinical Assessment & Care Plan"}
          </h1>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-[#475569]">
            {plugin
              ? language === "th"
                ? plugin.name_th
                : plugin.name_en
              : overview.patient.condition_id}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            status={overview.latestStatus}
            language={language}
            size="md"
          />
          <ClinicalBaselineBadges
            baseline={overview.baseline}
            language={language}
          />
        </div>
      </div>

      {/* Active Safety Hold / Red Flag Banner */}
      {hasSafetyHaltingAlert && (
        <div
          role="alert"
          data-testid="assessment-halting-alert-banner"
          className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-900 space-y-1 shadow-xs"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-rose-900">
            <ShieldAlert className="h-5 w-5 shrink-0 text-rose-700" />
            <span>
              {language === "th"
                ? "คำเตือนความปลอดภัย: สถานะปัจจุบันจะระงับท่าออกกำลังกายที่บ้านชั่วคราว"
                : "Clinical Safety Alert: Current findings will place the Home Exercise Program on temporary hold."}
            </span>
          </div>
          <ul className="list-disc pl-6 space-y-0.5">
            {ptAbsolute.clinical_hold && (
              <li>
                {language === "th"
                  ? "นักกายภาพบำบัดเปิดคำสั่งพักการออกกำลังกายชั่วคราว"
                  : "PT Absolute Clinical Hold is enabled"}
                {ptAbsolute.clinical_hold_reason
                  ? ` — ${ptAbsolute.clinical_hold_reason}`
                  : ""}
              </li>
            )}
            {vitalSignsEval.status === "danger" && (
              <li>
                {language === "th"
                  ? "สัญญาณชีพอยู่ในเกณฑ์อันตราย"
                  : "Vital signs exceed safe danger thresholds"}
              </li>
            )}
            {surgicalDraft.wound_or_dvt_flag && (
              <li>
                {language === "th"
                  ? "พบอาการเตือนแผลผ่าตัดติดเชื้อหรือสงสัยลิ่มเลือดอุดตัน"
                  : "Post-op wound infection or DVT suspicion flagged"}
              </li>
            )}
          </ul>
        </div>
      )}

      {/* Save Confirmation / Error Banners */}
      {saveSuccessInfo && (
        <div
          role="status"
          data-testid="save-confirmation-banner"
          className="flex flex-col gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" />
            <div className="space-y-0.5">
              <div className="text-sm font-bold">
                {language === "th"
                  ? "บันทึกผลการประเมินและอัปเดตแผนฝึกวันนี้เรียบร้อยแล้ว"
                  : "Assessment saved and today's exercise plan re-evaluated."}
              </div>
              <div>
                {language === "th"
                  ? `เวลาบันทึก: ${formatDisplayDate(saveSuccessInfo.assessedAt, language)} · เพดาน: ${
                      saveSuccessInfo.tier !== null
                        ? `ระดับ ${saveSuccessInfo.tier}`
                        : "ไม่ได้กำหนด (ตั้งต้นปลอดภัยระดับ 1)"
                    } · รายการที่เว้นว่าง: ${saveSuccessInfo.unmeasuredCount} รายการ`
                  : `Saved: ${formatDisplayDate(saveSuccessInfo.assessedAt, language)} · Ceiling: ${
                      saveSuccessInfo.tier !== null
                        ? `Tier ${saveSuccessInfo.tier}`
                        : "Not set (Safe default Tier 1)"
                    } · Unmeasured blank fields: ${saveSuccessInfo.unmeasuredCount}`}
              </div>
            </div>
          </div>

          <button
            type="button"
            id="btn-open-decision-audit"
            onClick={() => onNavigate("patient-summary", activePatientId)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>
              {language === "th"
                ? "ดูหน้าสรุปข้อมูลผู้ป่วย"
                : "Open Patient Summary"}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs font-semibold text-rose-800"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-700" />
          <span>{saveError}</span>
        </div>
      )}

      {/* Responsive 2-Pane Assessment Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Column: Vital Signs, Body Chart, Structural/Surgical, Physical Exam */}
        <div className="space-y-5 lg:col-span-7">
          <VitalSignsSection
            draft={vitalSignsDraft}
            errors={vitalErrors}
            language={language}
            onChange={setVitalSignsDraft}
          />

          {/* Body Chart & Clinical Findings */}
          <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4.5 w-4.5 text-[#0F766E]" />
              <h2 className="text-base font-bold text-[#0F172A]">
                {language === "th"
                  ? "แผนภาพจุดปวดข้อเข่าและอาการตรวจพบ"
                  : "Knee Pain Body Diagram & Findings"}
              </h2>
            </div>

            {PTBodyChartComponent && (
              <PTBodyChartComponent
                affectedSide={displaySide}
                onAffectedSideChange={(nextSide) => setAffectedSide(nextSide)}
                findings={findings}
                onChange={setFindings}
                language={language}
                hideFindingsList={true}
              />
            )}

            <FindingsSummaryList
              findings={findings}
              affectedSide={displaySide}
              zones={plugin?.zones ?? []}
              onChange={setFindings}
              language={language}
            />

            <div>
              <label
                htmlFor="pt-symptom-summary"
                className="mb-1 block text-xs font-semibold text-[#334155]"
              >
                {language === "th"
                  ? "สรุปลักษณะอาการโดยรวม"
                  : "Symptom Presentation Summary"}
              </label>
              <textarea
                id="pt-symptom-summary"
                rows={2}
                value={symptomSummary}
                onChange={(e) => setSymptomSummary(e.target.value)}
                placeholder={
                  language === "th"
                    ? "เช่น ปวดเข่าด้านในเวลาขึ้นบันได ข้อฝืดตอนเช้า..."
                    : "Brief summary of pain location, irritability, and functional limitations..."
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0F172A] focus:border-[#0D9488] focus:outline-none"
              />
            </div>
          </section>

          <StructuralSurgicalSection
            deformity={deformity}
            deformitySeverity={deformitySeverity}
            deformityNote={deformityNote}
            lldDraft={lldDraft}
            surgicalDraft={surgicalDraft}
            validationError={structuralError}
            language={language}
            onChangeDeformity={setDeformity}
            onChangeDeformitySeverity={setDeformitySeverity}
            onChangeDeformityNote={setDeformityNote}
            onChangeLld={setLldDraft}
            onChangeSurgical={setSurgicalDraft}
          />

          <PhysicalExamSection
            mmtValues={mmtValues}
            aromFlexInput={aromFlexInput}
            promFlexInput={promFlexInput}
            muscleTight={muscleTight}
            funcPainStairs={funcPainStairs}
            maxAllowedTier={maxAllowedTier}
            errors={examErrors}
            resolvedPreview={resolvedPreview}
            language={language}
            onChangeMmt={(field, val) =>
              setMmtValues((prev) => ({ ...prev, [field]: val }))
            }
            onChangeAromFlex={setAromFlexInput}
            onChangePromFlex={setPromFlexInput}
            onChangeMuscleTight={setMuscleTight}
            onChangeFuncPainStairs={setFuncPainStairs}
          />

          <RomRangeEquipmentSection
            painfulRanges={painfulRanges}
            painFreeFlexInput={painFreeFlexInput}
            painFreeFlexError={painFreeFlexParsed.error}
            availableEquipment={availableEquipment}
            positionRestrictions={positionRestrictions}
            language={language}
            onChangePainfulRanges={setPainfulRanges}
            onChangePainFreeFlex={setPainFreeFlexInput}
            onChangeAvailableEquipment={setAvailableEquipment}
            onChangePositionRestrictions={setPositionRestrictions}
          />

          <AssessmentHistoryPanel
            history={overview.baseline?.assessment_history}
            currentAssessedAt={overview.baseline?.assessed_at}
            language={language}
          />
        </div>

        {/* Right Column: Assessment Priority, Safety Ceiling, PT Absolute Controls, Save Bar */}
        <div className="space-y-5 lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
          <AssessmentPrioritySection
            primaryPriority={primaryPriority}
            secondaryPriority={secondaryPriority}
            movementPreference={movementPreference}
            language={language}
            onChangePrimary={setPrimaryPriority}
            onChangeSecondary={setSecondaryPriority}
            onChangeMovementPreference={setMovementPreference}
          />

          <SafetyCeilingSection
            maxAllowedTier={maxAllowedTier}
            tierRationale={tierRationale}
            clinicalNotes={clinicalNotes}
            examExtra={examExtra}
            language={language}
            onChangeTier={setMaxAllowedTier}
            onChangeTierRationale={setTierRationale}
            onChangeClinicalNotes={setClinicalNotes}
            onChangeExamExtra={setExamExtra}
          />

          <PTAbsoluteControlSection
            ptAbsolute={ptAbsolute}
            language={language}
            onChange={setPtAbsolute}
          />

          {/* Sticky / Action Save Card */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs space-y-3">
            <button
              type="submit"
              id="btn-save-baseline"
              disabled={isSaving || hasValidationErrors}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4 shrink-0" />
              <span>
                {isSaving
                  ? language === "th"
                    ? "กำลังบันทึก..."
                    : "Saving..."
                  : language === "th"
                    ? "บันทึกผลการประเมินและคำนวณท่าฝึก"
                    : "Save Clinical Assessment & Update Plan"}
              </span>
            </button>
            {hasValidationErrors && (
              <p className="text-center text-xs font-semibold text-rose-700">
                {language === "th"
                  ? "กรุณาแก้ไขค่าที่เกินช่วงมาตรฐานก่อนบันทึก"
                  : "Please fix out-of-range inputs before saving."}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Floating Bottom-Right Save Confirmation Toast */}
      {saveSuccessInfo && (
        <div
          role="status"
          data-testid="pt-assessment-save-toast"
          className="no-print fixed bottom-4 right-4 z-40 max-w-sm rounded-xl border border-emerald-300 bg-emerald-600 p-3.5 text-white shadow-xl"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2 min-w-0">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-100" />
              <div className="space-y-1.5 text-xs">
                <div className="font-bold">
                  {language === "th"
                    ? "บันทึกผลประเมินเรียบร้อยแล้ว"
                    : "Clinical Assessment Saved"}
                </div>
                <p className="text-emerald-50">
                  {language === "th"
                    ? "อัปเดตแผนการฝึกวันนี้ของคนไข้แล้ว"
                    : "Today's exercise prescription is updated."}
                </p>
                <button
                  type="button"
                  data-testid="btn-toast-open-audit"
                  onClick={() => onNavigate("patient-summary", activePatientId)}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                >
                  <GitBranch className="h-3 w-3" />
                  <span>
                    {language === "th"
                      ? "ดูหน้าสรุปข้อมูลผู้ป่วย"
                      : "Open Patient Summary"}
                  </span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSaveSuccessInfo(null)}
              aria-label={language === "th" ? "ปิดแจ้งเตือน" : "Dismiss toast"}
              className="rounded p-1 text-emerald-100 hover:bg-emerald-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
