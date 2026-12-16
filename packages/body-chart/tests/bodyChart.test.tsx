import * as React from "react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type {
  AffectedSide,
  ClientDailyCheckIn,
  ClinicalZoneFinding,
  InferenceResult,
} from "@knee-oa/core-engine";
import {
  getConditionPlugin,
  hasConditionPlugin,
  KNEE_EXAM_FIELDS,
  KNEE_ZONES,
  KneeClientChart,
  KneePTChart,
  KneeSvgChart,
  listRegisteredConditions,
  registerCondition,
  type ConditionPlugin,
} from "../src/index";

afterEach(() => {
  cleanup();
});

describe("Condition Plugin Registry", () => {
  it('auto-registers "knee_oa" with zones, exam schema, charts, and working engineRunner', () => {
    expect(hasConditionPlugin("knee_oa")).toBe(true);
    const kneePlugin = getConditionPlugin("knee_oa");

    expect(kneePlugin.conditionId).toBe("knee_oa");
    expect(kneePlugin.zones).toHaveLength(5);
    expect(kneePlugin.zones.map((z) => z.id)).toEqual([
      "anterior",
      "medial",
      "lateral",
      "posterior",
      "diffuse",
    ]);
    expect(kneePlugin.examFieldsSchema).toEqual(KNEE_EXAM_FIELDS);
    expect(kneePlugin.ClientBodyChart).toBe(KneeClientChart);
    expect(kneePlugin.PTBodyChart).toBe(KneePTChart);

    const checkIn: ClientDailyCheckIn = {
      log_id: "log-test-1",
      patient_id: "pat-test-1",
      date: "2026-12-07",
      pain_zones: ["medial"],
      nprs: 3,
      symptom_qualities: ["dull"],
      red_flag_fever: false,
      red_flag_severe_night_pain: false,
      acute_swelling_warmth: false,
      completed_exercise_ids: [],
    };
    const result = kneePlugin.engineRunner(
      { patient_id: "pat-test-1", max_allowed_tier: 2 },
      checkIn
    );
    expect(result.status).toBe("CLEARED");
    expect(result.recommended_exercises.length).toBeGreaterThanOrEqual(2);
    expect(result.recommended_exercises.every((ex) => ex.tier <= 2)).toBe(true);
  });

  it("throws an informative error when looking up an unregistered condition", () => {
    expect(hasConditionPlugin("unknown_condition_xyz")).toBe(false);
    expect(() => getConditionPlugin("unknown_condition_xyz")).toThrow(
      /unknown_condition_xyz/
    );
  });

  it('supports dynamically registering a mock "shoulder_impingement" condition plugin', () => {
    const MockClientChart: React.FC<{
      selectedZones: string[];
      onChange: (zones: string[]) => void;
    }> = ({ selectedZones }) => (
      <div data-testid="mock-shoulder-client">
        Shoulder zones: {selectedZones.join(",")}
      </div>
    );

    const MockPTChart: React.FC<{
      affectedSide: AffectedSide;
      findings: ClinicalZoneFinding[];
      onChange: (findings: ClinicalZoneFinding[]) => void;
    }> = ({ affectedSide }) => (
      <div data-testid="mock-shoulder-pt">Side: {affectedSide}</div>
    );

    const mockPlugin: ConditionPlugin = {
      conditionId: "shoulder_impingement",
      name_en: "Shoulder Impingement Syndrome",
      name_th: "ภาวะเอ็นหัวไหล่ถูกกดเบียด",
      zones: [
        {
          id: "subacromial",
          label_th: "ใต้กระดูกหัวไหล่ด้านหน้า-ข้าง",
          label_en: "Subacromial Space",
          view: "anterior",
        },
      ],
      examFieldsSchema: [
        {
          key: "pt_arom_abd",
          label_en: "Active Shoulder Abduction",
          label_th: "องศาการกางแขน",
          unit: "°",
          min: 0,
          max: 180,
          conservativeDefaultDisplay: "90°",
        },
      ],
      ClientBodyChart: MockClientChart,
      PTBodyChart: MockPTChart,
      engineRunner: () => ({ status: "CLEARED" } as unknown as InferenceResult),
    };

    registerCondition(mockPlugin);

    expect(hasConditionPlugin("shoulder_impingement")).toBe(true);
    const resolved = getConditionPlugin("shoulder_impingement");
    expect(resolved.name_en).toBe("Shoulder Impingement Syndrome");
    expect(listRegisteredConditions().map((p) => p.conditionId)).toContain(
      "shoulder_impingement"
    );

    render(
      <resolved.ClientBodyChart
        selectedZones={["subacromial"]}
        onChange={() => {}}
      />
    );
    expect(screen.getByTestId("mock-shoulder-client")).toHaveTextContent(
      "subacromial"
    );
  });
});

