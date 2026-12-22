import { useRef, useState } from "react";
import { api } from "../../api";
import type { ThemeName } from "../../editor/theme";
import { cx } from "../../lib/cx";
import { KEYS, storage } from "../../lib/storage";
import { SidePanel } from "../SidePanel";
import { SAMPLE_SCENE } from "./sampleScene";
import { ScriptEditor } from "./ScriptEditor";

interface Props {
  open: boolean;
  hidden: boolean;
  theme: ThemeName;
  onToggleScript: () => void;
  onVideo: (url: string) => void;
}

export function AnimationPanel({ open, hidden, theme, onToggleScript, onVideo }: Props) {
  const script = useRef(storage.read(KEYS.scene) ?? SAMPLE_SCENE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function play() {
    setBusy(true);
    setError("");
    try {
      const video = await api.renderAnimation(script.current);
      onVideo(URL.createObjectURL(new Blob([video], { type: "video/mp4" })));
    } catch (e) {
      setError(String(e));
      if (hidden) onToggleScript();
    } finally {
      setBusy(false);
    }
  }

  function updateScript(next: string) {
    script.current = next;
    storage.write(KEYS.scene, next);
  }

  return (
    <SidePanel open={open} className={cx("animation", hidden && "collapsed")}>
      <div className="bar">
        <h2>Animation</h2>
        <button className="play" onClick={play} disabled={busy} title="Render and play">
          {busy ? "Rendering…" : "▶"}
        </button>
        {!hidden && <button onClick={onToggleScript}>Hide script</button>}
      </div>
      <ScriptEditor initial={script.current} theme={theme} onChange={updateScript} />
      {error && !hidden && <pre className="error">{error}</pre>}
    </SidePanel>
  );
}
