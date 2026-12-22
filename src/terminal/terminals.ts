import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { listen } from "@tauri-apps/api/event";
import "@xterm/xterm/css/xterm.css";
import { api } from "../api";
import { colorize } from "./colorize";
import { terminalTheme } from "./theme";
import { DEFAULT_THEME, palette } from "../editor/theme";

const FONT_FAMILY = '"JetBrains Mono", monospace';
const FONT_SIZE = 17;

export interface Terminals {
  output: Terminal;
  shell: Terminal;
}

function createTerminal(element: HTMLElement) {
  const terminal = new Terminal({
    fontFamily: FONT_FAMILY,
    fontSize: FONT_SIZE,
    lineHeight: 1.3,
    scrollback: 5000,
    theme: terminalTheme(palette(DEFAULT_THEME)),
  });
  const fit = new FitAddon();
  terminal.loadAddon(fit);
  terminal.open(element);
  fit.fit();
  new ResizeObserver(() => fit.fit()).observe(element);
  return terminal;
}

export async function startTerminals(
  outputElement: HTMLElement,
  shellElement: HTMLElement,
): Promise<Terminals> {
  await document.fonts.load(`${FONT_SIZE}px ${FONT_FAMILY}`);
  const output = createTerminal(outputElement);
  const shell = createTerminal(shellElement);

  const decoder = new TextDecoder();
  await listen<number[]>("run-data", ({ payload }) => {
    const text = decoder.decode(new Uint8Array(payload), { stream: true });
    output.write(colorize(text));
  });
  await listen<number[]>("pty-data", ({ payload }) => shell.write(new Uint8Array(payload)));
  await api.spawnShell(shell.cols, shell.rows);

  output.onData((data) => api.writeToRun(data));
  shell.onData((data) => api.writeToShell(data));
  shell.onResize(({ cols, rows }) => api.resizeShell(cols, rows));

  return { output, shell };
}
