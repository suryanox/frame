import { useMemo, useState } from "react";

export type PanelView = "output" | "shell";

export interface PanelState {
  open: boolean;
  view: PanelView;
}

export interface PanelActions {
  show: (view: PanelView) => void;
  hide: () => void;
  restore: () => void;
  toggleShell: () => void;
}

export function usePanel() {
  const [panel, setPanel] = useState<PanelState>({ open: false, view: "output" });

  const actions = useMemo<PanelActions>(
    () => ({
      show: (view) => setPanel({ open: true, view }),
      hide: () => setPanel((p) => ({ ...p, open: false })),
      restore: () => setPanel((p) => ({ ...p, open: true })),
      toggleShell: () =>
        setPanel((p) => (p.open ? { ...p, open: false } : { open: true, view: "shell" })),
    }),
    [],
  );

  return [panel, actions] as const;
}
