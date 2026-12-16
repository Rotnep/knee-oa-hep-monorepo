import * as React from "react";
import { Pause, Play, RotateCcw, Timer, Volume2, VolumeX } from "lucide-react";
import type { Language } from "@knee-oa/ui-tokens";

export interface ExerciseHoldTimerProps {
  exerciseId: string;
  holdSec?: number | null;
  dosageText?: string;
  language: Language;
}

export function parseHoldSeconds(
  holdSec?: number | null,
  dosageText?: string
): number | null {
  if (typeof holdSec === "number" && Number.isFinite(holdSec) && holdSec > 0) {
    return Math.min(180, Math.max(1, Math.round(holdSec)));
  }
  if (typeof dosageText === "string" && dosageText.trim().length > 0) {
    const match = dosageText.match(
      /(?:ค้าง(?:ท่า|ไว้)?|hold)[^\d]{0,12}(\d{1,3})(?:\s*-\s*\d{1,3})?[\s-]*(?:วินาที|วิ|secs?|seconds?|s\b)|(\d{1,3})(?:\s*-\s*\d{1,3})?[\s-]*(?:วินาที|secs?|seconds?)/i
    );
    const raw = match?.[1] ?? match?.[2];
    if (raw) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed > 0 && parsed <= 180) {
        return Math.round(parsed);
      }
    }
  }
  return null;
}

function playGentleChime(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.14, now + startOffset + 0.03);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + startOffset + duration
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    playTone(523.25, 0, 0.18);
    playTone(659.25, 0.16, 0.28);

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 650);
  } catch {
    // Ignore audio errors on restricted devices or headless test environments
  }
}

export function ExerciseHoldTimer({
  exerciseId,
  holdSec,
  dosageText,
  language,
}: ExerciseHoldTimerProps): React.ReactElement | null {
  const targetSec = React.useMemo(
    () => parseHoldSeconds(holdSec, dosageText),
    [holdSec, dosageText]
  );

  const [remainingSec, setRemainingSec] = React.useState<number>(
    targetSec ?? 0
  );
  const [isRunning, setIsRunning] = React.useState<boolean>(false);
  const [hasFinished, setHasFinished] = React.useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = React.useState<boolean>(true);

  React.useEffect(() => {
    setRemainingSec(targetSec ?? 0);
    setIsRunning(false);
    setHasFinished(false);
  }, [targetSec]);

  React.useEffect(() => {
    if (!isRunning || targetSec === null) return;
    const intervalId = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          setHasFinished(true);
          if (soundEnabled) {
            playGentleChime();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [isRunning, targetSec, soundEnabled]);

  if (targetSec === null) {
    return null;
  }

  const handleToggle = () => {
    if (remainingSec <= 0) {
      setRemainingSec(targetSec);
      setHasFinished(false);
      setIsRunning(true);
      return;
    }
    setHasFinished(false);
    setIsRunning((prev) => !prev);
  };

  const handleReset = () => {
    setIsRunning(false);
    setHasFinished(false);
    setRemainingSec(targetSec);
  };

  const formattedTime = `00:${String(remainingSec).padStart(2, "0")}`;

  return (
    <div
      data-testid={`hold-timer-${exerciseId}`}
      className={`rounded-xl border-2 p-3.5 space-y-2.5 ${
        hasFinished
          ? "border-[#047857] bg-[#ECFDF5]"
          : isRunning
            ? "border-[#0F766E] bg-[#F0FDFA]"
            : "border-[#CBD5E1] bg-[#F8FAFC]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[0.92em] font-bold text-[#0F766E]">
          <Timer className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>
            {language === "th"
              ? `ตัวช่วยจับเวลาค้างท่า (${targetSec} วิ)`
              : `Hold Timer (${targetSec}s)`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setSoundEnabled((prev) => !prev)}
          aria-pressed={soundEnabled}
          aria-label={
            language === "th"
              ? soundEnabled
                ? "ปิดเสียงแจ้งเตือนตัวจับเวลา"
                : "เปิดเสียงแจ้งเตือนตัวจับเวลา"
              : soundEnabled
                ? "Mute timer chime"
                : "Enable timer chime"
          }
          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-[0.82em] font-bold text-[#334155] hover:bg-[#F1F5F9] cursor-pointer"
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
          )}
          <span>{language === "th" ? "เสียง" : "Sound"}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          aria-live="polite"
          className="flex items-baseline gap-2"
        >
          <span
            data-testid={`hold-timer-display-${exerciseId}`}
            className="font-mono text-[1.6em] font-extrabold tracking-tight tabular-nums text-[#111827]"
          >
            {formattedTime}
          </span>
          {hasFinished && (
            <span className="text-[0.9em] font-bold text-[#047857]">
              {language === "th" ? "ครบเวลาแล้ว ✓" : "Done ✓"}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id={`btn-timer-toggle-${exerciseId}`}
            type="button"
            onClick={handleToggle}
            className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-[0.92em] font-bold text-white cursor-pointer ${
              isRunning
                ? "bg-[#B45309] hover:bg-[#92400E]"
                : "bg-[#115E59] hover:bg-[#0F4C47]"
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{language === "th" ? "พัก" : "Pause"}</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {hasFinished || remainingSec === 0
                    ? language === "th"
                      ? "เริ่มอีกรอบ"
                      : "Restart"
                    : language === "th"
                      ? "เริ่มนับเวลา"
                      : "Start Timer"}
                </span>
              </>
            )}
          </button>

          <button
            id={`btn-timer-reset-${exerciseId}`}
            type="button"
            onClick={handleReset}
            aria-label={language === "th" ? "รีเซ็ตเวลา" : "Reset timer"}
            className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-xl border-2 border-[#CBD5E1] bg-white px-3 py-2 text-[0.92em] font-bold text-[#111827] hover:bg-[#F1F5F9] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{language === "th" ? "รีเซ็ต" : "Reset"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
