import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  createLocalDataRepository,
  DataRepositoryProvider,
  getLocalDateString,
  SYNC_PAYLOAD_PREFIX,
  type DataRepository,
} from "@knee-oa/shared-storage";
import { SyncHandoffModule } from "./index";

function createTestRepo(): DataRepository & { dispose: () => void } {
  return createLocalDataRepository({
    storageKey: `test_sync_handoff_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 8)}`,
    enableDevBridge: false,
  });
}

describe("SyncHandoffModule", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders Shareable Client Demo Link, deterministic SVG sync matrix, KEOA1 token, and copies with Copied! confirmation", async () => {
    const repo = createTestRepo();
    const writeTextMock = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    render(
      <DataRepositoryProvider repository={repo}>
        <SyncHandoffModule
          activePatientId="pat_somchai_01"
          onSelectPatient={vi.fn()}
          onNavigate={vi.fn()}
          language="en"
        />
      </DataRepositoryProvider>
    );

    const urlInput = (await screen.findByTestId(
      "client-demo-url"
    )) as HTMLInputElement;
    await waitFor(() => {
      expect(urlInput.value).toMatch(
        /^http:\/\/localhost:5173\/\?patient=pat_somchai_01#sync=KEOA1:/
      );
    });

    const tokenField = screen.getByTestId(
      "sync-token-string"
    ) as HTMLTextAreaElement;
    expect(tokenField.value.startsWith(SYNC_PAYLOAD_PREFIX)).toBe(true);

    const svgMatrix = screen.getByTestId("sync-matrix-svg");
    expect(svgMatrix.tagName.toLowerCase()).toBe("svg");
    expect(svgMatrix.querySelectorAll("rect").length).toBeGreaterThan(20);

    const openAnchor = document.getElementById(
      "link-open-client-app"
    ) as HTMLAnchorElement;
    expect(openAnchor).not.toBeNull();
    expect(openAnchor.getAttribute("target")).toBe("_blank");
    expect(openAnchor.getAttribute("rel")).toContain("noopener");
    expect(openAnchor.getAttribute("rel")).toContain("noreferrer");
    expect(openAnchor.getAttribute("href")).toBe(urlInput.value);

    // Copy client demo link
    const copyLinkBtn = document.getElementById(
      "btn-copy-client-link"
    ) as HTMLButtonElement;
    fireEvent.click(copyLinkBtn);

    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(urlInput.value);
      expect(copyLinkBtn.textContent).toContain("Copied!");
    });
    expect(screen.getByTestId("copy-link-confirmation")).toBeTruthy();

    // Update configurable client origin
    const originInput = document.getElementById(
      "input-client-origin"
    ) as HTMLInputElement;
    fireEvent.change(originInput, {
      target: { value: "https://client.clinic.local/" },
    });
    expect(urlInput.value).toMatch(
      /^https:\/\/client\.clinic\.local\/\?patient=pat_somchai_01#sync=KEOA1:/
    );

    // Copy KEOA1 token
    const copyTokenBtn = document.getElementById(
      "btn-copy-sync-token"
    ) as HTMLButtonElement;
    fireEvent.click(copyTokenBtn);
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(tokenField.value);
      expect(copyTokenBtn.textContent).toContain("Copied!");
    });

    repo.dispose();
  });

  it("exports full backup as knee-oa-hep-backup-YYYY-MM-DD.json and imports pasted or uploaded JSON/KEOA1 payloads", async () => {
    const repo = createTestRepo();
    const onSelectPatient = vi.fn();

    const createObjectUrlSpy = vi.fn(() => "blob:mock-backup-url");
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectUrlSpy,
      configurable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: revokeObjectUrlSpy,
      configurable: true,
    });

    const clickedDownloads: Array<{ download: string; href: string }> = [];
    const origCreateElement = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation(((
      tagName: string,
      options?: ElementCreationOptions
    ) => {
      const el = origCreateElement(tagName, options);
      if (tagName.toLowerCase() === "a") {
        const anchor = el as HTMLAnchorElement;
        vi.spyOn(anchor, "click").mockImplementation(() => {
          clickedDownloads.push({
            download: anchor.download,
            href: anchor.href,
          });
        });
      }
      return el;
    }) as typeof document.createElement);

    render(
      <DataRepositoryProvider repository={repo}>
        <SyncHandoffModule
          activePatientId="pat_somchai_01"
          onSelectPatient={onSelectPatient}
          onNavigate={vi.fn()}
          language="en"
        />
      </DataRepositoryProvider>
    );

    await screen.findByTestId("client-demo-url");

    // Export full backup
    const exportBtn = document.getElementById(
      "btn-export-all-json"
    ) as HTMLButtonElement;
    fireEvent.click(exportBtn);

    const expectedFilename = `knee-oa-hep-backup-${getLocalDateString()}.json`;
    await waitFor(() => {
      expect(clickedDownloads.length).toBe(1);
      expect(clickedDownloads[0].download).toBe(expectedFilename);
    });
    expect(screen.getByTestId("export-backup-feedback").textContent).toContain(
      expectedFilename
    );

    // Prepare a valid KEOA1 payload from another repo with a custom patient
    const externalRepo = createTestRepo();
    await externalRepo.createPatient({
      patient_id: "pat_imported_99",
      full_name_th: "คุณนำเข้า ทดสอบ",
      full_name_en: "Imported Patient",
      age: 71,
    });
    const externalToken =
      await externalRepo.exportPatientSyncPayload("pat_imported_99");
    const externalBackupJson = await externalRepo.exportAllDataJson();
    externalRepo.dispose();

    // Paste KEOA1 token & import
    const importTextarea = document.getElementById(
      "textarea-import-payload"
    ) as HTMLTextAreaElement;
    fireEvent.change(importTextarea, { target: { value: externalToken } });
    fireEvent.click(
      document.getElementById("btn-import-payload") as HTMLButtonElement
    );

    await waitFor(() => {
      const banner = screen.getByTestId("import-result-banner");
      expect(banner.getAttribute("data-imported-patients")).toBe("1");
      expect(banner.textContent).toContain("pat_imported_99");
    });
    expect(onSelectPatient).toHaveBeenCalledWith("pat_imported_99");

    // Upload JSON file & import
    const fileInput = document.getElementById(
      "input-import-file"
    ) as HTMLInputElement;
    const jsonFile = new File([externalBackupJson], "clinic-backup.json", {
      type: "application/json",
    });
    fireEvent.change(fileInput, { target: { files: [jsonFile] } });

    await waitFor(() => {
      const banner = screen.getByTestId("import-result-banner");
      expect(banner.getAttribute("data-imported-patients")).toBe("4");
    });

    // Invalid payload shows clear 0 imported error state
    fireEvent.change(importTextarea, { target: { value: "{bad-json" } });
    fireEvent.click(
      document.getElementById("btn-import-payload") as HTMLButtonElement
    );

    await waitFor(() => {
      const banner = screen.getByTestId("import-result-banner");
      expect(banner.getAttribute("data-imported-patients")).toBe("0");
      expect(banner.textContent).toContain("Import failed");
    });

    repo.dispose();
  });

  it("requires inline 2-click confirmation to reset demo seed data and displays Storage Adapter Architecture details", async () => {
    const repo = createTestRepo();
    const onSelectPatient = vi.fn();

    await repo.createPatient({
      patient_id: "pat_temp_custom",
      full_name_th: "คุณชั่วคราว",
      full_name_en: "Temporary Custom",
      age: 64,
    });

    render(
      <DataRepositoryProvider repository={repo}>
        <SyncHandoffModule
          activePatientId="pat_temp_custom"
          onSelectPatient={onSelectPatient}
          onNavigate={vi.fn()}
          language="en"
        />
      </DataRepositoryProvider>
    );

    await screen.findByTestId("client-demo-url");

    // Storage adapter panel assertions
    const adapterPanel = screen.getByTestId("storage-adapter-panel");
    expect(adapterPanel.textContent).toContain("LocalDataRepository");
    expect(adapterPanel.textContent).toContain("localStorage");
    expect(adapterPanel.textContent).toContain("BroadcastChannel");
    expect(adapterPanel.textContent).toContain("/__hep_sync");
    expect(adapterPanel.textContent).toContain("SupabaseDataRepositoryStub");
    expect(adapterPanel.textContent).toContain("patients");
    expect(adapterPanel.textContent).toContain("pt_baselines");
    expect(adapterPanel.textContent).toContain("daily_logs");

    // 1st click opens confirmation without resetting yet
    fireEvent.click(
      document.getElementById("btn-reset-seed") as HTMLButtonElement
    );
    expect(screen.getByTestId("reset-seed-confirm-box")).toBeTruthy();
    expect(await repo.getPatient("pat_temp_custom")).not.toBeNull();

    // Cancel aborts reset cleanly
    fireEvent.click(
      document.getElementById("btn-cancel-reset-seed") as HTMLButtonElement
    );
    expect(screen.queryByTestId("reset-seed-confirm-box")).toBeNull();
    expect(await repo.getPatient("pat_temp_custom")).not.toBeNull();

    // 2-click confirm resets to 3 seed cases
    fireEvent.click(
      document.getElementById("btn-reset-seed") as HTMLButtonElement
    );
    fireEvent.click(
      document.getElementById("btn-confirm-reset-seed") as HTMLButtonElement
    );

    await waitFor(async () => {
      expect(screen.getByTestId("reset-seed-feedback")).toBeTruthy();
      expect(await repo.listPatients()).toHaveLength(3);
      expect(await repo.getPatient("pat_temp_custom")).toBeNull();
    });
    expect(onSelectPatient).toHaveBeenCalledWith("pat_somchai_01");

    repo.dispose();
  });

  it("supports Thai localization, live revision updates on baseline mutation, and unknown-patient fallback", async () => {
    const repo = createTestRepo();
    const onSelectPatient = vi.fn();
    const onNavigate = vi.fn();

    const { rerender } = render(
      <DataRepositoryProvider repository={repo}>
        <SyncHandoffModule
          activePatientId="pat_somchai_01"
          onSelectPatient={onSelectPatient}
          onNavigate={onNavigate}
          language="th"
        />
      </DataRepositoryProvider>
    );

    const tokenBefore = await waitFor(() => {
      const el = screen.getByTestId(
        "sync-token-string"
      ) as HTMLTextAreaElement;
      expect(el.value.startsWith(SYNC_PAYLOAD_PREFIX)).toBe(true);
      return el.value;
    });

    expect(document.body.textContent).toContain("ซิงก์ข้อมูลและส่งต่อให้ผู้ป่วย");
    expect(document.body.textContent).toContain("ตัวอักษร");

    // Mutate baseline via repository; DataRepositoryProvider revision bumps and token updates automatically
    const baseline = await repo.getPTBaseline("pat_somchai_01");
    await repo.savePTBaseline({
      ...(baseline ?? { patient_id: "pat_somchai_01" }),
      patient_id: "pat_somchai_01",
      max_allowed_tier: 1,
    });

    await waitFor(() => {
      const el = screen.getByTestId(
        "sync-token-string"
      ) as HTMLTextAreaElement;
      expect(el.value).not.toBe(tokenBefore);
    });

    // Missing patient fallback
    rerender(
      <DataRepositoryProvider repository={repo}>
        <SyncHandoffModule
          activePatientId="pat_missing_999"
          onSelectPatient={onSelectPatient}
          onNavigate={onNavigate}
          language="en"
        />
      </DataRepositoryProvider>
    );

    await waitFor(() => {
      expect(document.body.textContent).toContain('record "pat_missing_999" not found');
    });

    repo.dispose();
  });
});
