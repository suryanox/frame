import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import "@xterm/xterm/css/xterm.css";

function create(element: HTMLElement) {
  const term = new Terminal({
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 17,
    lineHeight: 1.3,
    scrollback: 5000,
    theme: {
      background: "#0e1116", foreground: "#d7dce2", cursor: "#d7dce2",
      red: "#ff7b72", green: "#7ee787", yellow: "#d29922",
      blue: "#79c0ff", magenta: "#d2a8ff", cyan: "#56d4dd",
    },
  });
  const fit = new FitAddon();
  term.loadAddon(fit);
  term.open(element);
  fit.fit();
  new ResizeObserver(() => fit.fit()).observe(element);
  return term;
}

// Colors numbers, strings, booleans and failure words in plain program output.
const token = /("[^"\r\n]*")|\b(\d+(?:\.\d+)?)\b|\b(true|false)\b|\b(panicked|error)\b/g;

function colorize(text: string) {
  // Leave text alone if the program already colors it.
  if (text.includes("\x1b")) return text;
  return text.replace(token, (match, string, number, bool) => {
    const color = string ? 32 : number ? 36 : bool ? 35 : 31;
    return `\x1b[${color}m${match}\x1b[39m`;
  });
}

// Two terminals: `output` shows the latest run, `shell` is for typing.
export async function startTerminals(outputElement: HTMLElement, shellElement: HTMLElement) {
  await document.fonts.load('17px "JetBrains Mono"');
  const output = create(outputElement);
  const shell = create(shellElement);

  const decoder = new TextDecoder();
  await listen<number[]>("run-data", (e) => {
    output.write(colorize(decoder.decode(new Uint8Array(e.payload), { stream: true })));
  });
  await listen<number[]>("pty-data", (e) => shell.write(new Uint8Array(e.payload)));
  await invoke("pty_spawn", { cols: shell.cols, rows: shell.rows });
  output.onData((data) => invoke("run_write", { data }));
  shell.onData((data) => invoke("pty_write", { data }));
  shell.onResize(({ cols, rows }) => invoke("pty_resize", { cols, rows }));
  return { output, shell };
}
