import * as React from "react";
import { ChevronDown, ChevronUp, History } from "lucide-react";
import type { AssessmentHistoryEntry } from "@knee-oa/core-engine";
import { formatDisplayDate, type Language } from "@knee-oa/ui-tokens";
import {
  formatDeformity,
  formatNullableMmtGrade,
} from "../../utils/clinicalFormatters";

export interface AssessmentHistoryPanelProps {
  history?: AssessmentHistoryEntry[];
  language: Language;
  currentAssessedAt?: string;
}

function formatMmtCell(
  val: number | null | undefined,
  language: Language
): string {
  if (val === null || val === undefined) return "—";
  return formatNullableMmtGrade(val, language);
}

function formatStairsCell(val: number | boolean | null | undefined): string {
  if (val === null || val === undefined) return "—";
  if (typeof val === "boolean") return val ? "5/10" : "0/10";
  return `${val}/10`;
}

export function AssessmentHistoryPanel({
  history,
  language,
  currentAssessedAt,
}: AssessmentHistoryPanelProps): React.ReactElement | null {
  const [open, setOpen] = React.useState<boolean>(false);

  if (!history || history.length === 0) {
    return null;
  }

  const rows = [...history]
    .sort((a, b) => b.assessed_at.localeCompare(a.assessed_at))
    .slice(0, 10);

  return (
    <section
      data-testid="assessment-history-panel"
      className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-xs space-y-3"
    >
      <button
        type="button"
        id="btn-toggle-assessment-history"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <History className="h-4.5 w-4.5 shrink-0 text-[#0F766E]" />
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#0F172A]">
              {language === "th"
                ? `ประวัติการตรวจประเมินย้อนหลัง (${rows.length} ครั้ง)`
                : `Assessment History Comparison (${rows.length})`}
            </h2>
            <p className="text-xs text-[#475569]">
              {language === "th"
                ? "เปรียบเทียบกำลังกล้ามเนื้อ มุมข้อเข่า และเพดานการฝึกจากการตรวจแต่ละครั้ง"
                : "Compare MMT strength, knee ROM, deformity, and ceiling progression across exams"}
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
          {open ? (
            <>
              <span>{language === "th" ? "ซ่อนตาราง" : "Collapse"}</span>
              <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              <span>{language === "th" ? "เทียบผลย้อนหลัง" : "Compare"}</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </span>
      </button>

      {open && (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50 text-left text-[11px] font-bold text-[#334155]">
              <tr>
                <th className="whitespace-nowrap px-3 py-2">
                  {language === "th" ? "วันที่ตรวจ" : "Exam Date"}
                </th>
                <th className="whitespace-nowrap px-3 py-2">
                  {language === "th" ? "ต้นขาหน้า" : "Quad MMT"}
                </th>
                <th className="whitespace-nowrap px-3 py-2">
                  {language === "th" ? "แฮมสตริง" : "Hamstring"}
                </th>
                <th className="whitespace-nowrap px-3 py-2">
                  {language === "th" ? "กางสะโพก" : "Hip Abd"}
                </th>
                <th className="whitespace-nowrap px-3 py-2">
                  {language === "th" ? "เหยียดสะโพก" : "Hip Ext"}
                </th>
                <th className="whitespace-nowrap px-3 py-2">
                  {language === "th" ? "น่อง" : "Calf"}
                </th>
                <th className="whitespace-nowrap px-3 py-2">
                  {language === "th" ? "งอเข่าทำเอง" : "AROM"}
                </th>
                <th className="whitespace-nowrap px-3 py-2">
                  {language === "th" ? "งอเข่าช่วยทำ" : "PROM"}
                </th>
                <th className="whitespace-nowrap px-3 py-2">
                  {language === "th" ? "ปวดบันได" : "Stairs Pain"}
                </th>
                <th className="whitespace-nowrap px-3 py-2">
                  {language === "th" ? "เพดาน" : "Ceiling"}
                </th>
                <th className="whitespace-nowrap px-3 py-2">
                  {language === "th" ? "แนวข้อเข่า" : "Deformity"}
                </th>
                <th className="whitespace-nowrap px-3 py-2">
                  {language === "th" ? "ความยาวขา" : "LLD"}
                </th>
                <th className="min-w-[160px] px-3 py-2">
                  {language === "th" ? "บันทึกทางคลินิก" : "Clinical Notes"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white text-[#0F172A]">
              {rows.map((entry, idx) => {
                const isLatest =
                  (currentAssessedAt &&
                    entry.assessed_at === currentAssessedAt) ||
                  idx === 0;
                return (
                  <tr
                    key={`${entry.assessed_at}_${idx}`}
                    data-testid={`history-row-${idx}`}
                    className={isLatest ? "bg-teal-50/40" : undefined}
                  >
                    <td className="whitespace-nowrap px-3 py-2 font-semibold">
                      <div className="flex items-center gap-1.5">
                        <span>
                          {formatDisplayDate(entry.assessed_at, language)}
                        </span>
                        {isLatest && (
                          <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold text-teal-800">
                            {language === "th" ? "ล่าสุด" : "Latest"}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {formatMmtCell(entry.pt_mmt_quad, language)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {formatMmtCell(entry.pt_mmt_hamstring, language)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {formatMmtCell(entry.pt_mmt_hip_abd, language)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {formatMmtCell(entry.pt_mmt_hip_ext, language)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {formatMmtCell(entry.pt_mmt_calf, language)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {entry.pt_arom_flex != null ? `${entry.pt_arom_flex}°` : "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {entry.pt_prom_flex != null ? `${entry.pt_prom_flex}°` : "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {formatStairsCell(entry.pt_func_pain_stairs)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {entry.max_allowed_tier != null
                        ? language === "th"
                          ? `ระดับ ${entry.max_allowed_tier}`
                          : `Tier ${entry.max_allowed_tier}`
                        : "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      {entry.pt_deformity
                        ? formatDeformity(entry.pt_deformity, language)
                        : "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {entry.pt_lld_diff_cm != null
                        ? language === "th"
                          ? `${entry.pt_lld_diff_cm} ซม.`
                          : `${entry.pt_lld_diff_cm} cm`
                        : "—"}
                    </td>
                    <td className="px-3 py-2 text-[#475569]">
                      {entry.clinical_notes?.trim() ? entry.clinical_notes.trim() : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
