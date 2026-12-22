import { useEffect } from "react";

interface Shortcuts {
  onRun: () => void;
  onToggleShell: () => void;
}

export function useShortcuts({ onRun, onToggleShell }: Shortcuts) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.metaKey) return;
      const key = event.key.toLowerCase();
      const action = key === "r" ? onRun : key === "j" ? onToggleShell : null;
      if (!action) return;

      event.preventDefault();
      event.stopPropagation();
      action();
    };

    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onRun, onToggleShell]);
}
