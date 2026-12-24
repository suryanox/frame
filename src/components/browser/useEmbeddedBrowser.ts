import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { api, type Bounds } from "../../api";
import overlayScript from "../../pen/pageOverlay?injected";

const toAddress = (input: string) => {
  const text = input.trim();
  return /^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`;
};

const boundsOf = (element: HTMLElement): Bounds => {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { position: { x, y }, size: { width, height } };
};

const place = async (surface: HTMLElement) => {
  const bounds = boundsOf(surface);
  if (bounds.size.width > 0 && bounds.size.height > 0) await api.placeBrowser(bounds);
};

export function useEmbeddedBrowser(
  surfaceRef: RefObject<HTMLDivElement | null>,
  visible: boolean,
) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const visibleRef = useRef(visible);

  useEffect(() => {
    const surface = surfaceRef.current!;
    const observer = new ResizeObserver(() => void place(surface));
    observer.observe(surface);
    return () => observer.disconnect();
  }, [surfaceRef]);

  useEffect(() => {
    visibleRef.current = visible;
    const sync = async () => {
      if (visible) await place(surfaceRef.current!);
      await api.showBrowser(visible);
    };
    sync().catch((e) => setError(String(e)));
  }, [surfaceRef, visible]);

  const open = useCallback(
    async (input: string) => {
      const surface = surfaceRef.current;
      if (!surface || !input.trim()) return;
      setError("");
      try {
        await api.openBrowser(toAddress(input), boundsOf(surface), overlayScript);
        setLoaded(true);
        await place(surface);
        await api.showBrowser(visibleRef.current);
      } catch (e) {
        setError(String(e));
      }
    },
    [surfaceRef],
  );

  return { loaded, error, open };
}
