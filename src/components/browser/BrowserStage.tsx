import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../../api";
import { useEmbeddedBrowser } from "./useEmbeddedBrowser";

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function BrowserStage({ visible, onClose }: Props) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [address, setAddress] = useState("");
  const { loaded, error, open } = useEmbeddedBrowser(surfaceRef, visible);

  useEffect(() => {
    if (visible && !loaded) inputRef.current?.focus();
  }, [visible, loaded]);

  function submit(event: FormEvent) {
    event.preventDefault();
    void open(address);
  }

  return (
    <div className="stage browser" hidden={!visible}>
      <div className="browser-bar">
        <button onClick={onClose} aria-label="Back to code">
          ×
        </button>
        <button onClick={() => void api.actOnBrowser("back")} disabled={!loaded} aria-label="Back">
          ←
        </button>
        <button
          onClick={() => void api.actOnBrowser("reload")}
          disabled={!loaded}
          aria-label="Reload"
        >
          ↻
        </button>
        <form onSubmit={submit}>
          <input
            ref={inputRef}
            aria-label="Address"
            placeholder="Paste a link and press Enter"
            spellCheck={false}
            value={address}
            onChange={(event) => setAddress(event.target.value)}
          />
        </form>
        <button
          onClick={() => void api.actOnBrowser("pen")}
          disabled={!loaded}
          title="Laser pen (P), Esc to stop"
        >
          ✎ Pen
        </button>
      </div>
      {error && <pre className="error">{error}</pre>}
      <div ref={surfaceRef} className="browser-surface">
        {!loaded && "Paste a link above to open it here"}
      </div>
    </div>
  );
}
