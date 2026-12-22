import { useEffect, useRef, useState, type PointerEvent } from "react";
import { cx } from "../../lib/cx";
import { FadingPen, type Point } from "./pen";

interface Props {
  active: boolean;
  resetKey: number;
  onDrawing: (drawing: boolean) => void;
}

function pointsFrom(event: PointerEvent<HTMLCanvasElement>, coalesce: boolean): Point[] {
  const box = event.currentTarget.getBoundingClientRect();
  const coalesced = coalesce ? (event.nativeEvent.getCoalescedEvents?.() ?? []) : [];
  const events = coalesced.length > 0 ? coalesced : [event.nativeEvent];
  return events.map((e) => ({
    x: e.clientX - box.left,
    y: e.clientY - box.top,
    t: performance.now(),
  }));
}

export function PenCanvas({ active, resetKey, onDrawing }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [pen] = useState(() => new FadingPen());

  useEffect(() => {
    pen.attach(canvasRef.current!);
    return () => pen.detach();
  }, [pen]);

  useEffect(() => {
    pen.clear();
  }, [pen, resetKey]);

  function begin(event: PointerEvent<HTMLCanvasElement>) {
    if (!active) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    onDrawing(true);
    pen.begin(pointsFrom(event, false));
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (drawing.current) pen.extend(pointsFrom(event, true));
  }

  function end() {
    drawing.current = false;
    onDrawing(false);
  }

  return (
    <canvas
      ref={canvasRef}
      className={cx("pen-canvas", active && "active")}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    />
  );
}
