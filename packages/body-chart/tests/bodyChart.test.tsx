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
      pain_zones_by_side: { left: [], right: ["medial"] },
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
  initialBySide,
  initialFindings,
  affectedSide,
  language = "th",
  fontScale = "normal",
  withNoPain = true,
}: {
  initialZones?: string[];
  initialBySide?: { left: string[]; right: string[] };
  initialFindings?: ClinicalZoneFinding[];
  affectedSide?: AffectedSide;
  language?: "th" | "en";
  fontScale?: "normal" | "xlarge";
  withNoPain?: boolean;
}) {
  const [zones, setZones] = React.useState<string[]>(initialZones);
  const [bySide, setBySide] = React.useState<
    { left: string[]; right: string[] } | undefined
  >(initialBySide);
  const [findings, setFindings] = React.useState<
    ClinicalZoneFinding[] | undefined
  >(initialFindings);
  const [sideState, setSideState] = React.useState<AffectedSide | undefined>(
    affectedSide
  );
  const [noPain, setNoPain] = React.useState<boolean>(false);

  return (
    <div>
      <KneeClientChart
        selectedZones={zones}
        selectedZonesBySide={bySide}
        findings={findings}
        affectedSide={sideState}
        onAffectedSideChange={setSideState}
        onChange={(next) => {
          setNoPain(false);
          setZones(next);
        }}
        onChangeBySide={(nextBySide) => {
          setNoPain(false);
          setBySide(nextBySide);
        }}
        onChangeFindings={(nextFindings) => {
          setNoPain(false);
          setFindings(nextFindings);
        }}
        language={language}
        fontScale={fontScale}
        noPainSelected={noPain}
        onSelectNoPain={
          withNoPain
            ? () => {
                setZones([]);
                setBySide({ left: [], right: [] });
                setFindings([]);
                setNoPain(true);
              }
            : undefined
        }
      />
      <pre data-testid="client-zones-flat">{JSON.stringify(zones)}</pre>
      <pre data-testid="client-zones-by-side">{JSON.stringify(bySide ?? null)}</pre>
      <pre data-testid="client-findings-json">{JSON.stringify(findings ?? null)}</pre>
    </div>
  );
}

