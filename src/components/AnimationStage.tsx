import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

interface Props {
  url: string;
  onClose: () => void;
}

type Point = { x: number; y: number; t: number };

/** How long a mark stays visible, in milliseconds. */
const LIFE = 2200;

const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/**
 * The rendered animation, shown where the code is.
 * Space plays and pauses. While paused, P turns on a pen whose marks fade away.
 */
export function AnimationStage({ url, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Point[][]>([]);
  const loop = useRef(0);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [pen, setPen] = useState(false);
  const [drawing, setDrawing] = useState(false);

  function clearMarks() {
    strokes.current = [];
    kick(); // repaints an empty canvas
  }

  // Draws every mark, fading older points, until nothing is left.
  function paint() {
    loop.current = 0;
    const c = canvas.current;
    if (!c) return;
    const box = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    if (c.width !== Math.round(box.width * dpr) || c.height !== Math.round(box.height * dpr)) {
      c.width = Math.round(box.width * dpr);
      c.height = Math.round(box.height * dpr);
    }
    const g = c.getContext("2d")!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, box.width, box.height);
    g.lineCap = g.lineJoin = "round";

    const now = performance.now();
    strokes.current = strokes.current
      .map((s) => s.filter((p) => now - p.t < LIFE))
      .filter((s) => s.length > 0);

    for (const s of strokes.current) {
      for (let i = 0; i < s.length; i++) {
        const a = Math.max(0, 1 - (now - s[i].t) / LIFE);
        const from = i > 0 ? mid(s[i - 1], s[i]) : s[i];
        const to = i < s.length - 1 ? mid(s[i], s[i + 1]) : s[i];
        for (const [color, width, blur] of [
          [`rgba(255, 59, 48, ${a})`, 3 + 4 * a, 16],
          [`rgba(255, 214, 210, ${a * 0.9})`, 1 + a, 0],
        ] as const) {
          g.beginPath();
          g.moveTo(from.x, from.y);
          g.quadraticCurveTo(s[i].x, s[i].y, to.x, to.y);
          g.strokeStyle = g.shadowColor = color;
          g.shadowBlur = blur;
          g.lineWidth = width;
          g.stroke();
        }
      }
    }
    if (strokes.current.length) loop.current = requestAnimationFrame(paint);
  }

  const kick = () => {
    if (!loop.current) loop.current = requestAnimationFrame(paint);
  };

  // A new animation starts clean.
  useEffect(() => {
    setPen(false);
    clearMarks();
  }, [url]);

  useEffect(() => {
    if (!url) return;
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea, select, [contenteditable=true], .xterm");
      const v = video.current;
      if (typing || !v || e.metaKey || e.ctrlKey) return;
      if (e.code === "Space") {
        e.preventDefault();
        if (v.paused) v.play();
        else v.pause();
      } else if (e.code === "KeyP" && v.paused) {
        e.preventDefault();
        setPen((on) => !on);
      } else if (e.code === "Escape") {
        setPen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [url]);

  useEffect(() => () => cancelAnimationFrame(loop.current), []);

  if (!url) return null;

  const toggle = () => {
    const v = video.current!;
    if (v.paused) v.play();
    else v.pause();
  };

  const add = (e: ReactPointerEvent, first = false) => {
    const box = e.currentTarget.getBoundingClientRect();
    // Fast strokes arrive as several points at once.
    const events = first ? [e.nativeEvent] : e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    const points = events.map((p) => ({ x: p.clientX - box.left, y: p.clientY - box.top, t: performance.now() }));
    if (first) strokes.current.push(points);
    else strokes.current[strokes.current.length - 1]?.push(...points);
    kick();
  };

  return (
    <div id="stage" className={pen || drawing ? "drawing" : ""}>
      <video
        key={url}
        ref={video}
        src={url}
        autoPlay
        disablePictureInPicture
        onClick={toggle}
        onPlay={() => {
          // Playing again puts the pen away.
          setPlaying(true);
          setPen(false);
          clearMarks();
        }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
      />
      <canvas
        ref={canvas}
        className={pen ? "pen" : ""}
        onPointerDown={(e) => {
          if (!pen) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDrawing(true);
          add(e, true);
        }}
        onPointerMove={(e) => drawing && add(e)}
        onPointerUp={() => setDrawing(false)}
        onPointerCancel={() => setDrawing(false)}
      />
      <div className="controls">
        <button onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
          {playing ? "⏸" : "▶"}
        </button>
        <div
          className="progress"
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            video.current!.currentTime = ((e.clientX - box.left) / box.width) * video.current!.duration;
          }}
        >
          <div style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
      <button className="close" onClick={onClose} aria-label="Back to code" title="Back to code">
        ×
      </button>
    </div>
  );
}
