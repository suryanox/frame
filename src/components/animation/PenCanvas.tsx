import { useEffect, useRef, useState } from "react";
import { bindPen } from "../../pen/bindPen";
import { LaserPen } from "../../pen/LaserPen";
import { cx } from "../../lib/cx";

interface Props {
  active: boolean;
  resetKey: number;
  onDrawing: (drawing: boolean) => void;
}

export function PenCanvas({ active, resetKey, onDrawing }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pen] = useState(() => new LaserPen());

  useEffect(() => {
    const canvas = canvasRef.current!;
    pen.attach(canvas);
    const unbind = bindPen(canvas, pen, onDrawing);
    return () => {
      unbind();
      pen.detach();
    };
  }, [pen, onDrawing]);

  useEffect(() => {
    pen.clear();
  }, [pen, resetKey]);

  return <canvas ref={canvasRef} className={cx("pen-canvas", active && "active")} />;
}
