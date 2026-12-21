import { useEffect, useRef, type RefObject } from "react";
import { startTerminals } from "../terminal";
import { palette, type ThemeName } from "../editor/theme";

export type Terminals = ReturnType<typeof startTerminals>;
export type Panel = { open: boolean; view: "output" | "shell" };

interface Props {
  panel: Panel;
  theme: ThemeName;
  terminalsRef: RefObject<Terminals | null>;
  onMinimize: () => void;
  onRestore: () => void;
  onView: (view: Panel["view"]) => void;
}

export function TerminalPanel({ panel, theme, terminalsRef, onMinimize, onRestore, onView }: Props) {
  const output = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);

  // Start once: each call would open another shell.
  useEffect(() => {
    terminalsRef.current ??= startTerminals(output.current!, shell.current!);
  }, [terminalsRef]);

  useEffect(() => {
    const p = palette(theme);
    terminalsRef.current?.then((terminals) => {
      for (const term of [terminals.output, terminals.shell]) {
        term.options.theme = {
          ...term.options.theme,
          background: p.bg,
          foreground: p.fg,
          cursor: p.fg,
          // ANSI colors follow the editor theme.
          red: p.keyword,
          green: p.light ? "#116329" : "#7ee787",
          yellow: p.type,
          blue: p.number,
          magenta: p.func,
          cyan: p.string,
        };
      }
    });
  }, [theme, terminalsRef]);

  useEffect(() => {
    if (panel.open) terminalsRef.current?.then((t) => t[panel.view].focus());
  }, [panel, terminalsRef]);

  return (
    <>
      <section id="terminal" data-view={panel.view} className={panel.open ? "open" : ""}>
        <nav className="tabs">
          {(["output", "shell"] as const).map((view) => (
            <button key={view} className={panel.view === view ? "active" : ""} onClick={() => onView(view)}>
              {view === "output" ? "Output" : "Shell"}
            </button>
          ))}
          <button className="minimize" title="Minimize" aria-label="Minimize terminal" onClick={onMinimize}>
            −
          </button>
        </nav>
        <div id="output" ref={output} />
        <div id="shell" ref={shell} />
      </section>
      {!panel.open && (
        <button className="restore" onClick={onRestore}>
          Terminal
        </button>
      )}
    </>
  );
}
