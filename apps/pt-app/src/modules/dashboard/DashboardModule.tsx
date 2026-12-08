import * as React from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  GitBranch,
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
  STATUS_LABELS,
  t,
  type Language,
  type PatientStatusKey,
} from "@knee-oa/ui-tokens";
import {
  AcuteSwellingBadge,
  StatusBadge,
  TierBadge,
} from "../../components/StatusBadge";
import type { PTModuleProps } from "../../types";

type StatusFilter = "ALL" | "LOCK_HEP" | "REFER_PT_REASSESS" | "CLEARED";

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
    let cleared = 0;
    for (const ov of overviews) {
      if (ov.latestStatus === "LOCK_HEP") lock += 1;
      else if (ov.latestStatus === "REFER_PT_REASSESS") refer += 1;
      else if (ov.latestStatus === "CLEARED") cleared += 1;
    }
    return {
      total: overviews.length,
      lock,
      refer,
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

      return (
        ov.patient.patient_id.toLowerCase().includes(q) ||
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
      label: language === "th" ? "ALL (ทั้งหมด)" : "ALL",
      count: counts.total,
      activeClass: "bg-[#0F172A] text-white border-[#0F172A]",
    },
    {
      key: "LOCK_HEP",
      label: "LOCK_HEP",
      count: counts.lock,
      activeClass: "bg-[#DC2626] text-white border-[#DC2626]",
    },
    {
      key: "REFER_PT_REASSESS",
      label: "REFER_PT_REASSESS",
      count: counts.refer,
      activeClass: "bg-[#D97706] text-white border-[#D97706]",
    },
    {
      key: "CLEARED",
      label: "CLEARED",
      count: counts.cleared,
      activeClass: "bg-[#059669] text-white border-[#059669]",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">
            {t(language, "pt.dashboard.title")}
          </h1>
          <p className="text-[13.5px] text-[#475569]">
            {t(language, "pt.dashboard.subtitle")}
          </p>
        </div>
      </div>

      {/* Top 4 KPI Summary Cards */}
      <section
        aria-label={language === "th" ? "ตัวชี้วัดภาพรวมคลินิก" : "Clinic KPI Summary"}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <button
          type="button"
          data-testid="pt-kpi-total"
          onClick={() => setStatusFilter("ALL")}
          className={`flex items-start justify-between rounded-xl border bg-white p-4 text-left shadow-2xs hover:border-slate-300 ${
            statusFilter === "ALL"
              ? "border-[#0D9488] ring-1 ring-[#0D9488]/20"
              : "border-[#E2E8F0]"
          }`}
        >
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
              {t(language, "pt.dashboard.kpi.total")}
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-[#0F172A]">
              {counts.total}
            </div>
            <div className="mt-1 text-xs text-[#475569]">
              {language === "th"
                ? "ผู้ป่วยในโปรแกรม HEP"
                : "Enrolled in Knee OA HEP"}
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0D9488]/10 text-[#0D9488]">
            <Users className="h-5 w-5" />
          </div>
        </button>

        <button
          type="button"
          data-testid="pt-kpi-lock"
          onClick={() =>
            setStatusFilter((prev) => (prev === "LOCK_HEP" ? "ALL" : "LOCK_HEP"))
          }
          className={`flex items-start justify-between rounded-xl border bg-white p-4 text-left shadow-2xs hover:border-[#FCA5A5] ${
            statusFilter === "LOCK_HEP"
              ? "border-[#DC2626] ring-1 ring-[#DC2626]/25"
              : "border-[#E2E8F0]"
          }`}
        >
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-[#DC2626]">
              {t(language, "pt.dashboard.kpi.lock")}
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-[#DC2626]">
              {counts.lock}
            </div>
            <div className="mt-1 text-xs text-[#475569]">
              {language === "th"
                ? "งดฝึกทันที (NPRS ≥ 7 หรือ Red Flag)"
                : "Urgent hold (NPRS ≥ 7 or red flag)"}
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#DC2626]">
            <ShieldAlert className="h-5 w-5" />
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
          className={`flex items-start justify-between rounded-xl border bg-white p-4 text-left shadow-2xs hover:border-[#FCD34D] ${
            statusFilter === "REFER_PT_REASSESS"
              ? "border-[#D97706] ring-1 ring-[#D97706]/25"
              : "border-[#E2E8F0]"
          }`}
        >
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-[#D97706]">
              {t(language, "pt.dashboard.kpi.refer")}
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-[#D97706]">
              {counts.refer}
            </div>
            <div className="mt-1 text-xs text-[#475569]">
              {language === "th"
                ? "REFER_PT_REASSESS (ชา / ร้าวลงขา)"
                : "REFER_PT_REASSESS (neuro screen)"}
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFFBEB] text-[#D97706]">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </button>

        <button
          type="button"
          data-testid="pt-kpi-cleared"
          onClick={() =>
            setStatusFilter((prev) => (prev === "CLEARED" ? "ALL" : "CLEARED"))
          }
          className={`flex items-start justify-between rounded-xl border bg-white p-4 text-left shadow-2xs hover:border-[#6EE7B7] ${
            statusFilter === "CLEARED"
              ? "border-[#059669] ring-1 ring-[#059669]/25"
              : "border-[#E2E8F0]"
          }`}
        >
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-[#059669]">
              {t(language, "pt.dashboard.kpi.cleared")}
            </div>
            <div className="mt-2 text-2xl font-bold tabular-nums text-[#059669]">
              {counts.cleared}
            </div>
            <div className="mt-1 text-xs text-[#475569]">
              {language === "th"
                ? "CLEARED · ฝึกได้ปลอดภัยตาม Tier"
                : "CLEARED · Safe within Tier ceiling"}
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#059669]">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </button>
      </section>

      {/* Triage Queue Card */}
      <section className="rounded-xl border border-[#E2E8F0] bg-white shadow-2xs overflow-hidden">
        {/* Toolbar: Search + Status Filter Pills */}
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="pt-dashboard-search"
              data-testid="pt-dashboard-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(language, "pt.dashboard.searchPlaceholder")}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-8 text-[13.5px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D9488] focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label={language === "th" ? "ล้างการค้นหา" : "Clear search"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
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
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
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

        {/* Queue Table */}
        {loading ? (
          <div className="p-8 text-center text-sm text-[#475569]">
            {t(language, "common.loading")}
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
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] lg:min-w-0 border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                  <th className="px-2.5 py-3">
                    {t(language, "pt.dashboard.col.patient")}
                  </th>
                  <th className="px-2.5 py-3">
                    {language === "th"
                      ? "กลุ่มอาการ & ข้างที่เป็น"
                      : "Condition & Side"}
                  </th>
                  <th className="px-2.5 py-3">
                    {t(language, "pt.dashboard.col.status")}
                  </th>
                  <th className="px-2.5 py-3">
                    {t(language, "pt.dashboard.col.nprs")}
                  </th>
                  <th className="px-2.5 py-3">
                    {t(language, "pt.dashboard.col.lastCheckin")}
                  </th>
                  <th className="px-2.5 py-3">
                    {t(language, "pt.dashboard.col.adherence")}
                  </th>
                  <th className="px-2.5 py-3">
                    {t(language, "pt.dashboard.col.ceiling")}
                  </th>
                  <th className="px-2.5 py-3 text-right">
                    {t(language, "pt.dashboard.col.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                {filteredOverviews.map((ov) => {
                  const { patient, baseline, latestLog } = ov;
                  const isActiveRow = patient.patient_id === activePatientId;
                  const primaryName =
                    language === "th"
                      ? patient.full_name_th
                      : patient.full_name_en;
                  const secondaryName =
                    language === "th"
                      ? patient.full_name_en
                      : patient.full_name_th;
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
                  const triggers =
                    language === "th"
                      ? latestLog?.inference.safety_gate.triggers_th ?? []
                      : latestLog?.inference.safety_gate.triggers_en ?? [];
                  const statusMeta =
                    STATUS_LABELS[ov.latestStatus] ??
                    STATUS_LABELS.PENDING_CHECKIN;
                  const statusSubLabel =
                    language === "th" ? statusMeta.label_th : statusMeta.label_en;
                  const nprs = latestLog?.checkin.nprs;
                  const painMeta =
                    typeof nprs === "number" ? getPainLevelMeta(nprs) : null;

                  return (
                    <tr
                      key={patient.patient_id}
                      data-testid={`pt-triage-row-${patient.patient_id}`}
                      onClick={() => onSelectPatient(patient.patient_id)}
                      className={`cursor-pointer transition-colors ${
                        isActiveRow
                          ? "bg-[#0D9488]/[0.04]"
                          : "hover:bg-slate-50/80"
                      }`}
                    >
                      {/* Patient Name & ID */}
                      <td className="px-2.5 py-3 align-top">
                        <div className="flex items-start gap-2">
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              isActiveRow ? "bg-[#0D9488]" : "bg-transparent"
                            }`}
                          />
                          <div className="min-w-0 max-w-[165px]">
                            <div className="font-semibold text-[#0F172A]">
                              {primaryName}
                            </div>
                            {secondaryName && secondaryName !== primaryName && (
                              <div className="text-xs text-[#475569]">
                                {secondaryName}
                              </div>
                            )}
                            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#475569]">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[#475569]">
                                {patient.patient_id}
                              </span>
                              <span className="whitespace-nowrap">
                                {t(language, "common.ageYears", {
                                  age: patient.age,
                                })}
                                {patient.sex ? ` · ${patient.sex}` : ""}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Condition & Affected Side */}
                      <td className="px-2.5 py-3 align-top">
                        <div className="max-w-[135px]">
                          <div className="font-medium leading-snug text-[#0F172A]">
                            {conditionName}
                          </div>
                          <div className="mt-0.5 text-xs text-[#475569]">
                            {sideLabel}
                          </div>
                        </div>
                      </td>

                      {/* Safety Status + Acute Swelling */}
                      <td className="px-2.5 py-3 align-top">
                        <div className="flex max-w-[180px] flex-col items-start gap-1">
                          <StatusBadge
                            status={ov.latestStatus}
                            language={language}
                            showLabel={false}
                          />
                          <span className="text-[11px] font-medium leading-snug text-[#475569]">
                            {statusSubLabel}
                          </span>
                          {hasAcuteSwelling && (
                            <AcuteSwellingBadge language={language} />
                          )}
                          {triggers.length > 0 && (
                            <div className="text-[11px] leading-snug text-[#475569]">
                              {triggers[0]}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Latest Daily NPRS */}
                      <td className="px-2.5 py-3 align-top">
                        {typeof nprs === "number" && painMeta ? (
                          <span
                            style={{
                              backgroundColor: painMeta.bg,
                              color: painMeta.text,
                              borderColor: painMeta.border,
                            }}
                            className="inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-bold tabular-nums"
                          >
                            {nprs}/10
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>

                      {/* Last Check-In Date */}
                      <td className="px-2.5 py-3 align-top">
                        {latestLog ? (
                          <div className="whitespace-nowrap">
                            <div className="font-medium text-[#0F172A]">
                              {formatDisplayDate(
                                latestLog.checkin.date,
                                language
                              )}
                            </div>
                            {latestLog.checkin.date === todayYmd && (
                              <div className="text-[11px] font-medium text-[#0D9488]">
                                {t(language, "common.today")}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {t(language, "pt.header.noCheckin")}
                          </span>
                        )}
                      </td>

                      {/* 7-Day Adherence % */}
                      <td className="px-2.5 py-3 align-top">
                        <div className="w-16 space-y-1">
                          <div className="flex items-center justify-between text-xs font-semibold tabular-nums text-[#0F172A]">
                            <span>{ov.adherence7dPct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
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
                        </div>
                      </td>

                      {/* Current Max Allowed Tier */}
                      <td className="px-2.5 py-3 align-top">
                        <TierBadge
                          tier={baseline?.max_allowed_tier}
                          language={language}
                        />
                      </td>

                      {/* Quick Action Buttons */}
                      <td
                        className="px-2.5 py-3 align-top text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            data-testid={`btn-assess-${patient.patient_id}`}
                            onClick={() => {
                              onSelectPatient(patient.patient_id);
                              onNavigate("assessment", patient.patient_id);
                            }}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#0D9488]/30 bg-[#0D9488]/10 px-2 py-1 text-xs font-semibold text-[#0F766E] hover:bg-[#0D9488]/20"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
                            <span>{language === "th" ? "ประเมิน" : "Assess"}</span>
                          </button>

                          <button
                            type="button"
                            data-testid={`btn-monitor-${patient.patient_id}`}
                            onClick={() => {
                              onSelectPatient(patient.patient_id);
                              onNavigate("patient-monitor", patient.patient_id);
                            }}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                          >
                            <Activity className="h-3.5 w-3.5 shrink-0 text-[#475569]" />
                            <span>
                              {language === "th" ? "ติดตาม" : "Monitor"}
                            </span>
                          </button>

                          <button
                            type="button"
                            data-testid={`btn-audit-${patient.patient_id}`}
                            onClick={() => {
                              onSelectPatient(patient.patient_id);
                              onNavigate("decision-audit", patient.patient_id);
                            }}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#E2E8F0] bg-white px-2 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                          >
                            <GitBranch className="h-3.5 w-3.5 shrink-0 text-[#475569]" />
                            <span>Audit</span>
                          </button>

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
                            className="inline-flex items-center justify-center rounded-md border border-[#FECACA] bg-[#FEF2F2] p-1.5 text-[#DC2626] hover:bg-[#FEE2E2]"
                          >
                            <Trash2 className="h-3.5 w-3.5 shrink-0" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
                    ? `ต้องการลบข้อมูลของ "${patientPendingDelete.patient.full_name_th}" (${patientPendingDelete.patient.patient_id}) ออกจากระบบใช่หรือไม่?`
                    : `Remove "${patientPendingDelete.patient.full_name_en}" (${patientPendingDelete.patient.patient_id}) from your clinic roster?`}
                </p>
                <p className="mt-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                  {language === "th"
                    ? "ผลประเมินร่างกาย (PT Baseline) และประวัติบันทึกอาการรายวันทั้งหมดของผู้ป่วยรายนี้จะถูกลบถาวร"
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
