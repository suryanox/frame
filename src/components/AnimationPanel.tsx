import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { basicSetup } from "codemirror";
import { EditorView } from "@codemirror/view";
import { EditorState, Compartment } from "@codemirror/state";
import { indentUnit } from "@codemirror/language";
import { python } from "@codemirror/lang-python";
import { themeExtension, type ThemeName } from "../editor/theme";

const sample = `from manim import *


class Intro(Scene):
    def construct(self):
        square = Square(color=BLUE)
        self.play(Create(square))
        self.play(square.animate.rotate(PI / 2))
        self.wait()
`;

const themeSlot = new Compartment();

interface Props {
  open: boolean;
  hidden: boolean;
  theme: ThemeName;
  onToggleScript: () => void;
  onVideo: (url: string) => void;
}

export function AnimationPanel({ open, hidden, theme, onToggleScript, onVideo }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: localStorage.getItem("scene") ?? sample,
        extensions: [
          basicSetup,
          indentUnit.of("    "),
          python(),
          themeSlot.of([]),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) localStorage.setItem("scene", u.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    return () => editor.destroy();
  }, []);

  useEffect(() => {
    view.current?.dispatch({ effects: themeSlot.reconfigure(themeExtension(theme)) });
  }, [theme]);

  async function play() {
    setBusy(true);
    setError("");
    try {
      const script = view.current!.state.doc.toString();
      const video = await invoke<ArrayBuffer>("render_animation", { script });
      onVideo(URL.createObjectURL(new Blob([video], { type: "video/mp4" })));
    } catch (e) {
      setError(String(e));
      if (hidden) onToggleScript(); // so the error can be seen
    }
    setBusy(false);
  }

  const className = [open ? "open" : "", hidden ? "collapsed" : ""].join(" ");
  return (
    <aside id="animation" className={className}>
      <div className="bar">
        <h2>Animation</h2>
        <button className="play" onClick={play} disabled={busy} title="Render and play">
          {busy ? "Rendering…" : "▶"}
        </button>
        {!hidden && <button onClick={onToggleScript}>Hide script</button>}
      </div>
      <div className="script" ref={host} />
      {error && !hidden && <pre>{error}</pre>}
    </aside>
  );
}
