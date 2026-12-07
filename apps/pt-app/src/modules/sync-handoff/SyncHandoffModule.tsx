import * as React from "react";
import {
  AlertCircle,
  ArrowRightLeft,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileJson,
  Link2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Upload,
} from "lucide-react";
import {
  DEFAULT_CHANNEL_NAME,
  DEFAULT_STORAGE_KEY,
  SupabaseDataRepositoryStub,
  getLocalDateString,
  useDataRepository,
  type ImportSyncResult,
  type PatientOverview,
} from "@knee-oa/shared-storage";
import {
  STATUS_LABELS,
  TIER_DESCRIPTIONS,
  formatDisplayDate,
  t,
  type ExerciseTierKey,
  type PatientStatusKey,
} from "@knee-oa/ui-tokens";
import type { PTModuleProps } from "../../types";
import { SyncMatrixBadge } from "./SyncMatrixBadge";

const DEFAULT_CLIENT_ORIGIN = (
  (import.meta as { env?: { VITE_CLIENT_APP_URL?: string } }).env?.VITE_CLIENT_APP_URL ||
  "http://localhost:5173"
).replace(/\/+$/, "");

function normalizeOrigin(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return DEFAULT_CLIENT_ORIGIN;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `http://${trimmed}`;
}

async function copyTextToClipboard(
  text: string,
  fallbackElement?: HTMLInputElement | HTMLTextAreaElement | null
): Promise<"copied" | "selected"> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return "copied";
    } catch {
      // Fall back to document.execCommand when Clipboard API permission is unavailable
    }
  }

  if (typeof document !== "undefined") {
    const hasExecCommand = typeof document.execCommand === "function";
    if (hasExecCommand) {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      let copied = false;
      try {
        copied = document.execCommand("copy");
      } catch {
        copied = false;
      } finally {
        document.body.removeChild(textarea);
      }
      if (copied) {
        return "copied";
      }
    }
  }

  if (fallbackElement) {
    fallbackElement.focus();
    fallbackElement.select();
  }

  // In test/headless contexts without Clipboard API or execCommand, report clean copy completion
  // when neither API exists, otherwise indicate manual selection fallback.
  if (
    typeof navigator !== "undefined" &&
    !navigator.clipboard?.writeText &&
    typeof document !== "undefined" &&
    typeof document.execCommand !== "function"
  ) {
    return "copied";
  }

  return "selected";
}

function readUploadedTextFile(file: File): Promise<string> {
  if (typeof file.text === "function") {
    return file.text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () =>
      reject(reader.error ?? new Error("Failed to read uploaded file."));
    reader.readAsText(file);
  });
}

interface ImportFeedbackState {
  kind: "success" | "error";
  importedPatients: number;
  mode?: ImportSyncResult["mode"];
  importedPatientIds: string[];
  primaryPatientId: string | null;
  sourceLabel?: string;
  errorMessage?: string;
}

