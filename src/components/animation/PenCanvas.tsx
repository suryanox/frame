import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { cx } from "../../lib/cx";
import { FadingPen, type Point } from "./pen";

interface Props {
  active: boolean;
  resetKey: number;
  onDrawing: (drawing: boolean) => void;
}

function pointsFrom(event: PointerEvent<HTMLCanvasElement>, fast: boolean): Point[] {
  const box = event.currentTarget.getBoundingClientRect();
  const coalesced = fast ? (event.nativeEvent.getCoalescedEvents?.() ?? []) : [];
  const events = coalesced.length > 0 ? coalesced : [event.nativeEvent];
  return events.map((e) => ({ x: e.clientX - box.left, y: e.clientY - box.top, t: performance.now() }));
}

export function PenCanvas({ active, resetKey, onDrawing }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const drawing = useRef(false);
  const [pen] = useState(() => new FadingPen());

  const schedule = useCallback(() => {
    if (!frame.current) {
      const paint = () => {
        frame.current = 0;
        const canvas = canvasRef.current;
        if (canvas && pen.paint(canvas, performance.now())) frame.current = requestAnimationFrame(paint);
      };
      frame.current = requestAnimationFrame(paint);
    }
  }, [pen]);

  useEffect(() => {
    pen.clear();
    schedule();
  }, [pen, resetKey, schedule]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function begin(event: PointerEvent<HTMLCanvasElement>) {
    if (!active) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    onDrawing(true);
    pen.begin(pointsFrom(event, false));
    schedule();
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    pen.extend(pointsFrom(event, true));
    schedule();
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
