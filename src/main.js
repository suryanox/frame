import { basicSetup } from "codemirror";
import { EditorView, Decoration, keymap } from "@codemirror/view";
import { EditorState, StateEffect, StateField, Prec } from "@codemirror/state";
import { rust } from "@codemirror/lang-rust";
import { invoke } from "@tauri-apps/api/core";
import { theme } from "./theme.js";
import { startTerminal } from "./terminal.js";
import "@fontsource/jetbrains-mono";
import "./style.css";

const sample = `// Paste your code here, then drag across any part of it.
fn main() {
    let mut scores = vec![72, 95, 88];
    scores.sort_by(|a, b| b.cmp(a));

    for (rank, score) in scores.iter().enumerate() {
        println!("#{} -> {score}", rank + 1);
    }
}
`;

// The popped range: { from, to }, or null to clear.
const setPop = StateEffect.define();

function decorate(state, { from, to }) {
  const ranges = [Decoration.mark({ class: "pop" }).range(from, to)];
  const last = state.doc.lineAt(to).number;
  for (let n = state.doc.lineAt(from).number; n <= last; n++) {
    ranges.push(Decoration.line({ class: "lit" }).range(state.doc.line(n).from));
  }
  return Decoration.set(ranges, true);
}

const popField = StateField.define({
  create: () => Decoration.none,
  update(deco, tr) {
    if (tr.docChanged) deco = Decoration.none;
    for (const e of tr.effects) {
      if (e.is(setPop)) deco = e.value ? decorate(tr.state, e.value) : Decoration.none;
    }
    return deco;
  },
  provide: (field) => [
    EditorView.decorations.from(field),
    EditorView.editorAttributes.from(field, (d) => ({ class: d.size ? "presenting" : "" })),
  ],
});

function popSelection(view) {
  const { from, to, empty } = view.state.selection.main;
  view.dispatch({ effects: setPop.of(empty ? null : { from, to }) });
  return true;
}

const view = new EditorView({
  parent: document.getElementById("editor"),
  state: EditorState.create({
    doc: sample,
    extensions: [
      Prec.highest(
        keymap.of([
          { key: "Mod-Enter", run: popSelection },
          {
            key: "Escape",
            run: (v) => {
              v.dispatch({ effects: setPop.of(null) });
              return true;
            },
          },
        ])
      ),
      basicSetup,
      rust(),
      theme,
      popField,
    ],
  }),
});

// Pop when a mouse selection ends, even if released outside the editor.
let dragging = false;
view.dom.addEventListener("mousedown", () => (dragging = true));
window.addEventListener("mouseup", () => {
  if (!dragging) return;
  dragging = false;
  requestAnimationFrame(() => popSelection(view));
});

// Line heights change while text grows, so let CodeMirror measure again.
view.dom.addEventListener("animationend", () => view.requestMeasure());

const terminalPane = document.getElementById("terminal");
const terminal = startTerminal(terminalPane);

async function run() {
  terminalPane.hidden = false;
  await terminal;
  await invoke("run_code", { code: view.state.doc.toString() });
}
document.getElementById("run").addEventListener("click", run);

// Cmd+R runs, Cmd+J shows or hides the terminal.
window.addEventListener(
  "keydown",
  (e) => {
    const key = e.key.toLowerCase();
    if (!e.metaKey || (key !== "r" && key !== "j")) return;
    e.preventDefault();
    e.stopPropagation();
    if (key === "r") run();
    else terminalPane.hidden = !terminalPane.hidden;
  },
  true
);

view.focus();
