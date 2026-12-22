import type { EditorView } from "@codemirror/view";
import { popSelection } from "./pop";

export function popOnRelease(view: EditorView) {
  let dragging = false;

  const start = () => {
    dragging = true;
  };
  const release = () => {
    if (!dragging) return;
    dragging = false;
    requestAnimationFrame(() => popSelection(view));
  };
  const remeasure = () => view.requestMeasure();

  view.dom.addEventListener("mousedown", start);
  view.dom.addEventListener("animationend", remeasure);
  window.addEventListener("mouseup", release);

  return () => {
    view.dom.removeEventListener("mousedown", start);
    view.dom.removeEventListener("animationend", remeasure);
    window.removeEventListener("mouseup", release);
  };
}
