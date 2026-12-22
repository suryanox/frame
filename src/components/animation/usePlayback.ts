import { useCallback, useRef, useState, type SyntheticEvent } from "react";

interface Options {
  onPlay: () => void;
}

export function usePlayback({ onPlay }: Options) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  const toggle = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  }, []);

  const seek = useCallback((fraction: number) => {
    const video = videoRef.current;
    if (video) video.currentTime = fraction * video.duration;
  }, []);

  const videoProps = {
    ref: videoRef,
    onPlay: () => {
      setPlaying(true);
      onPlay();
    },
    onPause: () => setPlaying(false),
    onTimeUpdate: ({ currentTarget }: SyntheticEvent<HTMLVideoElement>) =>
      setProgress(currentTarget.currentTime / (currentTarget.duration || 1)),
  };

  return { playing, progress, toggle, seek, videoProps };
}
