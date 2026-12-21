import { basicSetup } from "codemirror";
import { EditorView, Decoration, keymap } from "@codemirror/view";
import { EditorState, StateEffect, StateField, Prec, Compartment } from "@codemirror/state";
import { rust } from "@codemirror/lang-rust";
import { invoke } from "@tauri-apps/api/core";
import { themes, palette, themeExtension } from "./theme.js";
import { startTerminals } from "./terminal.js";
import { errorField, setError, firstError } from "./errors.js";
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
  // A plain click leaves an error on screen; popping a selection replaces it.
  const effects = [setPop.of(empty ? null : { from, to })];
  if (!empty) effects.push(setError.of(null));
  view.dispatch({ effects });
  return true;
}

const themeSlot = new Compartment();

const view = new EditorView({
  parent: document.getElementById("editor"),
  state: EditorState.create({
    doc: localStorage.getItem("code") ?? sample,
    extensions: [
      Prec.highest(
        keymap.of([
          { key: "Mod-Enter", run: popSelection },
          {
            key: "Escape",
            run: (v) => {
              v.dispatch({ effects: [setPop.of(null), setError.of(null)] });
              return true;
            },
          },
        ])
      ),
      basicSetup,
      rust(),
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
view.dom.addEventListener("mousedown", () => (dragging = true));
window.addEventListener("mouseup", () => {
  if (!dragging) return;
  dragging = false;
  requestAnimationFrame(() => popSelection(view));
});

// Line heights change while text grows, so let CodeMirror measure again.
view.dom.addEventListener("animationend", () => view.requestMeasure());

const terminalPane = document.getElementById("terminal");
const terminals = startTerminals();
let runs = 0;

const picker = document.getElementById("theme");
for (const name of Object.keys(themes)) picker.add(new Option(name));

function applyTheme(name) {
  const p = palette(name);
  const root = document.documentElement.style;
  root.setProperty("--bg", p.bg);
  root.setProperty("--line", `${p.gutter}55`);
  root.colorScheme = p.light ? "light" : "dark";
  view.dispatch({ effects: themeSlot.reconfigure(themeExtension(name)) });
  terminals.then(({ output, shell }) => {
    for (const term of [output, shell]) {
      term.options.theme = { ...term.options.theme, background: p.bg, foreground: p.fg, cursor: p.fg };
    }
  });
  localStorage.setItem("theme", name);
  picker.value = name;
}

const saved = localStorage.getItem("theme");
applyTheme(saved in themes ? saved : "GitHub Dark");
picker.addEventListener("change", () => {
  applyTheme(picker.value);
  view.focus();
});

// Show either the run history or the shell.
function openPanel(name) {
  terminalPane.dataset.view = name;
  terminalPane.classList.add("open");
  document.body.classList.add("with-terminal");
}
function closePanel() {
  terminalPane.classList.remove("open");
  document.body.classList.remove("with-terminal");
}

async function run() {
  const { output } = await terminals;
  view.dispatch({ effects: [setPop.of(null), setError.of(null)] });
  const doc = view.state.doc;
  const [ok, compilerOutput] = await invoke("check_code", { code: doc.toString() });
  // Skip it if the code changed while rustc was working.
  if (view.state.doc !== doc) return;

  const error = ok ? null : firstError(compilerOutput);
  if (error) {
    closePanel();
    const at = doc.line(error.spans[0].line_start).from;
    view.dispatch({
      effects: [setError.of(error), EditorView.scrollIntoView(at, { y: "center" })],
    });
    return;
  }
  // Earlier runs stay above; a dim rule marks where this one starts.
  runs += 1;
  output.write(`${runs > 1 ? "\r\n" : ""}\x1b[90m── run ${runs} ──\x1b[0m\r\n`);
  openPanel("output");
  output.scrollToBottom();
  if (ok) {
    await invoke("run_code", { cols: output.cols, rows: output.rows });
    output.focus();
    return;
  }
  // An error that can't be pinned to a line: print rustc's own message.
  for (const row of output_lines(compilerOutput)) output.write(row);
}

function output_lines(text) {
  return text
    .split("\n")
    .filter(Boolean)
    .map((row) => (row.startsWith("{") ? JSON.parse(row).rendered ?? "" : `${row}\n`))
    .map((row) => row.replaceAll("\n", "\r\n"));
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
    else if (terminalPane.classList.contains("open")) {
      closePanel();
      view.focus();
    } else {
      openPanel("shell");
      terminals.then(({ shell }) => shell.focus());
    }
  },
  true
);

view.focus();
