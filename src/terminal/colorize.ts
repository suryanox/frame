const TOKEN = /("[^"\r\n]*")|\b(\d+(?:\.\d+)?)\b|\b(true|false)\b|\b(panicked|error)\b/g;

const GREEN = 32;
const CYAN = 36;
const MAGENTA = 35;
const RED = 31;

export function colorize(text: string) {
  if (text.includes("\x1b")) return text;

  return text.replace(TOKEN, (match, string, number, boolean) => {
    const color = string ? GREEN : number ? CYAN : boolean ? MAGENTA : RED;
    return `\x1b[${color}m${match}\x1b[39m`;
  });
}
