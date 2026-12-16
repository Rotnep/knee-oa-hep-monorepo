import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FINDING_TYPE_LABELS,
  FONT_SCALE_STORAGE_KEY,
  LANG_STORAGE_KEY,
  STATUS_LABELS,
  SYMPTOM_QUALITY_LABELS,
  THEME_MODES,
  THEME_STORAGE_KEY,
  TIER_DESCRIPTIONS,
  ZONE_LABELS,
  applyThemeToDocument,
  formatDisplayDate,
  getClientBodyFontSizePx,
  getPainLevelMeta,
  getStoredFontScale,
  getStoredLanguage,
  getStoredThemeMode,
  getSystemPrefersDark,
  normalizeThemeMode,
  resolveThemeMode,
  setStoredFontScale,
  setStoredLanguage,
  setStoredThemeMode,
  subscribeToSystemThemeChange,
  t,
  tokens,
  translations,
  type ExerciseTierKey,
  type FindingTypeKey,
  type KneeZoneKey,
  type PatientStatusKey,
  type SymptomQualityKey,
} from "../src/index";

describe("@knee-oa/ui-tokens design tokens", () => {
  it("provides exact senior-friendly client palette and typography constants", () => {
    expect(tokens.client.canvas).toBe("#FAFBF9");
    expect(tokens.client.surface).toBe("#FFFFFF");
    expect(tokens.client.textPrimary).toBe("#111827");
    expect(tokens.client.textSecondary).toBe("#374151");
    expect(tokens.client.primary).toBe("#0F766E");
    expect(tokens.client.primaryHover).toBe("#115E59");
    expect(tokens.client.lockRed).toBe("#B91C1C");
    expect(tokens.client.lockBg).toBe("#FEF2F2");
    expect(tokens.client.referAmber).toBe("#B45309");
    expect(tokens.client.referBg).toBe("#FFFBEB");
    expect(tokens.client.clearedGreen).toBe("#047857");
    expect(tokens.client.clearedBg).toBe("#ECFDF5");
    expect(tokens.client.activeZoneFill).toBe("rgba(239, 68, 68, 0.45)");
    expect(tokens.client.activeZoneStroke).toBe("#B91C1C");

    expect(tokens.typography.bodyNormalPx).toBe(18);
    expect(tokens.typography.bodyXLargePx).toBe(22);
    expect(tokens.typography.minTouchTargetPx).toBe(56);
    expect(tokens.typography.primaryCtaMinPx).toBe(62);
    expect(tokens.typography.fontFamilyClient).toBe(
      "'Noto Sans Thai', 'Sarabun', system-ui, sans-serif",
    );
    expect(tokens.typography.fontFamilyPt).toBe(
      "'Inter', 'Noto Sans Thai', system-ui, sans-serif",
    );

    expect(getClientBodyFontSizePx("normal")).toBe(18);
    expect(getClientBodyFontSizePx("xlarge")).toBe(22);
  });

  it("provides exact PT clinical palette", () => {
    expect(tokens.pt.canvas).toBe("#F8FAFC");
    expect(tokens.pt.surface).toBe("#FFFFFF");
    expect(tokens.pt.border).toBe("#E2E8F0");
    expect(tokens.pt.primary).toBe("#0D9488");
    expect(tokens.pt.lock).toBe("#DC2626");
    expect(tokens.pt.refer).toBe("#D97706");
    expect(tokens.pt.cleared).toBe("#059669");
  });

  it("classifies NPRS pain levels accurately", () => {
    expect(getPainLevelMeta(0).level).toBe("none");
    expect(getPainLevelMeta(3).level).toBe("mild");
    expect(getPainLevelMeta(5).level).toBe("moderate");
    expect(getPainLevelMeta(7).level).toBe("severe");
  });
});

