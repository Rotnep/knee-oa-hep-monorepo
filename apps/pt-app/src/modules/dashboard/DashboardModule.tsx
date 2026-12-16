import * as React from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GitBranch,
  Pencil,
  Search,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { getConditionPlugin } from "@knee-oa/body-chart";
import type { AffectedSide } from "@knee-oa/core-engine";
import {
  getLocalDateString,
  useDataRepository,
  type PatientOverview,
} from "@knee-oa/shared-storage";
import {
  formatDisplayDate,
  getPainLevelMeta,
  t,
  type Language,
  type PatientStatusKey,
} from "@knee-oa/ui-tokens";
import {
  AcuteSwellingBadge,
  ClinicalBaselineBadges,
  StatusBadge,
  TierBadge,
} from "../../components/StatusBadge";
import type { PTModuleProps } from "../../types";
import {
  formatPatientChartCode,
  formatSafetyTriggerFactor,
} from "../../utils/clinicalFormatters";

type StatusFilter =
  | "ALL"
  | "LOCK_HEP"
  | "REFER_PT_REASSESS"
  | "PENDING_CHECKIN"
  | "CLEARED";

const STATUS_PRIORITY: Record<PatientStatusKey, number> = {
  LOCK_HEP: 0,
  REFER_PT_REASSESS: 1,
  PENDING_CHECKIN: 2,
  CLEARED: 3,
};

function getConditionDisplayName(
  conditionId: string,
  language: Language
): string {
  try {
    const plugin = getConditionPlugin(conditionId);
    return language === "th" ? plugin.name_th : plugin.name_en;
  } catch {
    return conditionId || "Knee OA";
  }
}

function formatAffectedSide(
  side: AffectedSide | null | undefined,
  language: Language
): string {
  if (!side) {
    return language === "th" ? "ยังไม่ระบุข้าง" : "Side not set";
  }
  switch (side) {
    case "left":
      return t(language, "pt.assess.side.left");
    case "right":
      return t(language, "pt.assess.side.right");
    case "bilateral":
      return t(language, "pt.assess.side.bilateral");
    default:
      return String(side);
  }
}

