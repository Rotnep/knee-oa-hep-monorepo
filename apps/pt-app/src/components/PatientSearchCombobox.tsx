import * as React from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import type { PatientOverview } from "@knee-oa/shared-storage";
import type { Language, PatientStatusKey } from "@knee-oa/ui-tokens";
import {
  formatClinicalStatus,
  formatPatientChartCode,
} from "../utils/clinicalFormatters";

export interface PatientSearchComboboxProps {
  overviews: PatientOverview[];
  activePatientId: string;
  onSelectPatient: (patientId: string) => void;
  language: Language;
  mode?: "switcher" | "filter";
  query?: string;
  onQueryChange?: (nextQuery: string) => void;
  placeholder?: string;
  inputId?: string;
  inputTestId?: string;
  toggleTestId?: string;
  listboxTestId?: string;
  optionTestIdPrefix?: string;
  ariaLabel?: string;
  className?: string;
}

const STATUS_DOT_COLOR: Record<PatientStatusKey, string> = {
  LOCK_HEP: "bg-[#DC2626]",
  REFER_PT_REASSESS: "bg-[#D97706]",
  CLEARED: "bg-[#059669]",
  PENDING_CHECKIN: "bg-[#64748B]",
};

export function PatientSearchCombobox({
  overviews,
  activePatientId,
  onSelectPatient,
  language,
  mode = "switcher",
  query: controlledQuery,
  onQueryChange,
  placeholder,
  inputId,
  inputTestId = "pt-patient-combobox-input",
  toggleTestId = "pt-patient-combobox-toggle",
  listboxTestId = "pt-patient-combobox-listbox",
  optionTestIdPrefix = "pt-patient-option",
  ariaLabel,
  className = "",
}: PatientSearchComboboxProps): React.ReactElement {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const [isOpen, setIsOpen] = React.useState<boolean>(false);
  const [internalQuery, setInternalQuery] = React.useState<string>("");
  const [isEditingInput, setIsEditingInput] = React.useState<boolean>(false);
  const [highlightedIndex, setHighlightedIndex] = React.useState<number>(0);

  const isFilterMode = mode === "filter";
  const searchQuery = isFilterMode ? (controlledQuery ?? "") : internalQuery;

  const activeOverview = React.useMemo(
    () =>
      overviews.find((ov) => ov.patient.patient_id === activePatientId) ?? null,
    [overviews, activePatientId]
  );

  const activePatientDisplay = React.useMemo(() => {
    if (!activeOverview) return "";
    const p = activeOverview.patient;
    const primary = language === "th" ? p.full_name_th : p.full_name_en;
    const code = formatPatientChartCode(p.patient_id);
    return `${primary} (${code})`;
  }, [activeOverview, language]);

  // In switcher mode, show active patient label while blurred; show search query while typing/focused
  const displayedInputValue = isFilterMode
    ? searchQuery
    : isEditingInput
      ? searchQuery
      : activePatientDisplay;

  const filteredOverviews = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return overviews;
    return overviews.filter((ov) => {
      const p = ov.patient;
      const chartCode = formatPatientChartCode(p.patient_id).toLowerCase();
      return (
        p.full_name_th.toLowerCase().includes(q) ||
        p.full_name_en.toLowerCase().includes(q) ||
        p.patient_id.toLowerCase().includes(q) ||
        chartCode.includes(q) ||
        (p.phone ?? "").toLowerCase().includes(q)
      );
    });
  }, [overviews, searchQuery]);

  // Close dropdown on outside click
  React.useEffect(() => {
    const handlePointerDown = (event: MouseEvent): void => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        if (!isFilterMode) {
          setIsEditingInput(false);
          setInternalQuery("");
        }
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isFilterMode]);

  React.useEffect(() => {
    setHighlightedIndex(0);
  }, [filteredOverviews.length, isOpen]);

  const setQuery = (nextVal: string): void => {
    if (isFilterMode) {
      onQueryChange?.(nextVal);
    } else {
      setInternalQuery(nextVal);
    }
  };

  const handleSelectOption = (ov: PatientOverview): void => {
    onSelectPatient(ov.patient.patient_id);
    setIsOpen(false);
    if (isFilterMode) {
      // Keep filter clear or reflect? Keeping filter clear allows seeing full roster immediately after pick
      onQueryChange?.("");
    } else {
      setIsEditingInput(false);
      setInternalQuery("");
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const val = e.target.value;

    // Support direct selection by exact patient_id (for keyboard paste / integration helpers)
    if (!isFilterMode) {
      const exactIdMatch = overviews.find(
        (ov) => ov.patient.patient_id === val.trim()
      );
      if (exactIdMatch) {
        handleSelectOption(exactIdMatch);
        return;
      }
      setIsEditingInput(true);
    }

    setQuery(val);
    setIsOpen(true);
  };

  const handleFocus = (): void => {
    if (!isFilterMode) {
      setIsEditingInput(true);
      setInternalQuery("");
    }
    setIsOpen(true);
  };

  const handleToggleDropdown = (): void => {
    if (isOpen) {
      setIsOpen(false);
      if (!isFilterMode) {
        setIsEditingInput(false);
        setInternalQuery("");
      }
    } else {
      if (!isFilterMode) {
        setIsEditingInput(true);
        setInternalQuery("");
      }
      setIsOpen(true);
      inputRef.current?.focus();
    }
  };

  const handleClear = (e: React.MouseEvent): void => {
    e.stopPropagation();
    setQuery("");
    setIsOpen(true);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      setHighlightedIndex((prev) =>
        filteredOverviews.length === 0
          ? 0
          : (prev + 1) % filteredOverviews.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      setHighlightedIndex((prev) =>
        filteredOverviews.length === 0
          ? 0
          : (prev - 1 + filteredOverviews.length) % filteredOverviews.length
      );
    } else if (e.key === "Enter" && isOpen) {
      const candidate = filteredOverviews[highlightedIndex];
      if (candidate) {
        e.preventDefault();
        handleSelectOption(candidate);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      if (!isFilterMode) {
        setIsEditingInput(false);
        setInternalQuery("");
      }
    }
  };

  const resolvedPlaceholder =
    placeholder ??
    (language === "th"
      ? "ค้นหาชื่อผู้ป่วย (ไทย/อังกฤษ) หรือเลือก..."
      : "Search patient name or select...");

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={inputId}
          data-testid={inputTestId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listboxTestId}
          aria-label={ariaLabel ?? resolvedPlaceholder}
          value={displayedInputValue}
          onChange={handleInputChange}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          placeholder={resolvedPlaceholder}
          disabled={overviews.length === 0}
          className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pl-9 pr-14 text-[13px] font-medium text-[#0F172A] placeholder:font-normal placeholder:text-slate-400 focus:border-[#0D9488] focus:outline-none disabled:bg-slate-50 disabled:opacity-60"
        />

        <div className="absolute right-1.5 flex items-center gap-0.5">
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              aria-label={
                language === "th" ? "ล้างคำค้นหา" : "Clear search query"
              }
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            data-testid={toggleTestId}
            aria-label={
              language === "th"
                ? "เปิดเมนูรายชื่อผู้ป่วยทั้งหมด"
                : "Browse all patients dropdown"
            }
            aria-expanded={isOpen}
            onClick={handleToggleDropdown}
            disabled={overviews.length === 0}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer disabled:opacity-50"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <ul
          id={listboxTestId}
          data-testid={listboxTestId}
          role="listbox"
          aria-label={
            language === "th" ? "รายชื่อผู้ป่วย" : "Patient directory"
          }
          className="absolute left-0 right-0 z-50 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-[#CBD5E1] bg-white p-1.5 shadow-lg"
        >
          {filteredOverviews.length === 0 ? (
            <li className="px-3 py-3 text-center text-xs text-slate-500">
              {language === "th"
                ? "ไม่พบชื่อผู้ป่วยที่ค้นหา"
                : "No matching patients found"}
            </li>
          ) : (
            filteredOverviews.map((ov, index) => {
              const p = ov.patient;
              const isSelected = p.patient_id === activePatientId;
              const isHighlighted = index === highlightedIndex;
              const primaryName =
                language === "th" ? p.full_name_th : p.full_name_en;
              const secondaryName =
                language === "th" ? p.full_name_en : p.full_name_th;
              const chartCode = formatPatientChartCode(p.patient_id);
              const statusDot =
                STATUS_DOT_COLOR[ov.latestStatus] ?? "bg-slate-400";
              const statusText = formatClinicalStatus(ov.latestStatus, language);

              return (
                <li
                  key={p.patient_id}
                  role="option"
                  aria-selected={isSelected}
                  data-testid={`${optionTestIdPrefix}-${p.patient_id}`}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onMouseDown={(e) => {
                    // Prevent input blur before click registers
                    e.preventDefault();
                  }}
                  onClick={() => handleSelectOption(ov)}
                  className={`flex cursor-pointer items-start justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors ${
                    isSelected
                      ? "bg-[#0D9488]/10 text-[#0F766E]"
                      : isHighlighted
                        ? "bg-slate-100 text-[#0F172A]"
                        : "text-[#0F172A] hover:bg-slate-50"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-[13px] font-semibold">
                        {primaryName}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {chartCode}
                      </span>
                    </div>
                    {secondaryName && secondaryName !== primaryName && (
                      <div className="truncate text-[11px] text-slate-500">
                        {secondaryName}
                      </div>
                    )}
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-600">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${statusDot}`}
                      />
                      <span className="truncate">{statusText}</span>
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="mt-1 h-4 w-4 shrink-0 text-[#0D9488]" />
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
