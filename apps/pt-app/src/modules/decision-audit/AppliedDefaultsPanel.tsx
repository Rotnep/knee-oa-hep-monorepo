import * as React from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Info, SlidersHorizontal } from "lucide-react";
import type { InferenceResult } from "@knee-oa/core-engine";
import { t, type Language } from "@knee-oa/ui-tokens";

export interface AppliedDefaultsPanelProps {
  result: InferenceResult;
  language: Language;
}

export function AppliedDefaultsPanel({
  result,
  language,
}: AppliedDefaultsPanelProps): React.ReactElement {
  const [showFeatureVector, setShowFeatureVector] = React.useState(false);
  const { applied_defaults: defaults, resolved_baseline: resolved, feature_vector } =
    result;

  const featureEntries = React.useMemo(
    () => Object.entries(feature_vector ?? {}),
    [feature_vector]
  );

  return (
    <section
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
      data-testid="applied-defaults-panel"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              defaults.length > 0
                ? "bg-amber-50 text-amber-700"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {defaults.length > 0 ? (
              <Info className="h-4 w-4" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {t(language, "pt.audit.defaultsUsed")}
            </h3>
            <p className="text-xs text-slate-500">
              {defaults.length > 0
                ? language === "th"
                  ? `พบข้อมูล PT Baseline ที่เว้นว่าง ${defaults.length} ช่อง — ระบบเติมค่าปลอดภัยตั้งต้นให้อัตโนมัติ`
                  : `${defaults.length} omitted baseline field(s) resolved with conservative clinical fallbacks`
                : language === "th"
                  ? "ข้อมูล PT Baseline ครบถ้วนทุกช่อง (ไม่ต้องใช้ค่าปลอดภัยตั้งต้น)"
                  : "All PT baseline parameters explicitly provided (0 conservative fallbacks used)"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowFeatureVector((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-teal-600" />
          <span>
            {language === "th"
              ? `Feature Vector (${featureEntries.length})`
              : `Feature Vector (${featureEntries.length})`}
          </span>
          {showFeatureVector ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Applied Conservative Defaults Badges */}
      {defaults.length > 0 ? (
        <div
          className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
          data-testid="applied-defaults-list"
        >
          {defaults.map((item) => (
            <div
              key={item.field}
              data-testid={`audit-default-${item.field}`}
              className="rounded-lg border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-semibold text-amber-900">
                  {item.field}
                </span>
                <span className="inline-flex items-center rounded-full border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-bold text-amber-800">
                  {item.display_value}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-amber-900/90">
                {language === "th" ? item.reason_th : item.reason_en}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700">
            <span className="text-slate-500">MMT Quad:</span>
            <strong className="tabular-nums">{resolved.pt_mmt_quad}/5</strong>
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700">
            <span className="text-slate-500">AROM / PROM:</span>
            <strong className="tabular-nums">
              {resolved.pt_arom_flex}° / {resolved.pt_prom_flex}°
            </strong>
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700">
            <span className="text-slate-500">Tightness:</span>
            <strong>{String(resolved.pt_muscle_tight)}</strong>
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700">
            <span className="text-slate-500">Stairs Pain:</span>
            <strong className="tabular-nums">{resolved.pt_func_pain_stairs_score}/10</strong>
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-teal-800">
            <span>Max Tier:</span>
            <strong>Tier {resolved.max_allowed_tier}</strong>
          </span>
        </div>
      )}

      {/* Expandable 14-Feature Vector Grid */}
      {showFeatureVector && (
        <div
          className="mt-4 border-t border-slate-100 pt-3"
          data-testid="feature-vector-grid"
        >
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            {language === "th"
              ? "เวกเตอร์คุณลักษณะ 14 ตัวแปรที่ส่งเข้าสู่ CART Tree"
              : "14-Feature Vector Evaluated by CART Tree"}
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
            {featureEntries.map(([key, val]) => (
              <div
                key={key}
                className="flex items-center justify-between rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px]"
              >
                <span className="truncate font-mono text-slate-600">{key}</span>
                <span className="ml-2 font-mono font-bold text-slate-900">
                  {val}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
