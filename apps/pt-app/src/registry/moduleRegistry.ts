import type { AppModuleConfig, PTModuleId } from "../types";
import { DashboardModule } from "../modules/dashboard";
import { AssessmentModule } from "../modules/assessment";
import { PatientMonitorModule } from "../modules/patient-monitor";
import { DecisionAuditModule } from "../modules/decision-audit";
import { SyncHandoffModule } from "../modules/sync-handoff";

export const PT_APP_MODULES: AppModuleConfig[] = [
  {
    id: "dashboard",
    label_en: "Patient Triage",
    label_th: "ภาพรวมผู้ป่วย (Triage)",
    description_en:
      "Clinic triage queue, safety gate alerts, NPRS status, and 7-day adherence",
    description_th:
      "คิวคัดกรองผู้ป่วย สัญญาณเตือน Red Flags ระดับปวด และความสม่ำเสมอ 7 วัน",
    requiresPatient: false,
    iconName: "LayoutDashboard",
    component: DashboardModule,
  },
  {
    id: "assessment",
    label_en: "Clinical Assessment",
    label_th: "ประเมินร่างกาย & Body Chart",
    description_en:
      "PT SVG Body Chart, physical exam metrics, conservative defaults, and Max Tier ceiling",
    description_th:
      "ตรวจจุดปวดบน SVG Body Chart ค่าตรวจร่างกาย และกำหนดเพดานความปลอดภัย",
    requiresPatient: true,
    iconName: "ClipboardCheck",
    component: AssessmentModule,
  },
  {
    id: "patient-monitor",
    label_en: "Symptom Monitor",
    label_th: "ติดตามอาการรายวัน",
    description_en:
      "Daily NPRS trajectory chart, body-zone frequency, and check-in history",
    description_th:
      "กราฟแนวโน้มระดับปวด NPRS รายวัน สถิติตำแหน่งปวด และตารางบันทึกอาการ",
    requiresPatient: true,
    iconName: "Activity",
    component: PatientMonitorModule,
  },
  {
    id: "decision-audit",
    label_en: "Decision Tree Audit",
    label_th: "ตรวจสอบ Decision Tree",
    description_en:
      "Stage 1 safety gate audit, Stage 2 CART decision_path trace, and live simulator",
    description_th:
      "ตรวจสอบ Stage 1 Safety Gate เส้นทาง Decision Tree และจำลองอาการ",
    requiresPatient: true,
    iconName: "GitBranch",
    component: DecisionAuditModule,
  },
  {
    id: "sync-handoff",
    label_en: "Sync & Handoff",
    label_th: "ซิงก์ & ส่งต่อข้อมูล",
    description_en:
      "Client App demo link, KEOA1 sync payload, JSON backup/import, and seed reset",
    description_th:
      "สร้างลิงก์ Client App รหัส KEOA1 สำรอง/นำเข้า JSON และรีเซ็ตข้อมูลตัวอย่าง",
    requiresPatient: true,
    iconName: "Share2",
    component: SyncHandoffModule,
  },
];

export function getPTModuleById(id: PTModuleId): AppModuleConfig {
  return (
    PT_APP_MODULES.find((mod) => mod.id === id) ?? PT_APP_MODULES[0]
  );
}
