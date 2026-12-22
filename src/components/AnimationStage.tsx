import { useEffect, useRef, useState } from "react";

interface Props {
  url: string;
  onClose: () => void;
}

/** The rendered animation, shown where the code is. Click to pause or replay. */
export function AnimationStage({ url, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);

  // Space plays and pauses, unless you are typing somewhere.
  useEffect(() => {
    if (!url) return;
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea, select, [contenteditable=true], .xterm");
      if (e.code !== "Space" || typing || !video.current) return;
      e.preventDefault();
      const v = video.current;
      if (v.paused) v.play();
      else v.pause();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [url]);

  if (!url) return null;

  const toggle = () => {
    const v = video.current!;
    if (v.paused) v.play();
    else v.pause();
  };

  return (
    <div id="stage">
      <video
        key={url}
        ref={video}
        src={url}
        autoPlay
        disablePictureInPicture
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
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
      <button onClick={onClose} aria-label="Back to code" title="Back to code">
        ×
      </button>
    </div>
  );
}
