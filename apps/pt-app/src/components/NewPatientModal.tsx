import * as React from "react";
import { ShieldCheck, UserPlus, X } from "lucide-react";
import { listRegisteredConditions } from "@knee-oa/body-chart";
import type { AffectedSide, ExerciseTier } from "@knee-oa/core-engine";
import { useDataRepository } from "@knee-oa/shared-storage";
import { TIER_DESCRIPTIONS, t, type Language } from "@knee-oa/ui-tokens";

export interface NewPatientModalProps {
  open: boolean;
  language: Language;
  onClose: () => void;
  onCreated: (patientId: string) => void;
}

export function NewPatientModal({
  open,
  language,
  onClose,
  onCreated,
}: NewPatientModalProps): React.ReactElement | null {
  const { createPatient, savePTBaseline } = useDataRepository();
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

  React.useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const resetForm = (): void => {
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
  };

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedTh = fullNameTh.trim();
    const trimmedEn = fullNameEn.trim();
    const parsedAge = Number(age);

    if (!trimmedTh && !trimmedEn) {
      setErrorMsg(
        language === "th"
          ? "กรุณากรอกชื่อผู้ป่วยอย่างน้อย 1 ช่อง"
          : "Please enter the patient's name."
      );
      return;
    }

    if (!Number.isFinite(parsedAge) || parsedAge < 1 || parsedAge > 120) {
      setErrorMsg(
        language === "th"
          ? "กรุณาระบุอายุระหว่าง 1 ถึง 120 ปี"
          : "Please enter a valid age between 1 and 120."
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await createPatient({
        full_name_th: trimmedTh || trimmedEn,
        full_name_en: trimmedEn || trimmedTh,
        age: Math.round(parsedAge),
        sex,
        phone: phone.trim() || undefined,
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
            ? "ไม่สามารถสร้างแฟ้มผู้ป่วยได้"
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
        onClick={() => {
          if (!submitting) onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg rounded-xl border border-[#E2E8F0] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D9488]/10 text-[#0D9488]">
              <UserPlus className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="pt-new-patient-modal-title"
                className="text-[15px] font-semibold text-[#0F172A]"
              >
                {t(language, "pt.dashboard.modal.newTitle")}
              </h2>
              <p className="text-xs text-[#475569]">
                {language === "th"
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

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          {errorMsg && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
              {errorMsg}
            </div>
          )}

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
                value={fullNameTh}
                onChange={(e) => setFullNameTh(e.target.value)}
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
                onChange={(e) => setFullNameEn(e.target.value)}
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
                min={1}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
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
                onChange={(e) => setSex(e.target.value as "F" | "M" | "O")}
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
                onChange={(e) => setPhone(e.target.value)}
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
                onChange={(e) => setConditionId(e.target.value)}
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

          {/* Optional Initial Conservative Baseline */}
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
                      setMaxAllowedTier(Number(e.target.value) as ExerciseTier)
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
              <UserPlus className="h-4 w-4" />
              <span>
                {submitting
                  ? t(language, "common.loading")
                  : t(language, "pt.dashboard.modal.create")}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
