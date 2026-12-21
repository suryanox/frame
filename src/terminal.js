import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import "@xterm/xterm/css/xterm.css";

export async function startTerminal(element) {
  await document.fonts.load('18px "JetBrains Mono"');
  const term = new Terminal({
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 18,
    cursorBlink: true,
    theme: {
      background: "#0d1117", foreground: "#e6edf3", cursor: "#e6edf3",
      red: "#ff7b72", green: "#3fb950", yellow: "#d29922",
      blue: "#58a6ff", magenta: "#bc8cff", cyan: "#39c5cf",
    },
  });
  const fit = new FitAddon();
  term.loadAddon(fit);
  term.open(element);
  fit.fit();

  await listen("pty-data", (e) => term.write(new Uint8Array(e.payload)));
  await invoke("pty_spawn", { cols: term.cols, rows: term.rows });
  term.onData((data) => invoke("pty_write", { data }));
  term.onResize(({ cols, rows }) => invoke("pty_resize", { cols, rows }));
  new ResizeObserver(() => element.offsetHeight && fit.fit()).observe(element);
  return term;
}
