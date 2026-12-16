import * as React from "react";
import {
  AlertTriangle,
  Bone,
  Ruler,
  RotateCcw,
  Scissors,
  ShieldAlert,
} from "lucide-react";
import {
  DEFORMITY_TYPES,
  LLD_TYPES,
  POST_OP_PHASES,
  SURGICAL_PROCEDURES,
  type DeformityType,
  type FindingSeverity,
  type LldType,
  type PostOpPhase,
  type PTLegLengthAssessment,
  type PTSurgicalHistory,
  type SurgicalProcedure,
} from "@knee-oa/core-engine";
import { t, type Language } from "@knee-oa/ui-tokens";

export interface LldDraft {
  type: LldType | null;
  right_cm: string;
  left_cm: string;
  diff_cm: string;
  shorter_side: "left" | "right" | "none" | null;
  note: string;
}

export const EMPTY_LLD_DRAFT: LldDraft = {
  type: null,
  right_cm: "",
  left_cm: "",
  diff_cm: "",
  shorter_side: null,
  note: "",
};

export interface SurgicalDraft {
  procedure: SurgicalProcedure | null;
  post_op_phase: PostOpPhase | null;
  months_post_op: string;
  wound_or_dvt_flag: boolean;
  note: string;
}

export const EMPTY_SURGICAL_DRAFT: SurgicalDraft = {
  procedure: null,
  post_op_phase: null,
  months_post_op: "",
  wound_or_dvt_flag: false,
  note: "",
};

export function lldValueToDraft(lld?: PTLegLengthAssessment | null): LldDraft {
  if (!lld) return { ...EMPTY_LLD_DRAFT };
  return {
    type: lld.type ?? null,
    right_cm:
      lld.right_cm !== undefined && lld.right_cm !== null
        ? String(lld.right_cm)
        : "",
    left_cm:
      lld.left_cm !== undefined && lld.left_cm !== null
        ? String(lld.left_cm)
        : "",
    diff_cm:
      lld.diff_cm !== undefined && lld.diff_cm !== null
        ? String(lld.diff_cm)
        : "",
    shorter_side: lld.shorter_side ?? null,
    note: lld.note ?? "",
  };
}

export function lldDraftToValue(
  draft: LldDraft
): PTLegLengthAssessment | undefined {
  const rightNum = draft.right_cm.trim() ? Number(draft.right_cm) : undefined;
  const leftNum = draft.left_cm.trim() ? Number(draft.left_cm) : undefined;
  const diffNum = draft.diff_cm.trim() ? Number(draft.diff_cm) : undefined;
  const noteTrimmed = draft.note.trim();

  if (
    !draft.type &&
    rightNum === undefined &&
    leftNum === undefined &&
    diffNum === undefined &&
    !draft.shorter_side &&
    !noteTrimmed
  ) {
    return undefined;
  }

  const out: PTLegLengthAssessment = {};
  if (draft.type) out.type = draft.type;
  if (rightNum !== undefined && Number.isFinite(rightNum)) {
    out.right_cm = rightNum;
  }
  if (leftNum !== undefined && Number.isFinite(leftNum)) {
    out.left_cm = leftNum;
  }
  if (diffNum !== undefined && Number.isFinite(diffNum)) {
    out.diff_cm = diffNum;
  }
  if (draft.shorter_side) out.shorter_side = draft.shorter_side;
  if (noteTrimmed) out.note = noteTrimmed;
  return out;
}

export function surgicalValueToDraft(
  surg?: PTSurgicalHistory | null
): SurgicalDraft {
  if (!surg) return { ...EMPTY_SURGICAL_DRAFT };
  return {
    procedure: surg.procedure ?? null,
    post_op_phase: surg.post_op_phase ?? null,
    months_post_op:
      surg.months_post_op !== undefined && surg.months_post_op !== null
        ? String(surg.months_post_op)
        : "",
    wound_or_dvt_flag: surg.wound_or_dvt_flag === true,
    note: surg.note ?? "",
  };
}