function ControlledClientHarness({
  initialZones = [],
  language = "th",
  fontScale = "normal",
  withNoPain = true,
}: {
  initialZones?: string[];
  language?: "th" | "en";
  fontScale?: "normal" | "xlarge";
  withNoPain?: boolean;
}) {
  const [zones, setZones] = React.useState<string[]>(initialZones);
  const [noPain, setNoPain] = React.useState<boolean>(false);

  return (
    <KneeClientChart
      selectedZones={zones}
      onChange={(next) => {
        setNoPain(false);
        setZones(next);
      }}
      language={language}
      fontScale={fontScale}
      noPainSelected={noPain}
      onSelectNoPain={
        withNoPain
          ? () => {
              setZones([]);
              setNoPain(true);
            }
          : undefined
      }
    />
  );
}

describe("KneeClientChart / Client Mode", () => {

  it("renders Anterior & Posterior anatomical views with Medial/Lateral orientation markers", () => {
    render(<ControlledClientHarness />);

    expect(screen.getAllByText("ด้านหน้าเข่า").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("ด้านหลังเข่า").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/ด้านใน/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/ด้านนอก/).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(/หน้าเข่า \/ Anterior/)).not.toBeInTheDocument();
  });

  it("toggles zones interchangeably via SVG hit-areas and >=56px companion buttons and updates the live summary", () => {
    const { container } = render(<ControlledClientHarness language="th" />);

    const summary = screen.getByTestId("client-zone-summary");
    expect(summary).toHaveTextContent("ยังไม่ได้เลือกตำแหน่ง");

    // Verify SVGs use role="group" and expose accessible role="button" zone targets
    const svgGroups = container.querySelectorAll('svg[role="group"]');
    expect(svgGroups.length).toBe(2);

    // 1. Tap SVG hit-area for anterior
    const svgAnterior = container.querySelector("#client-zone-svg-anterior");
    expect(svgAnterior).not.toBeNull();
    fireEvent.click(svgAnterior!);

    expect(summary).toHaveTextContent("ตำแหน่งที่เลือก: ด้านหน้าเข่า");
    expect(svgAnterior).toHaveAttribute("aria-pressed", "true");

    // Verify red coral active fill & bold border on SVG path
    const activeShapes = svgAnterior!.querySelectorAll(
      '[fill="rgba(239, 68, 68, 0.45)"][stroke="#B91C1C"]'
    );
    expect(activeShapes.length).toBe(1);

    // 2. Tap companion button for medial
    const btnMedial = container.querySelector(
      "#client-zone-btn-medial"
    ) as HTMLButtonElement;
    expect(btnMedial).not.toBeNull();
    expect(btnMedial.className).toContain("min-h-[56px]");
    expect(btnMedial.style.minHeight).toBe("56px");
    fireEvent.click(btnMedial);

    expect(summary).toHaveTextContent(
      "ตำแหน่งที่เลือก: ด้านหน้าเข่า, ด้านในเข่า"
    );

    // 3. Toggle anterior OFF via SVG
    fireEvent.click(svgAnterior!);
    expect(summary).toHaveTextContent("ตำแหน่งที่เลือก: ด้านในเข่า");
    expect(svgAnterior).toHaveAttribute("aria-pressed", "false");

    // 4. Toggle diffuse via dedicated prominent diffuse pill (and ensure no duplicate companion diffuse button)
    const diffusePill = container.querySelector("#client-zone-svg-diffuse");
    expect(diffusePill).not.toBeNull();
    expect(container.querySelector("#client-zone-btn-diffuse")).toBeNull();
    fireEvent.click(diffusePill!);
    expect(summary).toHaveTextContent(
      "ตำแหน่งที่เลือก: ด้านในเข่า, ปวดทั่วทั้งเข่า"
    );

    // 5. Verify localized focal companion zone buttons + No pain button exist with unique IDs and >= 56px min-height
    for (const zone of KNEE_ZONES.filter((z) => z.id !== "diffuse")) {
      const btn = container.querySelector(
        `#client-zone-btn-${zone.id}`
      ) as HTMLElement;
      expect(btn).not.toBeNull();
      expect(btn.className).toContain("min-h-[56px]");
    }

    const noPainBtn = container.querySelector(
      "#client-zone-btn-no-pain"
    ) as HTMLButtonElement;
    expect(noPainBtn).not.toBeNull();
    expect(noPainBtn).toHaveTextContent("วันนี้ไม่ปวด");
    fireEvent.click(noPainBtn);
    expect(summary).toHaveTextContent("ตำแหน่งที่เลือก: ไม่มีอาการปวดวันนี้");
  });

  it("supports English labels without Thai leakage and xlarge fontScale (22px)", () => {
    const { container } = render(
      <KneeSvgChart
        mode="client"
        selectedZones={["posterior"]}
        onChange={() => {}}
        language="en"
        fontScale="xlarge"
      />
    );

    const root = container.querySelector('[data-font-scale="xlarge"]');
    expect(root).toHaveStyle({ fontSize: "22px" });
    expect(screen.getByTestId("client-zone-summary")).toHaveTextContent(
      "Selected: Posterior"
    );
    expect(container.textContent).not.toMatch(/[\u0E00-\u0E7F]/);
  });
});

