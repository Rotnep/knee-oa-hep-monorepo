import * as React from "react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  createLocalDataRepository,
  DataRepositoryProvider,
} from "@knee-oa/shared-storage";
import type { PTModuleProps } from "../../types";
import { PatientMonitorModule } from "./index";

function makeStorageKey(suffix: string): string {
  return `pt_monitor_test_${suffix}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

describe("PatientMonitorModule", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders weekly summary strip, SVG NPRS chart with LOCK_HEP threshold, zone/quality frequencies, and full daily log table", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("somchai"),
      enableDevBridge: false,
    });

    const onSelectPatient = vi.fn();
    const onNavigate = vi.fn();

    const baseProps: PTModuleProps = {
      activePatientId: "pat_somchai_01",
      onSelectPatient,
      onNavigate,
      language: "en",
    };

    render(
      <DataRepositoryProvider repository={repo}>
        <PatientMonitorModule {...baseProps} />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("kpi-avg-nprs")).toHaveTextContent("4.0");
    });

    expect(screen.getByTestId("kpi-peak-nprs")).toHaveTextContent("5");
    expect(screen.getByTestId("kpi-adherence-7d")).toHaveTextContent("79%");
    expect(screen.getByTestId("kpi-incident-count")).toHaveTextContent("0");

    // SVG trajectory chart and NPRS = 7 threshold line
    const svgChart = screen.getByTestId("nprs-trajectory-svg");
    expect(svgChart).toBeInTheDocument();
    const thresholdGroup = screen.getByTestId("nprs-lock-threshold-line");
    expect(thresholdGroup).toHaveTextContent("NPRS = 7 (LOCK_HEP Threshold)");
    const dashedLine = thresholdGroup.querySelector("line");
    expect(dashedLine).toHaveAttribute("stroke", "#DC2626");
    expect(dashedLine).toHaveAttribute("stroke-dasharray", "6 4");

    // Range selector (7d, 14d, 30d)
    const btn14 = document.getElementById("btn-range-14d") as HTMLButtonElement;
    const btn30 = document.getElementById("btn-range-30d") as HTMLButtonElement;
    expect(btn14).toBeInTheDocument();
    expect(btn30).toBeInTheDocument();

    fireEvent.click(btn14);
    await waitFor(() => {
      expect(btn14).toHaveAttribute("aria-pressed", "true");
    });

    fireEvent.click(btn30);
    await waitFor(() => {
      expect(btn30).toHaveAttribute("aria-pressed", "true");
    });

    // Body-zone and symptom-quality frequency cards
    expect(screen.getByTestId("zone-freq-medial")).toHaveTextContent("7/7");
    expect(screen.getByTestId("zone-freq-anterior")).toHaveTextContent("5/7");
    expect(screen.getByTestId("quality-freq-dull")).toHaveTextContent("7/7");

    // Daily log table rows
    const tableSection = screen.getByTestId("daily-log-table-section");
    expect(tableSection.querySelectorAll("tbody tr")).toHaveLength(7);
    expect(tableSection).toHaveTextContent("CLEARED");

    // Hover/focus callout interaction on a chart point
    const pointButtons = svgChart.querySelectorAll('[role="button"]');
    expect(pointButtons).toHaveLength(7);
    fireEvent.focus(pointButtons[0]);
    expect(screen.getByTestId("nprs-chart-callout")).toBeInTheDocument();

    repo.dispose();
  });

  it("displays red-flag LOCK_HEP and neuro REFER_PT_REASSESS metrics accurately across seed patients", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("alerts"),
      enableDevBridge: false,
    });

    const onSelectPatient = vi.fn();
    const onNavigate = vi.fn();

    const { rerender } = render(
      <DataRepositoryProvider repository={repo}>
        <PatientMonitorModule
          activePatientId="pat_pranee_02"
          onSelectPatient={onSelectPatient}
          onNavigate={onNavigate}
          language="en"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("kpi-peak-nprs")).toHaveTextContent("8");
    });
    expect(screen.getByTestId("kpi-incident-count")).toHaveTextContent("1");
    expect(screen.getByTestId("daily-log-table-section")).toHaveTextContent(
      "LOCK_HEP"
    );
    expect(screen.getByTestId("daily-log-table-section")).toHaveTextContent(
      "Severe Night Pain"
    );
    expect(screen.getByTestId("daily-log-table-section")).toHaveTextContent(
      "Acute Swelling/Warmth"
    );

    // Switch to Wichai (REFER_PT_REASSESS) in Thai language
    rerender(
      <DataRepositoryProvider repository={repo}>
        <PatientMonitorModule
          activePatientId="pat_wichai_03"
          onSelectPatient={onSelectPatient}
          onNavigate={onNavigate}
          language="th"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("kpi-incident-count")).toHaveTextContent("1");
    });
    expect(screen.getByTestId("daily-log-table-section")).toHaveTextContent(
      "REFER_PT_REASSESS"
    );
    expect(screen.getByTestId("quality-freq-numb")).toHaveTextContent("1/7");

    repo.dispose();
  });
});
