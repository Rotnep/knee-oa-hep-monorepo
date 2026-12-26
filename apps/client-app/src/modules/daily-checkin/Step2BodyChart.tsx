import * as React from "react";
import type { ConditionPlugin } from "@knee-oa/body-chart";
import type { AffectedSide, ClinicalZoneFinding } from "@knee-oa/core-engine";
import { t, type FontScale, type Language } from "@knee-oa/ui-tokens";

export interface Step2BodyChartProps {
  language: Language;
  fontScale: FontScale;
  plugin: ConditionPlugin;
  selectedZones: string[];
  selectedZonesBySide?: { left: string[]; right: string[] };
  findings?: ClinicalZoneFinding[];
  affectedSide?: AffectedSide;
  noPainSelected: boolean;
  onChangeZones: (zones: string[]) => void;
  onChangeBySide?: (bySide: { left: string[]; right: string[] }) => void;
  onChangeFindings?: (findings: ClinicalZoneFinding[]) => void;
  onSelectNoPain: () => void;
  stepError?: string | null;
}

export function Step2BodyChart({
  language,
  fontScale,
  plugin,
  selectedZones,
  selectedZonesBySide,
  findings,
  affectedSide,
  noPainSelected,
  onChangeZones,
  onChangeBySide,
  onChangeFindings,
  onSelectNoPain,
  stepError,
}: Step2BodyChartProps): React.JSX.Element {
  const BodyChartComponent = plugin.ClientBodyChart;

  return (
    <section
      aria-labelledby="step2-heading"
      data-testid="wizard-step-2"
      className="flex flex-col gap-4"
    >
      <div className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-5 shadow-sm sm:p-6 space-y-2">
        <h2
          id="step2-heading"
          className="text-[1.35em] font-bold leading-[1.45] text-[#111827]"
        >
          {t(language, "client.wizard.step2.title")}
        </h2>
        <p className="text-[1em] font-normal leading-[1.6] text-[#1F2937]">
          {t(language, "client.wizard.step2.subtitle")}
        </p>
      </div>

      {stepError && (
        <div
          id="checkin-step2-error"
          data-testid="checkin-step2-error"
          role="alert"
          className="rounded-2xl border-2 border-[#B45309] bg-[#FFFBEB] p-4 text-[1em] font-bold text-[#92400E]"
        >
          {stepError}
        </div>
      )}

      <div className="rounded-2xl border-2 border-[#D1D5DB] bg-white p-4 shadow-sm sm:p-6 flex flex-col gap-4">
        <BodyChartComponent
          selectedZones={selectedZones}
          selectedZonesBySide={selectedZonesBySide}
          findings={findings}
          affectedSide={affectedSide}
          onChange={onChangeZones}
          onChangeBySide={onChangeBySide}
          onChangeFindings={onChangeFindings}
          language={language}
          fontScale={fontScale}
          noPainSelected={noPainSelected}
          onSelectNoPain={onSelectNoPain}
        />

        <p className="text-[1em] font-medium leading-[1.6] text-[#1F2937] border-t border-[#E5E7EB] pt-3">
          {t(language, "client.wizard.step2.noPainHelper")}
        </p>
      </div>
    </section>
  );
}
