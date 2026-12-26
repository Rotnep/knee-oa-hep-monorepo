import {
  evaluateKneeOAHEP,
  normalizeVitalSigns,
  validateDailyCheckIn,
  validatePTBaseline,
  type ClientDailyCheckIn,
  type InferenceResult,
  type PTBaselineAssessment,
} from "@knee-oa/core-engine";
import { getConditionPlugin, type ConditionPlugin } from "@knee-oa/body-chart";
import type {
  CreatePatientInput,
  DailyLogRecord,
  DataRepository,
  ImportSyncResult,
  PatientBundle,
  PatientOverview,
  PatientProfile,
  SavePTBaselineInput,
  StoredDatabase,
  SubmitDailyCheckInInput,
  UpdatePatientInput,
} from "./repository";
import { computeAdherence7dPct } from "./adherence";
import { buildMergedAssessmentHistory } from "./history";
import {
  createSeedBundles,
  getLocalDateString,
} from "./seedData";

export const DEFAULT_STORAGE_KEY = "knee_oa_hep_db_v1";
export const DEFAULT_CHANNEL_NAME = "knee-oa-hep-sync";
export const SYNC_PAYLOAD_PREFIX = "KEOA1:";

export interface LocalDataRepositoryOptions {
  storageKey?: string;
  channelName?: string;
  enableDevBridge?: boolean;
  devBridgeBaseUrl?: string;
}

interface SyncBroadcastMessage {
  type: "sync";
  sourceId: string;
  updatedAt: string;
}

function deepClone<T>(value: T): T {
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(value);
    } catch {
      // Fallback to JSON clone
    }
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  const base64 =
    typeof btoa === "function"
      ? btoa(binary)
      : Buffer.from(bytes).toString("base64");
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(base64Url: string): Uint8Array {
  const normalized = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const paddingLength = (4 - (normalized.length % 4)) % 4;
  const base64 = normalized + "=".repeat(paddingLength);

  if (typeof atob === "function") {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  return new Uint8Array(Buffer.from(base64, "base64"));
}

export function encodeUtf8Base64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return bytesToBase64Url(bytes);
}

