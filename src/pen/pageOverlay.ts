import { isTyping } from "../lib/typing";
import { bindPen } from "./bindPen";
import { LaserPen } from "./LaserPen";

declare global {
  interface Window {
    __framePen?: () => void;
  }
}

const CURSOR = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24'><circle cx='12' cy='12' r='5' fill='%23ff6b6b' stroke='white' stroke-width='1.5'/></svg>") 12 12, crosshair`;

function install() {
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    margin: "0",
    padding: "0",
    border: "0",
    background: "transparent",
    zIndex: "2147483647",
    pointerEvents: "none",
    touchAction: "none",
    cursor: CURSOR,
  });

  const pen = new LaserPen();
  pen.attach(canvas);
  bindPen(canvas, pen);

  let active = false;
  const setActive = (next: boolean) => {
    active = next;
    canvas.style.pointerEvents = active ? "auto" : "none";
    if (active && !canvas.isConnected) document.documentElement.append(canvas);
  };

  window.__framePen = () => setActive(!active);

  window.addEventListener(
    "keydown",
    (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === "Escape") {
        setActive(false);
      } else if (event.code === "KeyP" && !isTyping(event)) {
        event.preventDefault();
        event.stopPropagation();
        setActive(!active);
      }
    },
    true,
  );

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>("a[target=_blank]");
    if (!link) return;
    event.preventDefault();
    location.assign(link.href);
  });
}

if (!window.__framePen) install();
