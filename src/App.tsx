import { useCallback, useRef, useState } from "react";
import type { EditorView } from "@codemirror/view";
import { AnimationPanel } from "./components/animation/AnimationPanel";
import { AnimationStage } from "./components/animation/AnimationStage";
import { BrowserStage } from "./components/browser/BrowserStage";
import { Editor } from "./components/Editor";
import { Header } from "./components/Header";
import { PackagesPanel } from "./components/packages/PackagesPanel";
import { TerminalPanel } from "./components/terminal/TerminalPanel";
import { usePanel } from "./hooks/usePanel";
import { useRun } from "./hooks/useRun";
import { useShortcuts } from "./hooks/useShortcuts";
import { useSide } from "./hooks/useSide";
import { useTheme } from "./hooks/useTheme";
import { useVideoUrl } from "./hooks/useVideoUrl";
import { cx } from "./lib/cx";
import type { Terminals } from "./terminal/terminals";

export function App() {
  const viewRef = useRef<EditorView | null>(null);
  const terminalsRef = useRef<Promise<Terminals> | null>(null);

  const [theme, setTheme] = useTheme();
  const [panel, panelActions] = usePanel();
  const side = useSide();
  const [video, setVideo] = useVideoUrl();
  const [browsing, setBrowsing] = useState(false);
  const run = useRun({ viewRef, terminalsRef, panel: panelActions });

  const runCode = useCallback(() => {
    setVideo("");
    setBrowsing(false);
    return run();
  }, [run, setVideo]);

  const toggleShell = useCallback(() => {
    if (panel.open) viewRef.current?.focus();
    panelActions.toggleShell();
  }, [panel.open, panelActions]);

  useShortcuts({ onRun: runCode, onToggleShell: toggleShell });

  function showVideo(url: string) {
    (document.activeElement as HTMLElement | null)?.blur();
    panelActions.hide();
    setBrowsing(false);
    setVideo(url);
  }

  function toggleBrowser() {
    if (!browsing) {
      panelActions.hide();
      side.close();
      setVideo("");
    }
    setBrowsing(!browsing);
  }

  function minimizeTerminal() {
    panelActions.hide();
    viewRef.current?.focus();
  }

  return (
    <div
      className={cx(
        "app",
        panel.open && "with-terminal",
        side.takesSpace && "with-side",
        side.side === "animation" && "wide",
      )}
    >
      <Header
        theme={theme}
        onTheme={(next) => {
          setTheme(next);
          viewRef.current?.focus();
        }}
        onRun={runCode}
        onAnimation={() => side.toggle("animation")}
        onPackages={() => side.toggle("packages")}
        onBrowse={toggleBrowser}
      />
      <PackagesPanel open={side.side === "packages"} />
      <AnimationPanel
        open={side.side === "animation"}
        hidden={side.scriptHidden}
        theme={theme}
        onToggleScript={side.toggleScript}
        onVideo={showVideo}
      />
      <Editor viewRef={viewRef} theme={theme} />
      {video && <AnimationStage key={video} url={video} onClose={() => setVideo("")} />}
      <BrowserStage visible={browsing} onClose={() => setBrowsing(false)} />
      <TerminalPanel
        panel={panel}
        actions={panelActions}
        theme={theme}
        terminalsRef={terminalsRef}
        onMinimize={minimizeTerminal}
      />
    </div>
  );
}
