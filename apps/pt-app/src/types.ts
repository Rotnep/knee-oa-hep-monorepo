import type { ComponentType } from "react";
import type { Language } from "@knee-oa/ui-tokens";

export type PTModuleId =
  | "dashboard"
  | "assessment"
  | "patient-monitor"
  | "decision-audit"
  | "exercise-library";

export interface PTModuleProps {
  activePatientId: string;
  onSelectPatient: (patientId: string) => void;
  onNavigate: (moduleId: PTModuleId, patientId?: string) => void;
  language: Language;
}

export interface AppModuleConfig {
  id: PTModuleId;
  label_en: string;
  label_th: string;
  description_en: string;
  description_th: string;
  requiresPatient: boolean;
  iconName:
    | "LayoutDashboard"
    | "ClipboardCheck"
    | "Activity"
    | "GitBranch"
    | "Dumbbell";
  component: ComponentType<PTModuleProps>;
}