export function decodeUtf8Base64Url(encoded: string): string {
  const bytes = base64UrlToBytes(encoded);
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

/**
 * Extracts a `sync` parameter from a full URL, hash fragment (`#sync=...` or `#/path?sync=...`),
 * or query string (`?sync=...`), returning `null` if no sync parameter is present.
 */
export function extractSyncPayloadFromString(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith(SYNC_PAYLOAD_PREFIX)) {
    return trimmed;
  }

  const extractFromParamsString = (paramsText: string): string | null => {
    const cleaned = paramsText.replace(/^[?#]/, "");
    if (!cleaned) return null;

    if (cleaned.startsWith("sync=")) {
      const value = cleaned.slice("sync=".length).split("&")[0] ?? "";
      if (!value) return null;
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }

    const qIdx = cleaned.indexOf("?");
    const searchPart = qIdx >= 0 ? cleaned.slice(qIdx + 1) : cleaned;
    try {
      const params = new URLSearchParams(searchPart);
      const val = params.get("sync");
      return val && val.trim() ? val.trim() : null;
    } catch {
      return null;
    }
  };

  if (
    trimmed.startsWith("#") ||
    trimmed.startsWith("?") ||
    trimmed.includes("sync=")
  ) {
    try {
      if (/^https?:\/\//i.test(trimmed)) {
        const url = new URL(trimmed);
        const fromHash = url.hash ? extractFromParamsString(url.hash) : null;
        if (fromHash) return fromHash;
        const fromSearch = url.search
          ? extractFromParamsString(url.search)
          : null;
        if (fromSearch) return fromSearch;
      }
    } catch {
      // Continue to fragment parsing
    }

    const hashIdx = trimmed.indexOf("#");
    if (hashIdx >= 0) {
      const fromHash = extractFromParamsString(trimmed.slice(hashIdx + 1));
      if (fromHash) return fromHash;
    }

    const queryIdx = trimmed.indexOf("?");
    if (queryIdx >= 0) {
      const fromSearch = extractFromParamsString(trimmed.slice(queryIdx + 1));
      if (fromSearch) return fromSearch;
    }

    const direct = extractFromParamsString(trimmed);
    if (direct) return direct;
  }

  return null;
}

function createInstanceId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function nextUpdatedAt(prevIso?: string): string {
  const nowMs = Date.now();
  const prevMs = prevIso ? Date.parse(prevIso) : 0;
  const nextMs = Number.isFinite(prevMs) && prevMs >= nowMs ? prevMs + 1 : nowMs;
  return new Date(nextMs).toISOString();
}

function isTimestampNewer(candidateIso: string, baselineIso: string): boolean {
  const candidateMs = Date.parse(candidateIso);
  const baselineMs = Date.parse(baselineIso);
  if (!Number.isFinite(candidateMs)) return false;
  if (!Number.isFinite(baselineMs)) return true;
  return candidateMs > baselineMs;
}

function sortLogsNewestFirst(logs: DailyLogRecord[]): DailyLogRecord[] {
  return [...logs].sort((a, b) => b.checkin.date.localeCompare(a.checkin.date));
}

function dedupeStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    if (typeof v === "string" && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

function runConditionEngine(
  conditionId: string,
  baseline: Partial<PTBaselineAssessment> | null | undefined,
  checkIn: ClientDailyCheckIn
): InferenceResult {
  let plugin: ConditionPlugin | undefined;
  try {
    plugin = getConditionPlugin(conditionId);
  } catch {
    plugin = undefined;
  }
  if (plugin) {
    return plugin.engineRunner(baseline, checkIn);
  }
  return evaluateKneeOAHEP(baseline, checkIn);
}

function buildOverview(
  bundle: PatientBundle,
  referenceDateStr: string
): PatientOverview {
  const sortedLogs = sortLogsNewestFirst(bundle.dailyLogs);
  const latestLog = sortedLogs[0] ?? null;
  const recentLogs = sortedLogs.slice(0, 7);
  const adherence7dPct = computeAdherence7dPct(
    sortedLogs,
    referenceDateStr,
    bundle.patient.created_at
  );
  const latestStatus = latestLog ? latestLog.inference.status : "PENDING_CHECKIN";

  return deepClone({
    patient: bundle.patient,
    baseline: bundle.baseline,
    latestLog,
    recentLogs,
    adherence7dPct,
    latestStatus,
  });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidPatientProfile(value: unknown): value is PatientProfile {
  if (!isPlainObject(value)) return false;
  return (
    typeof value.patient_id === "string" &&
    value.patient_id.trim().length > 0 &&
    typeof value.full_name_th === "string" &&
    typeof value.full_name_en === "string" &&
    typeof value.age === "number" &&
    Number.isFinite(value.age) &&
    typeof value.condition_id === "string" &&
    typeof value.created_at === "string" &&
    typeof value.updated_at === "string"
  );
}

function isValidDailyLogRecord(value: unknown): value is DailyLogRecord {
  if (!isPlainObject(value)) return false;
  if (!isPlainObject(value.checkin) || !isPlainObject(value.inference)) {
    return false;
  }
  const checkinValidation = validateDailyCheckIn(value.checkin);
  return (
    checkinValidation.valid &&
    typeof value.inference.status === "string" &&
    Array.isArray(value.inference.recommended_exercises)
  );
}

function isValidPatientBundle(value: unknown): value is PatientBundle {
  if (!isPlainObject(value)) return false;
  if (!isValidPatientProfile(value.patient)) return false;
  if (value.baseline !== null && value.baseline !== undefined) {
    const baselineValidation = validatePTBaseline(value.baseline);
    if (!baselineValidation.valid) return false;
  }
  if (!Array.isArray(value.dailyLogs)) return false;
  return value.dailyLogs.every(isValidDailyLogRecord);
}

function isValidStoredDatabase(value: unknown): value is StoredDatabase {
  if (!isPlainObject(value)) return false;
  if (value.version !== 1) return false;
  if (typeof value.updatedAt !== "string") return false;
  if (!isPlainObject(value.bundles)) return false;
  return Object.values(value.bundles).every(isValidPatientBundle);
}

function createSeedDatabase(): StoredDatabase {
  const bundles: Record<string, PatientBundle> = {};
  for (const bundle of createSeedBundles()) {
    bundles[bundle.patient.patient_id] = deepClone({
      ...bundle,
      dailyLogs: sortLogsNewestFirst(bundle.dailyLogs),
    });
  }
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    bundles,
  };
}

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

export function createLocalDataRepository(
  options: LocalDataRepositoryOptions = {}
): DataRepository & { dispose: () => void } {
  const storageKey = options.storageKey ?? DEFAULT_STORAGE_KEY;
  const channelName = options.channelName ?? DEFAULT_CHANNEL_NAME;
  const enableDevBridge = options.enableDevBridge ?? true;
  const devBridgeBaseUrl = (options.devBridgeBaseUrl ?? "").replace(/\/+$/, "");
  const sourceId = createInstanceId("repo");

  const listeners = new Set<() => void>();
  let disposed = false;
  let localMutatedBeforeBridgeInit = false;
  let lastPostedUpdatedAt: string | null = null;

  const readFromStorage = (): StoredDatabase | null => {
    const storage = getSafeLocalStorage();
    if (!storage) return null;
    try {
      const raw = storage.getItem(storageKey);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      return isValidStoredDatabase(parsed) ? parsed : null;
    } catch {
      return null;
    }
  };

  const writeToStorage = (database: StoredDatabase): void => {
    const storage = getSafeLocalStorage();
    if (!storage) return;
    try {
      storage.setItem(storageKey, JSON.stringify(database));
    } catch {
      // Ignore storage quota or restricted-context failures; in-memory db stays intact
    }
  };

  const existingStored = readFromStorage();
  const startedWithEmptyStorage = existingStored === null;
  let db: StoredDatabase = existingStored
    ? deepClone(existingStored)
    : createSeedDatabase();

  if (startedWithEmptyStorage) {
    writeToStorage(db);
  }

  const notifyListeners = (): void => {
    for (const listener of Array.from(listeners)) {
      try {
        listener();
      } catch {
        // Keep other subscribers unaffected if one throws
      }
    }
  };

  const syncFromStorageIfNewer = (): boolean => {
    const stored = readFromStorage();
    if (!stored) return false;
    if (isTimestampNewer(stored.updatedAt, db.updatedAt)) {
      db = deepClone(stored);
      return true;
    }
    return false;
  };

  let broadcastChannel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      broadcastChannel = new BroadcastChannel(channelName);
      broadcastChannel.addEventListener("message", (event: MessageEvent) => {
        if (disposed) return;
        const msg = event.data as Partial<SyncBroadcastMessage> | undefined;
        if (!msg || msg.sourceId === sourceId) return;
        if (syncFromStorageIfNewer()) {
          notifyListeners();
        }
      });
    } catch {
      broadcastChannel = null;
    }
  }

  const handleWindowStorage = (event: StorageEvent): void => {
    if (disposed) return;
    if (event.key !== null && event.key !== storageKey) return;
    if (syncFromStorageIfNewer()) {
      notifyListeners();
    } else if (event.newValue) {
      try {
        const parsed: unknown = JSON.parse(event.newValue);
        if (isValidStoredDatabase(parsed) && parsed.updatedAt !== db.updatedAt) {
          db = deepClone(parsed);
          notifyListeners();
        }
      } catch {
        // Ignore malformed external storage payloads
      }
    }
  };

  if (
    typeof window !== "undefined" &&
    typeof window.addEventListener === "function"
  ) {
    window.addEventListener("storage", handleWindowStorage);
  }

  const pushToDevBridge = async (snapshot: StoredDatabase): Promise<void> => {
    if (
      disposed ||
      !enableDevBridge ||
      typeof window === "undefined" ||
      typeof fetch !== "function"
    ) {
      return;
    }
    try {
      lastPostedUpdatedAt = snapshot.updatedAt;
      await fetch(`${devBridgeBaseUrl}/__hep_sync/state`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(snapshot),
      });
    } catch {
      // Silently ignore when dev middleware is absent (tests or static production builds)
    }
  };

  const fetchDevBridgeState = async (): Promise<{
    available: boolean;
    state: StoredDatabase | null;
  }> => {
    if (
      disposed ||
      !enableDevBridge ||
      typeof window === "undefined" ||
      typeof fetch !== "function"
    ) {
      return { available: false, state: null };
    }
    try {
      const response = await fetch(`${devBridgeBaseUrl}/__hep_sync/state`, {
        method: "GET",
        cache: "no-store",
      });
      if (!response.ok) {
        return { available: false, state: null };
      }
      const contentType = response.headers?.get("content-type") ?? "";
      if (!contentType.toLowerCase().includes("application/json")) {
        return { available: false, state: null };
      }
      const parsed: unknown = await response.json();
      if (parsed === null) {
        return { available: true, state: null };
      }
      if (isValidStoredDatabase(parsed)) {
        return { available: true, state: parsed };
      }
      return { available: false, state: null };
    } catch {
      return { available: false, state: null };
    }
  };

  const adoptRemoteState = (remoteDb: StoredDatabase): void => {
    db = deepClone(remoteDb);
    writeToStorage(db);
    notifyListeners();
  };

  const commitLocalMutation = (): void => {
    localMutatedBeforeBridgeInit = true;
    db.updatedAt = nextUpdatedAt(db.updatedAt);
    const snapshot = deepClone(db);
    writeToStorage(snapshot);

    if (broadcastChannel) {
      try {
        const message: SyncBroadcastMessage = {
          type: "sync",
          sourceId,
          updatedAt: snapshot.updatedAt,
        };
        broadcastChannel.postMessage(message);
      } catch {
        // Ignore channel post errors
      }
    }

    notifyListeners();
    void pushToDevBridge(snapshot);
  };

  let eventSource: EventSource | null = null;
  let devBridgeInitPromise: Promise<void> | null = null;
  let devBridgeInitTimer: ReturnType<typeof setTimeout> | null = null;

  const waitForInitialBridgeSync = async (): Promise<void> => {
    if (devBridgeInitPromise) {
      await devBridgeInitPromise;
    }
  };

  if (enableDevBridge && typeof window !== "undefined") {
    const initTask = (async () => {
      const { available, state } = await fetchDevBridgeState();
      if (!available || disposed) return;

      if (state === null) {
        await pushToDevBridge(deepClone(db));
      } else if (
        !localMutatedBeforeBridgeInit &&
        (startedWithEmptyStorage || isTimestampNewer(state.updatedAt, db.updatedAt))
      ) {
        adoptRemoteState(state);
      }
    })();

    devBridgeInitPromise = new Promise<void>((resolve) => {
      devBridgeInitTimer = setTimeout(() => {
        devBridgeInitTimer = null;
        resolve();
      }, 1500);
      void initTask.finally(() => {
        if (devBridgeInitTimer !== null) {
          clearTimeout(devBridgeInitTimer);
          devBridgeInitTimer = null;
        }
        devBridgeInitPromise = null;
        resolve();
      });
    });

    if (typeof EventSource !== "undefined") {
      try {
        eventSource = new EventSource(`${devBridgeBaseUrl}/__hep_sync/events`);
        const handleSyncEvent = async (rawData: string): Promise<void> => {
          if (disposed) return;
          try {
            const payload = JSON.parse(rawData) as {
              type?: string;
              updatedAt?: string;
            };
            if (payload.type && payload.type !== "sync") return;
            if (
              payload.updatedAt &&
              (payload.updatedAt === db.updatedAt ||
                payload.updatedAt === lastPostedUpdatedAt)
            ) {
              return;
            }
          } catch {
            // Pull state anyway if event payload isn't JSON
          }

          const { available, state } = await fetchDevBridgeState();
          if (!available || !state || disposed) return;
          if (isTimestampNewer(state.updatedAt, db.updatedAt)) {
            adoptRemoteState(state);
          }
        };

        eventSource.addEventListener("message", (event: MessageEvent) => {
          void handleSyncEvent(String(event.data ?? ""));
        });
        eventSource.addEventListener("sync", (event: Event) => {
          const msgEvent = event as MessageEvent;
          void handleSyncEvent(String(msgEvent.data ?? ""));
        });
        eventSource.onerror = () => {
          // Silently tolerate SSE disconnection/absence in static builds or tests
        };
      } catch {
        eventSource = null;
      }
    }
  }

  const getBundleOrThrow = (patientId: string): PatientBundle => {
    const bundle = db.bundles[patientId];
    if (!bundle) {
      throw new Error(`Patient not found: "${patientId}".`);
    }
    return bundle;
  };

  const upsertSingleBundle = (incoming: PatientBundle): string => {
    const patientId = incoming.patient.patient_id.trim();
    const existing = db.bundles[patientId];
    const nowIso = new Date().toISOString();

    const normalizedPatient: PatientProfile = {
      ...deepClone(incoming.patient),
      patient_id: patientId,
      updated_at: nowIso,
    };

    const normalizedBaseline: PTBaselineAssessment | null = incoming.baseline
      ? {
          ...deepClone(incoming.baseline),
          patient_id: patientId,
          condition_id:
            incoming.baseline.condition_id ??
            normalizedPatient.condition_id ??
            "knee_oa",
        }
      : existing?.baseline
        ? deepClone(existing.baseline)
        : null;

    const logsByDate = new Map<string, DailyLogRecord>();
    if (existing) {
      for (const existingLog of existing.dailyLogs) {
        logsByDate.set(existingLog.checkin.date, deepClone(existingLog));
      }
    }
    const importedDates = new Set<string>();
    for (const incomingLog of incoming.dailyLogs) {
      const normalizedLog: DailyLogRecord = {
        checkin: {
          ...deepClone(incomingLog.checkin),
          patient_id: patientId,
        },
        inference: deepClone(incomingLog.inference),
      };
      logsByDate.set(normalizedLog.checkin.date, normalizedLog);
      importedDates.add(normalizedLog.checkin.date);
    }

    // If imported baseline is present and today's log came only from local storage, re-evaluate it
    const todayDate = getLocalDateString();
    if (normalizedBaseline && !importedDates.has(todayDate)) {
      const localToday = logsByDate.get(todayDate);
      if (localToday) {
        const conditionId =
          normalizedBaseline.condition_id ??
          normalizedPatient.condition_id ??
          "knee_oa";
        const nextInference = runConditionEngine(
          conditionId,
          normalizedBaseline,
          localToday.checkin
        );
        const allowedIds = new Set(
          nextInference.recommended_exercises.map((ex) => ex.id)
        );
        logsByDate.set(todayDate, {
          checkin: {
            ...localToday.checkin,
            completed_exercise_ids:
              localToday.checkin.completed_exercise_ids.filter((id) =>
                allowedIds.has(id)
              ),
          },
          inference: nextInference,
        });
      }
    }

    db.bundles[patientId] = {
      patient: normalizedPatient,
      baseline: normalizedBaseline,
      dailyLogs: sortLogsNewestFirst(Array.from(logsByDate.values())),
    };

    return patientId;
  };

  return {
    async listPatients(): Promise<PatientProfile[]> {
      await waitForInitialBridgeSync();
      syncFromStorageIfNewer();
      return Object.values(db.bundles).map((b) => deepClone(b.patient));
    },

    async getPatient(patientId: string): Promise<PatientProfile | null> {
      await waitForInitialBridgeSync();
      syncFromStorageIfNewer();
      const bundle = db.bundles[patientId];
      return bundle ? deepClone(bundle.patient) : null;
    },

    async createPatient(input: CreatePatientInput): Promise<PatientProfile> {
      syncFromStorageIfNewer();
      const fullNameTh = input.full_name_th.trim();
      if (!fullNameTh) {
        throw new Error("full_name_th is required.");
      }
      const fullNameEn =
        input.full_name_en && input.full_name_en.trim()
          ? input.full_name_en.trim()
          : fullNameTh;
      if (!Number.isFinite(input.age) || input.age <= 0) {
        throw new Error("age must be a positive number.");
      }

      const patientId =
        input.patient_id && input.patient_id.trim()
          ? input.patient_id.trim()
          : createInstanceId("pat");

      if (db.bundles[patientId]) {
        throw new Error(`Patient with ID "${patientId}" already exists.`);
      }

      const nowIso = new Date().toISOString();
      const profile: PatientProfile = {
        patient_id: patientId,
        full_name_th: fullNameTh,
        full_name_en: fullNameEn,
        age: Math.round(input.age),
        ...(input.sex ? { sex: input.sex } : {}),
        ...(input.phone && input.phone.trim() ? { phone: input.phone.trim() } : {}),
        condition_id:
          input.condition_id && input.condition_id.trim()
            ? input.condition_id.trim()
            : "knee_oa",
        created_at: nowIso,
        updated_at: nowIso,
      };

      db.bundles[patientId] = {
        patient: profile,
        baseline: null,
        dailyLogs: [],
      };

      commitLocalMutation();
      return deepClone(profile);
    },

    async updatePatient(
      patientId: string,
      patch: UpdatePatientInput
    ): Promise<PatientProfile> {
      syncFromStorageIfNewer();
      const bundle = getBundleOrThrow(patientId);
      const current = bundle.patient;

      const nextNameTh =
        patch.full_name_th !== undefined
          ? patch.full_name_th.trim()
          : current.full_name_th;
      if (!nextNameTh) {
        throw new Error("full_name_th is required.");
      }

      const nextNameEn =
        patch.full_name_en !== undefined
          ? patch.full_name_en.trim() || nextNameTh
          : current.full_name_en;

      const nextAge =
        patch.age !== undefined ? Math.round(patch.age) : current.age;
      if (!Number.isFinite(nextAge) || nextAge <= 0) {
        throw new Error("age must be a positive number.");
      }

      const nextSex =
        patch.sex === null
          ? undefined
          : patch.sex !== undefined
            ? patch.sex
            : current.sex;

      const nextPhone =
        patch.phone === null
          ? undefined
          : patch.phone !== undefined
            ? patch.phone.trim() || undefined
            : current.phone;

      const nextConditionId =
        patch.condition_id !== undefined && patch.condition_id.trim()
          ? patch.condition_id.trim()
          : current.condition_id;

      const nowIso = new Date().toISOString();
      const updatedProfile: PatientProfile = {
        ...current,
        full_name_th: nextNameTh,
        full_name_en: nextNameEn,
        age: nextAge,
        ...(nextSex ? { sex: nextSex } : {}),
        ...(nextPhone ? { phone: nextPhone } : {}),
        condition_id: nextConditionId,
        updated_at: nowIso,
      };
      if (nextSex === undefined) delete updatedProfile.sex;
      if (nextPhone === undefined) delete updatedProfile.phone;

      bundle.patient = updatedProfile;
      commitLocalMutation();
      return deepClone(updatedProfile);
    },

    async deletePatient(patientId: string): Promise<void> {
      syncFromStorageIfNewer();
      if (!db.bundles[patientId]) {
        return;
      }
      delete db.bundles[patientId];
      commitLocalMutation();
    },

    async getPTBaseline(patientId: string): Promise<PTBaselineAssessment | null> {
      await waitForInitialBridgeSync();
      syncFromStorageIfNewer();
      const bundle = db.bundles[patientId];
      if (!bundle || !bundle.baseline) return null;
      return deepClone(bundle.baseline);
    },

    async savePTBaseline(
      baselineInput: SavePTBaselineInput
    ): Promise<PTBaselineAssessment> {
      syncFromStorageIfNewer();
      const bundle = getBundleOrThrow(baselineInput.patient_id);

      const conditionId =
        baselineInput.condition_id && baselineInput.condition_id.trim()
          ? baselineInput.condition_id.trim()
          : bundle.patient.condition_id || "knee_oa";

      const assessedAt =
        baselineInput.assessed_at && baselineInput.assessed_at.trim()
          ? baselineInput.assessed_at.trim()
          : new Date().toISOString();

      const candidateBaseline: PTBaselineAssessment = {
        ...deepClone(baselineInput),
        patient_id: bundle.patient.patient_id,
        condition_id: conditionId,
        assessed_at: assessedAt,
      };

      const validation = validatePTBaseline(candidateBaseline);
      if (!validation.valid) {
        throw new Error(
          `Invalid PTBaselineAssessment: ${validation.errors.join("; ")}`
        );
      }

      candidateBaseline.assessment_history = buildMergedAssessmentHistory(
        bundle.baseline,
        candidateBaseline
      );

      const nowIso = new Date().toISOString();
      bundle.baseline = candidateBaseline;
      bundle.patient.condition_id = conditionId;
      bundle.patient.updated_at = nowIso;

      // Critical clinical safety behavior:
      // Re-evaluate today's existing DailyLogRecord immediately when PT updates baseline / max_allowed_tier.
      const todayDate = getLocalDateString();
      const todayIdx = bundle.dailyLogs.findIndex(
        (log) => log.checkin.date === todayDate
      );
      if (todayIdx !== -1) {
        const existingTodayLog = bundle.dailyLogs[todayIdx];
        const nextInference = runConditionEngine(
          conditionId,
          candidateBaseline,
          existingTodayLog.checkin
        );
        const validRecommendedIds = new Set(
          nextInference.recommended_exercises.map((ex) => ex.id)
        );
        const preservedCompletedIds =
          existingTodayLog.checkin.completed_exercise_ids.filter((id) =>
            validRecommendedIds.has(id)
          );

        bundle.dailyLogs[todayIdx] = {
          checkin: {
            ...existingTodayLog.checkin,
            completed_exercise_ids: preservedCompletedIds,
          },
          inference: nextInference,
        };
      }

      commitLocalMutation();
      return deepClone(candidateBaseline);
    },

    async submitDailyCheckIn(
      input: SubmitDailyCheckInInput
    ): Promise<DailyLogRecord> {
      syncFromStorageIfNewer();
      const bundle = getBundleOrThrow(input.patient_id);

      const date =
        input.date && input.date.trim()
          ? input.date.trim()
          : getLocalDateString();

      const existingIdx = bundle.dailyLogs.findIndex(
        (log) => log.checkin.date === date
      );
      const existingLog = existingIdx >= 0 ? bundle.dailyLogs[existingIdx] : null;

      const logId =
        input.log_id && input.log_id.trim()
          ? input.log_id.trim()
          : existingLog?.checkin.log_id ?? createInstanceId("log");

      const initialCompleted =
        input.completed_exercise_ids !== undefined
          ? dedupeStrings(input.completed_exercise_ids)
          : existingLog
            ? [...existingLog.checkin.completed_exercise_ids]
            : [];

      const nowIso = new Date().toISOString();
      const candidateCheckIn: ClientDailyCheckIn = {
        log_id: logId,
        patient_id: bundle.patient.patient_id,
        date,
        pain_zones: [...input.pain_zones],
        ...(input.pain_zones_by_side
          ? {
              pain_zones_by_side: {
                left: [...input.pain_zones_by_side.left],
                right: [...input.pain_zones_by_side.right],
              },
            }
          : {}),
        ...(Array.isArray(input.body_chart_findings) &&
        input.body_chart_findings.length > 0
          ? {
              body_chart_findings: input.body_chart_findings.map((f) => ({
                ...f,
              })),
            }
          : {}),
        ...(input.painful_rom_ranges && input.painful_rom_ranges.length > 0
          ? { painful_rom_ranges: Array.from(new Set(input.painful_rom_ranges)) }
          : {}),
        nprs: input.nprs,
        symptom_qualities: [...input.symptom_qualities],
        red_flag_fever: input.red_flag_fever,
        red_flag_severe_night_pain: input.red_flag_severe_night_pain,
        acute_swelling_warmth: input.acute_swelling_warmth,
        completed_exercise_ids: initialCompleted,
        created_at:
          input.created_at ?? existingLog?.checkin.created_at ?? nowIso,
        updated_at: input.updated_at ?? nowIso,
        ...(normalizeVitalSigns(input.vital_signs)
        ? { vital_signs: normalizeVitalSigns(input.vital_signs)! }
        : {}),
      ...(input.daily_note !== undefined ? { daily_note: input.daily_note } : {}),
      };

      const validation = validateDailyCheckIn(candidateCheckIn);
      if (!validation.valid) {
        throw new Error(
          `Invalid ClientDailyCheckIn: ${validation.errors.join("; ")}`
        );
      }

      const conditionId =
        bundle.baseline?.condition_id || bundle.patient.condition_id || "knee_oa";
      const inference = runConditionEngine(
        conditionId,
        bundle.baseline,
        candidateCheckIn
      );

      const allowedIds = new Set(
        inference.recommended_exercises.map((ex) => ex.id)
      );
      const finalRecord: DailyLogRecord = {
        checkin: {
          ...candidateCheckIn,
          completed_exercise_ids: candidateCheckIn.completed_exercise_ids.filter(
            (id) => allowedIds.has(id)
          ),
        },
        inference,
      };

      if (existingIdx >= 0) {
        bundle.dailyLogs[existingIdx] = finalRecord;
      } else {
        bundle.dailyLogs.push(finalRecord);
      }
      bundle.dailyLogs = sortLogsNewestFirst(bundle.dailyLogs);
      bundle.patient.updated_at = nowIso;

      commitLocalMutation();
      return deepClone(finalRecord);
    },

    async toggleExerciseCompletion(
      patientId: string,
      date: string,
      exerciseId: string,
      completed?: boolean
    ): Promise<DailyLogRecord> {
      syncFromStorageIfNewer();
      const bundle = getBundleOrThrow(patientId);
      const logIdx = bundle.dailyLogs.findIndex(
        (log) => log.checkin.date === date
      );
      if (logIdx === -1) {
        throw new Error(
          `Daily log not found for patient "${patientId}" on date "${date}".`
        );
      }

      const targetLog = bundle.dailyLogs[logIdx];
      if (targetLog.inference.status !== "CLEARED") {
        throw new Error(
          `Cannot toggle exercise completion when status is "${targetLog.inference.status}".`
        );
      }

      const recommendedIds = new Set(
        targetLog.inference.recommended_exercises.map((ex) => ex.id)
      );
      if (!recommendedIds.has(exerciseId)) {
        throw new Error(
          `Exercise "${exerciseId}" is not in the active prescription for "${date}".`
        );
      }

      const currentCompleted = dedupeStrings(
        targetLog.checkin.completed_exercise_ids
      );
      const isCurrentlyCompleted = currentCompleted.includes(exerciseId);
      const nextState =
        completed !== undefined ? completed : !isCurrentlyCompleted;

      const updatedCompleted = nextState
        ? dedupeStrings([...currentCompleted, exerciseId])
        : currentCompleted.filter((id) => id !== exerciseId);

      const nowIso = new Date().toISOString();
      const updatedLog: DailyLogRecord = {
        checkin: {
          ...targetLog.checkin,
          completed_exercise_ids: updatedCompleted,
          updated_at: nowIso,
        },
        inference: targetLog.inference,
      };

      bundle.dailyLogs[logIdx] = updatedLog;
      bundle.patient.updated_at = nowIso;

      commitLocalMutation();
      return deepClone(updatedLog);
    },

    async listDailyLogs(
      patientId: string,
      listOptions?: { limit?: number }
    ): Promise<DailyLogRecord[]> {
      await waitForInitialBridgeSync();
      syncFromStorageIfNewer();
      const bundle = db.bundles[patientId];
      if (!bundle) return [];
      const sorted = sortLogsNewestFirst(bundle.dailyLogs);
      const sliced =
        listOptions?.limit && listOptions.limit > 0
          ? sorted.slice(0, listOptions.limit)
          : sorted;
      return deepClone(sliced);
    },

    async getTodayLog(
      patientId: string,
      date: string = getLocalDateString()
    ): Promise<DailyLogRecord | null> {
      await waitForInitialBridgeSync();
      syncFromStorageIfNewer();
      const bundle = db.bundles[patientId];
      if (!bundle) return null;
      const match = bundle.dailyLogs.find((log) => log.checkin.date === date);
      return match ? deepClone(match) : null;
    },

    async getPatientOverview(
      patientId: string,
      referenceDate: string = getLocalDateString()
    ): Promise<PatientOverview | null> {
      await waitForInitialBridgeSync();
      syncFromStorageIfNewer();
      const bundle = db.bundles[patientId];
      if (!bundle) return null;
      return buildOverview(bundle, referenceDate);
    },

    async listPatientOverviews(
      referenceDate: string = getLocalDateString()
    ): Promise<PatientOverview[]> {
      await waitForInitialBridgeSync();
      syncFromStorageIfNewer();
      return Object.values(db.bundles).map((bundle) =>
        buildOverview(bundle, referenceDate)
      );
    },

    async exportAllDataJson(): Promise<string> {
      await waitForInitialBridgeSync();
      syncFromStorageIfNewer();
      return JSON.stringify(db, null, 2);
    },

    async exportPatientSyncPayload(patientId: string): Promise<string> {
      await waitForInitialBridgeSync();
      syncFromStorageIfNewer();
      const bundle = getBundleOrThrow(patientId);
      const payload = {
        version: 1,
        type: "knee_oa_patient_sync",
        exportedAt: new Date().toISOString(),
        bundle: deepClone({
          ...bundle,
          dailyLogs: sortLogsNewestFirst(bundle.dailyLogs),
        }),
      };
      const encoded = encodeUtf8Base64Url(JSON.stringify(payload));
      return `${SYNC_PAYLOAD_PREFIX}${encoded}`;
    },

    async importSyncPayloadOrJson(raw: string): Promise<ImportSyncResult> {
      syncFromStorageIfNewer();
      const trimmed = raw.trim();
      if (!trimmed) {
        throw new Error("Sync payload or JSON string is empty.");
      }

      const extracted = extractSyncPayloadFromString(trimmed);
      const tokenOrJson = extracted ?? trimmed;

      if (tokenOrJson.startsWith(SYNC_PAYLOAD_PREFIX)) {
        const encodedPart = tokenOrJson.slice(SYNC_PAYLOAD_PREFIX.length).trim();
        if (!encodedPart) {
          throw new Error("Invalid KEOA1 sync payload: missing encoded body.");
        }
        let decodedJson: unknown;
        try {
          const decodedText = decodeUtf8Base64Url(encodedPart);
          decodedJson = JSON.parse(decodedText);
        } catch (err) {
          throw new Error(
            `Failed to decode KEOA1 sync payload: ${
              err instanceof Error ? err.message : String(err)
            }`
          );
        }

        const candidateBundle = isPlainObject(decodedJson) && "bundle" in decodedJson
          ? decodedJson.bundle
          : decodedJson;

        if (!isValidPatientBundle(candidateBundle)) {
          throw new Error("Invalid patient bundle inside KEOA1 sync payload.");
        }

        const importedId = upsertSingleBundle(candidateBundle);
        commitLocalMutation();
        return {
          mode: "patient_bundle",
          importedPatientIds: [importedId],
          primaryPatientId: importedId,
        };
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(tokenOrJson);
      } catch (err) {
        throw new Error(
          `Invalid JSON sync input: ${
            err instanceof Error ? err.message : String(err)
          }`
        );
      }

      if (isValidStoredDatabase(parsed)) {
        const nextBundles: Record<string, PatientBundle> = {};
        const importedIds: string[] = [];
        for (const [id, bundle] of Object.entries(parsed.bundles)) {
          nextBundles[id] = deepClone({
            ...bundle,
            dailyLogs: sortLogsNewestFirst(bundle.dailyLogs),
          });
          importedIds.push(id);
        }
        db.bundles = nextBundles;
        commitLocalMutation();
        return {
          mode: "full_backup",
          importedPatientIds: importedIds,
          primaryPatientId: importedIds[0] ?? null,
        };
      }

      if (isPlainObject(parsed) && "bundle" in parsed) {
        const candidate = parsed.bundle;
        if (!isValidPatientBundle(candidate)) {
          throw new Error("Invalid bundle object in JSON wrapper.");
        }
        const importedId = upsertSingleBundle(candidate);
        commitLocalMutation();
        return {
          mode: "patient_bundle",
          importedPatientIds: [importedId],
          primaryPatientId: importedId,
        };
      }

      if (isValidPatientBundle(parsed)) {
        const importedId = upsertSingleBundle(parsed);
        commitLocalMutation();
        return {
          mode: "patient_bundle",
          importedPatientIds: [importedId],
          primaryPatientId: importedId,
        };
      }

      if (Array.isArray(parsed) && parsed.every(isValidPatientBundle)) {
        const importedIds = parsed.map((bundle) => upsertSingleBundle(bundle));
        commitLocalMutation();
        return {
          mode: "full_backup",
          importedPatientIds: importedIds,
          primaryPatientId: importedIds[0] ?? null,
        };
      }

      throw new Error(
        "Unrecognized sync payload or JSON backup format."
      );
    },

    async resetToSeedData(): Promise<void> {
      const seed = createSeedDatabase();
      seed.updatedAt = nextUpdatedAt(db.updatedAt);
      db = seed;
      commitLocalMutation();
    },

    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    dispose(): void {
      if (disposed) return;
      disposed = true;
      if (devBridgeInitTimer !== null) {
        clearTimeout(devBridgeInitTimer);
        devBridgeInitTimer = null;
      }
      listeners.clear();
      if (broadcastChannel) {
        try {
          broadcastChannel.close();
        } catch {
          // Ignore close errors
        }
        broadcastChannel = null;
      }
      if (eventSource) {
        try {
          eventSource.close();
        } catch {
          // Ignore close errors
        }
        eventSource = null;
      }
      if (
        typeof window !== "undefined" &&
        typeof window.removeEventListener === "function"
      ) {
        window.removeEventListener("storage", handleWindowStorage);
      }
    },
  };
}
