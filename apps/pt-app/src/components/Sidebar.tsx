import * as React from "react";
import {
  Activity,
  ClipboardCheck,
  Dumbbell,
  ExternalLink,
  GitBranch,
  Languages,
  LayoutDashboard,
  Monitor,
  Moon,
  Stethoscope,
  Sun,
  X,
} from "lucide-react";
import type { PatientOverview } from "@knee-oa/shared-storage";
import { t, type Language, type ThemeMode } from "@knee-oa/ui-tokens";
import type { AppModuleConfig, PTModuleId } from "../types";
import { PatientSearchCombobox } from "./PatientSearchCombobox";

export interface SidebarProps {
  modules: AppModuleConfig[];
  activeModuleId: PTModuleId;
  activePatientId: string;
  overviews: PatientOverview[];
  language: Language;
  themeMode?: ThemeMode;
  onChangeThemeMode?: (mode: ThemeMode) => void;
  onSelectPatient: (patientId: string) => void;
  onNavigate: (moduleId: PTModuleId, patientId?: string) => void;
  onToggleLanguage: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const MODULE_ICONS: Record<
  AppModuleConfig["iconName"],
  React.ComponentType<{ className?: string }>
> = {
  LayoutDashboard,
  ClipboardCheck,
  Activity,
  GitBranch,
  Dumbbell,
};

export function Sidebar({
  modules,
  activeModuleId,
  activePatientId,
  overviews,
  language,
  themeMode,
  onChangeThemeMode,
  onSelectPatient,
  onNavigate,
  onToggleLanguage,
  mobileOpen,
  onCloseMobile,
}: SidebarProps): React.ReactElement {
  const currentThemeMode: ThemeMode = themeMode ?? "system";
  const clientOrigin = (
    (import.meta as { env?: { VITE_CLIENT_APP_URL?: string } }).env?.VITE_CLIENT_APP_URL ||
    "http://localhost:5173"
  ).replace(/\/+$/, "");
  const clientAppUrl = activePatientId
    ? `${clientOrigin}/?patient=${encodeURIComponent(activePatientId)}`
    : clientOrigin;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E2E8F0]">
      {/* Brand Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-4 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0D9488] text-white shadow-xs">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[15px] font-bold tracking-tight text-[#0F172A]">
              Knee OA HEP
            </div>
            <div className="truncate text-[11px] font-medium text-[#475569]">
              {t(language, "app.pt.title")}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={language === "th" ? "ปิดเมนู" : "Close navigation"}
          className="rounded-md p-1.5 text-[#475569] hover:bg-slate-100 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Live Sync Pill */}
      <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2">
        <div className="flex items-center text-[11px] font-medium text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#059669] animate-pulse" />
            <span>{t(language, "common.liveSyncActive")}</span>
          </span>
        </div>
      </div>

      {/* Searchable Patient Selector Combobox */}
      <div className="border-b border-[#E2E8F0] px-4 py-3">
        <label
          htmlFor="pt-patient-selector"
          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#475569]"
        >
          {language === "th" ? "ค้นหา / เปลี่ยนผู้ป่วย" : "Find / Switch Patient"}
        </label>
        <PatientSearchCombobox
          overviews={overviews}
          activePatientId={activePatientId}
          onSelectPatient={(pid) => {
            onSelectPatient(pid);
            onCloseMobile();
          }}
          language={language}
          mode="switcher"
          inputId="pt-patient-selector"
          inputTestId="pt-patient-selector"
          toggleTestId="pt-sidebar-patient-dropdown-btn"
          listboxTestId="pt-sidebar-patient-listbox"
          optionTestIdPrefix="pt-sidebar-option"
          placeholder={
            language === "th" ? "พิมพ์ชื่อหรือกดเลือก..." : "Search name or select..."
          }
        />
      </div>