describe("KneePTChart / PT Mode", () => {
  function ControlledPTHarness({
    initialSide = "right",
    initialFindings = [],
    language = "en",
  }: {
    initialSide?: AffectedSide;
    initialFindings?: ClinicalZoneFinding[];
    language?: "th" | "en";
  }) {
    const [side, setSide] = React.useState<AffectedSide>(initialSide);
    const [findings, setFindings] =
      React.useState<ClinicalZoneFinding[]>(initialFindings);

    return (
      <div>
        <KneePTChart
          affectedSide={side}
          onAffectedSideChange={setSide}
          findings={findings}
          onChange={setFindings}
          language={language}
        />
        <pre data-testid="pt-findings-json">{JSON.stringify(findings)}</pre>
      </div>
    );
  }

  it("supports Left / Right / Bilateral switching and reflects active side on the diagram", () => {
    const onSideSpy = vi.fn();
    const { container } = render(
      <KneeSvgChart
        mode="pt"
        affectedSide="right"
        onAffectedSideChange={onSideSpy}
        findings={[]}
        onChange={() => {}}
        language="en"
      />
    );

    expect(
      container.querySelector('[data-affected-side="right"]')
    ).toBeInTheDocument();

    fireEvent.click(container.querySelector("#pt-side-btn-left")!);
    expect(onSideSpy).toHaveBeenCalledWith("left");

    fireEvent.click(container.querySelector("#pt-side-btn-bilateral")!);
    expect(onSideSpy).toHaveBeenCalledWith("bilateral");
  });

  it("creates, updates severity/note, and removes structured ClinicalZoneFinding[] from SVG clicks", () => {
    const { container } = render(<ControlledPTHarness initialSide="right" />);

    // Switch side to left first
    fireEvent.click(container.querySelector("#pt-side-btn-left")!);
    expect(
      container.querySelector('[data-affected-side="left"]')
    ).toBeInTheDocument();

    // Click medial zone on SVG -> opens inline tagger
    fireEvent.click(container.querySelector("#pt-zone-svg-medial")!);
    expect(
      container.querySelector("#pt-inline-finding-tagger")
    ).toBeInTheDocument();

    // Select severity severe, add pain finding, and add note
    fireEvent.click(container.querySelector("#pt-severity-severe")!);
    fireEvent.click(container.querySelector("#pt-finding-type-pain")!);
    fireEvent.change(container.querySelector("#pt-finding-note-input")!, {
      target: { value: "Joint line tender on palpation" },
    });

    const parsed1 = JSON.parse(
      screen.getByTestId("pt-findings-json").textContent ?? "[]"
    ) as ClinicalZoneFinding[];

    expect(parsed1).toEqual([
      {
        zone: "medial",
        side: "left",
        finding_type: "pain",
        severity: "severe",
        note: "Joint line tender on palpation",
      },
    ]);

    // Switch to bilateral and tag posterior swelling
    fireEvent.click(container.querySelector("#pt-side-btn-bilateral")!);
    fireEvent.click(container.querySelector("#pt-zone-svg-posterior")!);
    fireEvent.click(container.querySelector("#pt-finding-type-swelling")!);

    const parsed2 = JSON.parse(
      screen.getByTestId("pt-findings-json").textContent ?? "[]"
    ) as ClinicalZoneFinding[];
    expect(parsed2).toHaveLength(2);
    expect(parsed2[1]).toMatchObject({
      zone: "posterior",
      side: "bilateral",
      finding_type: "swelling",
    });

    // Remove first finding
    fireEvent.click(container.querySelector("#pt-remove-finding-0")!);
    const parsed3 = JSON.parse(
      screen.getByTestId("pt-findings-json").textContent ?? "[]"
    ) as ClinicalZoneFinding[];
    expect(parsed3).toHaveLength(1);
    expect(parsed3[0].zone).toBe("posterior");
  });

  it("ensures unique interactive IDs, posterior-view sync, keyboard activation, and PT Thai mode", () => {
    const { container } = render(<ControlledClientHarness initialZones={[]} />);

    const interactiveEls = Array.from(
      container.querySelectorAll("[id]")
    ).map((el) => el.id);
    const uniqueIds = new Set(interactiveEls);
    expect(interactiveEls.length).toBe(uniqueIds.size);

    // Activate medial via posterior SVG view and lateral via keyboard Enter
    const postMedial = container.querySelector(
      "#client-zone-svg-medial-posterior"
    )!;
    fireEvent.click(postMedial);
    expect(
      container.querySelector("#client-zone-svg-medial")
    ).toHaveAttribute("aria-pressed", "true");

    const antLateral = container.querySelector("#client-zone-svg-lateral")!;
    fireEvent.keyDown(antLateral, { key: "Enter" });
    expect(screen.getByTestId("client-zone-summary")).toHaveTextContent(
      "ตำแหน่งที่เลือก: ด้านในเข่า, ด้านนอกเข่า"
    );

    cleanup();

    const { container: ptContainer } = render(
      <ControlledPTHarness
        initialSide="bilateral"
        initialFindings={[
          {
            zone: "anterior",
            side: "right",
            finding_type: "tenderness",
            severity: "mild",
          },
          {
            zone: "anterior",
            side: "left",
            finding_type: "pain",
            severity: "moderate",
          },
        ]}
        language="th"
      />
    );

    expect(ptContainer).toHaveTextContent("ข้างที่มีอาการ");
    expect(ptContainer).toHaveTextContent("รายการตรวจร่างกายตามตำแหน่ง (2)");
    // SVG badge shows count 2 for anterior
    const antSvg = ptContainer.querySelector("#pt-zone-svg-anterior")!;
    expect(antSvg.textContent).toContain("2");

    // Thai aria-label on remove button & close tagger button
    expect(ptContainer.querySelector("#pt-remove-finding-0")).toHaveAttribute(
      "aria-label",
      expect.stringContaining("ลบอาการ")
    );
    fireEvent.click(ptContainer.querySelector("#pt-zone-svg-medial")!);
    expect(
      ptContainer.querySelector('button[aria-label="ปิดหน้าต่างบันทึกอาการ"]')
    ).toBeInTheDocument();
  });

  it("supports hideSideSelector, hideFindingsList, and zero Thai characters in PT EN mode", () => {
    const { container } = render(
      <KneePTChart
        affectedSide="left"
        findings={[
          {
            zone: "medial",
            side: "left",
            finding_type: "pain",
            severity: "moderate",
          },
        ]}
        onChange={() => {}}
        language="en"
        hideSideSelector={true}
        hideFindingsList={true}
      />
    );

    expect(container.querySelector("#pt-side-btn-left")).toBeNull();
    expect(container.querySelector("#pt-clear-findings-btn")).toBeNull();
    expect(container.querySelector("#pt-remove-finding-0")).toBeNull();
    expect(container.textContent).not.toMatch(/[\u0E00-\u0E7F]/);
  });
});

