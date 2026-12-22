import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

export interface Palette {
  light: boolean;
  bg: string;
  fg: string;
  selection: string;
  gutter: string;
  keyword: string;
  string: string;
  number: string;
  type: string;
  func: string;
  comment: string;
}

const palettes = {
  "GitHub Dark": {
    light: false,
    bg: "#0d1117",
    fg: "#e6edf3",
    selection: "#264f78",
    gutter: "#6e7681",
    keyword: "#ff7b72",
    string: "#a5d6ff",
    number: "#79c0ff",
    type: "#ffa657",
    func: "#d2a8ff",
    comment: "#8b949e",
  },
  "One Dark": {
    light: false,
    bg: "#282c34",
    fg: "#abb2bf",
    selection: "#3e4451",
    gutter: "#636d83",
    keyword: "#c678dd",
    string: "#98c379",
    number: "#d19a66",
    type: "#e5c07b",
    func: "#61afef",
    comment: "#7f848e",
  },
  Dracula: {
    light: false,
    bg: "#282a36",
    fg: "#f8f8f2",
    selection: "#44475a",
    gutter: "#6272a4",
    keyword: "#ff79c6",
    string: "#f1fa8c",
    number: "#bd93f9",
    type: "#8be9fd",
    func: "#50fa7b",
    comment: "#6272a4",
  },
  "Gruvbox Dark": {
    light: false,
    bg: "#282828",
    fg: "#ebdbb2",
    selection: "#504945",
    gutter: "#7c6f64",
    keyword: "#fb4934",
    string: "#b8bb26",
    number: "#d3869b",
    type: "#fabd2f",
    func: "#8ec07c",
    comment: "#928374",
  },
  "Tokyo Night": {
    light: false,
    bg: "#1a1b26",
    fg: "#c0caf5",
    selection: "#33467c",
    gutter: "#565f89",
    keyword: "#bb9af7",
    string: "#9ece6a",
    number: "#ff9e64",
    type: "#2ac3de",
    func: "#7aa2f7",
    comment: "#565f89",
  },
  "GitHub Light": {
    light: true,
    bg: "#ffffff",
    fg: "#1f2328",
    selection: "#b6d6fd",
    gutter: "#8c959f",
    keyword: "#cf222e",
    string: "#0a3069",
    number: "#0550ae",
    type: "#953800",
    func: "#8250df",
    comment: "#6e7781",
  },
} satisfies Record<string, Palette>;

export type ThemeName = keyof typeof palettes;

export const DEFAULT_THEME: ThemeName = "GitHub Dark";
export const themeNames = Object.keys(palettes) as ThemeName[];

export const isThemeName = (value: string | null): value is ThemeName =>
  value !== null && value in palettes;

export const palette = (name: ThemeName): Palette => palettes[name];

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
    { dark: !p.light },
  );
  const highlight = HighlightStyle.define([
    { tag: [t.keyword, t.modifier, t.operatorKeyword], color: p.keyword },
    { tag: [t.string, t.character], color: p.string },
    { tag: [t.number, t.bool, t.self], color: p.number },
    { tag: [t.typeName, t.namespace], color: p.type },
    { tag: [t.function(t.variableName), t.function(t.propertyName), t.macroName], color: p.func },
    { tag: t.comment, color: p.comment },
  ]);
  return [ui, syntaxHighlighting(highlight)];
}
