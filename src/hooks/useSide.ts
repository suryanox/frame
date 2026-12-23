import { useState } from "react";

export type SideName = "packages" | "animation";

export function useSide() {
  const [side, setSide] = useState<SideName | null>(null);
  const [scriptHidden, setScriptHidden] = useState(false);

  function toggle(name: SideName) {
    if (name === "animation" && side === name && scriptHidden) {
      setScriptHidden(false);
      return;
    }
    setSide(side === name ? null : name);
  }

  return {
    side,
    scriptHidden,
    toggle,
    close: () => setSide(null),
    toggleScript: () => setScriptHidden((hidden) => !hidden),
    takesSpace: side === "packages" || (side === "animation" && !scriptHidden),
  };
}
