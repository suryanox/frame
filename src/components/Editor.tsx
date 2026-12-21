import { useEffect, useRef, useState, type RefObject } from "react";
import { basicSetup } from "codemirror";
import { EditorView, keymap } from "@codemirror/view";
import { EditorState, Prec, Compartment } from "@codemirror/state";
import { completionStatus } from "@codemirror/autocomplete";
import { indentWithTab } from "@codemirror/commands";
import { indentUnit } from "@codemirror/language";
import { languages } from "../languages";
import { connect } from "../lsp/client";
import { errorField, setError } from "../editor/errors";
import { popField, popSelection, setPop } from "../editor/pop";
import { themeExtension, type ThemeName } from "../editor/theme";

const sample = `// Paste your code here, then drag across any part of it.
fn main() {
    let scores = vec![95, 88, 72];
    for (rank, score) in scores.iter().enumerate() {
        println!("#{} -> {score}", rank + 1);
    }
}
`;

const themeSlot = new Compartment();
const lspSlot = new Compartment();
const language = languages.rust;

function clear(view: EditorView) {
  // Let Escape close the suggestion list first.
  if (completionStatus(view.state)) return false;
  view.dispatch({ effects: [setPop.of(null), setError.of(null)] });
  return true;
}

interface Props {
  viewRef: RefObject<EditorView | null>;
  theme: ThemeName;
}

export function Editor({ viewRef, theme }: Props) {
  const host = useRef<HTMLElement>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const view = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: localStorage.getItem("code") ?? sample,
        extensions: [
          Prec.highest(
            keymap.of([
              { key: "Mod-Enter", run: popSelection },
              { key: "Escape", run: clear },
            ])
          ),
          basicSetup,
          keymap.of([indentWithTab]),
          indentUnit.of(language.indent),
          EditorState.tabSize.of(language.indent.length),
          language.support(),
          lspSlot.of([]),
          themeSlot.of([]),
          popField,
          errorField,
          // Keep the last code across restarts.
          EditorView.updateListener.of((u) => {
            if (u.docChanged) localStorage.setItem("code", u.state.doc.toString());
          }),
        ],
      }),
    });

    // Pop when a mouse selection ends, even if released outside the editor.
    let dragging = false;
    const down = () => (dragging = true);
    const up = () => {
      if (!dragging) return;
      dragging = false;
      requestAnimationFrame(() => popSelection(view));
    };
    // Line heights change while text grows, so let CodeMirror measure again.
    const measure = () => view.requestMeasure();
    view.dom.addEventListener("mousedown", down);
    view.dom.addEventListener("animationend", measure);
    window.addEventListener("mouseup", up);

    viewRef.current = view;
    view.focus();
    connect(language)
      .then((extension) => {
        if (viewRef.current === view) view.dispatch({ effects: lspSlot.reconfigure(extension) });
      })
      .catch((error) => setNotice(`No code suggestions: ${error}`));
    return () => {
      window.removeEventListener("mouseup", up);
      view.destroy();
      viewRef.current = null;
    };
  }, [viewRef]);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: themeSlot.reconfigure(themeExtension(theme)) });
  }, [theme, viewRef]);

  return (
    <>
      <main id="editor" ref={host} />
      {notice && (
        <div className="notice" onClick={() => setNotice("")}>
          {notice}
        </div>
      )}
    </>
  );
}
