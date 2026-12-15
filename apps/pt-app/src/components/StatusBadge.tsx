import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  HeartPulse,
  Lock,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import {
  evaluateVitalSigns,
  type ExerciseTier,
  type PTBaselineAssessment,
} from "@knee-oa/core-engine";
import {
  STATUS_LABELS,
  TIER_DESCRIPTIONS,
  type Language,
  type PatientStatusKey,
} from "@knee-oa/ui-tokens";

export interface StatusBadgeProps {
  status: PatientStatusKey;
  language: Language;
  showLabel?: boolean;
  size?: "sm" | "md";
}

const STATUS_STYLE: Record<
  PatientStatusKey,
  {
    bg: string;
    border: string;
    text: string;
    dot: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  LOCK_HEP: {
    bg: "bg-[#FEF2F2]",
    border: "border-[#FCA5A5]",
    text: "text-[#DC2626]",
    dot: "bg-[#DC2626]",
    Icon: ShieldAlert,
  },
  REFER_PT_REASSESS: {
    bg: "bg-[#FFFBEB]",
    border: "border-[#FCD34D]",
    text: "text-[#D97706]",
    dot: "bg-[#D97706]",
    Icon: AlertTriangle,
  },
  CLEARED: {
    bg: "bg-[#ECFDF5]",
    border: "border-[#6EE7B7]",
    text: "text-[#059669]",
    dot: "bg-[#059669]",
    Icon: CheckCircle2,
  },
  PENDING_CHECKIN: {
    bg: "bg-[#F1F5F9]",
    border: "border-[#CBD5E1]",
    text: "text-[#475569]",
    dot: "bg-[#64748B]",
    Icon: Clock,
  },
};

export function StatusBadge({
  status,
  language,
  showLabel = true,
  size = "sm",
}: StatusBadgeProps): React.ReactElement {
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.PENDING_CHECKIN;
  const meta = STATUS_LABELS[status] ?? STATUS_LABELS.PENDING_CHECKIN;
  const Icon = style.Icon;
  const localizedLabel = language === "th" ? meta.label_th : meta.label_en;

  const sizeClass =
    size === "md"
      ? "px-2.5 py-1 text-xs gap-1.5"
      : "px-2 py-0.5 text-[11px] gap-1";

  return (
    <span
      data-status={status}
      title={localizedLabel}
      className={`inline-flex items-center rounded-full border font-semibold whitespace-nowrap ${sizeClass} ${style.bg} ${style.border} ${style.text}`}
    >
      <Icon className={size === "md" ? "h-3.5 w-3.5 shrink-0" : "h-3 w-3 shrink-0"} />
      <span>{localizedLabel}</span>
    </span>
  );
}

export interface TierBadgeProps {
  tier: ExerciseTier | null | undefined;
  language: Language;
  size?: "sm" | "md";
}

const TIER_STYLES: Record<ExerciseTier, string> = {
  1: "bg-slate-100 text-slate-800 border-slate-300",
  2: "bg-teal-50 text-teal-800 border-teal-200",
  3: "bg-emerald-50 text-emerald-800 border-emerald-200",
  4: "bg-sky-50 text-sky-800 border-sky-200",
};

export function TierBadge({
  tier,
  language,
  size = "sm",
}: TierBadgeProps): React.ReactElement {
  const sizeClass =
    size === "md"
      ? "px-2.5 py-1 text-xs"
      : "px-2 py-0.5 text-[11px]";

  if (!tier) {
    return (
      <span
        className={`inline-flex items-center rounded-md border border-slate-200 bg-slate-50 font-medium text-slate-500 whitespace-nowrap ${sizeClass}`}
      >
        {language === "th" ? "ยังไม่กำหนดระดับ" : "Ceiling not set"}
      </span>
    );
  }

  const tierInfo = TIER_DESCRIPTIONS[tier];
  const titleText = language === "th" ? tierInfo.title_th : tierInfo.title_en;

  return (
    <span
      title={titleText}
      className={`inline-flex items-center gap-1 rounded-md border font-semibold whitespace-nowrap ${sizeClass} ${TIER_STYLES[tier]}`}
    >
      <span>{language === "th" ? `ระดับ ${tier}` : `Tier ${tier}`}</span>
    </span>
  );
}

export function AcuteSwellingBadge({
  language,
}: {
  language: Language;
}): React.ReactElement {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-[#FCA5A5] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-medium text-[#DC2626] whitespace-nowrap"
      title={
        language === "th"
          ? "ผู้ป่วยรายงานอาการเข่าบวม แดง หรืออุ่นร้อน"
          : "Patient reported acute joint swelling or warmth"
      }
    >
      <Flame className="h-3 w-3 shrink-0" />
      <span>{language === "th" ? "เข่าบวม/อุ่นร้อน" : "Acute Swelling"}</span>
    </span>
  );
}

export function ClinicalBaselineBadges({
  baseline,
  language,
}: {
  baseline?: PTBaselineAssessment | null;
  language: Language;
}): React.ReactElement | null {
  if (!baseline) return null;

  const vitals = evaluateVitalSigns(baseline.pt_vital_signs ?? null);
  const abs = baseline.pt_absolute;
  const hasHold = Boolean(abs?.clinical_hold);
  const hasOverride = Boolean(
    (abs?.movement_restriction && abs.movement_restriction !== "none") ||
      (abs?.pinned_exercise_ids && abs.pinned_exercise_ids.length > 0) ||
      (abs?.excluded_exercise_ids && abs.excluded_exercise_ids.length > 0) ||
      abs?.use_pinned_only
  );

  if (
    vitals.status !== "danger" &&
    vitals.status !== "caution" &&
    !hasHold &&
    !hasOverride
  ) {
    return null;
  }

  return (
    <>
      {vitals.status === "danger" && (
        <span
          data-testid="badge-vital-danger"
          className="inline-flex items-center gap-1 rounded-full border border-[#FCA5A5] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#DC2626] whitespace-nowrap"
        >
          <HeartPulse className="h-3 w-3 shrink-0" />
          <span>
            {language === "th" ? "สัญญาณชีพอันตราย" : "Vital Danger"}
          </span>
        </span>
      )}
      {vitals.status === "caution" && (
        <span
          data-testid="badge-vital-caution"
          className="inline-flex items-center gap-1 rounded-full border border-[#FCD34D] bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-semibold text-[#B45309] whitespace-nowrap"
        >
          <HeartPulse className="h-3 w-3 shrink-0" />
          <span>
            {language === "th" ? "เฝ้าระวังสัญญาณชีพ" : "Vital Caution"}
          </span>
        </span>
      )}
      {hasHold && (
        <span
          data-testid="badge-pt-hold"
          className="inline-flex items-center gap-1 rounded-full border border-[#FCA5A5] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#DC2626] whitespace-nowrap"
        >
          <Lock className="h-3 w-3 shrink-0" />
          <span>{language === "th" ? "PT สั่งพักฝึก" : "PT Hold"}</span>
        </span>
      )}
      {hasOverride && (
        <span
          data-testid="badge-pt-override"
          className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800 whitespace-nowrap"
        >
          <SlidersHorizontal className="h-3 w-3 shrink-0" />
          <span>
            {language === "th" ? "คำสั่ง PT เฉพาะ" : "PT Override"}
          </span>
        </span>
      )}
    </>
  );
}
