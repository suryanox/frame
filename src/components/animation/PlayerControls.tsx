import type { MouseEvent } from "react";

interface Props {
  playing: boolean;
  progress: number;
  onToggle: () => void;
  onSeek: (fraction: number) => void;
}

export function PlayerControls({ playing, progress, onToggle, onSeek }: Props) {
  function seek(event: MouseEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    onSeek((event.clientX - box.left) / box.width);
  }

  return (
    <div className="controls">
      <button onClick={onToggle} aria-label={playing ? "Pause" : "Play"}>
        {playing ? "⏸" : "▶"}
      </button>
      <div className="progress" onClick={seek}>
        <div className="progress-fill" style={{ width: `${progress * 100}%` }} />
      </div>
    </div>
  );
}
