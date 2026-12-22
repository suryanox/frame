import { useCallback, useEffect, useRef, useState } from "react";
import type { EditorView } from "@codemirror/view";
import { Editor } from "./components/Editor";
import { Header } from "./components/Header";
import { TerminalPanel } from "./components/terminal/TerminalPanel";
import { PackagesPanel } from "./components/packages/PackagesPanel";
import { AnimationPanel } from "./components/animation/AnimationPanel";
import { AnimationStage } from "./components/animation/AnimationStage";
import { useRun } from "./hooks/useRun";
import { usePanel } from "./hooks/usePanel";
import { palette, isThemeName, type ThemeName } from "./editor/theme";
import type { Terminals } from "./terminal/terminals";

type Side = "packages" | "animation" | null;

function savedTheme(): ThemeName {
  const saved = localStorage.getItem("theme");
  return isThemeName(saved) ? saved : "GitHub Dark";
}

export function App() {
  const viewRef = useRef<EditorView | null>(null);
  const terminalsRef = useRef<Promise<Terminals> | null>(null);
  const [theme, setTheme] = useState(savedTheme);
  const [panel, panelActions] = usePanel();
  const [side, setSide] = useState<Side>(null);
  const [scriptHidden, setScriptHidden] = useState(false);
  const [video, setVideo] = useState("");
  const run = useRun({ viewRef, terminalsRef, panel: panelActions });

  function showVideo(url: string) {
    if (video) URL.revokeObjectURL(video);
    setVideo(url);
    // The animation takes the place of the code, with the terminal out of the way.
    if (url) {
      // Space belongs to the video now, not to a button or the editor behind it.
      (document.activeElement as HTMLElement | null)?.blur();
      panelActions.hide();
    }
  }

  // Running code brings the code back.
  const runCode = useCallback(() => {
    setVideo("");
    return run();
  }, [panelActions, run]);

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
        runCode();
        return;
      }
      if (panel.open) viewRef.current?.focus();
      panelActions.toggleShell();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [panel, panelActions, runCode]);

  function changeTheme(next: ThemeName) {
    setTheme(next);
    viewRef.current?.focus();
  }

  const toggle = (name: Exclude<Side, null>) => {
    // With the script hidden, the Animation button brings the script back.
    if (name === "animation" && side === name && scriptHidden) setScriptHidden(false);
    else setSide(side === name ? null : name);
  };
  // A hidden script leaves the whole width to the animation.
  const sideTakesSpace = side === "packages" || (side === "animation" && !scriptHidden);
  const classes = ["app", panel.open && "with-terminal", sideTakesSpace && "with-side", side === "animation" && "wide"];

  return (
    <div className={classes.filter(Boolean).join(" ")}>
      <Header
        theme={theme}
        onTheme={changeTheme}
        onRun={runCode}
        onPackages={() => toggle("packages")}
        onAnimation={() => toggle("animation")}
      />
      <PackagesPanel open={side === "packages"} />
      <AnimationPanel
        open={side === "animation"}
        hidden={scriptHidden}
        theme={theme}
        onToggleScript={() => setScriptHidden(!scriptHidden)}
        onVideo={showVideo}
      />
      <Editor viewRef={viewRef} theme={theme} />
      <AnimationStage url={video} onClose={() => showVideo("")} />
      <TerminalPanel
        panel={panel}
        theme={theme}
        terminalsRef={terminalsRef}
        actions={panelActions}
        onMinimize={() => {
          panelActions.hide();
          viewRef.current?.focus();
        }}
      />
    </div>
  );
}
