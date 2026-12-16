import type { PTModuleId } from "../types";

export interface ParsedPTRoute {
  moduleId: PTModuleId;
  patientIdFromUrl: string | null;
  isNotFound?: boolean;
}

const SUBPATH_TO_MODULE: Record<string, PTModuleId> = {
  assessment: "assessment",
  monitor: "patient-monitor",
  "patient-monitor": "patient-monitor",
  audit: "decision-audit",
  "decision-audit": "decision-audit",
  exercises: "exercise-library",
  "exercise-library": "exercise-library",
};

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function parseLocationToRoute(
  pathname: string,
  search: string
): ParsedPTRoute {
  const cleanPath = (pathname || "/").trim();
  const params = new URLSearchParams(search || "");
  const queryPatient = params.get("patient")?.trim() || null;

  if (/^\/(?:index\.html|dashboard)?\/?$/i.test(cleanPath)) {
    return {
      moduleId: "dashboard",
      patientIdFromUrl: queryPatient,
    };
  }

  if (/^\/(exercises|exercise-library)\/?$/i.test(cleanPath)) {
    return {
      moduleId: "exercise-library",
      patientIdFromUrl: queryPatient,
    };
  }

  const patientMatch = /^\/patients\/([^/]+)(?:\/([^/]+))?\/?$/i.exec(
    cleanPath
  );
  if (patientMatch) {
    const rawPatientId = safeDecode(patientMatch[1]).trim();
    const rawSub = (patientMatch[2] ?? "assessment").toLowerCase();
    const mapped = SUBPATH_TO_MODULE[rawSub];
    if (!mapped || !rawPatientId) {
      return {
        moduleId: "dashboard",
        patientIdFromUrl: rawPatientId || queryPatient,
        isNotFound: true,
      };
    }
    return {
      moduleId: mapped,
      patientIdFromUrl: rawPatientId || queryPatient,
    };
  }

  return {
    moduleId: "dashboard",
    patientIdFromUrl: queryPatient,
    isNotFound: true,
  };
}

export function buildPathForRoute(
  moduleId: PTModuleId,
  patientId?: string
): string {
  if (moduleId === "exercise-library") {
    return "/exercises";
  }

  const trimmedId = patientId?.trim();
  if (moduleId === "dashboard" || !trimmedId) {
    return "/dashboard";
  }

  const encodedId = encodeURIComponent(trimmedId);
  switch (moduleId) {
    case "assessment":
      return `/patients/${encodedId}/assessment`;
    case "patient-monitor":
      return `/patients/${encodedId}/monitor`;
    case "decision-audit":
      return `/patients/${encodedId}/audit`;
    default:
      return "/dashboard";
  }
}
