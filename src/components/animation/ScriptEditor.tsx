import { useEffect, useRef } from "react";
import { basicSetup } from "codemirror";
import { EditorView } from "@codemirror/view";
import { EditorState } from "@codemirror/state";
import { indentUnit } from "@codemirror/language";
import { python } from "@codemirror/lang-python";
import { themeSlot } from "../../editor/extensions";
import { themeExtension, type ThemeName } from "../../editor/theme";

interface Props {
  initial: string;
  theme: ThemeName;
  onChange: (script: string) => void;
}

export function ScriptEditor({ initial, theme, onChange }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const initialCode = useRef(initial);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: initialCode.current,
        extensions: [
          basicSetup,
          indentUnit.of("    "),
          python(),
          themeSlot.of([]),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) onChangeRef.current(update.state.doc.toString());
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

  return <div className="script" ref={host} />;
}