export function DashboardModule({
  activePatientId,
  onSelectPatient,
  onNavigate,
  onEditPatient,
  language,
}: PTModuleProps): React.ReactElement {
  const { listPatientOverviews, deletePatient, revision } = useDataRepository();

  const [overviews, setOverviews] = React.useState<PatientOverview[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("ALL");
  const [patientPendingDelete, setPatientPendingDelete] =
    React.useState<PatientOverview | null>(null);
  const [isDeleting, setIsDeleting] = React.useState<boolean>(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  const handleConfirmDelete = async (): Promise<void> => {
    if (!patientPendingDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const targetId = patientPendingDelete.patient.patient_id;
      await deletePatient(targetId);
      const remaining = overviews.filter(
        (ov) => ov.patient.patient_id !== targetId
      );
      setOverviews(remaining);
      if (activePatientId === targetId) {
        onSelectPatient(remaining[0]?.patient.patient_id ?? "");
      }
      setPatientPendingDelete(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : language === "th"
            ? "ไม่สามารถลบข้อมูลผู้ป่วยได้ กรุณาลองใหม่"
            : "Unable to delete patient. Please try again."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  React.useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      try {
        const list = await listPatientOverviews();
        if (!cancelled) {
          setOverviews(list);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [listPatientOverviews, revision]);

  const counts = React.useMemo(() => {
    let lock = 0;
    let refer = 0;
    let pending = 0;
    let cleared = 0;
    for (const ov of overviews) {
      if (ov.latestStatus === "LOCK_HEP") lock += 1;
      else if (ov.latestStatus === "REFER_PT_REASSESS") refer += 1;
      else if (ov.latestStatus === "CLEARED") cleared += 1;
      else pending += 1;
    }
    return {
      total: overviews.length,
      lock,
      refer,
      pending,
      cleared,
    };
  }, [overviews]);

  const filteredOverviews = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = overviews.filter((ov) => {
      if (statusFilter !== "ALL" && ov.latestStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;

      const condEn = getConditionDisplayName(
        ov.patient.condition_id || "knee_oa",
        "en"
      ).toLowerCase();
      const condTh = getConditionDisplayName(
        ov.patient.condition_id || "knee_oa",
        "th"
      ).toLowerCase();
      const chartCode = formatPatientChartCode(ov.patient.patient_id).toLowerCase();

      return (
        ov.patient.patient_id.toLowerCase().includes(q) ||
        chartCode.includes(q) ||
        ov.patient.full_name_th.toLowerCase().includes(q) ||
        ov.patient.full_name_en.toLowerCase().includes(q) ||
        (ov.patient.phone ?? "").toLowerCase().includes(q) ||
        condEn.includes(q) ||
        condTh.includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const pA = STATUS_PRIORITY[a.latestStatus] ?? 9;
      const pB = STATUS_PRIORITY[b.latestStatus] ?? 9;
      if (pA !== pB) return pA - pB;
      return a.patient.full_name_en.localeCompare(b.patient.full_name_en);
    });
  }, [overviews, searchQuery, statusFilter]);

  const todayYmd = getLocalDateString();

  const filterPills: Array<{
    key: StatusFilter;
    label: string;
    count: number;
    activeClass: string;
  }> = [
    {
      key: "ALL",
      label: language === "th" ? "ทั้งหมด" : "All Patients",
      count: counts.total,
      activeClass: "bg-[#0F172A] text-white border-[#0F172A]",
    },
    {
      key: "LOCK_HEP",
      label: language === "th" ? "งดฝึก (สัญญาณอันตราย)" : "Paused (Red Flag)",
      count: counts.lock,
      activeClass: "bg-[#DC2626] text-white border-[#DC2626]",
    },
    {
      key: "REFER_PT_REASSESS",
      label: language === "th" ? "รอประเมินซ้ำ" : "Reassessment",
      count: counts.refer,
      activeClass: "bg-[#D97706] text-white border-[#D97706]",
    },
    {
      key: "PENDING_CHECKIN",
      label: language === "th" ? "รอเช็กอาการวันนี้" : "Pending Check-In",
      count: counts.pending,
      activeClass: "bg-[#475569] text-white border-[#475569]",
    },
    {
      key: "CLEARED",
      label: language === "th" ? "พร้อมออกกำลังกาย" : "Cleared",
      count: counts.cleared,
      activeClass: "bg-[#059669] text-white border-[#059669]",
    },
  ];

  return (
    <div className="space-y-5" data-testid="pt-dashboard-module">
      {/* Page Title */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">
          {t(language, "pt.dashboard.title")}
        </h1>
        <p className="mt-0.5 text-[13.5px] text-[#475569]">
          {t(language, "pt.dashboard.subtitle")}
        </p>
      </div>

      {/* Summary KPI Cards (sub-counts sum to Total) */}
      <section
        aria-label={language === "th" ? "สรุปสถานะผู้ป่วยในคลินิก" : "Clinic Summary"}
        className="grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3 xl:grid-cols-5 xl:gap-4"
      >
        <button
          type="button"
          data-testid="pt-kpi-total"
          onClick={() => setStatusFilter("ALL")}
          className={`flex items-start justify-between rounded-xl border bg-white p-3.5 sm:p-4 text-left shadow-2xs hover:border-slate-300 cursor-pointer ${
            statusFilter === "ALL"
              ? "border-[#0D9488] ring-1 ring-[#0D9488]/20"
              : "border-[#E2E8F0]"
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#475569]">
              {t(language, "pt.dashboard.kpi.total")}
            </div>
            <div className="mt-1.5 text-2xl font-bold tabular-nums text-[#0F172A]">
              {counts.total}
            </div>
            <div className="mt-0.5 text-xs text-[#475569]">
              {language === "th" ? "ในโปรแกรมฟื้นฟู" : "Active caseload"}
            </div>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0D9488]/10 text-[#0D9488]">
            <Users className="h-4 w-4" />
          </div>
        </button>

        <button
          type="button"
          data-testid="pt-kpi-cleared"
          onClick={() =>
            setStatusFilter((prev) => (prev === "CLEARED" ? "ALL" : "CLEARED"))
          }
          className={`flex items-start justify-between rounded-xl border bg-white p-3.5 sm:p-4 text-left shadow-2xs hover:border-[#6EE7B7] cursor-pointer ${
            statusFilter === "CLEARED"
              ? "border-[#059669] ring-1 ring-[#059669]/25"
              : "border-[#E2E8F0]"
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#059669]">
              {t(language, "pt.dashboard.kpi.cleared")}
            </div>
            <div className="mt-1.5 text-2xl font-bold tabular-nums text-[#059669]">
              {counts.cleared}
            </div>
            <div className="mt-0.5 text-xs text-[#475569]">
              {language === "th"
                ? "ออกกำลังกายได้ตามแผน"
                : "Safe within ceiling"}
            </div>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#059669]">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </button>

        <button
          type="button"
          data-testid="pt-kpi-lock"
          onClick={() =>
            setStatusFilter((prev) => (prev === "LOCK_HEP" ? "ALL" : "LOCK_HEP"))
          }
          className={`flex items-start justify-between rounded-xl border bg-white p-3.5 sm:p-4 text-left shadow-2xs hover:border-[#FCA5A5] cursor-pointer ${
            statusFilter === "LOCK_HEP"
              ? "border-[#DC2626] ring-1 ring-[#DC2626]/25"
              : "border-[#E2E8F0]"
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#DC2626]">
              {t(language, "pt.dashboard.kpi.lock")}
            </div>
            <div className="mt-1.5 text-2xl font-bold tabular-nums text-[#DC2626]">
              {counts.lock}
            </div>
            <div className="mt-0.5 text-xs text-[#475569]">
              {language === "th"
                ? "ปวดรุนแรงหรือพบอาการเตือน"
                : "Pain ≥ 7 or red-flag signs"}
            </div>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#DC2626]">
            <ShieldAlert className="h-4 w-4" />
          </div>
        </button>

        <button
          type="button"
          data-testid="pt-kpi-refer"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "REFER_PT_REASSESS" ? "ALL" : "REFER_PT_REASSESS"
            )
          }
          className={`flex items-start justify-between rounded-xl border bg-white p-3.5 sm:p-4 text-left shadow-2xs hover:border-[#FCD34D] cursor-pointer ${
            statusFilter === "REFER_PT_REASSESS"
              ? "border-[#D97706] ring-1 ring-[#D97706]/25"
              : "border-[#E2E8F0]"
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#D97706]">
              {t(language, "pt.dashboard.kpi.refer")}
            </div>
            <div className="mt-1.5 text-2xl font-bold tabular-nums text-[#D97706]">
              {counts.refer}
            </div>
            <div className="mt-0.5 text-xs text-[#475569]">
              {language === "th"
                ? "พบอาการชาหรือปวดร้าวลงขา"
                : "Numbness or radiating pain"}
            </div>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFFBEB] text-[#D97706]">
            <AlertTriangle className="h-4 w-4" />
          </div>
        </button>

        <button
          type="button"
          data-testid="pt-kpi-pending"
          onClick={() =>
            setStatusFilter((prev) =>
              prev === "PENDING_CHECKIN" ? "ALL" : "PENDING_CHECKIN"
            )
          }
          className={`flex items-start justify-between rounded-xl border bg-white p-3.5 sm:p-4 text-left shadow-2xs hover:border-slate-300 cursor-pointer col-span-2 md:col-span-1 ${
            statusFilter === "PENDING_CHECKIN"
              ? "border-[#475569] ring-1 ring-[#475569]/25"
              : "border-[#E2E8F0]"
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#475569]">
              {language === "th" ? "รอเช็กอาการ" : "Pending Check-In"}
            </div>
            <div className="mt-1.5 text-2xl font-bold tabular-nums text-[#334155]">
              {counts.pending}
            </div>
            <div className="mt-0.5 text-xs text-[#475569]">
              {language === "th"
                ? "ยังไม่ได้ส่งบันทึกอาการ"
                : "Awaiting daily check-in"}
            </div>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#475569]">
            <Clock className="h-4 w-4" />
          </div>
        </button>
      </section>

      {/* Search Toolbar + Filter Pills + Vertical Patient Cards */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-2xs lg:p-5 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-6 border-b border-[#E2E8F0] pb-4">
          <div className="w-full lg:max-w-md">
            <label
              htmlFor="pt-dashboard-search"
              className="mb-1.5 block text-xs font-semibold text-[#475569]"
            >
              {language === "th"
                ? "กรองรายชื่อผู้ป่วยในตารางดูแล"
                : "Filter triage roster"}
            </label>
            <div className="relative flex items-center">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              />
              <input
                id="pt-dashboard-search"
                data-testid="pt-dashboard-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(language, "pt.dashboard.searchPlaceholder")}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pl-9 pr-9 text-[13px] font-medium text-[#0F172A] placeholder:font-normal placeholder:text-slate-400 focus:border-[#0D9488] focus:outline-none"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={
                    language === "th" ? "ล้างคำค้นหา" : "Clear search filter"
                  }
                  className="absolute right-2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div
            role="group"
            aria-label={language === "th" ? "ตัวกรองสถานะ" : "Status Filters"}
            className="flex flex-wrap items-center gap-2"
          >
            {filterPills.map((pill) => {
              const isSelected = statusFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  data-testid={`pt-filter-${pill.key}`}
                  aria-pressed={isSelected}
                  onClick={() => setStatusFilter(pill.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? pill.activeClass
                      : "border-[#E2E8F0] bg-white text-[#475569] hover:bg-slate-50 hover:text-[#0F172A]"
                  }`}
                >
                  <span>{pill.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-[#475569]"
                    }`}
                  >
                    {pill.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Vertical Patient Triage Card List */}
        {loading ? (
          <div
            role="status"
            aria-busy="true"
            aria-label={t(language, "common.loading")}
            data-testid="pt-dashboard-skeleton"
            className="space-y-3"
          >
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="animate-pulse rounded-xl border border-[#E2E8F0] bg-slate-50/70 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-48 rounded bg-slate-200" />
                    <div className="h-3 w-32 rounded bg-slate-200" />
                  </div>
                  <div className="h-6 w-24 rounded-full bg-slate-200" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="h-8 rounded bg-slate-200" />
                  <div className="h-8 rounded bg-slate-200" />
                  <div className="h-8 rounded bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredOverviews.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="text-sm font-medium text-[#0F172A]">
              {language === "th"
                ? "ไม่พบผู้ป่วยที่ตรงกับเงื่อนไขการค้นหา"
                : "No patients match the current search or filter."}
            </div>
            {(searchQuery || statusFilter !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("ALL");
                }}
                className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0D9488] hover:bg-teal-50/40"
              >
                {language === "th" ? "แสดงผู้ป่วยทั้งหมด" : "Reset filters"}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 xl:grid-cols-2 xl:gap-4">
            {filteredOverviews.map((ov) => {
              const { patient, baseline, latestLog } = ov;
              const isActiveRow = patient.patient_id === activePatientId;
              const primaryName =
                language === "th" ? patient.full_name_th : patient.full_name_en;
              const secondaryName =
                language === "th" ? patient.full_name_en : patient.full_name_th;
              const conditionName = getConditionDisplayName(
                patient.condition_id || "knee_oa",
                language
              );
              const sideLabel = formatAffectedSide(
                baseline?.affected_side,
                language
              );
              const hasAcuteSwelling = Boolean(
                latestLog?.checkin.acute_swelling_warmth
              );
              const rawTriggeredFactors =
                latestLog?.inference.safety_gate.triggered_factors ?? [];
              const triggers =
                rawTriggeredFactors.length > 0
                  ? rawTriggeredFactors.map((factor) =>
                      formatSafetyTriggerFactor(
                        factor,
                        latestLog?.checkin.nprs,
                        language
                      )
                    )
                  : language === "th"
                    ? latestLog?.inference.safety_gate.triggers_th ?? []
                    : latestLog?.inference.safety_gate.triggers_en ?? [];
              const nprs = latestLog?.checkin.nprs;
              const painMeta =
                typeof nprs === "number" ? getPainLevelMeta(nprs) : null;
              const chartCode = formatPatientChartCode(patient.patient_id);

              return (
                <article
                  key={patient.patient_id}
                  data-testid={`pt-triage-row-${patient.patient_id}`}
                  onClick={() => onSelectPatient(patient.patient_id)}
                  className={`rounded-xl border p-4 transition-colors cursor-pointer space-y-3.5 flex flex-col justify-between ${
                    isActiveRow
                      ? "border-[#0D9488] bg-[#0D9488]/[0.03] ring-1 ring-[#0D9488]/20"
                      : "border-[#E2E8F0] bg-white hover:border-slate-300"
                  }`}
                >
                  {/* Top Header: Patient Identity & Status Badges */}
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {isActiveRow && (
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#0D9488]"
                          />
                        )}
                        <h3 className="text-[15px] font-bold text-[#0F172A]">
                          {primaryName}
                        </h3>
                        {secondaryName && secondaryName !== primaryName && (
                          <span className="text-xs text-[#475569]">
                            ({secondaryName})
                          </span>
                        )}
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-[#475569]">
                          {chartCode}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#475569]">
                        <span>
                          {t(language, "common.ageYears", { age: patient.age })}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span>{conditionName}</span>
                        <span className="text-slate-300">•</span>
                        <span>{sideLabel}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <TierBadge
                        tier={baseline?.max_allowed_tier}
                        language={language}
                      />
                      <ClinicalBaselineBadges
                        baseline={baseline}
                        language={language}
                      />
                      <StatusBadge
                        status={ov.latestStatus}
                        language={language}
                      />
                      {hasAcuteSwelling && (
                        <AcuteSwellingBadge language={language} />
                      )}
                    </div>
                  </div>

                  {/* Active Clinical Trigger Note (if any) */}
                  {triggers.length > 0 && (
                    <div className="rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-medium text-red-900">
                      {triggers.join(" · ")}
                    </div>
                  )}

                  {/* Closely Related Paired Metrics: Pain + 7-Day Adherence */}
                  <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3">
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#475569]">
                        {t(language, "pt.dashboard.col.nprs")}
                        {latestLog
                          ? ` (${
                              latestLog.checkin.date === todayYmd
                                ? t(language, "common.today")
                                : formatDisplayDate(
                                    latestLog.checkin.date,
                                    language
                                  )
                            })`
                          : ""}
                      </div>
                      <div className="mt-1">
                        {typeof nprs === "number" && painMeta ? (
                          <span
                            style={{
                              backgroundColor: painMeta.bg,
                              color: painMeta.text,
                              borderColor: painMeta.border,
                            }}
                            className="inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-bold tabular-nums"
                          >
                            {nprs}/10
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {t(language, "pt.header.noCheckin")}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#475569]">
                        {t(language, "pt.dashboard.col.adherence")}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, Math.max(0, ov.adherence7dPct))}%`,
                              backgroundColor:
                                ov.adherence7dPct >= 75
                                  ? "#059669"
                                  : ov.adherence7dPct >= 40
                                    ? "#D97706"
                                    : "#94A3B8",
                            }}
                          />
                        </div>
                        <span className="text-xs font-bold tabular-nums text-[#0F172A]">
                          {ov.adherence7dPct}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions Row */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-testid={`btn-assess-${patient.patient_id}`}
                        onClick={() => {
                          onSelectPatient(patient.patient_id);
                          onNavigate("assessment", patient.patient_id);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D9488]/30 bg-[#0D9488]/10 px-3 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-[#0D9488]/20 cursor-pointer"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {language === "th" ? "ตรวจประเมิน" : "Assess"}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid={`btn-monitor-${patient.patient_id}`}
                        onClick={() => {
                          onSelectPatient(patient.patient_id);
                          onNavigate("patient-monitor", patient.patient_id);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 cursor-pointer"
                      >
                        <Activity className="h-3.5 w-3.5 shrink-0 text-[#475569]" />
                        <span>
                          {language === "th"
                            ? "รายงานอาการ"
                            : "Progress Report"}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid={`btn-audit-${patient.patient_id}`}
                        onClick={() => {
                          onSelectPatient(patient.patient_id);
                          onNavigate("decision-audit", patient.patient_id);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 cursor-pointer"
                      >
                        <GitBranch className="h-3.5 w-3.5 shrink-0 text-[#475569]" />
                        <span>
                          {language === "th"
                            ? "สรุปโปรแกรมฝึก"
                            : "Prescription Report"}
                        </span>
                      </button>

                      {onEditPatient && (
                        <button
                          type="button"
                          data-testid={`btn-edit-${patient.patient_id}`}
                          onClick={() => onEditPatient(patient)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5 shrink-0 text-[#475569]" />
                          <span>{language === "th" ? "แก้ไข" : "Edit"}</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      data-testid={`btn-delete-${patient.patient_id}`}
                      aria-label={
                        language === "th"
                          ? `ลบผู้ป่วย ${patient.full_name_th}`
                          : `Delete patient ${patient.full_name_en}`
                      }
                      title={
                        language === "th"
                          ? "ลบผู้ป่วยในการดูแล"
                          : "Remove patient"
                      }
                      onClick={() => {
                        setDeleteError(null);
                        setPatientPendingDelete(ov);
                      }}
                      className="inline-flex items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Delete Patient Confirmation Modal */}
      {patientPendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="pt-delete-patient-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => {
            if (!isDeleting) setPatientPendingDelete(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
                <Trash2 className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-[#0F172A]">
                  {language === "th"
                    ? "ยืนยันการลบผู้ป่วยในการดูแล"
                    : "Confirm Patient Removal"}
                </h2>
                <p className="mt-1.5 text-sm text-[#475569]">
                  {language === "th"
                    ? `ต้องการลบข้อมูลของ "${patientPendingDelete.patient.full_name_th}" (${formatPatientChartCode(
                        patientPendingDelete.patient.patient_id
                      )}) ออกจากระบบใช่หรือไม่?`
                    : `Remove "${patientPendingDelete.patient.full_name_en}" (${formatPatientChartCode(
                        patientPendingDelete.patient.patient_id
                      )}) from your clinic roster?`}
                </p>
                <p className="mt-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                  {language === "th"
                    ? "ผลประเมินร่างกายและประวัติบันทึกอาการรายวันทั้งหมดของผู้ป่วยรายนี้จะถูกลบถาวร"
                    : "All clinical baseline assessments and daily symptom logs for this patient will be permanently deleted."}
                </p>
                {deleteError && (
                  <p className="mt-2 text-xs font-medium text-[#DC2626]">
                    {deleteError}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                data-testid="btn-cancel-delete-patient"
                disabled={isDeleting}
                onClick={() => setPatientPendingDelete(null)}
                className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-slate-50 disabled:opacity-50"
              >
                {language === "th" ? "ยกเลิก" : "Cancel"}
              </button>
              <button
                type="button"
                data-testid="btn-confirm-delete-patient"
                disabled={isDeleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                <span>
                  {isDeleting
                    ? language === "th"
                      ? "กำลังลบ..."
                      : "Deleting..."
                    : language === "th"
                      ? "ยืนยันลบผู้ป่วย"
                      : "Delete Patient"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