      {/* Dynamic Feature Module Slots */}
      <nav
        aria-label={language === "th" ? "เมนูคลินิก" : "Clinical Modules"}
        className="flex-1 overflow-y-auto px-3 py-3 space-y-1"
      >
        <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
          {language === "th" ? "โมดูลการดูแล" : "Clinical Workspace"}
        </div>
        {modules.map((mod) => {
          const Icon = MODULE_ICONS[mod.iconName] ?? LayoutDashboard;
          const isActive = mod.id === activeModuleId;
          const isDisabled = mod.requiresPatient && !activePatientId;
          const label = language === "th" ? mod.label_th : mod.label_en;
          const description =
            language === "th" ? mod.description_th : mod.description_en;

          return (
            <button
              key={mod.id}
              type="button"
              data-testid={`pt-nav-${mod.id}`}
              disabled={isDisabled}
              title={description}
              onClick={() => {
                onNavigate(mod.id);
                onCloseMobile();
              }}
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-medium transition-colors ${
                isActive
                  ? "bg-[#0D9488]/10 text-[#0F766E] ring-1 ring-inset ring-[#0D9488]/25"
                  : "text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]"
              } disabled:cursor-not-allowed disabled:opacity-45`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive
                    ? "text-[#0D9488]"
                    : "text-slate-400 group-hover:text-slate-600"
                }`}
              />
              <span className="truncate flex-1">{label}</span>
              {isActive && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#0D9488]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Utilities: Theme Switcher, Language Toggle & Client App Link */}
      <div className="border-t border-[#E2E8F0] p-3 space-y-2 bg-[#F8FAFC]">
        <div
          data-testid="pt-theme-switcher"
          role="group"
          aria-label={t(language, "common.theme.label")}
          className="rounded-lg border border-[#E2E8F0] bg-white p-2 space-y-1.5"
        >
          <div className="flex items-center justify-between px-1 text-[12px] font-medium text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              {currentThemeMode === "dark" ? (
                <Moon className="h-3.5 w-3.5 text-[#0D9488]" />
              ) : currentThemeMode === "light" ? (
                <Sun className="h-3.5 w-3.5 text-[#0D9488]" />
              ) : (
                <Monitor className="h-3.5 w-3.5 text-[#0D9488]" />
              )}
              <span>{t(language, "common.theme.label")}</span>
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-md bg-slate-100 p-0.5">
            {(
              [
                { mode: "light", Icon: Sun, key: "common.theme.light" },
                { mode: "dark", Icon: Moon, key: "common.theme.dark" },
                { mode: "system", Icon: Monitor, key: "common.theme.system" },
              ] as const
            ).map(({ mode, Icon, key }) => {
              const active = currentThemeMode === mode;
              return (
                <button
                  key={mode}
                  id={`pt-theme-${mode}`}
                  data-testid={`pt-theme-${mode}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeThemeMode?.(mode)}
                  className={`inline-flex items-center justify-center gap-1 rounded px-1.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#0D9488] text-white shadow-xs"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  <span className="truncate">{t(language, key)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          id="pt-lang-toggle"
          data-testid="pt-lang-toggle"
          type="button"
          onClick={onToggleLanguage}
          className="flex w-full items-center justify-between rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[13px] font-medium text-[#0F172A] hover:border-[#0D9488]/50 hover:bg-teal-50/40"
        >
          <span className="inline-flex items-center gap-2 text-[#475569]">
            <Languages className="h-4 w-4 text-[#0D9488]" />
            <span>{t(language, "common.lang.label")}</span>
          </span>
          <span className="inline-flex items-center rounded-md bg-slate-100 p-0.5 text-[11px] font-semibold">
            <span
              className={`rounded px-1.5 py-0.5 ${
                language === "th"
                  ? "bg-[#0D9488] text-white"
                  : "text-[#475569]"
              }`}
            >
              TH
            </span>
            <span
              className={`rounded px-1.5 py-0.5 ${
                language === "en"
                  ? "bg-[#0D9488] text-white"
                  : "text-[#475569]"
              }`}
            >
              EN
            </span>
          </span>
        </button>

        <a
          href={clientAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="pt-client-app-link"
          className="flex w-full items-center justify-between rounded-lg border border-[#0D9488]/30 bg-[#0D9488]/5 px-3 py-2 text-[13px] font-semibold text-[#0F766E] hover:bg-[#0D9488]/10"
        >
          <span>
            {language === "th"
              ? "เปิดแอปสำหรับผู้ป่วย"
              : "Open Patient App"}
          </span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
        </a>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 xl:w-72">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile / Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
