import type { AppModuleConfig, PTModuleId } from "../types";
import { DashboardModule } from "../modules/dashboard";
import { AssessmentModule } from "../modules/assessment";
import { PatientMonitorModule } from "../modules/patient-monitor";
import { DecisionAuditModule } from "../modules/decision-audit";
import { ExerciseLibraryModule } from "../modules/exercise-library";

export const PT_APP_MODULES: AppModuleConfig[] = [
  {
    id: "dashboard",
    label_en: "Patient Overview",
    label_th: "รายชื่อผู้ป่วย",
    description_en:
      "Patient safety overview, recent pain levels, and 7-day exercise adherence",
    description_th:
      "ภาพรวมผู้ป่วยในการดูแล อาการเตือนสำคัญ ระดับความปวด และความสม่ำเสมอ 7 วัน",
    requiresPatient: false,
    iconName: "LayoutDashboard",
    component: DashboardModule,
  },
  {
    id: "assessment",
    label_en: "Clinical Assessment",
    label_th: "ตรวจประเมินร่างกาย",
    description_en:
      "Knee pain body diagram, physical exam grading, and exercise intensity ceiling",
    description_th:
      "แผนภาพระบุจุดปวด ผลตรวจร่างกาย และกำหนดเพดานความหนักท่าฝึกที่ปลอดภัย",
    requiresPatient: true,
    iconName: "ClipboardCheck",
    component: AssessmentModule,
  },
  {
    id: "patient-monitor",
    label_en: "Symptom Monitor",
    label_th: "ติดตามอาการรายวัน",
    description_en:
      "Daily pain score trends, symptom locations, and exercise check-in history",
    description_th:
      "แนวโน้มความปวดรายวัน ตำแหน่งที่มีอาการ และบันทึกการฝึกกายภาพบำบัด",
    requiresPatient: true,
    iconName: "Activity",
    component: PatientMonitorModule,
  },
  {
    id: "decision-audit",
    label_en: "Prescription Report",
    label_th: "สรุปผลคัดกรองและท่าฝึก",
    description_en:
      "Safety screening checklist, clinical reasoning summary, and interactive simulator",
    description_th:
      "สรุปการคัดกรองความปลอดภัย เกณฑ์เลือกท่าบริหาร และทดลองปรับเงื่อนไขอาการ",
    requiresPatient: true,
    iconName: "GitBranch",
    component: DecisionAuditModule,
  },
  {
    id: "exercise-library",
    label_en: "Exercise Library",
    label_th: "คลังท่าออกกำลังกาย",
    description_en:
      "Browse all 20 Isolated & Compound exercises by tier and muscle, and pin or exclude for a patient",
    description_th:
      "คลังท่าออกกำลังกาย 20 ท่า แยกตามระดับความหนัก กลุ่มกล้ามเนื้อ พร้อมปักหมุดหรืองดท่าเฉพาะบุคคล",
    requiresPatient: false,
    iconName: "Dumbbell",
    component: ExerciseLibraryModule,
  },
];

export function getPTModuleById(id: PTModuleId): AppModuleConfig {
  return (
    PT_APP_MODULES.find((mod) => mod.id === id) ?? PT_APP_MODULES[0]
  );
}
