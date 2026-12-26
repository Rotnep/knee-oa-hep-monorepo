import type * as React from "react";
import type {
  AffectedSide,
  ClientDailyCheckIn,
  ClinicalZoneFinding,
  InferenceResult,
  PTBaselineAssessment,
} from "@knee-oa/core-engine";

export interface BodyZoneDefinition {
  id: string;
  label_th: string;
  label_en: string;
  description_th?: string;
  description_en?: string;
  view: "anterior" | "posterior" | "both" | "global";
}

export interface ExamFieldDescriptor {
  key: string;
  label_en: string;
  label_th: string;
  unit?: string;
  min?: number;
  max?: number;
  conservativeDefaultDisplay: string;
}

export interface ClientBodyChartProps {
  selectedZones: string[];
  onChange: (zones: string[]) => void;
  selectedZonesBySide?: { left: string[]; right: string[] };
  onChangeBySide?: (bySide: { left: string[]; right: string[] }) => void;
  findings?: ClinicalZoneFinding[];
  onChangeFindings?: (findings: ClinicalZoneFinding[]) => void;
  affectedSide?: AffectedSide;
  onAffectedSideChange?: (side: AffectedSide) => void;
  language?: "th" | "en";
  fontScale?: "normal" | "xlarge";
  onSelectNoPain?: () => void;
  noPainSelected?: boolean;
}

export interface PTBodyChartProps {
  affectedSide: AffectedSide;
  onAffectedSideChange?: (side: AffectedSide) => void;
  findings: ClinicalZoneFinding[];
  onChange: (findings: ClinicalZoneFinding[]) => void;
  language?: "th" | "en";
  hideSideSelector?: boolean;
  hideFindingsList?: boolean;
}

export interface ConditionPlugin {
  conditionId: string;
  name_en: string;
  name_th: string;
  zones: BodyZoneDefinition[];
  examFieldsSchema: ExamFieldDescriptor[];
  ClientBodyChart: React.ComponentType<ClientBodyChartProps>;
  PTBodyChart: React.ComponentType<PTBodyChartProps>;
  engineRunner: (
    baseline: Partial<PTBaselineAssessment> | null | undefined,
    checkIn: ClientDailyCheckIn
  ) => InferenceResult;
}
