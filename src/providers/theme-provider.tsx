import Storage from "expo-sqlite/kv-store";
import { Appearance, useColorScheme } from "react-native";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type AppTheme = "system" | "light" | "dark";
type ResolvedTheme = "light" | "dark";

const THEME_STORAGE_KEY = "salamz.appearance";
const palettes = {
  dark: {
    mode: "dark" as const, background: "#28262C", surface: "rgba(225,242,254,0.07)",
    elevated: "rgba(225,242,254,0.10)", text: "#E1F2FE", muted: "rgba(225,242,254,0.72)",
    subtle: "rgba(225,242,254,0.58)", border: "rgba(225,242,254,0.18)",
    divider: "rgba(225,242,254,0.14)", primary: "#087448", accent: "#DBFE84", accentText: "#DBFE84", accentBg: "#DBFE84", primarySurface: "rgba(10,135,84,0.22)",
    onAccent: "#28262C", onPrimary: "#FFFFFF", placeholder: "rgba(225,242,254,0.68)", tabInactive: "rgba(225,242,254,0.72)", scrim: "rgba(40,38,44,0.72)", tabBar: "#28262C",
  },
  light: {
    mode: "light" as const, background: "#E1F2FE", surface: "rgba(40,38,44,0.045)",
    elevated: "#E1F2FE", text: "#28262C", muted: "rgba(40,38,44,0.76)",
    subtle: "rgba(40,38,44,0.58)", border: "rgba(40,38,44,0.16)",
    divider: "rgba(40,38,44,0.12)", primary: "#087448", accent: "#087448", accentText: "#28262C", accentBg: "#DBFE84", primarySurface: "rgba(10,135,84,0.12)",
    onAccent: "#28262C", onPrimary: "#FFFFFF", placeholder: "#625F68", tabInactive: "#28262C", scrim: "rgba(40,38,44,0.48)", tabBar: "#E1F2FE",
  },
};

type ThemeContextValue = {
  theme: AppTheme;
  resolvedTheme: ResolvedTheme;
  colors: (typeof palettes)[ResolvedTheme];
  setTheme: (theme: AppTheme) => void;
  ready: boolean;
};
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemTheme = useColorScheme();
  const [theme, setThemeState] = useState<AppTheme>("dark");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    Storage.getItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (active && (stored === "system" || stored === "light" || stored === "dark")) setThemeState(stored);
      })
      .catch((error) => console.warn("Could not load appearance preference:", error))
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const appearance = Appearance as typeof Appearance & {
      setColorScheme?: (scheme: "light" | "dark" | "unspecified") => void;
    };
    if (typeof appearance.setColorScheme === "function") {
      appearance.setColorScheme(theme === "system" ? "unspecified" : theme);
    }
  }, [theme]);

  const setTheme = useCallback((nextTheme: AppTheme) => {
    setThemeState(nextTheme);
    Storage.setItem(THEME_STORAGE_KEY, nextTheme).catch((error) => {
      console.warn("Could not save appearance preference:", error);
    });
  }, []);

  const resolvedTheme: ResolvedTheme = theme === "system"
    ? (systemTheme === "light" ? "light" : "dark")
    : theme;
  const value = useMemo(() => ({
    theme, resolvedTheme, colors: palettes[resolvedTheme], setTheme, ready,
  }), [theme, resolvedTheme, setTheme, ready]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

const primaryActionTextStyles = /^(?:primaryButtonText|primaryText|joinText|createButtonText|publishText|sendText|signOutText|actionText|communityTabTextActive)$/i;

const themedColor = (property: string, value: unknown, colors: (typeof palettes)[ResolvedTheme], styleName: string) => {
  if (typeof value !== "string") return value;
  const color = value.toLowerCase();
  if (property === "color") {
    if (primaryActionTextStyles.test(styleName)) return colors.onPrimary;
    if (color === "#e1f2fe") return colors.text;
    if (color === "#dbfe84") return colors.accentText;
    if (color === "#0a8754") return colors.accent;
    if (color === "#28262c") return colors.onAccent;
    if (color.includes("225,242,254,0.88") || color.includes("225,242,254,0.78") || color.includes("225,242,254,0.72")) return colors.muted;
    if (color.includes("225,242,254,0.68") || color.includes("225,242,254,0.58") || color === "#a9a6af") return colors.subtle;
  }
  if (property === "backgroundColor") {
    if (color === "#28262c") return colors.background;
    if (color === "#e1f2fe") return colors.background;
    if (color === "#0a8754") return colors.primary;
    if (color === "#dbfe84") return colors.accentBg;
    if (color.includes("40,38,44,0.72") || color.includes("40,38,44,0.48")) return colors.scrim;
    if (color.includes("225,242,254,0.07") || color.includes("225,242,254,0.08")) return colors.surface;
    if (color.includes("225,242,254,0.10")) return colors.elevated;
    if (color.includes("10,135,84,0.22")) return colors.primarySurface;
  }
  if (property === "borderColor") {
    if (color === "#0a8754") return colors.primary;
    if (color === "#dbfe84") return colors.accent;
    if (color.includes("225,242,254,0.14")) return colors.divider;
    if (color.includes("225,242,254,0.18") || color.includes("225,242,254,0.22") || color.includes("225,242,254,0.24")) return colors.border;
  }
  return value;
};

export function useThemedStyles<T extends object>(baseStyles: T): T {
  const { colors } = useAppTheme();
  return useMemo(() => Object.fromEntries(
    Object.entries(baseStyles).map(([name, style]) => [
      name,
      Object.fromEntries(Object.entries(style as Record<string, unknown>).map(([property, value]) => [
        property,
        themedColor(property, value, colors, name),
      ])),
    ]),
  ) as T, [baseStyles, colors]);
}

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useAppTheme must be used within ThemeProvider");
  return context;
}