export function surgicalDraftToValue(
  draft: SurgicalDraft
): PTSurgicalHistory | undefined {
  const monthsNum = draft.months_post_op.trim()
    ? Number(draft.months_post_op)
    : undefined;
  const noteTrimmed = draft.note.trim();

  if (
    !draft.procedure &&
    !draft.post_op_phase &&
    monthsNum === undefined &&
    !draft.wound_or_dvt_flag &&
    !noteTrimmed
  ) {
    return undefined;
  }

  const out: PTSurgicalHistory = {};
  if (draft.procedure) out.procedure = draft.procedure;
  if (draft.post_op_phase) out.post_op_phase = draft.post_op_phase;
  if (monthsNum !== undefined && Number.isFinite(monthsNum)) {
    out.months_post_op = monthsNum;
  }
  if (draft.wound_or_dvt_flag) {
    out.wound_or_dvt_flag = true;
  } else if (draft.procedure) {
    out.wound_or_dvt_flag = false;
  }
  if (noteTrimmed) out.note = noteTrimmed;
  return out;
}

export function validateStructuralSurgicalDraft(
  lld: LldDraft,
  surgical: SurgicalDraft,
  language: Language
): string | null {
  if (lld.diff_cm.trim()) {
    const diff = Number(lld.diff_cm);
    if (!Number.isFinite(diff) || diff < 0 || diff > 15) {
      return language === "th"
        ? "ผลต่างความยาวขาต้องอยู่ระหว่าง 0 ถึง 15 ซม."
        : "LLD difference must be between 0 and 15 cm.";
    }
  }
  if (surgical.months_post_op.trim()) {
    const months = Number(surgical.months_post_op);
    if (!Number.isFinite(months) || months < 0 || months > 600) {
      return language === "th"
        ? "ระยะเวลาหลังผ่าตัดต้องอยู่ระหว่าง 0 ถึง 600 เดือน"
        : "Months post-op must be between 0 and 600.";
    }
  }
  return null;
}

export interface StructuralSurgicalSectionProps {
  deformity: DeformityType | null;
  deformitySeverity: FindingSeverity | null;
  deformityNote: string;
  lldDraft: LldDraft;
  surgicalDraft: SurgicalDraft;
  validationError: string | null;
  language: Language;
  onChangeDeformity: (next: DeformityType | null) => void;
  onChangeDeformitySeverity: (next: FindingSeverity | null) => void;
  onChangeDeformityNote: (next: string) => void;
  onChangeLld: (next: LldDraft) => void;
  onChangeSurgical: (next: SurgicalDraft) => void;
}

