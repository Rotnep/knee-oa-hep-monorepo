export const THEME_MODES = ["light", "dark", "system"] as const;
export type ThemeMode = (typeof THEME_MODES)[number];
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "knee_oa_hep_theme_v1";

export function normalizeThemeMode(raw: unknown): ThemeMode {
  return raw === "light" || raw === "dark" || raw === "system"
    ? raw
    : "system";
}

export function getStoredThemeMode(
  storageKey: string = THEME_STORAGE_KEY,
): ThemeMode {
  if (typeof window === "undefined") {
    return "system";
  }
  try {
    return normalizeThemeMode(window.localStorage.getItem(storageKey));
  } catch {
    return "system";
  }
}

export function setStoredThemeMode(
  mode: ThemeMode,
  storageKey: string = THEME_STORAGE_KEY,
): void {
  const normalized = normalizeThemeMode(mode);
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(storageKey, normalized);
  } catch {
    // Ignore storage quota or private-mode errors safely.
  }
}

export function getSystemPrefersDark(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false;
  }
  try {
    return Boolean(window.matchMedia("(prefers-color-scheme: dark)")?.matches);
  } catch {
    return false;
  }
}

export function resolveThemeMode(
  mode: ThemeMode,
  systemPrefersDark: boolean = getSystemPrefersDark(),
): ResolvedTheme {
  const normalized = normalizeThemeMode(mode);
  if (normalized === "dark") return "dark";
  if (normalized === "light") return "light";
  return systemPrefersDark ? "dark" : "light";
}

export function applyThemeToDocument(
  mode: ThemeMode,
  doc?: Document | null,
): ResolvedTheme {
  const normalized = normalizeThemeMode(mode);
  const resolved = resolveThemeMode(normalized);
  const targetDoc =
    doc !== undefined
      ? doc
      : typeof document !== "undefined"
        ? document
        : null;

  const root = targetDoc?.documentElement;
  if (root) {
    root.classList.toggle("dark", resolved === "dark");
    root.dataset.theme = resolved;
    root.dataset.themeMode = normalized;
    root.style.colorScheme = resolved;
  }
  return resolved;
}

export function subscribeToSystemThemeChange(
  onChange: (prefersDark: boolean) => void,
): () => void {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return () => {};
  }

  let mq: MediaQueryList | null = null;
  try {
    mq = window.matchMedia("(prefers-color-scheme: dark)");
  } catch {
    return () => {};
  }
  if (!mq) {
    return () => {};
  }

  const handler = (event: MediaQueryListEvent) => {
    onChange(Boolean(event.matches));
  };

  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", handler);
    return () => mq?.removeEventListener("change", handler);
  }
  if (typeof mq.addListener === "function") {
    mq.addListener(handler);
    return () => mq?.removeListener(handler);
  }
  return () => {};
}

export const LANG_STORAGE_KEY = "knee_oa_hep_lang_v1";
export const FONT_SCALE_STORAGE_KEY = "knee_oa_hep_font_scale_v1";

export function getStoredLanguage(
  storageKey: string = LANG_STORAGE_KEY,
): "th" | "en" | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw === "th" || raw === "en" ? raw : null;
  } catch {
    return null;
  }
}

export function setStoredLanguage(
  lang: "th" | "en",
  storageKey: string = LANG_STORAGE_KEY,
): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(storageKey, lang === "en" ? "en" : "th");
  } catch {
    // Ignore storage quota or private-mode errors safely.
  }
}

export function getStoredFontScale(
  storageKey: string = FONT_SCALE_STORAGE_KEY,
): "normal" | "xlarge" | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(storageKey);
    return raw === "normal" || raw === "xlarge" ? raw : null;
  } catch {
    return null;
  }
}

export function setStoredFontScale(
  scale: "normal" | "xlarge",
  storageKey: string = FONT_SCALE_STORAGE_KEY,
): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(storageKey, scale === "xlarge" ? "xlarge" : "normal");
  } catch {
    // Ignore storage quota or private-mode errors safely.
  }
}
