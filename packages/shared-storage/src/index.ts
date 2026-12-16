export type {
  PatientProfile,
  DailyLogRecord,
  PatientBundle,
  PatientOverview,
  CreatePatientInput,
  UpdatePatientInput,
  SavePTBaselineInput,
  SubmitDailyCheckInInput,
  ImportSyncResult,
  StoredDatabase,
  DataRepository,
} from "./repository";

export {
  computeAdherenceSummary,
  computeAdherence7dPct,
} from "./adherence";
export type { AdherenceSummary } from "./adherence";

export {
  createHistoryEntryFromBaseline,
  extractAssessmentHistory,
  buildMergedAssessmentHistory,
} from "./history";

export {
  getLocalDateString,
  getRelativeLocalDateString,
  parseLocalDateString,
  createSeedBundles,
  SEED_BUNDLES,
} from "./seedData";

export {
  DEFAULT_STORAGE_KEY,
  DEFAULT_CHANNEL_NAME,
  SYNC_PAYLOAD_PREFIX,
  encodeUtf8Base64Url,
  decodeUtf8Base64Url,
  extractSyncPayloadFromString,
  createLocalDataRepository,
} from "./localAdapter";
export type { LocalDataRepositoryOptions } from "./localAdapter";

export {
  SupabaseDataRepositoryStub,
  createSupabaseDataRepositoryStub,
} from "./supabaseAdapter.stub";
export type { SupabaseAdapterConfig } from "./supabaseAdapter.stub";

export {
  SupabaseDataRepository,
  createSupabaseDataRepository,
  createRepositoryFromEnv,
} from "./supabaseAdapter";
export type {
  StorageBackendMode,
  RepositoryEnvVars,
} from "./supabaseAdapter";

export { DataRepositoryProvider, useDataRepository } from "./context";
export type {
  DataRepositoryContextValue,
  DataRepositoryProviderProps,
} from "./context";
