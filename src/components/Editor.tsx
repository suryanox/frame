import { useEffect, useRef, useState, type RefObject } from "react";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { editorExtensions, serverSlot, themeSlot } from "../editor/extensions";
import { popOnRelease } from "../editor/popOnRelease";
import { themeExtension, type ThemeName } from "../editor/theme";
import { languages } from "../languages";
import { connect } from "../lsp/client";
import { KEYS, storage } from "../lib/storage";
import { Notice } from "./Notice";

const language = languages.rust;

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
        doc: storage.read(KEYS.code) ?? language.sample,
        extensions: editorExtensions(language, (code) => storage.write(KEYS.code, code)),
      }),
    });
    const stopPopOnRelease = popOnRelease(view);

    viewRef.current = view;
    view.focus();

    connect(language)
      .then((extension) => {
        if (viewRef.current === view) view.dispatch({ effects: serverSlot.reconfigure(extension) });
      })
      .catch((error) => setNotice(`No code suggestions: ${error}`));

    return () => {
      stopPopOnRelease();
      view.destroy();
      viewRef.current = null;
    };
  }, [viewRef]);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: themeSlot.reconfigure(themeExtension(theme)) });
  }, [theme, viewRef]);

  return (
    <>
      <main className="editor" ref={host} />
      {notice && <Notice message={notice} onDismiss={() => setNotice("")} />}
    </>
  );
}
