import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

// Order: bg, fg, selection, gutter, keyword, string, number, type, function, comment
export const themes = {
  "GitHub Dark": "#0d1117 #e6edf3 #264f78 #6e7681 #ff7b72 #a5d6ff #79c0ff #ffa657 #d2a8ff #8b949e",
  "One Dark": "#282c34 #abb2bf #3e4451 #636d83 #c678dd #98c379 #d19a66 #e5c07b #61afef #7f848e",
  Dracula: "#282a36 #f8f8f2 #44475a #6272a4 #ff79c6 #f1fa8c #bd93f9 #8be9fd #50fa7b #6272a4",
  "Gruvbox Dark": "#282828 #ebdbb2 #504945 #7c6f64 #fb4934 #b8bb26 #d3869b #fabd2f #8ec07c #928374",
  "Tokyo Night": "#1a1b26 #c0caf5 #33467c #565f89 #bb9af7 #9ece6a #ff9e64 #2ac3de #7aa2f7 #565f89",
  "GitHub Light": "#ffffff #1f2328 #b6d6fd #8c959f #cf222e #0a3069 #0550ae #953800 #8250df #6e7781",
};

export type ThemeName = keyof typeof themes;

export function palette(name: ThemeName) {
  const [bg, fg, selection, gutter, keyword, string, number, type, func, comment] =
    themes[name].split(" ");
  const light = name.includes("Light");
  return { bg, fg, selection, gutter, keyword, string, number, type, func, comment, light };
}

export function themeExtension(name: ThemeName) {
  const p = palette(name);
  const ui = EditorView.theme(
    {
      "&": { color: p.fg },
      ".cm-content": { caretColor: p.fg },
      ".cm-cursor": { borderLeftColor: p.fg },
      ".cm-gutters": { color: p.gutter, border: "none" },
      "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground":
        { backgroundColor: p.selection },
    },
    { dark: !p.light }
  );
  const code = HighlightStyle.define([
    { tag: [t.keyword, t.modifier, t.operatorKeyword], color: p.keyword },
    { tag: [t.string, t.character], color: p.string },
    { tag: [t.number, t.bool, t.self], color: p.number },
    { tag: [t.typeName, t.namespace], color: p.type },
    { tag: [t.function(t.variableName), t.function(t.propertyName), t.macroName], color: p.func },
    { tag: t.comment, color: p.comment },
  ]);
  return [ui, syntaxHighlighting(code)];
}
