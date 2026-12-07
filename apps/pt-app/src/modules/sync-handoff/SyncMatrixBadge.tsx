import * as React from "react";
import type { Language } from "@knee-oa/ui-tokens";

export interface SyncMatrixBadgeProps {
  payload: string;
  patientId: string;
  language: Language;
  size?: number;
}

const GRID_SIZE = 21;
const QUIET_MODULES = 2;
const CELL_PX = 10;

function hashStringFnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function mixSeed(seedA: number, seedB: number): () => number {
  let state = (seedA ^ (seedB + 0x9e3779b9)) >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return state >>> 0;
  };
}

function isInsideFinder(row: number, col: number, startR: number, startC: number): boolean {
  return row >= startR && row < startR + 7 && col >= startC && col < startC + 7;
}

function isFinderSeparator(row: number, col: number): boolean {
  const topLeftSep =
    (row === 7 && col <= 7) || (col === 7 && row <= 7);
  const topRightSep =
    (row === 7 && col >= GRID_SIZE - 8) || (col === GRID_SIZE - 8 && row <= 7);
  const bottomLeftSep =
    (row === GRID_SIZE - 8 && col <= 7) || (col === GRID_SIZE - 8 && row >= GRID_SIZE - 8);
  return topLeftSep || topRightSep || bottomLeftSep;
}

function getFinderCellColor(
  localRow: number,
  localCol: number
): "dark" | "teal" | "light" {
  const onOuter =
    localRow === 0 || localRow === 6 || localCol === 0 || localCol === 6;
  if (onOuter) return "dark";
  const inInnerCore =
    localRow >= 2 && localRow <= 4 && localCol >= 2 && localCol <= 4;
  if (inInnerCore) return "teal";
  return "light";
}

interface MatrixCell {
  row: number;
  col: number;
  tone: "dark" | "teal";
}

function buildDeterministicMatrix(seedSource: string): {
  cells: MatrixCell[];
  digestHex: string;
} {
  const primaryHash = hashStringFnv1a(seedSource);
  const secondaryHash = hashStringFnv1a(
    seedSource.split("").reverse().join("") + `:${seedSource.length}`
  );
  const nextRand = mixSeed(primaryHash, secondaryHash);

  const cells: MatrixCell[] = [];

  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      // Top-left finder
      if (isInsideFinder(row, col, 0, 0)) {
        const tone = getFinderCellColor(row, col);
        if (tone !== "light") cells.push({ row, col, tone });
        continue;
      }
      // Top-right finder
      if (isInsideFinder(row, col, 0, GRID_SIZE - 7)) {
        const tone = getFinderCellColor(row, col - (GRID_SIZE - 7));
        if (tone !== "light") cells.push({ row, col, tone });
        continue;
      }
      // Bottom-left finder
      if (isInsideFinder(row, col, GRID_SIZE - 7, 0)) {
        const tone = getFinderCellColor(row - (GRID_SIZE - 7), col);
        if (tone !== "light") cells.push({ row, col, tone });
        continue;
      }
      // Quiet separators around finder markers
      if (isFinderSeparator(row, col)) {
        continue;
      }
      // Bottom-right 3x3 alignment anchor
      if (row >= 14 && row <= 16 && col >= 14 && col <= 16) {
        if (row === 15 && col === 15) {
          cells.push({ row, col, tone: "teal" });
        } else {
          cells.push({ row, col, tone: "dark" });
        }
        continue;
      }
      // Timing guides along row 6 / col 6
      if (row === 6 || col === 6) {
        if ((row + col) % 2 === 0) {
          cells.push({ row, col, tone: "dark" });
        }
        continue;
      }

      const roll = nextRand();
      if ((roll & 1) === 1) {
        const isTealAccent = (roll & 0x1f) === 0x07;
        cells.push({ row, col, tone: isTealAccent ? "teal" : "dark" });
      }
    }
  }

  const digestHex = (
    primaryHash.toString(16).padStart(8, "0")
  ).toUpperCase();

  return { cells, digestHex };
}

export function SyncMatrixBadge({
  payload,
  patientId,
  language,
  size = 160,
}: SyncMatrixBadgeProps): React.ReactElement {
  const seedInput = payload || `empty:${patientId}`;
  const { cells, digestHex } = React.useMemo(
    () => buildDeterministicMatrix(seedInput),
    [seedInput]
  );

  const viewBoxSize = (GRID_SIZE + QUIET_MODULES * 2) * CELL_PX;
  const ariaLabel =
    language === "th"
      ? `เมทริกซ์รหัสซิงก์สำหรับ ${patientId} ลายเซ็น ${digestHex}`
      : `Deterministic sync matrix badge for ${patientId}, signature ${digestHex}`;

  return (
    <div className="inline-flex flex-col items-center gap-2">
      <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
          role="img"
          aria-label={ariaLabel}
          data-testid="sync-matrix-svg"
          shapeRendering="crispEdges"
          className="block rounded-md bg-white"
        >
          <rect
            x={0}
            y={0}
            width={viewBoxSize}
            height={viewBoxSize}
            fill="#FFFFFF"
          />
          {cells.map((cell) => (
            <rect
              key={`${cell.row}-${cell.col}`}
              x={(cell.col + QUIET_MODULES) * CELL_PX}
              y={(cell.row + QUIET_MODULES) * CELL_PX}
              width={CELL_PX}
              height={CELL_PX}
              fill={cell.tone === "teal" ? "#0D9488" : "#0F172A"}
            />
          ))}
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-medium text-slate-600">
        <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-slate-700">
          SIG-{digestHex}
        </span>
        <span className="text-slate-400">•</span>
        <span className="font-mono text-slate-600">
          {payload.length.toLocaleString()}{" "}
          {language === "th" ? "ตัวอักษร" : "chars"}
        </span>
      </div>
    </div>
  );
}
