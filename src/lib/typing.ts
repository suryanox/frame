const EDITABLE = "input, textarea, select, [contenteditable=true], .xterm";

export function isTyping(event: Event) {
  const target = event.composedPath()[0];
  if (!(target instanceof HTMLElement || target instanceof SVGElement)) return false;
  return target.closest(EDITABLE) !== null || (target as HTMLElement).isContentEditable === true;
}
