import { useEffect, useState } from "react";

export function useVideoUrl() {
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [url]);

  return [url, setUrl] as const;
}
