import * as React from "react";
import { Pencil, ShieldCheck, UserPlus, X } from "lucide-react";
import { listRegisteredConditions } from "@knee-oa/body-chart";
import type { AffectedSide, ExerciseTier } from "@knee-oa/core-engine";
import { useDataRepository, type PatientProfile } from "@knee-oa/shared-storage";
import { TIER_DESCRIPTIONS, t, type Language } from "@knee-oa/ui-tokens";

export interface NewPatientModalProps {
  open: boolean;
  mode?: "create" | "edit";
  initialPatient?: PatientProfile | null;
  language: Language;
  onClose: () => void;
  onCreated: (patientId: string) => void;
  onUpdated?: (patientId: string) => void;
}

export function hasMalformedThaiCombiningMarks(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  // Leading combining mark at start of string or word
  if (/(?:^|\s)[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(trimmed)) {
    return true;
  }
  // Consecutive vowel marks (e.g. double phinthu ฺฺ) or stacked tone/diacritic marks
  if (/[\u0E31\u0E34-\u0E3A]{2,}/.test(trimmed) || /[\u0E47-\u0E4E]{2,}/.test(trimmed)) {
    return true;
  }
  // Thai combining mark attached directly after non-Thai ASCII/number
  if (/[A-Za-z0-9][\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(trimmed)) {
    return true;
  }
  return false;
}

export function NewPatientModal({
  open,
  mode = "create",
  initialPatient = null,
  language,
  onClose,
  onCreated,
  onUpdated,
}: NewPatientModalProps): React.ReactElement | null {
  const { createPatient, updatePatient, savePTBaseline } = useDataRepository();
  const isEdit = mode === "edit" && Boolean(initialPatient);

  const registeredConditions = React.useMemo(() => {
    const list = listRegisteredConditions();
    return list.length > 0
      ? list
      : [
          {
            conditionId: "knee_oa",
            name_en: "Knee Osteoarthritis (Knee OA)",
            name_th: "ข้อเข่าเสื่อม (Knee OA)",
          },
        ];
  }, []);

  const [customHn, setCustomHn] = React.useState("");
  const [fullNameTh, setFullNameTh] = React.useState("");
  const [fullNameEn, setFullNameEn] = React.useState("");
  const [age, setAge] = React.useState("65");
  const [sex, setSex] = React.useState<"F" | "M" | "O">("F");
  const [phone, setPhone] = React.useState("");
  const [conditionId, setConditionId] = React.useState("knee_oa");
  const [initBaseline, setInitBaseline] = React.useState(true);
  const [affectedSide, setAffectedSide] = React.useState<AffectedSide>("right");
  const [maxAllowedTier, setMaxAllowedTier] = React.useState<ExerciseTier>(1);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const resetForm = React.useCallback((): void => {
    setCustomHn("");
    setFullNameTh("");
    setFullNameEn("");
    setAge("65");
    setSex("F");
    setPhone("");
    setConditionId("knee_oa");
    setInitBaseline(true);
    setAffectedSide("right");
    setMaxAllowedTier(1);
    setErrorMsg(null);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    if (mode === "edit" && initialPatient) {
      setCustomHn(initialPatient.patient_id);
      setFullNameTh(initialPatient.full_name_th ?? "");
      setFullNameEn(initialPatient.full_name_en ?? "");
      setAge(String(initialPatient.age ?? 65));
      setSex((initialPatient.sex as "F" | "M" | "O") ?? "F");
      setPhone(initialPatient.phone ?? "");
      setConditionId(initialPatient.condition_id || "knee_oa");
      setInitBaseline(false);
    } else {
      resetForm();
    }
  }, [open, mode, initialPatient, resetForm]);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const clearErrorAndSet = <T,>(setter: React.Dispatch<React.SetStateAction<T>>) => {
    return (value: T) => {
      setErrorMsg(null);
      setter(value);
    };
  };

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedHn = customHn.trim();
    const trimmedTh = fullNameTh.trim();
    const trimmedEn = fullNameEn.trim();
    const trimmedAge = age.trim();
    const parsedAge = Number(trimmedAge);
    const trimmedPhone = phone.trim();

    if (!isEdit && trimmedHn && !/^[A-Za-z0-9_-]{3,40}$/.test(trimmedHn)) {
      setErrorMsg(
        language === "th"
          ? "รหัส HN ต้องใช้ตัวอักษรอังกฤษ ตัวเลข - หรือ _ ความยาว 3–40 ตัวอักษร"
          : "Custom HN must be 3–40 letters, digits, hyphens, or underscores."
      );
      return;
    }

    if (!trimmedTh && !trimmedEn) {
      setErrorMsg(
        language === "th"
          ? "กรุณากรอกชื่อผู้ป่วยอย่างน้อย 1 ช่อง"
          : "Please enter the patient's name."
      );
      return;
    }

    if (
      hasMalformedThaiCombiningMarks(trimmedTh) ||
      hasMalformedThaiCombiningMarks(trimmedEn)
    ) {
      setErrorMsg(
        language === "th"
          ? "ชื่อผู้ป่วยมีสระหรือวรรณยุกต์ซ้อนผิดรูป กรุณาตรวจสอบตัวสะกดอีกครั้ง"
          : "Patient name contains misplaced or stacked Thai combining marks."
      );
      return;
    }

    if (
      !trimmedAge ||
      !/^\d+$/.test(trimmedAge) ||
      !Number.isFinite(parsedAge) ||
      parsedAge < 1 ||
      parsedAge > 120
    ) {
      setErrorMsg(
        language === "th"
          ? "กรุณาระบุอายุเป็นจำนวนเต็มระหว่าง 1 ถึง 120 ปี"
          : "Please enter a valid whole-number age between 1 and 120."
      );
      return;
    }

    if (trimmedPhone) {
      const normalizedDigits = trimmedPhone.replace(/[\s()-]/g, "");
      if (!/^\+?\d{9,15}$/.test(normalizedDigits)) {
        setErrorMsg(
          language === "th"
            ? "รูปแบบเบอร์โทรศัพท์ไม่ถูกต้อง กรุณากรอกตัวเลข 9–15 หลัก (เช่น 081-234-5678)"
            : "Invalid phone number format (enter 9–15 digits, e.g. 081-234-5678)."
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isEdit && initialPatient) {
        const updated = await updatePatient(initialPatient.patient_id, {
          full_name_th: trimmedTh || trimmedEn,
          full_name_en: trimmedEn || trimmedTh,
          age: Math.round(parsedAge),
          sex,
          phone: trimmedPhone,
          condition_id: conditionId || "knee_oa",
        });
        onUpdated?.(updated.patient_id);
        onClose();
        return;
      }

      const created = await createPatient({
        ...(trimmedHn ? { patient_id: trimmedHn } : {}),
        full_name_th: trimmedTh || trimmedEn,
        full_name_en: trimmedEn || trimmedTh,
        age: Math.round(parsedAge),
        sex,
        phone: trimmedPhone || undefined,
        condition_id: conditionId || "knee_oa",
      });

      if (initBaseline) {
        await savePTBaseline({
          patient_id: created.patient_id,
          condition_id: created.condition_id,
          affected_side: affectedSide,
          max_allowed_tier: maxAllowedTier,
          pt_body_chart_findings: [],
          pt_symptom_summary: "",
          clinical_notes:
            language === "th"
              ? "สร้างค่าเริ่มต้นแบบอนุรักษ์นิยม รอการตรวจร่างกายเพิ่มเติม"
              : "Initial conservative baseline created; awaiting full PT exam.",
        });
      }

      resetForm();
      onCreated(created.patient_id);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : language === "th"
            ? isEdit
              ? "ไม่สามารถอัปเดตข้อมูลผู้ป่วยได้"
              : "ไม่สามารถสร้างแฟ้มผู้ป่วยได้"
            : isEdit
              ? "Failed to update patient profile."
              : "Failed to create patient."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pt-new-patient-modal-title"
      data-testid="pt-patient-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
        onClick={() => {
          if (!submitting) onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D9488]/10 text-[#0D9488]">
              {isEdit ? (
                <Pencil className="h-4 w-4" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
            </div>
            <div>
              <h2
                id="pt-new-patient-modal-title"
                className="text-[15px] font-semibold text-[#0F172A]"
              >
                {isEdit
                  ? language === "th"
                    ? "แก้ไขข้อมูลผู้ป่วย"
                    : "Edit Patient Profile"
                  : t(language, "pt.dashboard.modal.newTitle")}
              </h2>
              <p className="text-xs text-[#475569]">
                {isEdit
                  ? language === "th"
                    ? "ปรับปรุงข้อมูลส่วนตัว ชื่อ อายุ หรือเบอร์ติดต่อของผู้ป่วย"
                    : "Update patient demographics, name, age, or phone number"
                  : language === "th"
                    ? "สร้างแฟ้มผู้ป่วยแล้วเปิดหน้าประเมิน PT ทันที"
                    : "Register patient record and proceed directly to PT Assessment"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label={t(language, "common.close")}
            className="rounded-lg p-1.5 text-[#475569] hover:bg-slate-100 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 px-5 py-4">
          {errorMsg && (
            <div
              role="alert"
              data-testid="pt-modal-error-alert"
              className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="new-patient-hn"
              className="mb-1 block text-xs font-semibold text-[#0F172A]"
            >
              {language === "th"
                ? "รหัสประจำตัวผู้ป่วย / HN (ไม่บังคับ)"
                : "Hospital Number / Custom HN (Optional)"}
            </label>
            <input
              id="new-patient-hn"
              type="text"
              value={customHn}
              disabled={isEdit}
              onChange={(e) => clearErrorAndSet(setCustomHn)(e.target.value)}
              placeholder={
                language === "th"
                  ? "เว้นว่างเพื่อให้ระบบสร้างอัตโนมัติ หรือระบุ เช่น HN-2569-01"
                  : "Leave blank for auto ID, or enter e.g. HN-2026-01"
              }
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[13.5px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D9488] disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="new-patient-name-th"
                className="mb-1 block text-xs font-semibold text-[#0F172A]"
              >
                {t(language, "pt.dashboard.modal.nameTh")} *
              </label>
              <input
                id="new-patient-name-th"
                type="text"
                required
                aria-required="true"
                value={fullNameTh}
                onChange={(e) => clearErrorAndSet(setFullNameTh)(e.target.value)}
                placeholder="เช่น คุณสมศรี สุขใจ"
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[13.5px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label
                htmlFor="new-patient-name-en"
                className="mb-1 block text-xs font-semibold text-[#0F172A]"
              >
                {t(language, "pt.dashboard.modal.nameEn")}
              </label>
              <input
                id="new-patient-name-en"
                type="text"
                value={fullNameEn}
                onChange={(e) => clearErrorAndSet(setFullNameEn)(e.target.value)}
                placeholder="e.g. Somsri Sukjai"
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[13.5px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label
                htmlFor="new-patient-age"
                className="mb-1 block text-xs font-semibold text-[#0F172A]"
              >
                {t(language, "pt.dashboard.modal.age")} *
              </label>
              <input
                id="new-patient-age"
                type="number"
                required
                aria-required="true"
                min={1}
                max={120}
                value={age}
                onChange={(e) => clearErrorAndSet(setAge)(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[13.5px] text-[#0F172A] focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label
                htmlFor="new-patient-sex"
                className="mb-1 block text-xs font-semibold text-[#0F172A]"
              >
                {t(language, "pt.dashboard.modal.sex")}
              </label>
              <select
                id="new-patient-sex"
                value={sex}
                onChange={(e) =>
                  clearErrorAndSet(setSex)(e.target.value as "F" | "M" | "O")
                }
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[13.5px] text-[#0F172A] focus:border-[#0D9488]"
              >
                <option value="F">
                  {language === "th" ? "หญิง (F)" : "Female (F)"}
                </option>
                <option value="M">
                  {language === "th" ? "ชาย (M)" : "Male (M)"}
                </option>
                <option value="O">
                  {language === "th" ? "อื่น ๆ (O)" : "Other (O)"}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="new-patient-phone"
                className="mb-1 block text-xs font-semibold text-[#0F172A]"
              >
                {t(language, "pt.dashboard.modal.phone")}
              </label>
              <input
                id="new-patient-phone"
                type="tel"
                value={phone}
                onChange={(e) => clearErrorAndSet(setPhone)(e.target.value)}
                placeholder="08X-XXX-XXXX"
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[13.5px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D9488]"
              />
            </div>

            <div>
              <label
                htmlFor="new-patient-condition"
                className="mb-1 block text-xs font-semibold text-[#0F172A]"
              >
                {t(language, "pt.header.condition")}
              </label>
              <select
                id="new-patient-condition"
                value={conditionId}
                onChange={(e) =>
                  clearErrorAndSet(setConditionId)(e.target.value)
                }
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[13.5px] text-[#0F172A] focus:border-[#0D9488]"
              >
                {registeredConditions.map((cond) => (
                  <option key={cond.conditionId} value={cond.conditionId}>
                    {language === "th" ? cond.name_th : cond.name_en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!isEdit && (
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-3">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={initBaseline}
                  onChange={(e) => setInitBaseline(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
                />
                <div className="text-xs">
                  <div className="font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
                    <span>
                      {language === "th"
                        ? "สร้างค่าเริ่มต้นแบบอนุรักษ์นิยม (Conservative Baseline)"
                        : "Initialize Conservative Baseline"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[#475569]">
                    {language === "th"
                      ? "ตั้งค่าข้างที่มีอาการและเพดานเริ่มต้น (ค่าตรวจอื่นจะใช้ค่าปลอดภัยตั้งต้นจนกว่าจะบันทึกเพิ่ม)"
                      : "Sets affected side and initial Tier ceiling; unentered exam fields fall back to conservative defaults."}
                  </p>
                </div>
              </label>

              {initBaseline && (
                <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="new-patient-side"
                      className="mb-1 block text-[11px] font-semibold text-[#475569]"
                    >
                      {t(language, "pt.assess.affectedSide")}
                    </label>
                    <select
                      id="new-patient-side"
                      value={affectedSide}
                      onChange={(e) =>
                        setAffectedSide(e.target.value as AffectedSide)
                      }
                      className="w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
                    >
                      <option value="right">
                        {t(language, "pt.assess.side.right")}
                      </option>
                      <option value="left">
                        {t(language, "pt.assess.side.left")}
                      </option>
                      <option value="bilateral">
                        {t(language, "pt.assess.side.bilateral")}
                      </option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="new-patient-tier"
                      className="mb-1 block text-[11px] font-semibold text-[#475569]"
                    >
                      {t(language, "pt.assess.safetyCeilingTitle")}
                    </label>
                    <select
                      id="new-patient-tier"
                      value={maxAllowedTier}
                      onChange={(e) =>
                        setMaxAllowedTier(
                          Number(e.target.value) as ExerciseTier
                        )
                      }
                      className="w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
                    >
                      {([1, 2, 3, 4] as ExerciseTier[]).map((tier) => (
                        <option key={tier} value={tier}>
                          {language === "th"
                            ? TIER_DESCRIPTIONS[tier].short_th
                            : TIER_DESCRIPTIONS[tier].short_en}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-[13px] font-medium text-[#475569] hover:bg-slate-50 disabled:opacity-50"
            >
              {t(language, "common.cancel")}
            </button>
            <button
              type="submit"
              data-testid="pt-modal-create-submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-2 text-[13px] font-semibold text-white shadow-xs hover:bg-[#0F766E] disabled:opacity-60"
            >
              {isEdit ? (
                <Pencil className="h-4 w-4" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              <span>
                {submitting
                  ? t(language, "common.loading")
                  : isEdit
                    ? language === "th"
                      ? "บันทึกการแก้ไข"
                      : "Save Changes"
                    : t(language, "pt.dashboard.modal.create")}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
