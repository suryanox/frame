export interface Point {
  x: number;
  y: number;
}

const HOLD_MS = 900;
const FADE_MS = 500;

const LAYERS = [
  { color: "rgba(255, 92, 92, 0.35)", width: 11, blur: 18 },
  { color: "#ff6b6b", width: 5.5, blur: 6 },
  { color: "#ffe3e3", width: 2, blur: 0 },
];

const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export class LaserPen {
  private strokes: Point[][] = [];
  private canvas: HTMLCanvasElement | null = null;
  private releasedAt: number | null = null;
  private frame = 0;
  private dirty = false;

  attach(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  detach() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.canvas = null;
  }

  begin(point: Point) {
    this.releasedAt = null;
    this.strokes.push([point]);
    this.invalidate();
  }

  extend(points: Point[]) {
    this.strokes.at(-1)?.push(...points);
    this.invalidate();
  }

  release() {
    this.releasedAt = performance.now();
    this.schedule();
  }

  clear() {
    this.strokes = [];
    this.releasedAt = null;
    this.invalidate();
  }

  private invalidate() {
    this.dirty = true;
    this.schedule();
  }

  private schedule() {
    if (this.frame || !this.canvas) return;
    this.frame = requestAnimationFrame((now) => {
      this.frame = 0;
      this.tick(now);
    });
  }

  private tick(now: number) {
    const canvas = this.canvas;
    if (!canvas) return;

    const idle = this.releasedAt === null ? 0 : now - this.releasedAt - HOLD_MS;
    const faded = Math.min(1, Math.max(0, idle / FADE_MS));

    if (faded === 1) {
      this.strokes = [];
      this.releasedAt = null;
      this.dirty = true;
    }

    canvas.style.opacity = String(faded === 1 ? 1 : 1 - faded * faded);
    if (this.dirty) this.paint(canvas);
    if (this.releasedAt !== null) this.schedule();
  }

  private paint(canvas: HTMLCanvasElement) {
    const box = canvas.getBoundingClientRect();
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(box.width * scale);
    canvas.height = Math.round(box.height * scale);

    const context = canvas.getContext("2d")!;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.lineCap = "round";
    context.lineJoin = "round";

    for (const layer of LAYERS) {
      context.strokeStyle = layer.color;
      context.shadowColor = layer.color;
      context.shadowBlur = layer.blur;
      context.lineWidth = layer.width;
      this.strokes.forEach((stroke) => this.trace(context, stroke));
    }

    this.dirty = false;
  }

  private trace(context: CanvasRenderingContext2D, stroke: Point[]) {
    const first = stroke[0];
    const last = stroke[stroke.length - 1];

    context.beginPath();
    context.moveTo(first.x, first.y);
    for (let i = 1; i < stroke.length - 1; i++) {
      const to = midpoint(stroke[i], stroke[i + 1]);
      context.quadraticCurveTo(stroke[i].x, stroke[i].y, to.x, to.y);
    }
    context.lineTo(last.x + 0.01, last.y);
    context.stroke();
  }
}
