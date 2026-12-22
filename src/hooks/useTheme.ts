import { useEffect, useState } from "react";
import { DEFAULT_THEME, isThemeName, palette, type ThemeName } from "../editor/theme";
import { KEYS, storage } from "../lib/storage";

function initialTheme(): ThemeName {
  const saved = storage.read(KEYS.theme);
  return isThemeName(saved) ? saved : DEFAULT_THEME;
}

function applyTheme(name: ThemeName) {
  const p = palette(name);
  const style = document.documentElement.style;
  style.setProperty("--bg", p.bg);
  style.setProperty("--fg", p.fg);
  style.setProperty("--accent", p.func);
  style.setProperty("--shade", p.light ? "6%" : "45%");
  style.colorScheme = p.light ? "light" : "dark";
}

export function useTheme() {
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    applyTheme(theme);
    storage.write(KEYS.theme, theme);
  }, [theme]);

  return [theme, setTheme] as const;
}
