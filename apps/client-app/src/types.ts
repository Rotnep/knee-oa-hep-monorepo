import type { ComponentType } from "react";
import type { FontScale, Language } from "@knee-oa/ui-tokens";

export type ClientModuleId = "home" | "daily-checkin" | "hep-plan" | "daily-history";

export interface ClientModuleProps {
  activePatientId: string;
  language: Language;
  fontScale: FontScale;
  onNavigate: (moduleId: ClientModuleId) => void;
}

export interface ClientAppModuleConfig {
  id: ClientModuleId;
  label_th: string;
  label_en: string;
  inBottomNav: boolean;
  iconName: "Home" | "ClipboardPlus" | "Dumbbell" | "CalendarDays";
  component: ComponentType<ClientModuleProps>;
}
