import type { ComponentType } from "react";
import type { PatientProfile } from "@knee-oa/shared-storage";
import type { Language } from "@knee-oa/ui-tokens";

export type PTModuleId =
  | "dashboard"
  | "patient-summary"
  | "assessment"
  | "patient-monitor"
  | "decision-audit"
  | "exercise-library";

export interface PTModuleProps {
  activePatientId: string;
  onSelectPatient: (
    patientId: string,
    options?: { stayOnCurrentModule?: boolean }
  ) => void;
  onNavigate: (moduleId: PTModuleId, patientId?: string) => void;
  onEditPatient?: (patient: PatientProfile) => void;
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
