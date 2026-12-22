import { useEffect, useState } from "react";
import { cx } from "../../lib/cx";
import { isTyping } from "../../lib/typing";
import { PenCanvas } from "./PenCanvas";
import { PlayerControls } from "./PlayerControls";
import { usePlayback } from "./usePlayback";

interface Props {
  url: string;
  onClose: () => void;
}

export function AnimationStage({ url, onClose }: Props) {
  const [pen, setPen] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [plays, setPlays] = useState(0);

  const { playing, progress, toggle, seek, videoProps } = usePlayback({
    onPlay: () => {
      setPen(false);
      setPlays((count) => count + 1);
    },
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event) || event.metaKey || event.ctrlKey) return;

      if (event.code === "Space") {
        event.preventDefault();
        toggle();
      } else if (event.code === "KeyP" && !playing) {
        event.preventDefault();
        setPen((on) => !on);
      } else if (event.code === "Escape") {
        setPen(false);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, toggle]);

  return (
    <div className={cx("stage", url && "open", (pen || drawing) && "drawing")}>
      <video src={url} autoPlay disablePictureInPicture onClick={toggle} {...videoProps} />
      <PenCanvas active={pen} resetKey={plays} onDrawing={setDrawing} />
      <PlayerControls playing={playing} progress={progress} onToggle={toggle} onSeek={seek} />
      <button className="stage-close" aria-label="Back to code" onClick={onClose}>
        ×
      </button>
    </div>
  );
}
