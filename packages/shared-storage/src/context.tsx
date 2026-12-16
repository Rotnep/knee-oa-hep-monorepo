import * as React from "react";
import {
  createLocalDataRepository,
  extractSyncPayloadFromString,
} from "./localAdapter";
import type { DataRepository, ImportSyncResult } from "./repository";
import type { StorageBackendMode } from "./supabaseAdapter";

export interface DataRepositoryContextValue extends DataRepository {
  repository: DataRepository;
  storageMode: StorageBackendMode;
  importedPatientId: string | null;
  importError: string | null;
  isImportingSync: boolean;
  revision: number;
  clearImportedPatientId: () => void;
}

export interface DataRepositoryProviderProps {
  repository?: DataRepository;
  children?: React.ReactNode;
  onSyncImported?: (result: ImportSyncResult) => void;
  onSyncError?: (error: Error) => void;
}

const DataRepositoryContext =
  React.createContext<DataRepositoryContextValue | null>(null);

let defaultLocalRepoSingleton: DataRepository | null = null;

function getDefaultRepository(): DataRepository {
  if (!defaultLocalRepoSingleton) {
    defaultLocalRepoSingleton = createLocalDataRepository();
  }
  return defaultLocalRepoSingleton;
}

function findSyncTokenFromWindowLocation(): string | null {
  if (typeof window === "undefined" || !window.location) {
    return null;
  }
  const hash = window.location.hash ?? "";
  if (hash) {
    const fromHash = extractSyncPayloadFromString(hash);
    if (fromHash) return fromHash;
  }
  const search = window.location.search ?? "";
  if (search) {
    const fromSearch = extractSyncPayloadFromString(search);
    if (fromSearch) return fromSearch;
  }
  return null;
}

export function DataRepositoryProvider({
  repository,
  children,
  onSyncImported,
  onSyncError,
}: DataRepositoryProviderProps): React.ReactElement {
  const activeRepository = React.useMemo(
    () => repository ?? getDefaultRepository(),
    [repository]
  );

  const [revision, setRevision] = React.useState<number>(0);
  const [importedPatientId, setImportedPatientId] = React.useState<string | null>(
    null
  );
  const [importError, setImportError] = React.useState<string | null>(null);
  const [isImportingSync, setIsImportingSync] = React.useState<boolean>(false);

  const onSyncImportedRef = React.useRef(onSyncImported);
  onSyncImportedRef.current = onSyncImported;
  const onSyncErrorRef = React.useRef(onSyncError);
  onSyncErrorRef.current = onSyncError;

  React.useEffect(() => {
    const unsubscribe = activeRepository.subscribe(() => {
      setRevision((prev) => prev + 1);
    });
    return () => {
      unsubscribe();
    };
  }, [activeRepository]);

  React.useEffect(() => {
    let cancelled = false;

    const runUrlSyncImport = async (): Promise<void> => {
      const syncToken = findSyncTokenFromWindowLocation();
      if (!syncToken) return;

      setIsImportingSync(true);
      setImportError(null);
      try {
        const result = await activeRepository.importSyncPayloadOrJson(syncToken);
        if (cancelled) return;
        setImportedPatientId(result.primaryPatientId);
        onSyncImportedRef.current?.(result);
      } catch (err) {
        if (cancelled) return;
        const error = err instanceof Error ? err : new Error(String(err));
        setImportError(error.message);
        onSyncErrorRef.current?.(error);
      } finally {
        if (!cancelled) {
          setIsImportingSync(false);
        }
      }
    };

    void runUrlSyncImport();

    const handleHashChange = (): void => {
      void runUrlSyncImport();
    };

    if (
      typeof window !== "undefined" &&
      typeof window.addEventListener === "function"
    ) {
      window.addEventListener("hashchange", handleHashChange);
    }

    return () => {
      cancelled = true;
      if (
        typeof window !== "undefined" &&
        typeof window.removeEventListener === "function"
      ) {
        window.removeEventListener("hashchange", handleHashChange);
      }
    };
  }, [activeRepository]);

  const clearImportedPatientId = React.useCallback(() => {
    setImportedPatientId(null);
    setImportError(null);
  }, []);

  const storageMode: StorageBackendMode =
    (activeRepository as { backendMode?: StorageBackendMode }).backendMode ===
    "supabase"
      ? "supabase"
      : "local";

  const value = React.useMemo<DataRepositoryContextValue>(
    () => ({
      repository: activeRepository,
      storageMode,
      importedPatientId,
      importError,
      isImportingSync,
      revision,
      clearImportedPatientId,
      listPatients: () => activeRepository.listPatients(),
      getPatient: (patientId) => activeRepository.getPatient(patientId),
      createPatient: (input) => activeRepository.createPatient(input),
      updatePatient: (patientId, patch) =>
        activeRepository.updatePatient(patientId, patch),
      deletePatient: (patientId) => activeRepository.deletePatient(patientId),
      getPTBaseline: (patientId) => activeRepository.getPTBaseline(patientId),
      savePTBaseline: (baseline) => activeRepository.savePTBaseline(baseline),
      submitDailyCheckIn: (input) => activeRepository.submitDailyCheckIn(input),
      toggleExerciseCompletion: (patientId, date, exerciseId, completed) =>
        activeRepository.toggleExerciseCompletion(
          patientId,
          date,
          exerciseId,
          completed
        ),
      listDailyLogs: (patientId, options) =>
        activeRepository.listDailyLogs(patientId, options),
      getTodayLog: (patientId, date) =>
        activeRepository.getTodayLog(patientId, date),
      getPatientOverview: (patientId, referenceDate) =>
        activeRepository.getPatientOverview(patientId, referenceDate),
      listPatientOverviews: (referenceDate) =>
        activeRepository.listPatientOverviews(referenceDate),
      exportAllDataJson: () => activeRepository.exportAllDataJson(),
      exportPatientSyncPayload: (patientId) =>
        activeRepository.exportPatientSyncPayload(patientId),
      importSyncPayloadOrJson: (raw) =>
        activeRepository.importSyncPayloadOrJson(raw),
      resetToSeedData: () => activeRepository.resetToSeedData(),
      subscribe: (listener) => activeRepository.subscribe(listener),
    }),
    [
      activeRepository,
      importedPatientId,
      importError,
      isImportingSync,
      revision,
      clearImportedPatientId,
    ]
  );

  return (
    <DataRepositoryContext.Provider value={value}>
      {children}
    </DataRepositoryContext.Provider>
  );
}

export function useDataRepository(): DataRepositoryContextValue {
  const ctx = React.useContext(DataRepositoryContext);
  if (!ctx) {
    throw new Error(
      "useDataRepository() must be used inside a <DataRepositoryProvider>."
    );
  }
  return ctx;
}