describe("KneeClientChart / Bilateral Client Mode", () => {
  it("renders bilateral dual-leg SVGs simultaneously with correct Anterior vs Posterior anatomical orientation and zero English jargon in Client TH mode", () => {
    const { container } = render(<ControlledClientHarness language="th" />);

    // Both separated SVG groups stay mounted in DOM with 460x350 bilateral viewBox
    const svgGroups = container.querySelectorAll('svg[role="group"]');
    expect(svgGroups).toHaveLength(2);
    expect(svgGroups[0]).toHaveAttribute("viewBox", "0 0 460 350");
    expect(svgGroups[1]).toHaveAttribute("viewBox", "0 0 460 350");

    // 12 interactive SVG targets (6 anterior + 6 posterior)
    const svgButtons = container.querySelectorAll('svg g[role="button"]');
    expect(svgButtons).toHaveLength(12);

    // Anterior view: viewer-left slot = patient's RIGHT leg, viewer-right slot = patient's LEFT leg
    const antSvg = container.querySelector('svg[data-view="anterior"]')!;
    expect(
      antSvg.querySelector('[data-leg-slot="left"]')
    ).toHaveAttribute("data-leg-side", "right");
    expect(
      antSvg.querySelector('[data-leg-slot="right"]')
    ).toHaveAttribute("data-leg-side", "left");

    // Posterior view: viewer-left slot = patient's LEFT leg, viewer-right slot = patient's RIGHT leg
    const postSvg = container.querySelector('svg[data-view="posterior"]')!;
    expect(
      postSvg.querySelector('[data-leg-slot="left"]')
    ).toHaveAttribute("data-leg-side", "left");
    expect(
      postSvg.querySelector('[data-leg-slot="right"]')
    ).toHaveAttribute("data-leg-side", "right");

    // Clinical markers: pure Thai, no English jargon in Client TH mode
    expect(screen.getAllByText("ด้านหน้า").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("ด้านหลัง").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("แสดงทั้งหน้า-หลัง")).toBeInTheDocument();
    expect(screen.getAllByText("ด้านใน").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("ด้านนอก").length).toBeGreaterThanOrEqual(2);
    expect(container.textContent).not.toMatch(
      /\b(Medial|Lateral|Anterior|Posterior|Diffuse|Right|Left)\b/i
    );
    expect(container.textContent).not.toMatch(/\([RL]\)/);
  });

  it("supports Anterior / Posterior / Show Both tab switching with live count badges", () => {
    const { container } = render(<ControlledClientHarness language="en" />);

    const antCard = container.querySelector('[data-view-card="anterior"]')!;
    const postCard = container.querySelector('[data-view-card="posterior"]')!;
    const tabAnt = container.querySelector("#client-zone-svg-toggle-anterior")!;
    const tabPost = container.querySelector("#client-zone-svg-toggle-posterior")!;
    const tabBoth = container.querySelector("#client-zone-svg-toggle-both")!;

    // Default tab is anterior
    expect(tabAnt).toHaveAttribute("aria-selected", "true");
    expect(antCard.className).not.toContain("hidden");
    expect(postCard.className).toContain("hidden");

    // Mark right anterior (anterior-only) and left posterior (posterior-only)
    fireEvent.click(container.querySelector("#client-zone-svg-right-anterior")!);
    fireEvent.click(container.querySelector("#client-zone-svg-left-posterior")!);

    expect(tabAnt).toHaveTextContent("1");
    expect(tabPost).toHaveTextContent("1");

    // Switch to posterior tab
    fireEvent.click(tabPost);
    expect(tabPost).toHaveAttribute("aria-selected", "true");
    expect(antCard.className).toContain("hidden");
    expect(postCard.className).not.toContain("hidden");

    // Switch to Show Both tab -> both separated cards visible
    fireEvent.click(tabBoth);
    expect(tabBoth).toHaveAttribute("aria-selected", "true");
    expect(antCard.className).not.toContain("hidden");
    expect(postCard.className).not.toContain("hidden");
  });

  it("toggles Right and Left legs independently via SVG and >=56px companion controls, keeping flat onChange compatible", () => {
    const { container } = render(<ControlledClientHarness language="th" />);

    const summary = screen.getByTestId("client-zone-summary");
    expect(summary).toHaveTextContent("ยังไม่ได้เลือกตำแหน่ง");

    // 1. Tap Right leg anterior on SVG -> ONLY right leg selected
    const rightAnt = container.querySelector("#client-zone-svg-right-anterior")!;
    const leftAnt = container.querySelector("#client-zone-svg-left-anterior")!;
    fireEvent.click(rightAnt);

    expect(rightAnt).toHaveAttribute("aria-pressed", "true");
    expect(leftAnt).toHaveAttribute("aria-pressed", "false");
    expect(summary).toHaveTextContent("ตำแหน่งที่เลือก: เข่าขวา: ด้านหน้าเข่า");

    // Verify FINDING_META.pain fill (active editing zone uses bold dark outline #0F172A)
    expect(
      rightAnt.querySelectorAll('[fill="rgba(220, 38, 38, 0.32)"]')
    ).toHaveLength(1);
    expect(
      rightAnt.querySelectorAll('path[stroke="#0F172A"]')
    ).toHaveLength(1);

    // 2. Tap Left leg medial on SVG -> Left leg gets medial independently; right anterior adopts #DC2626 stroke
    const leftMed = container.querySelector("#client-zone-svg-left-medial")!;
    const rightMed = container.querySelector("#client-zone-svg-right-medial")!;
    fireEvent.click(leftMed);

    expect(
      rightAnt.querySelectorAll(
        '[fill="rgba(220, 38, 38, 0.32)"][stroke="#DC2626"]'
      )
    ).toHaveLength(1);

    expect(leftMed).toHaveAttribute("aria-pressed", "true");
    expect(rightMed).toHaveAttribute("aria-pressed", "false");
    expect(summary).toHaveTextContent(
      "ตำแหน่งที่เลือก: เข่าขวา: ด้านหน้าเข่า · เข่าซ้าย: ด้านในเข่า"
    );
    expect(
      JSON.parse(screen.getByTestId("client-zones-flat").textContent ?? "[]")
    ).toEqual(["anterior", "medial"]);
    expect(
      JSON.parse(screen.getByTestId("client-zones-by-side").textContent ?? "{}")
    ).toEqual({ right: ["anterior"], left: ["medial"] });

    // 3. Senior-friendly >=56px side selector + companion buttons
    for (const side of ["right", "left", "bilateral"]) {
      const sideBtn = container.querySelector(
        `#client-side-btn-${side}`
      ) as HTMLButtonElement;
      expect(sideBtn).not.toBeNull();
      expect(sideBtn.className).toContain("min-h-[56px]");
      expect(sideBtn.style.minHeight).toBe("56px");
    }

    // Select Both Knees and tap medial -> adds medial to right too (now both)
    fireEvent.click(container.querySelector("#client-side-btn-bilateral")!);
    const btnMedial = container.querySelector(
      "#client-zone-btn-medial"
    ) as HTMLButtonElement;
    expect(btnMedial.className).toContain("min-h-[56px]");
    expect(btnMedial.style.minHeight).toBe("56px");
    fireEvent.click(btnMedial);

    expect(rightMed).toHaveAttribute("aria-pressed", "true");
    expect(leftMed).toHaveAttribute("aria-pressed", "true");

    // 4. Dedicated diffuse pill exists (no duplicate #client-zone-btn-diffuse)
    const diffusePill = container.querySelector("#client-zone-svg-diffuse")!;
    expect(diffusePill).not.toBeNull();
    expect(container.querySelector("#client-zone-btn-diffuse")).toBeNull();
    fireEvent.click(diffusePill);
    expect(summary).toHaveTextContent("ปวดทั่วทั้งเข่า");

    // 5. All focal companion buttons >=56px and No pain resets everything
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
    expect(noPainBtn).toHaveTextContent("วันนี้ไม่ปวด");
    fireEvent.click(noPainBtn);
    expect(summary).toHaveTextContent("ตำแหน่งที่เลือก: ไม่มีอาการปวดวันนี้");
    expect(rightAnt).toHaveAttribute("aria-pressed", "false");
    expect(leftMed).toHaveAttribute("aria-pressed", "false");
  });

  it("supports legacy flat selectedZones without side info, English labels without Thai leakage, and xlarge fontScale (22px)", () => {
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

  it("ensures unique DOM IDs, posterior-view sync, and keyboard Enter/Space activation", () => {
    const { container } = render(<ControlledClientHarness initialZones={[]} />);

    const allIds = Array.from(container.querySelectorAll("[id]")).map(
      (el) => el.id
    );
    expect(allIds.length).toBe(new Set(allIds).size);

    // Activate Left medial via posterior view and verify anterior Left medial syncs
    const postLeftMedial = container.querySelector(
      "#client-zone-svg-left-medial-posterior"
    )!;
    fireEvent.click(postLeftMedial);
    expect(
      container.querySelector("#client-zone-svg-left-medial")
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      container.querySelector("#client-zone-svg-right-medial")
    ).toHaveAttribute("aria-pressed", "false");

    // Keyboard Enter on Right lateral anterior and Space on Right posterior
    fireEvent.keyDown(container.querySelector("#client-zone-svg-right-lateral")!, {
      key: "Enter",
    });
    fireEvent.keyDown(container.querySelector("#client-zone-svg-right-posterior")!, {
      key: " ",
    });

    expect(screen.getByTestId("client-zone-summary")).toHaveTextContent(
      "เข่าขวา: ด้านนอกเข่า, ด้านหลังเข่า · เข่าซ้าย: ด้านในเข่า"
    );
  });
});

describe("KneePTChart / Bilateral PT Mode", () => {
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

  it("supports Left / Right / Bilateral switching and verifies 12 bilateral targets with anatomical fibula orientation", () => {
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
    expect(container.querySelectorAll('svg g[role="button"]')).toHaveLength(12);

    const antSvg = container.querySelector('svg[data-view="anterior"]')!;
    const postSvg = container.querySelector('svg[data-view="posterior"]')!;

    // Anterior: viewer-left = Right (R), viewer-right = Left (L)
    expect(antSvg.querySelector('[data-leg-slot="left"]')).toHaveAttribute(
      "data-leg-side",
      "right"
    );
    expect(antSvg.querySelector('[data-leg-slot="right"]')).toHaveAttribute(
      "data-leg-side",
      "left"
    );

    // Posterior: viewer-left = Left (L), viewer-right = Right (R)
    expect(postSvg.querySelector('[data-leg-slot="left"]')).toHaveAttribute(
      "data-leg-side",
      "left"
    );
    expect(postSvg.querySelector('[data-leg-slot="right"]')).toHaveAttribute(
      "data-leg-side",
      "right"
    );

    // Unique IDs across entire PT chart
    const ids = Array.from(container.querySelectorAll("[id]")).map((el) => el.id);
    expect(ids.length).toBe(new Set(ids).size);

    // Zero Thai characters in EN mode
    expect(container.textContent).not.toMatch(/[\u0E00-\u0E7F]/);

    fireEvent.click(container.querySelector("#pt-side-btn-left")!);
    expect(onSideSpy).toHaveBeenCalledWith("left");

    fireEvent.click(container.querySelector("#pt-side-btn-bilateral")!);
    expect(onSideSpy).toHaveBeenCalledWith("bilateral");
  });

  it("opens inline tagger with clicked leg side pre-selected, always displays side selector, and renders findings independently per leg", () => {
    const { container } = render(<ControlledPTHarness initialSide="right" />);

    // Click LEFT leg medial on SVG even though primary affectedSide is "right"
    fireEvent.click(container.querySelector("#pt-zone-svg-left-medial")!);
    expect(
      container.querySelector("#pt-inline-finding-tagger")
    ).toBeInTheDocument();

    // Tagger side selector is always rendered, with left pre-selected
    expect(container.querySelector("#pt-tagger-side-left")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(container.querySelector("#pt-tagger-side-right")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    expect(container.querySelector("#pt-tagger-side-bilateral")).toBeInTheDocument();

    // Tag severe pain + note on Left medial
    fireEvent.click(container.querySelector("#pt-severity-severe")!);
    fireEvent.click(container.querySelector("#pt-finding-type-pain")!);
    fireEvent.change(container.querySelector("#pt-finding-note-input")!, {
      target: { value: "Left joint line tender" },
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
        note: "Left joint line tender",
      },
    ]);

    // Left medial shows pressed + badge "1"; Right medial remains unpressed with no badge
    expect(container.querySelector("#pt-zone-svg-left-medial")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(container.querySelector("#pt-zone-svg-left-medial")!.textContent).toContain(
      "1"
    );
    expect(container.querySelector("#pt-zone-svg-right-medial")).toHaveAttribute(
      "aria-pressed",
      "false"
    );

    // Click RIGHT leg posterior -> tagger pre-selects right, switch to bilateral inside tagger -> highlights BOTH legs
    fireEvent.click(container.querySelector("#pt-zone-svg-right-posterior")!);
    expect(container.querySelector("#pt-tagger-side-right")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    fireEvent.click(container.querySelector("#pt-tagger-side-bilateral")!);
    fireEvent.click(container.querySelector("#pt-finding-type-swelling")!);

    expect(container.querySelector("#pt-zone-svg-right-posterior")).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(container.querySelector("#pt-zone-svg-left-posterior")).toHaveAttribute(
      "aria-pressed",
      "true"
    );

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

  it("supports PT Thai mode badges, separate per-leg counts, and accessible close/remove labels", () => {
    const { container } = render(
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
          {
            zone: "anterior",
            side: "bilateral",
            finding_type: "swelling",
            severity: "mild",
          },
        ]}
        language="th"
      />
    );

    expect(container).toHaveTextContent("ข้างที่มีอาการ");
    expect(container).toHaveTextContent("รายการตรวจร่างกายตามตำแหน่ง (3)");
    // Right leg anterior sees right + bilateral = 2; Left leg anterior sees left + bilateral = 2
    expect(container.querySelector("#pt-zone-svg-right-anterior")!.textContent).toContain("2");
    expect(container.querySelector("#pt-zone-svg-left-anterior")!.textContent).toContain("2");

    // Thai aria-label on remove button & close tagger button
    expect(container.querySelector("#pt-remove-finding-0")).toHaveAttribute(
      "aria-label",
      expect.stringContaining("ลบอาการ")
    );
    fireEvent.click(container.querySelector("#pt-zone-svg-right-medial")!);
    expect(container.querySelector("#pt-tagger-side-right")).toHaveTextContent("ขวา (R)");
    expect(container.querySelector("#pt-tagger-side-left")).toHaveTextContent("ซ้าย (L)");
    expect(container.querySelector("#pt-tagger-side-bilateral")).toHaveTextContent(
      "สองข้าง (L+R)"
    );
    expect(
      container.querySelector('button[aria-label="ปิดหน้าต่างบันทึกอาการ"]')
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

  function extractPathYs(d: string): number[] {
    const ys: number[] = [];
    const cmdRegex = /([MLCQ])\s*([^MLCQZ]+)/g;
    let match: RegExpExecArray | null;
    while ((match = cmdRegex.exec(d)) !== null) {
      const nums = match[2].match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
      for (let i = 1; i < nums.length; i += 2) {
        ys.push(nums[i]);
      }
    }
    return ys;
  }

  it("renders knee-joint-only diffuse overlay on both Anterior and Posterior views with unique defs IDs and translucent inactive sub-zones in Client mode", () => {
    const { container } = render(
      <ControlledClientHarness language="th" affectedSide="right" />
    );

    // SVG <defs> IDs are uniquely prefixed per view (ant- vs post-) with zero duplicates across DOM
    const allIds = Array.from(container.querySelectorAll("[id]")).map(
      (el) => el.id
    );
    expect(allIds.length).toBe(new Set(allIds).size);
    const defsIds = Array.from(
      container.querySelectorAll("svg defs [id]")
    ).map((el) => el.id);
    expect(defsIds.some((id) => id.startsWith("ant-"))).toBe(true);
    expect(defsIds.some((id) => id.startsWith("post-"))).toBe(true);

    // Click diffuse on default side ("right")
    fireEvent.click(container.querySelector("#client-zone-svg-diffuse")!);

    const antSvg = container.querySelector('svg[data-view="anterior"]')!;
    const postSvg = container.querySelector('svg[data-view="posterior"]')!;

    for (const svg of [antSvg, postSvg]) {
      const overlays = svg.querySelectorAll('[data-diffuse-overlay="knee-joint"]');
      expect(overlays).toHaveLength(1);
      const overlay = overlays[0];
      expect(overlay).toHaveAttribute("data-side", "right");
      expect(overlay).toHaveAttribute("fill", "rgba(220, 38, 38, 0.32)");
      expect(overlay).toHaveAttribute("stroke", "#0F172A");

      const d = overlay.getAttribute("d") ?? "";
      const ys = extractPathYs(d);
      expect(ys.length).toBeGreaterThan(0);
      expect(ys.every((y) => y >= 150 && y <= 235)).toBe(true);
      expect(ys.some((y) => y < 100 || y > 280)).toBe(false);

      // Must NOT match the full leg outline silhouette path
      const outlinePaths = Array.from(svg.querySelectorAll("path")).filter(
        (p) => p !== overlay && p.getAttribute("fill")?.startsWith("url(#")
      );
      expect(outlinePaths.every((p) => p.getAttribute("d") !== d)).toBe(true);
    }

    // Inactive sub-zones on the diffuse right leg switch to translucent fill so diffuse glow isn't masked
    for (const sel of [
      "#client-zone-svg-right-anterior",
      "#client-zone-svg-right-medial",
      "#client-zone-svg-right-lateral",
      "#client-zone-svg-right-posterior",
    ]) {
      expect(
        container.querySelector(`${sel} path[fill="rgba(255, 255, 255, 0.08)"]`)
      ).not.toBeNull();
    }
    // Untargeted left leg sub-zones retain neutral opaque fill
    expect(
      container.querySelector(
        '#client-zone-svg-left-anterior path[fill="rgba(241, 245, 249, 0.72)"]'
      )
    ).not.toBeNull();

    // Unset right diffuse, switch to Left knee -> ONLY left leg highlights on both views
    fireEvent.click(container.querySelector("#client-zone-svg-diffuse")!);
    fireEvent.click(container.querySelector("#client-side-btn-left")!);
    fireEvent.click(container.querySelector("#client-zone-svg-diffuse")!);
    expect(
      antSvg.querySelectorAll('[data-diffuse-overlay="knee-joint"][data-side="left"]')
    ).toHaveLength(1);
    expect(
      postSvg.querySelectorAll('[data-diffuse-overlay="knee-joint"][data-side="left"]')
    ).toHaveLength(1);
    expect(
      container.querySelectorAll('[data-diffuse-overlay="knee-joint"][data-side="right"]')
    ).toHaveLength(0);

    // Switch to Bilateral -> BOTH legs highlight on both views (4 total knee capsules)
    fireEvent.click(container.querySelector("#client-side-btn-bilateral")!);
    fireEvent.click(container.querySelector("#client-zone-svg-diffuse")!);
    expect(
      container.querySelectorAll('[data-diffuse-overlay="knee-joint"]')
    ).toHaveLength(4);
  });

  it("renders knee-joint-only diffuse editing outline, top-rim badge, and defaults fresh diffuse pill to affectedSide in PT mode", () => {
    const { container } = render(
      <ControlledPTHarness initialSide="right" language="th" />
    );

    // First select LEFT leg medial (findingSide becomes "left" while affectedSide stays "right")
    fireEvent.click(container.querySelector("#pt-zone-svg-left-medial")!);
    expect(container.querySelector("#pt-tagger-side-left")).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    // Click bottom quick-pill #pt-zone-svg-diffuse (fresh zone) -> defaults back to affectedSide ("right")
    fireEvent.click(container.querySelector("#pt-zone-svg-diffuse")!);
    expect(container.querySelector("#pt-tagger-side-right")).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    // Even before choosing a finding chip, knee-capsule editing outline appears on BOTH views for right leg only
    const antSvg = container.querySelector('svg[data-view="anterior"]')!;
    const postSvg = container.querySelector('svg[data-view="posterior"]')!;
    for (const svg of [antSvg, postSvg]) {
      const editOverlay = svg.querySelector(
        '[data-diffuse-overlay="knee-joint"][data-side="right"]'
      )!;
      expect(editOverlay).toBeInTheDocument();
      expect(editOverlay).toHaveAttribute("stroke", "#0F172A");
      expect(editOverlay).toHaveAttribute("stroke-dasharray", "5 3");
      expect(
        svg.querySelector('[data-diffuse-overlay="knee-joint"][data-side="left"]')
      ).toBeNull();
    }

    // Tag swelling finding on right diffuse -> colored capsule, knee-only Y bounds, translucent sub-zones, badge "1" on both views
    fireEvent.click(container.querySelector("#pt-finding-type-swelling")!);
    for (const svg of [antSvg, postSvg]) {
      const overlay = svg.querySelector(
        '[data-diffuse-overlay="knee-joint"][data-side="right"]'
      )!;
      expect(overlay).toHaveAttribute("fill", "rgba(37, 99, 235, 0.30)");
      const ys = extractPathYs(overlay.getAttribute("d") ?? "");
      expect(ys.length).toBeGreaterThan(0);
      expect(ys.every((y) => y >= 150 && y <= 235)).toBe(true);

      const rightLeg = svg.querySelector('[data-leg-side="right"]')!;
      expect(
        rightLeg.querySelectorAll('path[fill="rgba(255, 255, 255, 0.08)"]')
          .length
      ).toBe(3);
      // Finding badge renders at top rim of knee capsule (cy=155 -> rect y=146)
      expect(rightLeg.querySelector('rect[y="146"]')).toBeInTheDocument();
    }

    // Tag left diffuse pain via inline tagger -> both legs now show independent diffuse capsules
    fireEvent.click(container.querySelector("#pt-tagger-side-left")!);
    fireEvent.click(container.querySelector("#pt-finding-type-pain")!);
    expect(
      container.querySelectorAll('[data-diffuse-overlay="knee-joint"]')
    ).toHaveLength(4);
    expect(
      antSvg.querySelector(
        '[data-diffuse-overlay="knee-joint"][data-side="left"]'
      )
    ).toHaveAttribute("fill", "rgba(220, 38, 38, 0.32)");

    // Remove first finding (right swelling) -> only left leg keeps diffuse overlay
    fireEvent.click(container.querySelector("#pt-remove-finding-0")!);
    expect(
      container.querySelectorAll('[data-diffuse-overlay="knee-joint"][data-side="right"]')
    ).toHaveLength(0);
    expect(
      container.querySelectorAll('[data-diffuse-overlay="knee-joint"][data-side="left"]')
    ).toHaveLength(2);
  });

  it("provides full PT-app parity in Client mode with pure Thai copy, 1-tap pain default, 5-symptom tagger, colored SVG fills/badges, and findings list editing", () => {
    const { container } = render(
      <ControlledClientHarness initialFindings={[]} affectedSide="right" language="th" />
    );

    // 1. Top affected side selector & 5-symptom legend render above SVG
    expect(container).toHaveTextContent("ข้างที่มีอาการ");
    for (const label of [
      "ปวด",
      "กดเจ็บ",
      "บวม / มีน้ำในข้อ",
      "กล้ามเนื้อตึงตัว",
      "ชา / เส้นประสาท",
    ]) {
      expect(container.textContent).toContain(label);
    }

    // Primary leg highlight stroke (#0D9488) present on right leg gradient stop
    const antSvg = container.querySelector('svg[data-view="anterior"]')!;
    const stops = Array.from(antSvg.querySelectorAll("defs stop"));
    expect(stops.some((s) => s.getAttribute("stop-color") === "#0D9488")).toBe(
      true
    );

    // 2. Tap right anterior -> auto-adds default "pain" finding and opens inline tagger
    fireEvent.click(container.querySelector("#client-zone-svg-right-anterior")!);
    expect(
      container.querySelector("#client-inline-finding-tagger")
    ).toBeInTheDocument();
    expect(container.querySelector("#client-finding-type-pain")).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    // Pure Thai check even with inline tagger & findings list open (exclude test harness JSON <pre>)
    const chartRoot = container.querySelector('[data-font-scale]')!;
    expect(chartRoot.textContent).not.toMatch(
      /\b(Medial|Lateral|Anterior|Posterior|Diffuse|Right|Left)\b/i
    );
    expect(chartRoot.textContent).not.toMatch(/\([RL]\)/);

    // Unique DOM IDs check
    const ids = Array.from(container.querySelectorAll("[id]")).map((el) => el.id);
    expect(ids.length).toBe(new Set(ids).size);

    // 3. Toggle pain OFF and swelling ON -> blue fill rgba(37, 99, 235, 0.30) + count badge "1"
    fireEvent.click(container.querySelector("#client-finding-type-pain")!);
    fireEvent.click(container.querySelector("#client-finding-type-swelling")!);
    fireEvent.click(container.querySelector("#client-severity-severe")!);
    fireEvent.change(container.querySelector("#client-finding-note-input")!, {
      target: { value: "บวมหลังเดินตลาด" },
    });

    const rightAnt = container.querySelector("#client-zone-svg-right-anterior")!;
    expect(
      rightAnt.querySelectorAll('[fill="rgba(37, 99, 235, 0.30)"]')
    ).toHaveLength(1);
    expect(rightAnt.textContent).toContain("1");

    const parsed1 = JSON.parse(
      screen.getByTestId("client-findings-json").textContent ?? "[]"
    ) as ClinicalZoneFinding[];
    expect(parsed1).toEqual([
      {
        zone: "anterior",
        side: "right",
        finding_type: "swelling",
        severity: "severe",
        note: "บวมหลังเดินตลาด",
      },
    ]);

    // 4. Findings list inline edit (severity -> mild, note update)
    const list = screen.getByTestId("client-findings-list");
    expect(list).toHaveTextContent("รายการจุดอาการที่บันทึก (1)");
    fireEvent.click(screen.getByTestId("client-finding-sev-0-mild"));
    fireEvent.change(screen.getByTestId("client-finding-note-0"), {
      target: { value: "บวมนิดเดียว" },
    });

    const parsed2 = JSON.parse(
      screen.getByTestId("client-findings-json").textContent ?? "[]"
    ) as ClinicalZoneFinding[];
    expect(parsed2[0]).toMatchObject({
      severity: "mild",
      note: "บวมนิดเดียว",
    });

    // 5. Remove single item and verify clear all + no-pain flow
    fireEvent.click(container.querySelector("#client-zone-btn-medial")!);
    expect(screen.getByTestId("client-findings-list")).toHaveTextContent(
      "รายการจุดอาการที่บันทึก (2)"
    );
    fireEvent.click(container.querySelector("#client-remove-finding-0")!);
    expect(screen.getByTestId("client-findings-list")).toHaveTextContent(
      "รายการจุดอาการที่บันทึก (1)"
    );
    fireEvent.click(container.querySelector("#client-clear-findings-btn")!);
    expect(screen.queryByTestId("client-findings-list")).toBeNull();
    expect(screen.getByTestId("client-zone-summary")).toHaveTextContent(
      "ยังไม่ได้เลือกตำแหน่ง"
    );
  });
});
