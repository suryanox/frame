export interface Point {
  x: number;
  y: number;
  t: number;
}

const LIFE_MS = 2200;
const GLOW = "255, 59, 48";
const CORE = "255, 214, 210";

const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export class FadingPen {
  private strokes: Point[][] = [];
  private canvas: HTMLCanvasElement | null = null;
  private frame = 0;

  attach(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  detach() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.canvas = null;
  }

  begin(points: Point[]) {
    this.strokes.push(points);
    this.schedule();
  }

  extend(points: Point[]) {
    this.strokes.at(-1)?.push(...points);
    this.schedule();
  }

  clear() {
    this.strokes = [];
    this.schedule();
  }

  private schedule() {
    if (this.frame || !this.canvas) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      if (this.paint(performance.now())) this.schedule();
    });
  }

  private paint(now: number) {
    const canvas = this.canvas;
    if (!canvas) return false;

    const box = canvas.getBoundingClientRect();
    const scale = window.devicePixelRatio || 1;
    this.fit(canvas, box, scale);

    const context = canvas.getContext("2d")!;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, box.width, box.height);
    context.lineCap = "round";
    context.lineJoin = "round";

    this.strokes = this.strokes
      .map((stroke) => stroke.filter((point) => now - point.t < LIFE_MS))
      .filter((stroke) => stroke.length > 0);
    this.strokes.forEach((stroke) => this.draw(context, stroke, now));

    return this.strokes.length > 0;
  }

  private fit(canvas: HTMLCanvasElement, box: DOMRect, scale: number) {
    const width = Math.round(box.width * scale);
    const height = Math.round(box.height * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  private draw(context: CanvasRenderingContext2D, stroke: Point[], now: number) {
    stroke.forEach((point, i) => {
      const alpha = Math.max(0, 1 - (now - point.t) / LIFE_MS);
      const from = i > 0 ? midpoint(stroke[i - 1], point) : point;
      const to = i < stroke.length - 1 ? midpoint(point, stroke[i + 1]) : point;
      const layers = [
        { color: `rgba(${GLOW}, ${alpha})`, width: 3 + 4 * alpha, blur: 16 },
        { color: `rgba(${CORE}, ${alpha * 0.9})`, width: 1 + alpha, blur: 0 },
      ];

      for (const layer of layers) {
        context.beginPath();
        context.moveTo(from.x, from.y);
        context.quadraticCurveTo(point.x, point.y, to.x, to.y);
        context.strokeStyle = layer.color;
        context.shadowColor = layer.color;
        context.shadowBlur = layer.blur;
        context.lineWidth = layer.width;
        context.stroke();
      }
    });
  }
}
