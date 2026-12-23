import type { LaserPen } from "./LaserPen";

export function bindPen(
  canvas: HTMLCanvasElement,
  pen: LaserPen,
  onDrawing: (drawing: boolean) => void = () => {},
) {
  let pointer: number | null = null;
  const listeners = new AbortController();
  const { signal } = listeners;

  const toPoint = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const begin = (event: PointerEvent) => {
    if (pointer !== null || event.button !== 0) return;
    event.preventDefault();
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    onDrawing(true);
    pen.begin(toPoint(event));
  };

  const move = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    const coalesced = event.getCoalescedEvents?.() ?? [];
    pen.extend((coalesced.length > 0 ? coalesced : [event]).map(toPoint));
  };

  const end = (event: PointerEvent) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    onDrawing(false);
    pen.release();
  };

  canvas.addEventListener("pointerdown", begin, { signal });
  canvas.addEventListener("pointermove", move, { signal });
  canvas.addEventListener("pointerup", end, { signal });
  canvas.addEventListener("pointercancel", end, { signal });

  return () => listeners.abort();
}
