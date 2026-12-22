import type { ITheme } from "@xterm/xterm";
import type { Palette } from "../editor/theme";

export function terminalTheme(p: Palette): ITheme {
  return {
    background: p.bg,
    foreground: p.fg,
    cursor: p.fg,
    red: p.keyword,
    green: p.light ? "#116329" : "#7ee787",
    yellow: p.type,
    blue: p.number,
    magenta: p.func,
    cyan: p.string,
  };
}
