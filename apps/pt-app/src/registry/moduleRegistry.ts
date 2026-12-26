import type { AppModuleConfig, PTModuleId } from "../types";
import { normalizePTModuleId } from "../components/routing";
import { DashboardModule } from "../modules/dashboard";
import { PatientSummaryModule } from "../modules/patient-summary";
import { AssessmentModule } from "../modules/assessment";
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
    id: "patient-summary",
    label_en: "Patient Clinical Summary",
    label_th: "ข้อมูลสรุปผู้ป่วย",
    description_en:
      "Complete clinical summary: today's safety status, prescribed exercises, physical exam baseline, and daily pain trends",
    description_th:
      "สรุปสถานะคัดกรองวันนี้ ท่าออกกำลังกาย ผลตรวจร่างกาย และแนวโน้มอาการรายวันครบในหน้าเดียว",
    requiresPatient: true,
    iconName: "Activity",
    component: PatientSummaryModule,
  },
  {
    id: "assessment",
    label_en: "Clinical Assessment",
    label_th: "บันทึกผลตรวจประเมิน",
    description_en:
      "Record or edit bilateral knee body diagram, physical exam grading, and exercise intensity ceiling",
    description_th:
      "บันทึกหรือแก้ไขแผนภาพจุดปวด ผลตรวจร่างกาย และกำหนดเพดานความหนักท่าฝึก",
    requiresPatient: true,
    iconName: "ClipboardCheck",
    component: AssessmentModule,
  },
  {
    id: "exercise-library",
    label_en: "Exercise Library",
    label_th: "คลังท่าออกกำลังกาย",
    description_en:
      "Browse all 41 Isolated & Compound exercises by tier, muscle, ROM range, and equipment, and pin or exclude for a patient",
    description_th:
      "คลังท่าออกกำลังกาย 41 ท่า แยกตามระดับความหนัก กลุ่มกล้ามเนื้อ ช่วงมุมข้อ และอุปกรณ์ พร้อมปักหมุดหรืองดท่าเฉพาะบุคคล",
    requiresPatient: false,
    iconName: "Dumbbell",
    component: ExerciseLibraryModule,
  },
];

export function getPTModuleById(id: PTModuleId): AppModuleConfig {
  const normalized = normalizePTModuleId(id);
  return (
    PT_APP_MODULES.find((mod) => mod.id === normalized) ?? PT_APP_MODULES[0]
  );
}
