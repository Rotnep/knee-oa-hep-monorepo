import * as React from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  GitBranch,
  Save,
  UserX,
} from "lucide-react";
import {
  resolveBaselineWithDefaults,
  type AffectedSide,
  type ClinicalZoneFinding,
  type ExerciseTier,
  type MuscleTightnessLevel,
  type PTBaselineAssessment,
} from "@knee-oa/core-engine";
import { getConditionPlugin } from "@knee-oa/body-chart";
import {
  useDataRepository,
  type PatientOverview,
  type SavePTBaselineInput,
} from "@knee-oa/shared-storage";
import {
  STATUS_LABELS,
  formatDisplayDate,
  t,
  type Language,
} from "@knee-oa/ui-tokens";
import type { PTModuleProps } from "../../types";
import { FindingsSummaryList } from "./FindingsSummaryList";
import {
  PhysicalExamSection,
  type PhysicalExamValidationErrors,
} from "./PhysicalExamSection";
import {
  SafetyCeilingSection,
  type ExamExtraDraft,
} from "./SafetyCeilingSection";

const MANAGED_EXTRA_KEYS = new Set([
  "effusion_grade",
  "joint_effusion",
  "crepitus",
  "gait_pattern",
  "special_tests",
]);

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
      effusion_grade: typeof effusionVal === "string" ? effusionVal : String(effusionVal || ""),
      crepitus: typeof crepitusVal === "string" ? crepitusVal : String(crepitusVal || ""),
      gait_pattern: typeof gaitVal === "string" ? gaitVal : String(gaitVal || ""),
      special_tests: typeof specialVal === "string" ? specialVal : String(specialVal || ""),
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

  // Form state synced with loaded baseline
  const [affectedSide, setAffectedSide] = React.useState<AffectedSide>("right");
  const [findings, setFindings] = React.useState<ClinicalZoneFinding[]>([]);
  const [symptomSummary, setSymptomSummary] = React.useState<string>("");
  const [mmtQuad, setMmtQuad] = React.useState<number | null>(null);
  const [aromFlexInput, setAromFlexInput] = React.useState<string>("");
  const [promFlexInput, setPromFlexInput] = React.useState<string>("");
  const [muscleTight, setMuscleTight] = React.useState<
    "none" | "mild" | "moderate" | "severe" | null
  >(null);
  const [funcPainStairs, setFuncPainStairs] = React.useState<number | null>(
    null
  );
  const [maxAllowedTier, setMaxAllowedTier] = React.useState<ExerciseTier>(1);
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
  const [lastAssessedAt, setLastAssessedAt] = React.useState<string | null>(
    null
  );

  // Save state
  const [isSaving, setIsSaving] = React.useState<boolean>(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [savedBannerInfo, setSavedBannerInfo] = React.useState<{
    savedAt: string;
    tier: ExerciseTier;
    defaultsCount: number;
  } | null>(null);

  const prevPatientIdRef = React.useRef<string | null>(null);
  const lastBaselineJsonRef = React.useRef<string | null>(null);

  const hydrateFormFromBaseline = React.useCallback(
    (baseline: PTBaselineAssessment | null) => {
      setAffectedSide(baseline?.affected_side ?? "right");
      setFindings(
        Array.isArray(baseline?.pt_body_chart_findings)
          ? baseline.pt_body_chart_findings.map((f) => ({ ...f }))
          : []
      );
      setSymptomSummary(baseline?.pt_symptom_summary ?? "");
      setMmtQuad(
        typeof baseline?.pt_mmt_quad === "number" &&
          Number.isFinite(baseline.pt_mmt_quad)
          ? baseline.pt_mmt_quad
          : null
      );
      setAromFlexInput(
        typeof baseline?.pt_arom_flex === "number" &&
          Number.isFinite(baseline.pt_arom_flex)
          ? String(baseline.pt_arom_flex)
          : ""
      );
      setPromFlexInput(
        typeof baseline?.pt_prom_flex === "number" &&
          Number.isFinite(baseline.pt_prom_flex)
          ? String(baseline.pt_prom_flex)
          : ""
      );
      setMuscleTight(normalizeMuscleTightness(baseline?.pt_muscle_tight));
      setFuncPainStairs(normalizeStairsPain(baseline?.pt_func_pain_stairs));
      setMaxAllowedTier(baseline?.max_allowed_tier ?? 1);
      setTierRationale(baseline?.tier_rationale ?? "");
      setClinicalNotes(baseline?.clinical_notes ?? "");

      const extracted = extractExamExtra(baseline?.pt_exam_extra);
      setExamExtra(extracted.draft);
      setPreservedExtraEntries(extracted.preservedEntries);
      setLastAssessedAt(baseline?.assessed_at ?? null);
    },
    []
  );

  React.useEffect(() => {
    let cancelled = false;

    const loadPatientData = async (): Promise<void> => {
      if (!activePatientId) {
        setOverview(null);
        setIsLoading(false);
        return;
      }

      const isPatientSwitch = prevPatientIdRef.current !== activePatientId;
      if (isPatientSwitch) {
        setIsLoading(true);
        setSavedBannerInfo(null);
        setSaveError(null);
      }
      setLoadError(null);

      try {
        const [loadedOverview, loadedBaseline] = await Promise.all([
          getPatientOverview(activePatientId),
          getPTBaseline(activePatientId),
        ]);
        if (cancelled) return;

        setOverview(loadedOverview);
        const serializedBaseline = JSON.stringify(loadedBaseline ?? null);

        if (
          isPatientSwitch ||
          lastBaselineJsonRef.current !== serializedBaseline
        ) {
          hydrateFormFromBaseline(loadedBaseline);
          lastBaselineJsonRef.current = serializedBaseline;
        }
        prevPatientIdRef.current = activePatientId;
      } catch (err) {
        if (cancelled) return;
        setLoadError(
          err instanceof Error ? err.message : "Failed to load patient data."
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadPatientData();

    return () => {
      cancelled = true;
    };
  }, [
    activePatientId,
    revision,
    getPatientOverview,
    getPTBaseline,
    hydrateFormFromBaseline,
  ]);

  const conditionId = overview?.patient.condition_id || "knee_oa";

  const plugin = React.useMemo(() => {
    try {
      return getConditionPlugin(conditionId);
    } catch {
      return getConditionPlugin("knee_oa");
    }
  }, [conditionId]);

  const aromParsed = React.useMemo(
    () => parseOptionalBoundedNumber(aromFlexInput, 0, 145, language),
    [aromFlexInput, language]
  );

  const promParsed = React.useMemo(
    () => parseOptionalBoundedNumber(promFlexInput, 0, 150, language),
    [promFlexInput, language]
  );

  const validationErrors: PhysicalExamValidationErrors = React.useMemo(
    () => ({
      ...(aromParsed.error ? { pt_arom_flex: aromParsed.error } : {}),
      ...(promParsed.error ? { pt_prom_flex: promParsed.error } : {}),
    }),
    [aromParsed.error, promParsed.error]
  );

  const hasValidationErrors = Boolean(
    validationErrors.pt_arom_flex || validationErrors.pt_prom_flex
  );

  const builtExamExtra = React.useMemo(() => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of preservedExtraEntries) {
      out[k] = v;
    }
    if (examExtra.effusion_grade.trim()) {
      out.effusion_grade = examExtra.effusion_grade.trim();
    }
    if (examExtra.crepitus.trim()) {
      out.crepitus = examExtra.crepitus.trim();
    }
    if (examExtra.gait_pattern.trim()) {
      out.gait_pattern = examExtra.gait_pattern.trim();
    }
    if (examExtra.special_tests.trim()) {
      out.special_tests = examExtra.special_tests.trim();
    }
    return out;
  }, [examExtra, preservedExtraEntries]);

  const draftBaseline = React.useMemo<PTBaselineAssessment>(() => {
    const draft: PTBaselineAssessment = {
      patient_id: activePatientId || "draft_patient",
      condition_id: conditionId,
      affected_side: affectedSide,
      max_allowed_tier: maxAllowedTier,
      pt_body_chart_findings: findings,
      pt_symptom_summary: symptomSummary.trim(),
      tier_rationale: tierRationale.trim(),
      clinical_notes: clinicalNotes.trim(),
      pt_exam_extra: builtExamExtra,
    };

    if (mmtQuad !== null) {
      draft.pt_mmt_quad = mmtQuad;
    }
    if (aromParsed.value !== undefined) {
      draft.pt_arom_flex = aromParsed.value;
    }
    if (promParsed.value !== undefined) {
      draft.pt_prom_flex = promParsed.value;
    }
    if (muscleTight !== null) {
      draft.pt_muscle_tight = muscleTight;
    }
    if (funcPainStairs !== null) {
      draft.pt_func_pain_stairs = funcPainStairs;
    }

    return draft;
  }, [
    activePatientId,
    conditionId,
    affectedSide,
    maxAllowedTier,
    findings,
    symptomSummary,
    tierRationale,
    clinicalNotes,
    builtExamExtra,
    mmtQuad,
    aromParsed.value,
    promParsed.value,
    muscleTight,
    funcPainStairs,
  ]);

  const resolvedPreview = React.useMemo(
    () => resolveBaselineWithDefaults(draftBaseline),
    [draftBaseline]
  );

  const handleSaveBaseline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overview || hasValidationErrors) {
      setSaveError(
        language === "th"
          ? "กรุณาตรวจสอบค่าที่กรอกให้ถูกต้องก่อนบันทึก"
          : "Please fix validation errors before saving."
      );
      return;
    }

    setIsSaving(true);
    setSaveError(null);
    setSavedBannerInfo(null);

    try {
      // Omit blank optional fields so core-engine defaults.ts resolves them cleanly
      const payload: SavePTBaselineInput = {
        patient_id: overview.patient.patient_id,
        condition_id: conditionId,
        assessed_at: new Date().toISOString(),
        affected_side: affectedSide,
        max_allowed_tier: maxAllowedTier,
        pt_body_chart_findings: findings,
        pt_symptom_summary: symptomSummary.trim(),
        tier_rationale: tierRationale.trim(),
        clinical_notes: clinicalNotes.trim(),
        pt_exam_extra: builtExamExtra,
      };

      if (mmtQuad !== null) {
        payload.pt_mmt_quad = mmtQuad;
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

      const saved = await savePTBaseline(payload);
      lastBaselineJsonRef.current = JSON.stringify(saved);
      setLastAssessedAt(saved.assessed_at ?? new Date().toISOString());
      setSavedBannerInfo({
        savedAt: saved.assessed_at ?? new Date().toISOString(),
        tier: saved.max_allowed_tier ?? maxAllowedTier,
        defaultsCount: resolvedPreview.applied_defaults.length,
      });
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Failed to save PT baseline."
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        {t(language, "common.loading")}
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        <div className="font-semibold">{loadError}</div>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <UserX size={32} className="mx-auto text-slate-400" />
        <h2 className="mt-3 text-base font-bold text-slate-900">
          {language === "th"
            ? "ไม่พบข้อมูลผู้ป่วยที่เลือก"
            : "No Active Patient Selected"}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {language === "th"
            ? "กรุณาเลือกผู้ป่วยจากหน้าคิวคัดกรองก่อนเริ่มประเมินทางกายภาพบำบัด"
            : "Please select or register a patient from the Triage Queue to start clinical assessment."}
        </p>
        <button
          type="button"
          onClick={() => onNavigate("dashboard")}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
        >
          <span>{t(language, "pt.nav.dashboard")}</span>
          <ArrowRight size={15} />
        </button>
      </div>
    );
  }

  const BodyChartComponent = plugin.PTBodyChart;
  const conditionLabel =
    language === "th" ? plugin.name_th : plugin.name_en;
  const statusMeta = STATUS_LABELS[overview.latestStatus];

  return (
    <form
      onSubmit={handleSaveBaseline}
      noValidate
      className="flex flex-col gap-6"
      data-testid="pt-assessment-module"
    >
      {/* Module Header Strip */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ClipboardCheck size={20} className="text-teal-600" />
            <h1 className="text-lg font-bold text-slate-900">
              {t(language, "pt.assess.title")}
            </h1>
            <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
              {conditionLabel}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {t(language, "pt.assess.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {lastAssessedAt ? (
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
              {language === "th" ? "ประเมินล่าสุด: " : "Last assessed: "}
              <strong className="text-slate-900">
                {formatDisplayDate(lastAssessedAt, language, {
                  style: "short",
                })}
              </strong>
            </span>
          ) : (
            <span className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
              {language === "th"
                ? "ยังไม่มี Baseline — ใช้ค่าเริ่มต้นเชิงปลอดภัย"
                : "New Baseline — Conservative Defaults Ready"}
            </span>
          )}

          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: statusMeta.bg,
              color: statusMeta.text,
              border: `1px solid ${statusMeta.border}`,
            }}
          >
            {language === "th" ? statusMeta.label_th : statusMeta.label_en}
          </span>
        </div>
      </div>

      {/* Safety Alert Context Banner if Latest Check-In has Alert */}
      {overview.latestStatus === "LOCK_HEP" ||
      overview.latestStatus === "REFER_PT_REASSESS" ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
          style={{
            backgroundColor: statusMeta.bg,
            borderColor: statusMeta.border,
            color: statusMeta.text,
          }}
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={18} className="shrink-0" />
            <div>
              <span className="font-bold">
                {language === "th" ? statusMeta.label_th : statusMeta.label_en}:{" "}
              </span>
              <span>
                {language === "th"
                  ? overview.latestLog?.inference.safety_gate.triggers_th.join(
                      " • "
                    ) || statusMeta.description_th
                  : overview.latestLog?.inference.safety_gate.triggers_en.join(
                      " • "
                    ) || statusMeta.description_en}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onNavigate("decision-audit", overview.patient.patient_id)
            }
            className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-3 py-1 text-xs font-bold shadow-2xs hover:bg-white"
            style={{ color: statusMeta.text }}
          >
            <GitBranch size={13} />
            <span>{t(language, "pt.nav.audit")}</span>
          </button>
        </div>
      ) : null}

      {/* Saved Confirmation Banner */}
      {savedBannerInfo ? (
        <div
          data-testid="save-confirmation-banner"
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-emerald-900"
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={19} className="shrink-0 text-emerald-700" />
            <div>
              <div className="text-sm font-bold">
                {t(language, "pt.assess.savedToast")}
              </div>
              <div className="text-xs text-emerald-800">
                {language === "th"
                  ? `ระดับความหนักสูงสุดที่อนุญาต: ระดับ ${savedBannerInfo.tier} · ช่องที่เว้นว่างใช้ค่าปลอดภัยเบื้องต้น ${savedBannerInfo.defaultsCount} รายการ`
                  : `Active Intensity Ceiling: Tier ${savedBannerInfo.tier} · ${savedBannerInfo.defaultsCount} blank item(s) using safe preliminary values`}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="btn-open-decision-audit"
              type="button"
              onClick={() =>
                onNavigate("decision-audit", overview.patient.patient_id)
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
            >
              <GitBranch size={14} />
              <span>
                {language === "th"
                  ? "ดูรายงานสรุปโปรแกรมฝึก"
                  : "Open Prescription Report"}
              </span>
            </button>
          </div>
        </div>
      ) : null}

      {saveError ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          <AlertTriangle size={16} className="shrink-0" />
          <span>{saveError}</span>
        </div>
      ) : null}

      {/* Vertical-First Single-Column Clinical Assessment Workflow */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        {/* Section 1: Dynamic Body Chart + Findings + Symptom Summary */}
        <section className="flex flex-col gap-5 xl:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {t(language, "pt.assess.colLeftTitle")}
              </h2>

              {/* Left / Right / Bilateral Side Toggle synced with PTBodyChart */}
              <div
                className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
                role="group"
                aria-label={t(language, "pt.assess.affectedSide")}
              >
                {(["left", "right", "bilateral"] as AffectedSide[]).map(
                  (side) => {
                    const active = affectedSide === side;
                    return (
                      <button
                        key={side}
                        id={`assess-side-${side}`}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setAffectedSide(side)}
                        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                          active
                            ? "bg-teal-600 text-white shadow-2xs"
                            : "text-slate-600 hover:bg-white hover:text-slate-900"
                        }`}
                      >
                        {t(language, `pt.assess.side.${side}`)}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Dynamic Condition Plugin Body Chart */}
            <BodyChartComponent
              affectedSide={affectedSide}
              onAffectedSideChange={setAffectedSide}
              findings={findings}
              onChange={setFindings}
              language={language}
            />

            {/* Structured Findings Summary List with Quick Edit & Delete */}
            <div className="mt-4">
              <FindingsSummaryList
                findings={findings}
                affectedSide={affectedSide}
                zones={plugin.zones}
                onChange={setFindings}
                language={language}
              />
            </div>

            {/* Chief Complaint & Symptom Summary */}
            <div className="mt-4">
              <label
                htmlFor="pt-symptom-summary"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-700"
              >
                {t(language, "pt.assess.symptomSummary")}
              </label>
              <textarea
                id="pt-symptom-summary"
                rows={3}
                value={symptomSummary}
                onChange={(e) => setSymptomSummary(e.target.value)}
                placeholder={t(language, "pt.assess.symptomSummaryPlaceholder")}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Physical Exam + Live Defaults + Safety Ceiling + Save */}
        <section className="flex flex-col gap-5 xl:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">
                {t(language, "pt.assess.colRightTitle")}
              </h2>
              <span className="text-xs text-slate-500">
                {language === "th"
                  ? "ช่องที่ยังไม่วัดจะใช้ค่าปลอดภัยเบื้องต้นให้อัตโนมัติ"
                  : "Blank items automatically use safe preliminary values"}
              </span>
            </div>

            <div className="flex flex-col gap-5">
              <PhysicalExamSection
                mmtQuad={mmtQuad}
                onMmtQuadChange={setMmtQuad}
                aromFlexInput={aromFlexInput}
                onAromFlexInputChange={setAromFlexInput}
                promFlexInput={promFlexInput}
                onPromFlexInputChange={setPromFlexInput}
                muscleTight={muscleTight}
                onMuscleTightChange={setMuscleTight}
                funcPainStairs={funcPainStairs}
                onFuncPainStairsChange={setFuncPainStairs}
                validationErrors={validationErrors}
                resolvedPreview={resolvedPreview}
                language={language}
              />

              <SafetyCeilingSection
                maxAllowedTier={maxAllowedTier}
                onMaxAllowedTierChange={setMaxAllowedTier}
                tierRationale={tierRationale}
                onTierRationaleChange={setTierRationale}
                clinicalNotes={clinicalNotes}
                onClinicalNotesChange={setClinicalNotes}
                examExtra={examExtra}
                onExamExtraChange={setExamExtra}
                preservedExtraEntries={preservedExtraEntries}
                language={language}
              />

              {/* Primary Save CTA Bar */}
              <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-slate-600">
                  {language === "th"
                    ? `เมื่อบันทึก ระบบจะปรับโปรแกรมท่าฝึกวันนี้ให้ไม่เกินระดับ ${maxAllowedTier} ทันที`
                    : `Saving updates today's patient prescription under Tier ${maxAllowedTier} immediately.`}
                </div>

                <button
                  id="btn-save-baseline"
                  type="submit"
                  disabled={isSaving || hasValidationErrors}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  <Save size={16} />
                  <span>
                    {isSaving
                      ? t(language, "common.loading")
                      : t(language, "pt.assess.saveButton")}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </form>
  );
}
