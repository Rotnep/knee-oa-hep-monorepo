import type { ClientAppModuleConfig, ClientModuleId } from "../types";
import { HomeModule } from "../modules/home";
import { DailyCheckInModule } from "../modules/daily-checkin";
import { HepPlanModule } from "../modules/hep-plan";
import { DailyHistoryModule } from "../modules/daily-history";

export const CLIENT_APP_MODULES: ClientAppModuleConfig[] = [
  {
    id: "home",
    label_th: "หน้าหลัก",
    label_en: "Home",
    inBottomNav: true,
    iconName: "Home",
    component: HomeModule,
  },
  {
    id: "daily-checkin",
    label_th: "บันทึกอาการวันนี้",
    label_en: "Check-In",
    inBottomNav: false,
    iconName: "ClipboardPlus",
    component: DailyCheckInModule,
  },
  {
    id: "hep-plan",
    label_th: "ท่าออกกำลังกาย",
    label_en: "Exercises",
    inBottomNav: true,
    iconName: "Dumbbell",
    component: HepPlanModule,
  },
  {
    id: "daily-history",
    label_th: "ประวัติรายวัน",
    label_en: "History",
    inBottomNav: true,
    iconName: "CalendarDays",
    component: DailyHistoryModule,
  },
];

export function getClientModuleById(id: ClientModuleId): ClientAppModuleConfig {
  return (
    CLIENT_APP_MODULES.find((mod) => mod.id === id) ?? CLIENT_APP_MODULES[0]
  );
}

export function getBottomNavModules(): ClientAppModuleConfig[] {
  return CLIENT_APP_MODULES.filter((mod) => mod.inBottomNav);
}
