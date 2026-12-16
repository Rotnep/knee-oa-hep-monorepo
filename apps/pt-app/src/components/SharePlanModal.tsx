import * as React from "react";
import QRCode from "qrcode";
import { Check, Copy, Printer, QrCode, X } from "lucide-react";
import type { Language } from "@knee-oa/ui-tokens";

export interface SharePlanModalProps {
  open: boolean;
  patientId: string;
  patientName: string;
  language: Language;
  onClose: () => void;
  onPrint?: () => void;
}

export function SharePlanModal({
  open,
  patientId,
  patientName,
  language,
  onClose,
  onPrint,
}: SharePlanModalProps): React.ReactElement | null {
  const [copied, setCopied] = React.useState<boolean>(false);

  const clientOrigin = (
    (import.meta as { env?: { VITE_CLIENT_APP_URL?: string } }).env
      ?.VITE_CLIENT_APP_URL || "http://localhost:5173"
  ).replace(/\/+$/, "");

  const shareUrl = `${clientOrigin}/?patient=${encodeURIComponent(patientId)}`;

  const qrMatrix = React.useMemo(() => {
    try {
      const qr = QRCode.create(shareUrl, { errorCorrectionLevel: "M" });
      const size = qr.modules.size;
      const paths: string[] = [];
      for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
          if (qr.modules.get(r, c)) {
            paths.push(`M${c + 1},${r + 1}h1v1h-1z`);
          }
        }
      }
      return { size, pathData: paths.join("") };
    } catch {
      return null;
    }
  }, [shareUrl]);

  React.useEffect(() => {
    setCopied(false);
  }, [open, shareUrl]);

  React.useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async (): Promise<void> => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pt-share-plan-modal-title"
      data-testid="pt-share-plan-modal"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0D9488]/10 text-[#0F766E]">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="pt-share-plan-modal-title"
                className="text-base font-bold text-[#0F172A]"
              >
                {language === "th"
                  ? "ส่งแผนออกกำลังกายให้ผู้ป่วย"
                  : "Share Home Exercise Plan"}
              </h2>
              <p className="text-xs text-[#475569]">{patientName}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={language === "th" ? "ปิดหน้าต่างแชร์" : "Close share dialog"}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
          {qrMatrix ? (
            <svg
              data-testid="share-plan-qr-svg"
              viewBox={`0 0 ${qrMatrix.size + 2} ${qrMatrix.size + 2}`}
              width={180}
              height={180}
              role="img"
              aria-label={
                language === "th"
                  ? `คิวอาร์โค้ดสำหรับเปิดแอปผู้ป่วย ${patientName}`
                  : `QR code to open patient portal for ${patientName}`
              }
              className="rounded-lg border border-slate-200 bg-white p-2"
            >
              <rect
                x={0}
                y={0}
                width={qrMatrix.size + 2}
                height={qrMatrix.size + 2}
                fill="#FFFFFF"
              />
              <path d={qrMatrix.pathData} fill="#0F172A" />
            </svg>
          ) : (
            <svg
              data-testid="share-plan-qr-svg"
              viewBox="0 0 24 24"
              width={180}
              height={180}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-400"
            />
          )}
          <p className="text-center text-[11px] text-[#475569]">
            {language === "th"
              ? "ให้ผู้ป่วยสแกนคิวอาร์โค้ดด้วยกล้องมือถือเพื่อเปิดแผนฝึกวันนี้"
              : "Patient can scan this QR code with their phone camera to open today's exercise plan."}
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="share-plan-url-input"
            className="block text-xs font-semibold text-[#334155]"
          >
            {language === "th" ? "ลิงก์สำหรับผู้ป่วยโดยตรง" : "Direct Patient Link"}
          </label>
          <div className="flex items-center gap-2">
            <input
              id="share-plan-url-input"
              data-testid="share-plan-url-input"
              type="text"
              readOnly
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-[#0F172A]"
            />
            <button
              type="button"
              data-testid="btn-copy-share-url"
              onClick={() => void handleCopy()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0F766E] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>{language === "th" ? "คัดลอกแล้ว" : "Copied"}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>
                    {language === "th" ? "คัดลอกลิงก์" : "Copy Link"}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onPrint ?? (() => window.print())}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-slate-600" />
            <span>
              {language === "th" ? "พิมพ์ / บันทึก PDF" : "Print / Save PDF"}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-50 cursor-pointer"
          >
            {language === "th" ? "ปิด" : "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