describe("@knee-oa/ui-tokens bilingual label parity", () => {
  it("has complete TH and EN key parity in translations with non-empty strings", () => {
    const thKeys = Object.keys(translations.th).sort();
    const enKeys = Object.keys(translations.en).sort();
    expect(thKeys).toEqual(enKeys);
    expect(thKeys.length).toBeGreaterThan(50);

    for (const key of thKeys) {
      expect(translations.th[key]?.trim().length).toBeGreaterThan(0);
      expect(translations.en[key]?.trim().length).toBeGreaterThan(0);

      const thParams = Array.from(
        translations.th[key].matchAll(/\{([a-zA-Z0-9_]+)\}/g),
        (m) => m[1],
      ).sort();
      const enParams = Array.from(
        translations.en[key].matchAll(/\{([a-zA-Z0-9_]+)\}/g),
        (m) => m[1],
      ).sort();
      expect(thParams).toEqual(enParams);
    }
  });

  it("verifies ZONE_LABELS TH/EN completeness for all 5 knee zones", () => {
    const expectedZones: KneeZoneKey[] = [
      "anterior",
      "medial",
      "lateral",
      "posterior",
      "diffuse",
    ];
    expect(Object.keys(ZONE_LABELS).sort()).toEqual([...expectedZones].sort());

    for (const zone of expectedZones) {
      const entry = ZONE_LABELS[zone];
      expect(entry.id).toBe(zone);
      expect(entry.label_th.trim().length).toBeGreaterThan(0);
      expect(entry.label_en.trim().length).toBeGreaterThan(0);
      expect(entry.short_th.trim().length).toBeGreaterThan(0);
      expect(entry.short_en.trim().length).toBeGreaterThan(0);
      expect(entry.description_th.trim().length).toBeGreaterThan(0);
      expect(entry.description_en.trim().length).toBeGreaterThan(0);
    }
  });

  it("verifies SYMPTOM_QUALITY_LABELS TH/EN completeness and neuro screen flags", () => {
    const expectedQualities: SymptomQualityKey[] = [
      "sharp",
      "dull",
      "tight",
      "numb",
      "radiating",
    ];
    expect(Object.keys(SYMPTOM_QUALITY_LABELS).sort()).toEqual(
      [...expectedQualities].sort(),
    );

    expect(SYMPTOM_QUALITY_LABELS.sharp.label_th).toBe("ปวดแปล๊บๆ");
    expect(SYMPTOM_QUALITY_LABELS.dull.label_th).toBe("ปวดตื้อๆ");
    expect(SYMPTOM_QUALITY_LABELS.tight.label_th).toBe("รู้สึกตึง");
    expect(SYMPTOM_QUALITY_LABELS.numb.label_th).toBe("มีอาการชา");
    expect(SYMPTOM_QUALITY_LABELS.radiating.label_th).toBe("ปวดร้าวลงขา");
    expect(SYMPTOM_QUALITY_LABELS.numb.isNeuroScreen).toBe(true);
    expect(SYMPTOM_QUALITY_LABELS.radiating.isNeuroScreen).toBe(true);
    expect(SYMPTOM_QUALITY_LABELS.dull.isNeuroScreen).toBe(false);

    for (const quality of expectedQualities) {
      const entry = SYMPTOM_QUALITY_LABELS[quality];
      expect(entry.label_th.trim().length).toBeGreaterThan(0);
      expect(entry.label_en.trim().length).toBeGreaterThan(0);
      expect(entry.description_th.trim().length).toBeGreaterThan(0);
      expect(entry.description_en.trim().length).toBeGreaterThan(0);
    }
  });

  it("verifies FINDING_TYPE_LABELS and STATUS_LABELS TH/EN completeness", () => {
    const expectedFindings: FindingTypeKey[] = [
      "pain",
      "tenderness",
      "swelling",
      "tightness",
      "numbness",
    ];
    expect(Object.keys(FINDING_TYPE_LABELS).sort()).toEqual(
      [...expectedFindings].sort(),
    );

    for (const finding of expectedFindings) {
      const entry = FINDING_TYPE_LABELS[finding];
      expect(entry.label_th.trim().length).toBeGreaterThan(0);
      expect(entry.label_en.trim().length).toBeGreaterThan(0);
      expect(entry.badgeBg).toMatch(/^#/);
      expect(entry.badgeText).toMatch(/^#/);
      expect(entry.badgeBorder).toMatch(/^#/);
      expect(entry.dotColor).toMatch(/^#/);
    }

    const expectedStatuses: PatientStatusKey[] = [
      "CLEARED",
      "LOCK_HEP",
      "REFER_PT_REASSESS",
      "PENDING_CHECKIN",
    ];
    expect(Object.keys(STATUS_LABELS).sort()).toEqual(
      [...expectedStatuses].sort(),
    );

    for (const status of expectedStatuses) {
      const entry = STATUS_LABELS[status];
      expect(entry.label_th.trim().length).toBeGreaterThan(0);
      expect(entry.label_en.trim().length).toBeGreaterThan(0);
      expect(entry.client_label_th.trim().length).toBeGreaterThan(0);
      expect(entry.client_label_en.trim().length).toBeGreaterThan(0);
      expect(entry.description_th.trim().length).toBeGreaterThan(0);
      expect(entry.description_en.trim().length).toBeGreaterThan(0);
    }
  });

  it("verifies TIER_DESCRIPTIONS TH/EN completeness for Tiers 1-4", () => {
    const expectedTiers: ExerciseTierKey[] = [1, 2, 3, 4];
    expect(Object.keys(TIER_DESCRIPTIONS).map(Number).sort()).toEqual(
      expectedTiers,
    );

    for (const tier of expectedTiers) {
      const entry = TIER_DESCRIPTIONS[tier];
      expect(entry.tier).toBe(tier);
      expect(entry.title_th.trim().length).toBeGreaterThan(0);
      expect(entry.title_en.trim().length).toBeGreaterThan(0);
      expect(entry.short_th.trim().length).toBeGreaterThan(0);
      expect(entry.short_en.trim().length).toBeGreaterThan(0);
      expect(entry.description_th.trim().length).toBeGreaterThan(0);
      expect(entry.description_en.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("@knee-oa/ui-tokens i18n helpers", () => {
  it("translates and interpolates parameters cleanly with safe fallback", () => {
    expect(t("th", "client.wizard.progress", { step: 2 })).toBe(
      "ขั้นตอนที่ 2 จาก 4",
    );
    expect(t("en", "client.wizard.progress", { step: 2 })).toBe(
      "Step 2 of 4",
    );
    expect(t("th", "client.home.summary.exercisesProgress", { done: 0, total: 3 })).toBe(
      "ทำแล้ว 0 จาก 3 ท่า",
    );
    expect(t("th", "client.wizard.step3.painLabel")).toBe(
      "ระดับความปวดวันนี้ (0–10)",
    );
    expect(t("th", "client.wizard.step1.title")).toBe(
      "เช็กอาการสำคัญก่อนฝึก",
    );
    expect(t("th", "client.hep.precautionTitle")).toBe(
      "คำแนะนำความปลอดภัย",
    );
    expect(t("th", "client.home.summary.painToday")).toBe(
      "ระดับความปวดวันนี้",
    );
    expect(t("th", "common.no")).toBe("ไม่มี");
    expect(t("th", "common.yes")).toBe("มี");
    expect(t("th", "client.wizard.step2.noPainToday")).toBe("วันนี้ไม่ปวด");
    expect(t("th", "client.wizard.submit")).toBe(
      "บันทึกและรับท่าออกกำลังกายวันนี้",
    );
    expect(t("th", "client.hep.markDone")).toBe("แตะเมื่อทำเสร็จ");

    // Verify zero raw programming code/enum tokens appear inside visible translation values
    const forbiddenCodeRegex =
      /\b(LOCK_HEP|REFER_PT_REASSESS|PENDING_CHECKIN|CLEARED|max_allowed_tier|exercise\.tier)\b|<=|>=/;
    for (const lang of ["th", "en"] as const) {
      for (const value of Object.values(translations[lang])) {
        expect(value).not.toMatch(forbiddenCodeRegex);
      }
    }

    // Missing key fallback returns key itself cleanly
    expect(t("th", "nonexistent.translation.key")).toBe(
      "nonexistent.translation.key",
    );
  });

  it("formats YYYY-MM-DD and ISO dates into Thai Buddhist Era and English Gregorian", () => {
    expect(formatDisplayDate("2026-12-06", "th")).toBe("6 ธ.ค. 2569");
    expect(formatDisplayDate("2026-12-06", "en")).toBe("Dec 6, 2026");

    expect(formatDisplayDate("2026-01-15", "th")).toBe("15 ม.ค. 2569");
    expect(formatDisplayDate("2026-01-15", "en")).toBe("Jan 15, 2026");

    // Long style check
    expect(formatDisplayDate("2026-12-06", "th", { style: "long" })).toBe(
      "วันอาทิตย์ที่ 6 ธันวาคม พ.ศ. 2569",
    );
    expect(formatDisplayDate("2026-12-06", "en", { style: "long" })).toBe(
      "Sunday, December 6, 2026",
    );

    // ISO timestamp handling (midday UTC maps to same calendar day across UTC-11..UTC+11)
    expect(formatDisplayDate("2026-12-06T12:00:00Z", "th")).toBe("6 ธ.ค. 2569");
    expect(formatDisplayDate("2026-12-06T12:00:00Z", "en")).toBe("Dec 6, 2026");

    // Invalid date fallback
    expect(formatDisplayDate("not-a-date", "th")).toBe("not-a-date");
    expect(formatDisplayDate("", "en")).toBe("");
  });
});

describe("@knee-oa/ui-tokens theme helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("exposes theme modes and normalizes invalid stored values to system", () => {
    expect(THEME_MODES).toEqual(["light", "dark", "system"]);
    expect(normalizeThemeMode("light")).toBe("light");
    expect(normalizeThemeMode("dark")).toBe("dark");
    expect(normalizeThemeMode("system")).toBe("system");
    expect(normalizeThemeMode("high_contrast")).toBe("system");
    expect(normalizeThemeMode(undefined)).toBe("system");
  });

  it("resolves light/dark/system accurately and stays safe when matchMedia or localStorage are absent", () => {
    expect(getSystemPrefersDark()).toBe(false);
    expect(resolveThemeMode("light", true)).toBe("light");
    expect(resolveThemeMode("dark", false)).toBe("dark");
    expect(resolveThemeMode("system", true)).toBe("dark");
    expect(resolveThemeMode("system", false)).toBe("light");
    expect(getStoredThemeMode()).toBe("system");

    const store: Record<string, string> = {};
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => {
          store[k] = v;
        },
      },
      matchMedia: vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });

    expect(getSystemPrefersDark()).toBe(true);
    expect(resolveThemeMode("system")).toBe("dark");

    setStoredThemeMode("dark", THEME_STORAGE_KEY);
    expect(getStoredThemeMode(THEME_STORAGE_KEY)).toBe("dark");

    const toggleSpy = vi.fn();
    const fakeDoc = {
      documentElement: {
        classList: { toggle: toggleSpy },
        dataset: {} as Record<string, string>,
        style: { colorScheme: "" },
      },
    } as unknown as Document;

    expect(applyThemeToDocument("system", fakeDoc)).toBe("dark");
    expect(toggleSpy).toHaveBeenCalledWith("dark", true);
    expect(fakeDoc.documentElement.dataset.theme).toBe("dark");
    expect(fakeDoc.documentElement.dataset.themeMode).toBe("system");
    expect(fakeDoc.documentElement.style.colorScheme).toBe("dark");

    expect(applyThemeToDocument("light", fakeDoc)).toBe("light");
    expect(toggleSpy).toHaveBeenCalledWith("dark", false);
    expect(fakeDoc.documentElement.dataset.theme).toBe("light");
  });

  it("subscribes cleanly to matchMedia OS color scheme updates", () => {
    const listeners: Array<(ev: MediaQueryListEvent) => void> = [];
    const addEventListener = vi.fn((_ev: string, cb: (ev: MediaQueryListEvent) => void) => {
      listeners.push(cb);
    });
    const removeEventListener = vi.fn();

    vi.stubGlobal("window", {
      matchMedia: vi.fn().mockReturnValue({
        matches: false,
        addEventListener,
        removeEventListener,
      }),
    });

    const spy = vi.fn();
    const unsub = subscribeToSystemThemeChange(spy);
    expect(addEventListener).toHaveBeenCalledTimes(1);
    listeners[0]?.({ matches: true } as MediaQueryListEvent);
    expect(spy).toHaveBeenCalledWith(true);

    unsub();
    expect(removeEventListener).toHaveBeenCalledTimes(1);
  });

  it("persists language and fontScale safely in localStorage", () => {
    expect(getStoredLanguage()).toBeNull();
    expect(getStoredFontScale()).toBeNull();

    const store: Record<string, string> = {};
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => {
          store[k] = v;
        },
      },
    });

    setStoredLanguage("en", LANG_STORAGE_KEY);
    expect(getStoredLanguage(LANG_STORAGE_KEY)).toBe("en");

    setStoredFontScale("xlarge", FONT_SCALE_STORAGE_KEY);
    expect(getStoredFontScale(FONT_SCALE_STORAGE_KEY)).toBe("xlarge");
  });
});