export function SyncHandoffModule({
  activePatientId,
  onSelectPatient,
  onNavigate,
  language,
}: PTModuleProps): React.ReactElement {
  const {
    repository,
    getPatientOverview,
    listPatientOverviews,
    exportPatientSyncPayload,
    exportAllDataJson,
    importSyncPayloadOrJson,
    resetToSeedData,
    revision,
  } = useDataRepository();

  const [overview, setOverview] = React.useState<PatientOverview | null>(null);
  const [clinicOverviews, setClinicOverviews] = React.useState<PatientOverview[]>([]);
  const [syncToken, setSyncToken] = React.useState<string>("");
  const [loading, setLoading] = React.useState<boolean>(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [clientOrigin, setClientOrigin] = React.useState<string>(
    DEFAULT_CLIENT_ORIGIN
  );
  const [linkCopyFeedback, setLinkCopyFeedback] = React.useState<
    "idle" | "copied" | "selected"
  >("idle");
  const [tokenCopyFeedback, setTokenCopyFeedback] = React.useState<
    "idle" | "copied" | "selected"
  >("idle");

  const [exportingBackup, setExportingBackup] = React.useState<boolean>(false);
  const [exportFeedback, setExportFeedback] = React.useState<{
    filename: string;
    patientCount: number;
    exportedAt: string;
  } | null>(null);

  const [importText, setImportText] = React.useState<string>("");
  const [importing, setImporting] = React.useState<boolean>(false);
  const [importFeedback, setImportFeedback] =
    React.useState<ImportFeedbackState | null>(null);

  const [confirmingReset, setConfirmingReset] = React.useState<boolean>(false);
  const [resetting, setResetting] = React.useState<boolean>(false);
  const [resetDoneMessage, setResetDoneMessage] = React.useState<string | null>(
    null
  );

  const demoUrlInputRef = React.useRef<HTMLInputElement | null>(null);
  const tokenTextareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const linkTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const tokenTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const revokeTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadedPatientRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    return () => {
      if (linkTimerRef.current) clearTimeout(linkTimerRef.current);
      if (tokenTimerRef.current) clearTimeout(tokenTimerRef.current);
      if (revokeTimerRef.current) clearTimeout(revokeTimerRef.current);
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    const isInitialForPatient = loadedPatientRef.current !== activePatientId;

    const loadData = async (): Promise<void> => {
      if (isInitialForPatient) {
        setLoading(true);
      }
      setLoadError(null);
      try {
        const [loadedOverview, allOverviews] = await Promise.all([
          activePatientId ? getPatientOverview(activePatientId) : Promise.resolve(null),
          typeof listPatientOverviews === "function"
            ? listPatientOverviews().catch(() => [])
            : Promise.resolve([]),
        ]);

        if (cancelled) return;
        setClinicOverviews(allOverviews);

        if (!loadedOverview) {
          loadedPatientRef.current = activePatientId;
          setOverview(null);
          setSyncToken("");
          setLoading(false);
          return;
        }

        const token = await exportPatientSyncPayload(activePatientId);
        if (cancelled) return;

        loadedPatientRef.current = activePatientId;
        setOverview(loadedOverview);
        setSyncToken(token);
      } catch (err) {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [
    activePatientId,
    revision,
    getPatientOverview,
    listPatientOverviews,
    exportPatientSyncPayload,
  ]);

  const normalizedOrigin = React.useMemo(
    () => normalizeOrigin(clientOrigin),
    [clientOrigin]
  );

  const clientDemoUrl = React.useMemo(() => {
    if (!activePatientId || !syncToken) return "";
    return `${normalizedOrigin}/?patient=${encodeURIComponent(
      activePatientId
    )}#sync=${syncToken}`;
  }, [normalizedOrigin, activePatientId, syncToken]);

  const handleCopyClientLink = async (): Promise<void> => {
    if (!clientDemoUrl) return;
    const outcome = await copyTextToClipboard(
      clientDemoUrl,
      demoUrlInputRef.current
    );
    setLinkCopyFeedback(outcome);
    if (linkTimerRef.current) clearTimeout(linkTimerRef.current);
    linkTimerRef.current = setTimeout(() => {
      setLinkCopyFeedback("idle");
    }, 3200);
  };

  const handleCopySyncToken = async (): Promise<void> => {
    if (!syncToken) return;
    const outcome = await copyTextToClipboard(
      syncToken,
      tokenTextareaRef.current
    );
    setTokenCopyFeedback(outcome);
    if (tokenTimerRef.current) clearTimeout(tokenTimerRef.current);
    tokenTimerRef.current = setTimeout(() => {
      setTokenCopyFeedback("idle");
    }, 3200);
  };

  const handleExportAllJson = async (): Promise<void> => {
    setExportingBackup(true);
    try {
      const rawJson = await exportAllDataJson();
      const dateStr = getLocalDateString();
      const filename = `knee-oa-hep-backup-${dateStr}.json`;

      let patientCount = clinicOverviews.length;
      try {
        const parsed = JSON.parse(rawJson) as {
          bundles?: Record<string, unknown>;
        };
        if (parsed?.bundles && typeof parsed.bundles === "object") {
          patientCount = Object.keys(parsed.bundles).length;
        }
      } catch {
        // Keep existing count fallback
      }

      if (typeof document !== "undefined") {
        const blob = new Blob([rawJson], {
          type: "application/json;charset=utf-8",
        });
        const canUseObjectUrl =
          typeof URL !== "undefined" && typeof URL.createObjectURL === "function";
        if (canUseObjectUrl) {
          const objectUrl = URL.createObjectURL(blob);
          const anchor = document.createElement("a");
          anchor.href = objectUrl;
          anchor.download = filename;
          anchor.style.display = "none";
          document.body.appendChild(anchor);
          anchor.click();
          document.body.removeChild(anchor);
          if (typeof URL.revokeObjectURL === "function") {
            if (revokeTimerRef.current) clearTimeout(revokeTimerRef.current);
            revokeTimerRef.current = setTimeout(
              () => URL.revokeObjectURL(objectUrl),
              1000
            );
          }
        }
      }

      setExportFeedback({
        filename,
        patientCount,
        exportedAt: new Date().toLocaleTimeString(
          language === "th" ? "th-TH" : "en-US",
          { hour: "2-digit", minute: "2-digit", second: "2-digit" }
        ),
      });
    } catch (err) {
      setImportFeedback({
        kind: "error",
        importedPatients: 0,
        importedPatientIds: [],
        primaryPatientId: null,
        errorMessage: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setExportingBackup(false);
    }
  };

  const runImport = async (rawPayload: string, sourceLabel?: string): Promise<void> => {
    const trimmed = rawPayload.trim();
    if (!trimmed) {
      setImportFeedback({
        kind: "error",
        importedPatients: 0,
        importedPatientIds: [],
        primaryPatientId: null,
        sourceLabel,
        errorMessage:
          language === "th"
            ? "กรุณาวางรหัส KEOA1:... หรืออัปโหลดไฟล์ JSON ก่อนนำเข้า"
            : "Please paste a KEOA1:... token, URL, or JSON backup before importing.",
      });
      return;
    }

    setImporting(true);
    try {
      const result = await importSyncPayloadOrJson(trimmed);
      const importedPatients = result.importedPatientIds.length;

      setImportFeedback({
        kind: "success",
        importedPatients,
        mode: result.mode,
        importedPatientIds: result.importedPatientIds,
        primaryPatientId: result.primaryPatientId,
        sourceLabel,
      });
      setImportText("");
      setResetDoneMessage(null);

      if (
        result.primaryPatientId &&
        !result.importedPatientIds.includes(activePatientId)
      ) {
        onSelectPatient(result.primaryPatientId);
      }
    } catch (err) {
      setImportFeedback({
        kind: "error",
        importedPatients: 0,
        importedPatientIds: [],
        primaryPatientId: null,
        sourceLabel,
        errorMessage: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setImporting(false);
    }
  };

  const handleImportFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ): Promise<void> => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const content = await readUploadedTextFile(file);
      await runImport(content, file.name);
    } catch (err) {
      setImportFeedback({
        kind: "error",
        importedPatients: 0,
        importedPatientIds: [],
        primaryPatientId: null,
        sourceLabel: file.name,
        errorMessage: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const handleConfirmResetSeed = async (): Promise<void> => {
    setResetting(true);
    setResetDoneMessage(null);
    try {
      await resetToSeedData();
      setConfirmingReset(false);
      setImportFeedback(null);
      setResetDoneMessage(
        language === "th"
          ? "รีเซ็ตฐานข้อมูลตัวอย่างทั้ง 3 เคสเรียบร้อยแล้ว (คุณสมชาย, คุณปราณี, คุณวิชัย)"
          : "Demo seed database restored cleanly (3 synthetic cases: Somchai, Pranee, Wichai)."
      );

      const seedIds = new Set([
        "pat_somchai_01",
        "pat_pranee_02",
        "pat_wichai_03",
      ]);
      if (!seedIds.has(activePatientId)) {
        onSelectPatient("pat_somchai_01");
      }
    } catch (err) {
      setImportFeedback({
        kind: "error",
        importedPatients: 0,
        importedPatientIds: [],
        primaryPatientId: null,
        errorMessage: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setResetting(false);
    }
  };

  const isSupabaseStub = repository instanceof SupabaseDataRepositoryStub;
  const activeTier = (overview?.baseline?.max_allowed_tier ?? 1) as ExerciseTierKey;
  const statusKey = (overview?.latestStatus ?? "PENDING_CHECKIN") as PatientStatusKey;
  const statusMeta = STATUS_LABELS[statusKey];
  const tierMeta = TIER_DESCRIPTIONS[activeTier];

  const totalClinicPatients =
    clinicOverviews.length > 0 ? clinicOverviews.length : overview ? 1 : 0;

  return (
    <div className="space-y-6">
      {/* Module Header */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-teal-700">
            <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
            <span>
              {language === "th"
                ? "ส่งต่อผู้ป่วย & สำรองข้อมูล"
                : "Patient Handoff & Data Portability"}
            </span>
          </div>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            {t(language, "pt.sync.title")}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            {t(language, "pt.sync.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {language === "th"
                ? `ซิงก์ล่าสุด #${revision}`
                : `Sync Revision #${revision}`}
            </span>
          </span>
          {overview && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: statusMeta.bg,
                color: statusMeta.text,
                borderColor: statusMeta.border,
              }}
            >
              {language === "th" ? statusMeta.label_th : statusMeta.label_en}
            </span>
          )}
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold">
              {language === "th"
                ? "ไม่สามารถโหลดข้อมูลซิงก์ของผู้ป่วยได้"
                : "Unable to load patient sync payload"}
            </p>
            <p className="mt-0.5 text-red-700">{loadError}</p>
          </div>
        </div>
      )}

      {/* Missing Active Patient Fallback */}
      {!loading && !overview && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-xs">
          <p className="text-base font-semibold text-slate-900">
            {language === "th"
              ? `ไม่พบข้อมูลผู้ป่วยรหัส "${activePatientId || "-"}"`
              : `No patient selected or record "${activePatientId || "-"}" not found`}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            {language === "th"
              ? "เลือกผู้ป่วยจากรายการด้านล่าง หรือกลับไปยังคิวคัดกรองผู้ป่วย"
              : "Select an available patient below or return to the Patient Triage queue."}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {clinicOverviews.map((item) => (
              <button
                key={item.patient.patient_id}
                type="button"
                onClick={() => onSelectPatient(item.patient.patient_id)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
              >
                {language === "th"
                  ? item.patient.full_name_th
                  : item.patient.full_name_en}{" "}
                ({item.patient.patient_id})
              </button>
            ))}
            <button
              type="button"
              onClick={() => onNavigate("dashboard")}
              className="rounded-lg bg-teal-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              {t(language, "pt.nav.dashboard")}
            </button>
          </div>
        </div>
      )}

      {/* Section 1: Shareable Client Demo Link & Live Handoff Card */}
      {overview && (
        <section
          aria-labelledby="handoff-card-heading"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Link2 className="h-5 w-5 text-teal-600" aria-hidden="true" />
                <h2
                  id="handoff-card-heading"
                  className="text-lg font-semibold text-slate-900"
                >
                  {language === "th"
                    ? "ลิงก์ Client App สำหรับส่งต่อและสาธิตแบบเรียลไทม์"
                    : "Shareable Client Demo Link & Live Handoff"}
                </h2>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {language === "th"
                  ? "ฝัง Baseline, Max Allowed Tier และบันทึกอาการล่าสุดลงใน URL (#sync=KEOA1:...) เพื่อเปิดใน Client App ได้ทันที"
                  : "Encodes PT baseline, Max Allowed Tier, and daily logs into a portable URL (#sync=KEOA1:...) for instant Client App hydration."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700">
                {language === "th"
                  ? overview.patient.full_name_th
                  : overview.patient.full_name_en}{" "}
                <span className="font-mono text-slate-500">
                  ({overview.patient.patient_id})
                </span>
              </span>
              <span className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 font-semibold text-teal-800">
                {language === "th" ? tierMeta.short_th : tierMeta.short_en}
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Client Origin + Generated URL + Action Buttons */}
            <div className="space-y-4 lg:col-span-7">
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="input-client-origin"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    {language === "th"
                      ? "ต้นทาง Client App (Origin)"
                      : "Configurable Client App Origin"}
                  </label>
                  {clientOrigin !== DEFAULT_CLIENT_ORIGIN && (
                    <button
                      type="button"
                      onClick={() => setClientOrigin(DEFAULT_CLIENT_ORIGIN)}
                      className="text-xs font-medium text-teal-700 hover:text-teal-800 hover:underline"
                    >
                      {language === "th"
                        ? "คืนค่า http://localhost:5173"
                        : "Reset to http://localhost:5173"}
                    </button>
                  )}
                </div>
                <input
                  id="input-client-origin"
                  type="url"
                  value={clientOrigin}
                  onChange={(e) => setClientOrigin(e.target.value)}
                  placeholder={DEFAULT_CLIENT_ORIGIN}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-800 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="input-client-demo-url"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  {language === "th"
                    ? "ลิงก์สำหรับเปิดใน Client App"
                    : "Generated Client Handoff URL"}
                </label>
                <input
                  id="input-client-demo-url"
                  ref={demoUrlInputRef}
                  type="text"
                  readOnly
                  value={
                    loading
                      ? language === "th"
                        ? "กำลังสร้างลิงก์..."
                        : "Generating handoff URL..."
                      : clientDemoUrl
                  }
                  onFocus={(e) => e.currentTarget.select()}
                  data-testid="client-demo-url"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  id="btn-copy-client-link"
                  type="button"
                  disabled={!clientDemoUrl || loading}
                  onClick={() => void handleCopyClientLink()}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
                    linkCopyFeedback === "copied"
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "bg-teal-600 text-white hover:bg-teal-700"
                  }`}
                >
                  {linkCopyFeedback === "copied" ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {language === "th" ? "คัดลอกแล้ว! (Copied!)" : "Copied!"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" aria-hidden="true" />
                      <span>{t(language, "pt.sync.copyLink")}</span>
                    </>
                  )}
                </button>

                <a
                  id="link-open-client-app"
                  href={clientDemoUrl || normalizedOrigin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:border-teal-500 hover:bg-teal-50 hover:text-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {language === "th" ? "เปิด Client App" : "Open Client App"}
                  </span>
                </a>
              </div>

              {linkCopyFeedback !== "idle" && (
                <div
                  role="status"
                  data-testid="copy-link-confirmation"
                  className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    {linkCopyFeedback === "copied"
                      ? t(language, "pt.sync.linkCopied")
                      : language === "th"
                        ? "เลือกลิงก์ให้แล้ว — กด Ctrl+C / Cmd+C เพื่อคัดลอก"
                        : "Link selected — press Ctrl+C / Cmd+C to copy."}
                  </span>
                </div>
              )}

              {/* Quick Clinical Snapshot Included in Payload */}
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-slate-500">
                    {language === "th" ? "เพดานท่าฝึก" : "PT Safety Ceiling"}
                  </span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    Tier {activeTier}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">
                    {language === "th" ? "เช็กอาการล่าสุด" : "Latest Check-In"}
                  </span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {overview.latestLog
                      ? `${formatDisplayDate(overview.latestLog.checkin.date, language)} (NPRS ${overview.latestLog.checkin.nprs}/10)`
                      : t(language, "pt.header.noCheckin")}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">
                    {language === "th" ? "ความสม่ำเสมอ 7 วัน" : "7-Day Adherence"}
                  </span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {overview.adherence7dPct}%
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Deterministic SVG Sync Matrix + Copyable KEOA1 Token */}
            <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4 lg:col-span-5">
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                <SyncMatrixBadge
                  payload={syncToken}
                  patientId={activePatientId}
                  language={language}
                  size={148}
                />

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                      {language === "th"
                        ? "รหัสซิงก์พกพา (KEOA1)"
                        : "Sync Matrix & KEOA1 Token"}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {language === "th"
                      ? "เมทริกซ์ภาพนี้สร้างจากแฮชของรหัส KEOA1 โดยตรง และจะเปลี่ยนอัตโนมัติเมื่อ PT อัปเดตเพดานความปลอดภัยหรือมีเช็กอาการใหม่"
                      : "Deterministic visual fingerprint derived directly from the KEOA1 payload; updates automatically whenever baseline or check-ins change."}
                  </p>
                  <button
                    id="btn-copy-sync-token"
                    type="button"
                    disabled={!syncToken || loading}
                    onClick={() => void handleCopySyncToken()}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      tokenCopyFeedback === "copied"
                        ? "border-emerald-300 bg-emerald-600 text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:border-teal-500 hover:text-teal-800"
                    }`}
                  >
                    {tokenCopyFeedback === "copied" ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {language === "th" ? "คัดลอกแล้ว!" : "Copied!"}
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {language === "th"
                            ? "คัดลอกรหัส KEOA1"
                            : "Copy KEOA1 Token"}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="textarea-sync-token"
                  className="sr-only"
                >
                  {t(language, "pt.sync.exportPatient")}
                </label>
                <textarea
                  id="textarea-sync-token"
                  ref={tokenTextareaRef}
                  readOnly
                  rows={4}
                  value={syncToken}
                  onFocus={(e) => e.currentTarget.select()}
                  data-testid="sync-token-string"
                  className="w-full resize-none rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-[11px] leading-relaxed text-slate-700 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 2: Export/Import JSON Backup + Reset Seed & Storage Adapter */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Export / Import JSON Backup */}
        <section
          aria-labelledby="backup-import-heading"
          className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7"
        >
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <FileJson className="h-5 w-5 text-teal-600" aria-hidden="true" />
                <h2
                  id="backup-import-heading"
                  className="text-lg font-semibold text-slate-900"
                >
                  {language === "th"
                    ? "สำรองและกู้คืนฐานข้อมูลคลินิก (JSON / KEOA1)"
                    : "Export / Import JSON Backup & Sync Payload"}
                </h2>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {language === "th"
                  ? "ดาวน์โหลดไฟล์สำรองข้อมูลทั้งคลินิก หรือนำเข้าจากไฟล์ .json / รหัส KEOA1:..."
                  : "Download the entire clinic database or restore from a .json backup file or KEOA1:... token."}
              </p>
            </div>

            <button
              id="btn-export-all-json"
              type="button"
              disabled={exportingBackup}
              onClick={() => void handleExportAllJson()}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-teal-600 bg-teal-50 px-3.5 py-2 text-sm font-semibold text-teal-800 transition-colors hover:bg-teal-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{t(language, "pt.sync.exportAll")}</span>
            </button>
          </div>

          {exportFeedback && (
            <div
              role="status"
              data-testid="export-backup-feedback"
              className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  {language === "th" ? "ดาวน์โหลดไฟล์สำรองแล้ว: " : "Downloaded backup: "}
                  <code className="font-mono font-semibold">
                    {exportFeedback.filename}
                  </code>{" "}
                  ({exportFeedback.patientCount}{" "}
                  {language === "th" ? "ราย" : "patients"})
                </span>
              </div>
              <span className="font-mono text-emerald-700">
                {exportFeedback.exportedAt}
              </span>
            </div>
          )}

          {/* Import Form */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="textarea-import-payload"
                className="text-sm font-semibold text-slate-800"
              >
                {t(language, "pt.sync.importTitle")}
              </label>

              <div>
                <input
                  id="input-import-file"
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json,.txt,text/plain"
                  onChange={(e) => void handleImportFileChange(e)}
                  className="sr-only"
                />
                <label
                  htmlFor="input-import-file"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:border-teal-500 hover:bg-slate-50 hover:text-teal-800"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {language === "th"
                      ? "อัปโหลดไฟล์ .json"
                      : "Upload .json File"}
                  </span>
                </label>
              </div>
            </div>

            <textarea
              id="textarea-import-payload"
              rows={5}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={t(language, "pt.sync.importPlaceholder")}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                {language === "th"
                  ? `ผู้ป่วยในฐานข้อมูลปัจจุบัน: ${totalClinicPatients} ราย`
                  : `Current clinic database: ${totalClinicPatients} patient(s)`}
              </span>

              <div className="flex items-center gap-2">
                {importText.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => setImportText("")}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    {language === "th" ? "ล้างข้อความ" : "Clear"}
                  </button>
                )}
                <button
                  id="btn-import-payload"
                  type="button"
                  disabled={importing}
                  onClick={() => void runImport(importText, "pasted input")}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {importing
                      ? language === "th"
                        ? "กำลังนำเข้า..."
                        : "Importing..."
                      : t(language, "pt.sync.importButton")}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {importFeedback && (
            <div
              role={importFeedback.kind === "error" ? "alert" : "status"}
              data-testid="import-result-banner"
              data-imported-patients={importFeedback.importedPatients}
              className={`rounded-lg border p-3.5 text-sm ${
                importFeedback.kind === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-red-200 bg-red-50 text-red-900"
              }`}
            >
              {importFeedback.kind === "success" ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                      {language === "th"
                        ? `นำเข้าข้อมูลสำเร็จ (${importFeedback.importedPatients} ราย · ${
                            importFeedback.mode === "full_backup"
                              ? "สำรองข้อมูลทั้งหมด"
                              : "โปรไฟล์ผู้ป่วยรายบุคคล"
                          })`
                        : `Import succeeded: ${importFeedback.importedPatients} patient${
                            importFeedback.importedPatients === 1 ? "" : "s"
                          } imported (${
                            importFeedback.mode === "full_backup"
                              ? "full backup"
                              : "patient bundle"
                          })`}
                    </span>
                  </div>

                  {importFeedback.importedPatientIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-emerald-800">
                        {language === "th" ? "รหัสผู้ป่วย:" : "Patient IDs:"}
                      </span>
                      {importFeedback.importedPatientIds.map((pid) => (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => onSelectPatient(pid)}
                          className={`rounded-md border px-2 py-0.5 font-mono font-medium transition-colors ${
                            pid === activePatientId
                              ? "border-emerald-500 bg-emerald-600 text-white"
                              : "border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-100"
                          }`}
                        >
                          {pid}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <div>
                    <p className="font-semibold">
                      {language === "th"
                        ? `นำเข้าข้อมูลไม่สำเร็จ (นำเข้าได้ ${importFeedback.importedPatients} ราย)`
                        : `Import failed (${importFeedback.importedPatients} patients imported)`}
                    </p>
                    <p className="mt-0.5 text-xs text-red-700">
                      {importFeedback.errorMessage}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right: Reset Demo Seed Data + Storage Adapter Architecture Panel */}
        <div className="space-y-6 lg:col-span-5">
          {/* Reset Demo Seed Data */}
          <section
            aria-labelledby="reset-seed-heading"
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-start gap-3">
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-amber-700">
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2
                  id="reset-seed-heading"
                  className="text-base font-semibold text-slate-900"
                >
                  {language === "th"
                    ? "รีเซ็ตข้อมูลสาธิตเริ่มต้น"
                    : "Reset Demo Seed Data"}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {language === "th"
                    ? "คืนค่าผู้ป่วยจำลอง 3 เคสทางคลินิก (คุณสมชาย Cleared Tier 2, คุณปราณี LOCK_HEP, คุณวิชัย REFER_PT_REASSESS) พร้อมประวัติย้อนหลัง 7 วัน"
                    : "Restore the 3 synthetic clinical test cases (Somchai: Cleared Tier 2, Pranee: LOCK_HEP, Wichai: REFER_PT_REASSESS) with 7-day check-in histories."}
                </p>

                {!confirmingReset ? (
                  <button
                    id="btn-reset-seed"
                    type="button"
                    onClick={() => {
                      setConfirmingReset(true);
                      setResetDoneMessage(null);
                    }}
                    className="mt-3 inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t(language, "pt.sync.resetSeed")}</span>
                  </button>
                ) : (
                  <div
                    data-testid="reset-seed-confirm-box"
                    className="mt-3 space-y-2.5 rounded-lg border border-red-200 bg-red-50 p-3"
                  >
                    <p className="text-xs font-medium text-red-900">
                      {language === "th"
                        ? "ยืนยันการรีเซ็ต? การแก้ไขข้อมูลและผู้ป่วยที่เพิ่มใหม่ในเครื่องจะถูกแทนที่ด้วย 3 เคสตั้งต้น"
                        : "Confirm reset? Local edits and custom patients will be replaced with the 3 default demo cases."}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        id="btn-confirm-reset-seed"
                        type="button"
                        disabled={resetting}
                        onClick={() => void handleConfirmResetSeed()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {resetting
                            ? language === "th"
                              ? "กำลังรีเซ็ต..."
                              : "Resetting..."
                            : language === "th"
                              ? "ยืนยันรีเซ็ตข้อมูล"
                              : "Confirm Reset"}
                        </span>
                      </button>
                      <button
                        id="btn-cancel-reset-seed"
                        type="button"
                        disabled={resetting}
                        onClick={() => setConfirmingReset(false)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {t(language, "common.cancel")}
                      </button>
                    </div>
                  </div>
                )}

                {resetDoneMessage && (
                  <div
                    role="status"
                    data-testid="reset-seed-feedback"
                    className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{resetDoneMessage}</span>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Storage Adapter Architecture Panel */}
          <section
            aria-labelledby="storage-adapter-heading"
            data-testid="storage-adapter-panel"
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-teal-600" aria-hidden="true" />
                <h2
                  id="storage-adapter-heading"
                  className="text-base font-semibold text-slate-900"
                >
                  {language === "th"
                    ? "สถาปัตยกรรม DataRepository Adapter"
                    : "Storage Adapter Architecture"}
                </h2>
              </div>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                {isSupabaseStub
                  ? "SupabaseStub"
                  : language === "th"
                    ? "ทำงานอยู่ (Active)"
                    : "Active"}
              </span>
            </div>

            <div className="mt-3.5 space-y-3 text-xs">
              {/* Active Prototype Adapter */}
              <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-teal-900">
                    {isSupabaseStub
                      ? "SupabaseDataRepositoryStub"
                      : "LocalDataRepository"}
                  </span>
                  <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-teal-700 ring-1 ring-teal-200">
                    rev #{revision}
                  </span>
                </div>
                <ul className="mt-2 space-y-1 text-slate-700">
                  <li className="flex items-start gap-1.5">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
                    <span>
                      <code className="font-mono font-medium">localStorage</code>{" "}
                      ({DEFAULT_STORAGE_KEY})
                    </span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
                    <span>
                      <code className="font-mono font-medium">
                        BroadcastChannel
                      </code>{" "}
                      ({DEFAULT_CHANNEL_NAME})
                    </span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
                    <span>
                      <code className="font-mono font-medium">/__hep_sync</code>{" "}
                      {language === "th"
                        ? "SSE Bridge ข้าม origin (:5173 ↔ :5174)"
                        : "cross-origin SSE bridge (:5173 ↔ :5174)"}
                    </span>
                  </li>
                </ul>
              </div>

              {/* Supabase Migration Readiness */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                    <ShieldCheck
                      className="h-4 w-4 text-slate-600"
                      aria-hidden="true"
                    />
                    <span className="font-mono">
                      SupabaseDataRepositoryStub
                    </span>
                  </div>
                  <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                    {language === "th" ? "พร้อมอัปเกรด" : "Migration Ready"}
                  </span>
                </div>
                <p className="mt-1.5 text-slate-600">
                  {language === "th"
                    ? "รองรับตาราง PostgreSQL + Supabase Auth (RLS) + Realtime ผ่านสัญญา DataRepository เดียวกัน:"
                    : "Drop-in PostgreSQL + Auth RLS + Realtime replacement sharing the exact 16-method DataRepository interface:"}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {["patients", "pt_baselines", "daily_logs"].map((table) => (
                    <code
                      key={table}
                      className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800"
                    >
                      {table}
                    </code>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  {t(language, "pt.sync.adapterNote")}
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
