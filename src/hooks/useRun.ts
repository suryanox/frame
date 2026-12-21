import { useCallback, useRef, type RefObject } from "react";
import { invoke } from "@tauri-apps/api/core";
import { EditorView } from "@codemirror/view";
import { firstError, setError } from "../editor/errors";
import { setPop } from "../editor/pop";
import type { Panel, Terminals } from "../components/TerminalPanel";

/** rustc's own messages, for errors that can't be pinned to a line. */
function messages(text: string) {
  return text
    .split("\n")
    .filter(Boolean)
    .map((row): string => (row.startsWith("{") ? JSON.parse(row).rendered ?? "" : `${row}\n`))
    .map((row) => row.replaceAll("\n", "\r\n"));
}

export function useRun(
  viewRef: RefObject<EditorView | null>,
  terminalsRef: RefObject<Terminals | null>,
  setPanel: (update: (panel: Panel) => Panel) => void
) {
  const runs = useRef(0);

  return useCallback(async () => {
    const view = viewRef.current;
    const terminals = await terminalsRef.current;
    if (!view || !terminals) return;
    const { output } = terminals;

    view.dispatch({ effects: [setPop.of(null), setError.of(null)] });
    const doc = view.state.doc;
    const [ok, compiler] = await invoke<[boolean, string]>("check_code", { code: doc.toString() });
    // Skip it if the code changed while rustc was working.
    if (view.state.doc !== doc) return;

    const error = ok ? null : firstError(compiler);
    if (error) {
      setPanel((p) => ({ ...p, open: false }));
      const at = doc.line(error.spans[0].line_start).from;
      view.dispatch({
        effects: [setError.of(error), EditorView.scrollIntoView(at, { y: "center" })],
      });
      return;
    }

    // Earlier runs stay above; a dim rule marks where this one starts.
    runs.current += 1;
    const gap = runs.current > 1 ? "\r\n" : "";
    output.write(`${gap}\x1b[90m── run ${runs.current} ──\x1b[0m\r\n`);
    setPanel(() => ({ open: true, view: "output" }));
    output.scrollToBottom();
    if (ok) await invoke("run_code", { cols: output.cols, rows: output.rows });
    else for (const row of messages(compiler)) output.write(row);
  }, [viewRef, terminalsRef, setPanel]);
}
