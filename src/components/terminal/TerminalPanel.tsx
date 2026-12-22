import { useEffect, useRef, type RefObject } from "react";
import type { PanelActions, PanelState } from "../../hooks/usePanel";
import { palette, type ThemeName } from "../../editor/theme";
import { cx } from "../../lib/cx";
import { startTerminals, type Terminals } from "../../terminal/terminals";
import { terminalTheme } from "../../terminal/theme";
import { TerminalTabs } from "./TerminalTabs";

interface Props {
  panel: PanelState;
  actions: PanelActions;
  theme: ThemeName;
  terminalsRef: RefObject<Promise<Terminals> | null>;
  onMinimize: () => void;
}

export function TerminalPanel({ panel, actions, theme, terminalsRef, onMinimize }: Props) {
  const outputElement = useRef<HTMLDivElement>(null);
  const shellElement = useRef<HTMLDivElement>(null);

  useEffect(() => {
    terminalsRef.current ??= startTerminals(outputElement.current!, shellElement.current!);
  }, [terminalsRef]);

  useEffect(() => {
    terminalsRef.current?.then(({ output, shell }) => {
      const next = terminalTheme(palette(theme));
      output.options.theme = next;
      shell.options.theme = next;
    });
  }, [theme, terminalsRef]);

  useEffect(() => {
    if (panel.open) terminalsRef.current?.then((terminals) => terminals[panel.view].focus());
  }, [panel, terminalsRef]);

  return (
    <>
      <section className={cx("terminal-panel", panel.open && "open")} data-view={panel.view}>
        <TerminalTabs view={panel.view} onView={actions.show} onMinimize={onMinimize} />
        <div className="terminal-output" ref={outputElement} />
        <div className="terminal-shell" ref={shellElement} />
      </section>
      {!panel.open && (
        <button className="restore" onClick={actions.restore}>
          Terminal
        </button>
      )}
    </>
  );
}
