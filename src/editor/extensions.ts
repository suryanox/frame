import { basicSetup } from "codemirror";
import { EditorView, keymap } from "@codemirror/view";
import { Compartment, EditorState, Prec, type Extension } from "@codemirror/state";
import { completionStatus } from "@codemirror/autocomplete";
import { indentWithTab } from "@codemirror/commands";
import { indentUnit } from "@codemirror/language";
import type { Language } from "../languages";
import { clearAnnotations } from "./annotations";
import { errorField } from "./errorView";
import { popField, popSelection } from "./pop";

export const themeSlot = new Compartment();
export const serverSlot = new Compartment();

function dismiss(view: EditorView) {
  if (completionStatus(view.state)) return false;
  clearAnnotations(view);
  return true;
}

export function editorExtensions(
  language: Language,
  onChange: (code: string) => void,
): Extension[] {
  return [
    Prec.highest(
      keymap.of([
        { key: "Mod-Enter", run: popSelection },
        { key: "Escape", run: dismiss },
      ]),
    ),
    basicSetup,
    keymap.of([indentWithTab]),
    indentUnit.of(language.indent),
    EditorState.tabSize.of(language.indent.length),
    language.support(),
    serverSlot.of([]),
    themeSlot.of([]),
    popField,
    errorField,
    EditorView.updateListener.of((update) => {
      if (update.docChanged) onChange(update.state.doc.toString());
    }),
  ];
}
