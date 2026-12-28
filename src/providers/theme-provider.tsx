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
    divider: "rgba(225,242,254,0.14)", primary: "#0A8754", accent: "#DBFE84",
    onAccent: "#28262C", scrim: "rgba(40,38,44,0.72)", tabBar: "#28262C",
  },
  light: {
    mode: "light" as const, background: "#E1F2FE", surface: "rgba(40,38,44,0.045)",
    elevated: "#E1F2FE", text: "#28262C", muted: "rgba(40,38,44,0.76)",
    subtle: "rgba(40,38,44,0.58)", border: "rgba(40,38,44,0.16)",
    divider: "rgba(40,38,44,0.12)", primary: "#0A8754", accent: "#DBFE84",
    onAccent: "#28262C", scrim: "rgba(40,38,44,0.48)", tabBar: "#E1F2FE",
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
    Appearance.setColorScheme(theme === "system" ? "unspecified" : theme);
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

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useAppTheme must be used within ThemeProvider");
  return context;
}
