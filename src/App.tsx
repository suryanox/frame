import { useEffect, useRef, useState } from "react";
import type { EditorView } from "@codemirror/view";
import { Editor } from "./components/Editor";
import { Header } from "./components/Header";
import { TerminalPanel, type Panel, type Terminals } from "./components/TerminalPanel";
import { useRun } from "./hooks/useRun";
import { PackagesPanel } from "./components/PackagesPanel";
import { palette, themes, type ThemeName } from "./editor/theme";

function savedTheme(): ThemeName {
  const saved = localStorage.getItem("theme");
  return saved && saved in themes ? (saved as ThemeName) : "GitHub Dark";
}

export function App() {
  const viewRef = useRef<EditorView | null>(null);
  const terminalsRef = useRef<Terminals | null>(null);
  const [theme, setTheme] = useState(savedTheme);
  const [panel, setPanel] = useState<Panel>({ open: false, view: "output" });
  const run = useRun(viewRef, terminalsRef, setPanel);
  const [packagesOpen, setPackagesOpen] = useState(false);

  useEffect(() => {
    const p = palette(theme);
    const root = document.documentElement.style;
    root.setProperty("--bg", p.bg);
    root.setProperty("--fg", p.fg);
    root.setProperty("--accent", p.func);
    root.setProperty("--shade", p.light ? "6%" : "45%");
    root.colorScheme = p.light ? "light" : "dark";
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Cmd+R runs, Cmd+J shows or hides the terminal.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (!e.metaKey || (key !== "r" && key !== "j")) return;
      e.preventDefault();
      e.stopPropagation();
      if (key === "r") {
        run();
        return;
      }
      if (panel.open) viewRef.current?.focus();
      setPanel(panel.open ? { ...panel, open: false } : { open: true, view: "shell" });
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [panel, run]);

  function changeTheme(next: ThemeName) {
    setTheme(next);
    viewRef.current?.focus();
  }

  return (
    <div className={`app${panel.open ? " with-terminal" : ""}${packagesOpen ? " with-packages" : ""}`}>
      <Header
        theme={theme}
        onTheme={changeTheme}
        onRun={run}
        onPackages={() => setPackagesOpen(!packagesOpen)}
      />
      <PackagesPanel open={packagesOpen} />
      <Editor viewRef={viewRef} theme={theme} />
      <TerminalPanel
        panel={panel}
        theme={theme}
        terminalsRef={terminalsRef}
        onMinimize={() => {
          setPanel({ ...panel, open: false });
          viewRef.current?.focus();
        }}
        onRestore={() => setPanel({ ...panel, open: true })}
        onView={(view) => setPanel({ open: true, view })}
      />
    </div>
  );
}
