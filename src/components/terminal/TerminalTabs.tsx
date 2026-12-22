import type { PanelView } from "../../hooks/usePanel";
import { cx } from "../../lib/cx";

const TABS: { view: PanelView; label: string }[] = [
  { view: "output", label: "Output" },
  { view: "shell", label: "Shell" },
];

interface Props {
  view: PanelView;
  onView: (view: PanelView) => void;
  onMinimize: () => void;
}

export function TerminalTabs({ view, onView, onMinimize }: Props) {
  return (
    <nav className="terminal-tabs">
      {TABS.map((tab) => (
        <button
          key={tab.view}
          className={cx(view === tab.view && "active")}
          onClick={() => onView(tab.view)}
        >
          {tab.label}
        </button>
      ))}
      <button className="minimize" aria-label="Minimize terminal" onClick={onMinimize}>
        −
      </button>
    </nav>
  );
}
