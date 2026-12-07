import { evaluateKneeOAHEP } from "@knee-oa/core-engine";
import { registerCondition } from "./registry";
import { KneeClientChart, KneePTChart, KneeSvgChart } from "./regions/knee/KneeSvgChart";
import { KNEE_EXAM_FIELDS, KNEE_ZONES } from "./regions/knee/kneeZones";
import type { ConditionPlugin } from "./types";

export type {
  BodyZoneDefinition,
  ExamFieldDescriptor,
  ClientBodyChartProps,
  PTBodyChartProps,
  ConditionPlugin,
} from "./types";

export {
  registerCondition,
  getConditionPlugin,
  listRegisteredConditions,
  hasConditionPlugin,
} from "./registry";

export { KNEE_ZONES, KNEE_EXAM_FIELDS } from "./regions/knee/kneeZones";

export {
  KneeSvgChart,
  KneeClientChart,
  KneePTChart,
} from "./regions/knee/KneeSvgChart";
export type { KneeSvgChartProps } from "./regions/knee/KneeSvgChart";

export const KNEE_OA_PLUGIN: ConditionPlugin = {
  conditionId: "knee_oa",
  name_en: "Knee Osteoarthritis (Knee OA)",
  name_th: "ข้อเข่าเสื่อม (Knee OA)",
  zones: KNEE_ZONES,
  examFieldsSchema: KNEE_EXAM_FIELDS,
  ClientBodyChart: KneeClientChart,
  PTBodyChart: KneePTChart,
  engineRunner: evaluateKneeOAHEP,
};

registerCondition(KNEE_OA_PLUGIN);
