import * as React from "react";
import { CalendarDays, ClipboardPlus, Dumbbell, Home } from "lucide-react";
import type { Language } from "@knee-oa/ui-tokens";
import { getBottomNavModules } from "../registry/moduleRegistry";
import type { ClientAppModuleConfig, ClientModuleId } from "../types";

export interface BottomNavProps {
  activeModuleId: ClientModuleId;
  language: Language;
  onNavigate: (moduleId: ClientModuleId) => void;
}

function renderModuleIcon(
  iconName: ClientAppModuleConfig["iconName"]
): React.ReactElement {
  switch (iconName) {
    case "Home":
      return <Home className="h-6 w-6 shrink-0" aria-hidden="true" />;
    case "ClipboardPlus":
      return <ClipboardPlus className="h-6 w-6 shrink-0" aria-hidden="true" />;
    case "Dumbbell":
      return <Dumbbell className="h-6 w-6 shrink-0" aria-hidden="true" />;
    case "CalendarDays":
      return <CalendarDays className="h-6 w-6 shrink-0" aria-hidden="true" />;
  }
}

export function BottomNav({
  activeModuleId,
  language,
  onNavigate,
}: BottomNavProps): React.ReactElement {
  const navModules = getBottomNavModules();

  return (
    <nav
      aria-label={language === "th" ? "เมนูหลักด้านล่าง" : "Primary navigation"}
      className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-[#9CA3AF] bg-white shadow-[0_-4px_16px_rgba(17,24,39,0.08)]"
    >
      <div className="mx-auto grid w-full max-w-2xl grid-cols-3 gap-4 px-2 py-2.5 sm:px-4 lg:max-w-4xl lg:gap-5 lg:px-8">
        {navModules.map((mod) => {
          const isActive = activeModuleId === mod.id;
          const label = language === "th" ? mod.label_th : mod.label_en;

          return (
            <button
              key={mod.id}
              type="button"
              id={`nav-tab-${mod.id}`}
              data-testid={`bottom-nav-${mod.id}`}
              onClick={() => onNavigate(mod.id)}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[60px] w-full min-w-0 flex-col items-center justify-center gap-1 rounded-2xl lg:flex-row lg:gap-2.5 border-2 px-1.5 py-2 text-center cursor-pointer ${
                isActive
                  ? "border-[#115E59] bg-[#115E59] text-white shadow-sm"
                  : "border-[#6B7280] bg-[#FAFBF9] text-[#111827] hover:border-[#115E59] hover:bg-[#F0FDFA]"
              }`}
            >
              {renderModuleIcon(mod.iconName)}
              <span className="w-full text-[1rem] font-bold leading-snug break-words lg:w-auto">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
