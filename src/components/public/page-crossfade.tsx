"use client";

import { useEffect, useRef, ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

export function PageCrossfade({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const previous = useRef(path);
  useEffect(() => {
    if (previous.current === path) return;
    previous.current = path;
    if (
      typeof document.startViewTransition === "function" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const animation = ref.current?.animate(
      [{ opacity: 0.55 }, { opacity: 1 }],
      {
        duration: 260,
        easing: "ease-out",
      },
    );
    return () => animation?.cancel();
  }, [path]);
  return (
    <ViewTransition
      name="portfolio-page"
      default="none"
      update="portfolio-crossfade"
    >
      <div ref={ref}>{children}</div>
    </ViewTransition>
  );
}
