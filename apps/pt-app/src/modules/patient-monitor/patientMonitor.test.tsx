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

const ZERO_CODE_REGEX =
  /\b(LOCK_HEP|REFER_PT_REASSESS|PENDING_CHECKIN|CLEARED|pt_[a-z0-9_]+|pat_[a-z0-9_]+|ex_[a-z0-9_]+|red_flag_[a-z0-9_]+|symptom_numb|symptom_radiating|acute_swelling_warmth|max_allowed_tier|max_nprs|rule_triggered|tier_rationale|node_\d+|leaf_\d+|gini|knee_hep_xy_train|knee_oa_cart)\b|<=|>=|===|==/;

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

  it("renders weekly summary strip, SVG pain trajectory chart with code-free hold threshold, zone/quality frequencies, and vertical daily log cards", async () => {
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

    const { container } = render(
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

    // SVG trajectory chart and Pain = 7 hold threshold line (code-free)
    const svgChart = screen.getByTestId("nprs-trajectory-svg");
    expect(svgChart).toBeInTheDocument();
    const thresholdGroup = screen.getByTestId("nprs-lock-threshold-line");
    expect(thresholdGroup).toHaveTextContent("Hold Threshold (Pain 7/10)");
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

    // Vertical daily log cards (no horizontal table, no raw code enum)
    const logSection = screen.getByTestId("daily-log-table-section");
    expect(logSection.querySelectorAll("article")).toHaveLength(7);
    expect(logSection).toHaveTextContent("Cleared for Home Exercises");
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    // Hover/focus callout interaction on a chart point
    const pointButtons = svgChart.querySelectorAll('[role="button"]');
    expect(pointButtons).toHaveLength(7);
    fireEvent.focus(pointButtons[0]);
    expect(screen.getByTestId("nprs-chart-callout")).toBeInTheDocument();

    repo.dispose();
  });

  it("displays red-flag and neuro reassessment clinical reports cleanly without raw enum/variable code in EN and TH", async () => {
    const repo = createLocalDataRepository({
      storageKey: makeStorageKey("alerts"),
      enableDevBridge: false,
    });

    const onSelectPatient = vi.fn();
    const onNavigate = vi.fn();

    const { container, rerender } = render(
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
      /Exercises Paused/
    );
    expect(screen.getByTestId("daily-log-table-section")).toHaveTextContent(
      "Severe Night Pain"
    );
    expect(screen.getByTestId("daily-log-table-section")).toHaveTextContent(
      "Acute Knee Swelling / Warmth"
    );
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    // Switch to Wichai (Clinician reassessment) in Thai language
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
      "ส่งต่อนักกายภาพบำบัดประเมินซ้ำ"
    );
    expect(screen.getByTestId("quality-freq-numb")).toHaveTextContent("1/7");
    expect(container.textContent).not.toMatch(ZERO_CODE_REGEX);

    repo.dispose();
  });
});
