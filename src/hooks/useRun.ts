import { useCallback, type RefObject } from "react";
import type { EditorView } from "@codemirror/view";
import { api } from "../api";
import { clearAnnotations, revealError } from "../editor/annotations";
import { firstError, terminalMessages } from "../editor/rustc";
import type { Terminals } from "../terminal/terminals";
import type { PanelActions } from "./usePanel";

const BANNER = "\x1b[1;32m▶ Running\x1b[0m \x1b[36mmain.rs\x1b[0m\r\n\r\n";

interface Options {
  viewRef: RefObject<EditorView | null>;
  terminalsRef: RefObject<Promise<Terminals> | null>;
  panel: PanelActions;
}

export function useRun({ viewRef, terminalsRef, panel }: Options) {
  return useCallback(async () => {
    const view = viewRef.current;
    const terminals = await terminalsRef.current;
    if (!view || !terminals) return;

    clearAnnotations(view);
    const doc = view.state.doc;
    const { ok, output: compilerOutput } = await api.checkCode(doc.toString());
    if (view.state.doc !== doc) return;

    const error = ok ? null : firstError(compilerOutput);
    if (error) {
      panel.hide();
      revealError(view, error);
      return;
    }

    const { output } = terminals;
    output.reset();
    output.write(BANNER);
    panel.show("output");

    if (ok) {
      await api.runCode(output.cols, output.rows);
    } else {
      terminalMessages(compilerOutput).forEach((text) => output.write(text));
    }
  }, [viewRef, terminalsRef, panel]);
}
