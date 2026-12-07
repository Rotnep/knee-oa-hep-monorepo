import * as React from "react";
import { Trash2, FileText } from "lucide-react";
import type {
  AffectedSide,
  ClinicalZoneFinding,
  FindingSeverity,
} from "@knee-oa/core-engine";
import type { BodyZoneDefinition } from "@knee-oa/body-chart";
import {
  FINDING_TYPE_LABELS,
  t,
  type Language,
} from "@knee-oa/ui-tokens";

export interface FindingsSummaryListProps {
  findings: ClinicalZoneFinding[];
  affectedSide: AffectedSide;
  zones: BodyZoneDefinition[];
  onChange: (nextFindings: ClinicalZoneFinding[]) => void;
  language: Language;
}

const SEVERITIES: readonly FindingSeverity[] = ["mild", "moderate", "severe"];

const SEVERITY_META: Record<
  FindingSeverity,
  {
    label_en: string;
    label_th: string;
    activeBg: string;
    activeText: string;
    activeBorder: string;
  }
> = {
  mild: {
    label_en: "Mild",
    label_th: "เล็กน้อย",
    activeBg: "#ECFDF5",
    activeText: "#047857",
    activeBorder: "#6EE7B7",
  },
  moderate: {
    label_en: "Moderate",
    label_th: "ปานกลาง",
    activeBg: "#FEF3C7",
    activeText: "#B45309",
    activeBorder: "#FCD34D",
  },
  severe: {
    label_en: "Severe",
    label_th: "รุนแรง",
    activeBg: "#FEE2E2",
    activeText: "#B91C1C",
    activeBorder: "#FCA5A5",
  },
};

function formatSideTag(side: AffectedSide, language: Language): string {
  if (language === "th") {
    if (side === "left") return "ซ้าย";
    if (side === "right") return "ขวา";
    return "สองข้าง";
  }
  if (side === "left") return "Left";
  if (side === "right") return "Right";
  return "Bilateral";
}

export function FindingsSummaryList({
  findings,
  affectedSide,
  zones,
  onChange,
  language,
}: FindingsSummaryListProps): React.JSX.Element {
  const zoneMap = React.useMemo(
    () => new Map(zones.map((z) => [z.id, z])),
    [zones]
  );

  const handleSeverityUpdate = (index: number, severity: FindingSeverity) => {
    const next = findings.map((item, idx) =>
      idx === index ? { ...item, severity } : item
    );
    onChange(next);
  };

  const handleNoteUpdate = (index: number, noteText: string) => {
    const next = findings.map((item, idx) => {
      if (idx !== index) return item;
      if (noteText.trim() === "") {
        const { note: _removed, ...rest } = item;
        return rest;
      }
      return { ...item, note: noteText };
    });
    onChange(next);
  };

  const handleRemove = (index: number) => {
    onChange(findings.filter((_, idx) => idx !== index));
  };

  return (
    <div
      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
      data-testid="findings-summary-list"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
          {t(language, "pt.assess.findingsList", { count: findings.length })}
        </h3>
        {findings.length > 0 ? (
          <button
            type="button"
            id="btn-clear-all-findings"
            onClick={() => onChange([])}
            className="text-xs font-medium text-slate-500 underline-offset-2 hover:text-red-600 hover:underline"
          >
            {language === "th" ? "ล้างทั้งหมด" : "Clear all"}
          </button>
        ) : null}
      </div>

      {findings.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white px-3.5 py-4 text-center text-xs text-slate-500">
          {t(language, "pt.assess.noFindings")}
        </div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {findings.map((finding, idx) => {
            const zoneDef = zoneMap.get(finding.zone);
            const zoneLabel = zoneDef
              ? language === "th"
                ? zoneDef.label_th
                : zoneDef.label_en
              : finding.zone;
            const typeMeta = FINDING_TYPE_LABELS[finding.finding_type];
            const effectiveSide = finding.side ?? affectedSide;
            const currentSeverity: FindingSeverity =
              finding.severity ?? "moderate";

            return (
              <li
                key={`${finding.zone}-${effectiveSide}-${finding.finding_type}-${idx}`}
                data-testid={`finding-row-${idx}`}
                className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      style={{
                        backgroundColor: typeMeta.badgeBg,
                        color: typeMeta.badgeText,
                        border: `1px solid ${typeMeta.badgeBorder}`,
                      }}
                    >
                      <span
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: typeMeta.dotColor }}
                      />
                      {language === "th" ? typeMeta.label_th : typeMeta.label_en}
                    </span>

                    <span className="text-sm font-semibold text-slate-900">
                      {zoneLabel}
                    </span>

                    <span className="rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                      {formatSideTag(effectiveSide, language)}
                    </span>
                  </div>

                  <button
                    type="button"
                    data-testid={`btn-delete-finding-${idx}`}
                    aria-label={
                      language === "th"
                        ? `ลบ ${zoneLabel}`
                        : `Delete ${zoneLabel} ${typeMeta.label_en}`
                    }
                    onClick={() => handleRemove(idx)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={13} />
                    <span>{language === "th" ? "ลบ" : "Remove"}</span>
                  </button>
                </div>

                {/* Quick Severity Edit & Note Edit Row */}
                <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div
                    className="inline-flex shrink-0 items-center gap-1"
                    role="group"
                    aria-label={
                      language === "th" ? "ระดับความรุนแรง" : "Finding severity"
                    }
                  >
                    {SEVERITIES.map((sev) => {
                      const sevStyle = SEVERITY_META[sev];
                      const active = currentSeverity === sev;
                      return (
                        <button
                          key={sev}
                          type="button"
                          data-testid={`finding-sev-${idx}-${sev}`}
                          aria-pressed={active}
                          onClick={() => handleSeverityUpdate(idx, sev)}
                          className="rounded-md px-2 py-1 text-[11px] font-semibold transition-colors"
                          style={{
                            backgroundColor: active
                              ? sevStyle.activeBg
                              : "#F8FAFC",
                            color: active ? sevStyle.activeText : "#475569",
                            border: active
                              ? `1px solid ${sevStyle.activeBorder}`
                              : "1px solid #E2E8F0",
                          }}
                        >
                          {language === "th"
                            ? sevStyle.label_th
                            : sevStyle.label_en}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative flex-1">
                    <FileText
                      size={13}
                      className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      data-testid={`finding-note-${idx}`}
                      value={finding.note ?? ""}
                      onChange={(e) => handleNoteUpdate(idx, e.target.value)}
                      placeholder={
                        language === "th"
                          ? "หมายเหตุจุดตรวจนี้ (เช่น กดเจ็บขอบข้อ)..."
                          : "Add quick zone note..."
                      }
                      className="w-full rounded-md border border-slate-200 bg-slate-50 py-1 pl-7 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
