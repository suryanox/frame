import type { ReactNode } from "react";
import { cx } from "../lib/cx";

interface Props {
  open: boolean;
  className?: string;
  children: ReactNode;
}

export function SidePanel({ open, className, children }: Props) {
  return <aside className={cx("side-panel", className, open && "open")}>{children}</aside>;
}