export function StructuralSurgicalSection({
  deformity,
  deformitySeverity,
  deformityNote,
  lldDraft,
  surgicalDraft,
  validationError,
  language,
  onChangeDeformity,
  onChangeDeformitySeverity,
  onChangeDeformityNote,
  onChangeLld,
  onChangeSurgical,
}: StructuralSurgicalSectionProps): React.ReactElement {
  const handleLimbMeasureChange = (
    side: "right_cm" | "left_cm",
    rawVal: string
  ): void => {
    const next: LldDraft = { ...lldDraft, [side]: rawVal };
    const r = Number(side === "right_cm" ? rawVal : next.right_cm);
    const l = Number(side === "left_cm" ? rawVal : next.left_cm);
    if (
      (side === "right_cm" ? rawVal.trim() : next.right_cm.trim()) !== "" &&
      (side === "left_cm" ? rawVal.trim() : next.left_cm.trim()) !== "" &&
      Number.isFinite(r) &&
      Number.isFinite(l)
    ) {
      const diff = Math.round(Math.abs(r - l) * 10) / 10;
      next.diff_cm = String(diff);
      if (diff === 0) {
        next.shorter_side = "none";
      } else {
        next.shorter_side = r < l ? "right" : "left";
      }
      if (!next.type && diff > 0) {
        next.type = "true_structural";
      } else if (!next.type && diff === 0) {
        next.type = "none";
      }
    }
    onChangeLld(next);
  };

  const diffValue = Number(lldDraft.diff_cm);
  const hasSignificantLld =
    lldDraft.diff_cm.trim() !== "" &&
    Number.isFinite(diffValue) &&
    diffValue >= 1.5;

  const hasActiveDeformity = deformity !== null && deformity !== "none";
  const hasActiveSurgery =
    surgicalDraft.procedure !== null && surgicalDraft.procedure !== "none";

  return (
    <section
      data-testid="structural-surgical-section"
      className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-5"
    >
      <div className="flex items-center gap-2">
        <Bone className="h-4.5 w-4.5 text-[#0F766E]" />
        <h2 className="text-base font-bold text-[#0F172A]">
          {t(language, "pt.structural.title")}
        </h2>
      </div>

      {/* 1. Deformity */}
      <div className="space-y-2.5 border-b border-slate-100 pb-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-[#334155]">
            {language === "th"
              ? "1. แนวโครงสร้างข้อเข่า (Knee Alignment / Deformity)"
              : "1. Knee Structural Alignment / Deformity"}
          </span>
          {deformity !== null && (
            <button
              type="button"
              id="btn-clear-deformity"
              onClick={() => {
                onChangeDeformity(null);
                onChangeDeformitySeverity(null);
                onChangeDeformityNote("");
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{language === "th" ? "ล้างค่า" : "Clear"}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DEFORMITY_TYPES.map((opt) => {
            const active = deformity === opt;
            return (
              <button
                key={opt}
                type="button"
                id={`deformity-${opt}`}
                onClick={() => {
                  onChangeDeformity(opt);
                  if (opt === "none") {
                    onChangeDeformitySeverity(null);
                  }
                }}
                className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {t(language, `pt.structural.deformity.${opt}`)}
              </button>
            );
          })}
        </div>

        {hasActiveDeformity && (
          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155]">
                {language === "th" ? "ระดับความชัดเจน" : "Severity"}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(["mild", "moderate", "severe"] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    id={`deformity-severity-${sev}`}
                    onClick={() => onChangeDeformitySeverity(sev)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      deformitySeverity === sev
                        ? "border-[#0F172A] bg-[#0F172A] text-white"
                        : "border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    {sev === "mild"
                      ? language === "th"
                        ? "น้อย"
                        : "Mild"
                      : sev === "moderate"
                        ? language === "th"
                          ? "ปานกลาง"
                          : "Moderate"
                        : language === "th"
                          ? "มาก"
                          : "Severe"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="input-deformity-note"
                className="mb-1 block text-xs font-semibold text-[#334155]"
              >
                {deformity === "other"
                  ? t(language, "pt.structural.deformity.noteLabel")
                  : language === "th"
                    ? "บันทึกแนวเข่าเพิ่มเติม"
                    : "Alignment Note"}
              </label>
              <input
                id="input-deformity-note"
                type="text"
                value={deformityNote}
                onChange={(e) => onChangeDeformityNote(e.target.value)}
                placeholder={
                  deformity === "other"
                    ? language === "th"
                      ? "ระบุลักษณะความผิดรูป/แนวข้อเข่าเพิ่มเติม..."
                      : "Specify alignment or deformity finding..."
                    : language === "th"
                      ? "เช่น มุมเข่าโก่งหรือข้อจำกัดการเหยียด"
                      : "Optional clinical observation"
                }
                className={`w-full rounded-lg border px-3 py-1.5 text-xs text-[#0F172A] ${
                  deformity === "other"
                    ? "border-amber-400 bg-amber-50/40 focus:border-[#0D9488] focus:ring-2 focus:ring-teal-500/20"
                    : "border-slate-300"
                }`}
              />
              {deformity === "other" && deformityNote.trim() === "" && (
                <p className="mt-1 text-[11px] font-medium text-amber-700">
                  {language === "th"
                    ? "โปรดระบุรายละเอียดเพิ่มเติมสำหรับตัวเลือกอื่นๆ เพื่อใช้เป็นข้อมูลอ้างอิงในการดูแล"
                    : "Please describe the alignment finding for the care team."}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Leg Length Discrepancy (LLD) */}
      <div className="space-y-3 border-b border-slate-100 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Ruler className="h-4 w-4 text-[#0F766E]" />
            <span className="text-xs font-bold uppercase tracking-wide text-[#334155]">
              {language === "th"
                ? "2. ความยาวขาไม่เท่ากัน (Leg Length Discrepancy)"
                : "2. Leg Length Discrepancy (LLD)"}
            </span>
            {(lldDraft.type !== null || lldDraft.diff_cm.trim() !== "") && (
              <span
                data-testid="lld-recorded-badge"
                className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800"
              >
                {lldDraft.diff_cm.trim() !== ""
                  ? language === "th"
                    ? `บันทึกแล้ว: ต่างกัน ${lldDraft.diff_cm} ซม.`
                    : `Recorded: ${lldDraft.diff_cm} cm diff`
                  : language === "th"
                    ? "บันทึกแล้ว"
                    : "Recorded"}
              </span>
            )}
          </div>
          {(lldDraft.type !== null || lldDraft.diff_cm !== "") && (
            <button
              type="button"
              id="btn-clear-lld"
              onClick={() => onChangeLld({ ...EMPTY_LLD_DRAFT })}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{language === "th" ? "ล้างค่า" : "Clear"}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {LLD_TYPES.map((lt) => (
            <button
              key={lt}
              type="button"
              id={`lld-type-${lt}`}
              onClick={() => onChangeLld({ ...lldDraft, type: lt })}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                lldDraft.type === lt
                  ? "border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t(language, `pt.structural.lld.${lt}`)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="input-lld-right-cm"
              className="mb-1 block text-xs font-semibold text-[#334155]"
            >
              {t(language, "pt.structural.lld.rightCm")}
            </label>
            <input
              id="input-lld-right-cm"
              type="number"
              step="0.1"
              value={lldDraft.right_cm}
              onChange={(e) =>
                handleLimbMeasureChange("right_cm", e.target.value)
              }
              placeholder="—"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-[#0F172A]"
            />
          </div>
          <div>
            <label
              htmlFor="input-lld-left-cm"
              className="mb-1 block text-xs font-semibold text-[#334155]"
            >
              {t(language, "pt.structural.lld.leftCm")}
            </label>
            <input
              id="input-lld-left-cm"
              type="number"
              step="0.1"
              value={lldDraft.left_cm}
              onChange={(e) =>
                handleLimbMeasureChange("left_cm", e.target.value)
              }
              placeholder="—"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-[#0F172A]"
            />
          </div>
          <div>
            <label
              htmlFor="input-lld-diff-cm"
              className="mb-1 block text-xs font-semibold text-[#334155]"
            >
              {t(language, "pt.structural.lld.diffCm")}
            </label>
            <input
              id="input-lld-diff-cm"
              type="number"
              step="0.1"
              value={lldDraft.diff_cm}
              onChange={(e) =>
                onChangeLld({ ...lldDraft, diff_cm: e.target.value })
              }
              placeholder="0.0"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-[#0F172A]"
            />
          </div>
          <div>
            <label
              htmlFor="select-lld-shorter-side"
              className="mb-1 block text-xs font-semibold text-[#334155]"
            >
              {t(language, "pt.structural.lld.shorterSide")}
            </label>
            <select
              id="select-lld-shorter-side"
              value={lldDraft.shorter_side ?? ""}
              onChange={(e) =>
                onChangeLld({
                  ...lldDraft,
                  shorter_side: (e.target.value || null) as LldDraft["shorter_side"],
                })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
            >
              <option value="">
                {t(language, "pt.common.notRecorded")}
              </option>
              <option value="none">
                {language === "th" ? "เท่ากัน" : "Equal"}
              </option>
              <option value="left">
                {language === "th" ? "ข้างซ้ายสั้นกว่า" : "Left shorter"}
              </option>
              <option value="right">
                {language === "th" ? "ข้างขวาสั้นกว่า" : "Right shorter"}
              </option>
            </select>
          </div>
        </div>

        {hasSignificantLld && (
          <div
            data-testid="lld-precaution-alert"
            className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
            <span>
              {language === "th"
                ? `ความยาวขาต่างกัน ${diffValue} ซม. (ตั้งแต่ 1.5 ซม. ขึ้นไป): แนะนำท่าฝึกสมมาตรสองข้างและเลี่ยงการก้าวขึ้นแท่นสูงข้างเดียว`
                : `Leg length discrepancy of ${diffValue} cm (at least 1.5 cm): symmetrical bilateral loading recommended; avoid unilateral high step-ups.`}
            </span>
          </div>
        )}
      </div>

      {/* 3. Surgical History */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Scissors className="h-4 w-4 text-[#0F766E]" />
            <span className="text-xs font-bold uppercase tracking-wide text-[#334155]">
              {language === "th"
                ? "3. ประวัติการผ่าตัดข้อเข่าและอาการเตือนแผลผ่าตัด"
                : "3. Knee Surgical History & Post-Op Screening"}
            </span>
          </div>
          {surgicalDraft.procedure !== null && (
            <button
              type="button"
              id="btn-clear-surgical"
              onClick={() => onChangeSurgical({ ...EMPTY_SURGICAL_DRAFT })}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{language === "th" ? "ล้างค่า" : "Clear"}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {SURGICAL_PROCEDURES.map((proc) => (
            <button
              key={proc}
              type="button"
              id={`surgical-proc-${proc}`}
              onClick={() =>
                onChangeSurgical({
                  ...surgicalDraft,
                  procedure: proc,
                  post_op_phase:
                    proc === "none" ? null : surgicalDraft.post_op_phase,
                  wound_or_dvt_flag:
                    proc === "none" ? false : surgicalDraft.wound_or_dvt_flag,
                })
              }
              className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold cursor-pointer ${
                surgicalDraft.procedure === proc
                  ? "border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t(language, `pt.structural.surgical.${proc}`)}
            </button>
          ))}
        </div>

        {hasActiveSurgery && (
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#334155]">
                  {language === "th"
                    ? "ระยะเวลาการฟื้นฟูหลังผ่าตัด"
                    : "Post-Op Phase"}
                </label>
                <select
                  id="select-post-op-phase"
                  value={surgicalDraft.post_op_phase ?? ""}
                  onChange={(e) =>
                    onChangeSurgical({
                      ...surgicalDraft,
                      post_op_phase: (e.target.value || null) as PostOpPhase | null,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#0F172A]"
                >
                  <option value="">
                    {language === "th" ? "ไม่ระบุระยะ" : "Select phase..."}
                  </option>
                  {POST_OP_PHASES.map((ph) => (
                    <option key={ph} value={ph}>
                      {t(language, `pt.structural.phase.${ph}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="input-months-post-op"
                  className="mb-1 block text-xs font-semibold text-[#334155]"
                >
                  {language === "th"
                    ? "จำนวนเดือนหลังผ่าตัด"
                    : "Months Post-Op"}
                </label>
                <input
                  id="input-months-post-op"
                  type="number"
                  step="0.5"
                  min={0}
                  value={surgicalDraft.months_post_op}
                  onChange={(e) =>
                    onChangeSurgical({
                      ...surgicalDraft,
                      months_post_op: e.target.value,
                    })
                  }
                  placeholder={language === "th" ? "เช่น 2" : "e.g. 2"}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-[#0F172A]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="input-surgical-note"
                className="mb-1 block text-xs font-semibold text-[#334155]"
              >
                {language === "th"
                  ? "ข้อควรระวังจากศัลยแพทย์ / บันทึกผ่าตัด"
                  : "Surgical Precautions / Note"}
              </label>
              <input
                id="input-surgical-note"
                type="text"
                value={surgicalDraft.note}
                onChange={(e) =>
                  onChangeSurgical({ ...surgicalDraft, note: e.target.value })
                }
                placeholder={
                  language === "th"
                    ? "เช่น จำกัดมุมงอหรือข้อห้ามลงน้ำหนัก"
                    : "Weight-bearing or ROM restrictions"
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-[#0F172A]"
              />
            </div>

            <label
              htmlFor="checkbox-wound-dvt-flag"
              className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs cursor-pointer ${
                surgicalDraft.wound_or_dvt_flag
                  ? "border-rose-400 bg-rose-50 text-rose-900"
                  : "border-rose-200 bg-white text-slate-800"
              }`}
            >
              <input
                id="checkbox-wound-dvt-flag"
                type="checkbox"
                checked={surgicalDraft.wound_or_dvt_flag}
                onChange={(e) =>
                  onChangeSurgical({
                    ...surgicalDraft,
                    wound_or_dvt_flag: e.target.checked,
                  })
                }
                className="mt-0.5 h-4 w-4 rounded border-rose-400 text-rose-600"
              />
              <span className="font-semibold flex-1">
                <ShieldAlert className="inline h-3.5 w-3.5 text-rose-600 mr-1" />
                {t(language, "pt.structural.woundDvtFlag")}
              </span>
            </label>
          </div>
        )}
      </div>

      {validationError && (
        <p className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
          {validationError}
        </p>
      )}
    </section>
  );
}
