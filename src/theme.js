// GitHub Dark colors.
import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

const ui = EditorView.theme(
  {
    "&": { color: "#e6edf3", backgroundColor: "#0d1117" },
    ".cm-content": { caretColor: "#e6edf3" },
    ".cm-cursor": { borderLeftColor: "#e6edf3" },
    ".cm-gutters": { backgroundColor: "#0d1117", color: "#6e7681", border: "none" },
    ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#161b22" },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground":
      { backgroundColor: "#264f78" },
  },
  { dark: true }
);

const code = HighlightStyle.define([
  { tag: [t.keyword, t.modifier, t.operatorKeyword], color: "#ff7b72" },
  { tag: [t.string, t.character], color: "#a5d6ff" },
  { tag: [t.number, t.bool, t.self], color: "#79c0ff" },
  { tag: [t.typeName, t.namespace], color: "#ffa657" },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.macroName], color: "#d2a8ff" },
  { tag: t.comment, color: "#8b949e" },
]);

export const theme = [ui, syntaxHighlighting(code)];
