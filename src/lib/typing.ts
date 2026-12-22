const EDITABLE = "input, textarea, select, [contenteditable=true], .xterm";

export function isTyping(event: Event) {
  return event.target instanceof Element && event.target.closest(EDITABLE) !== null;
}
