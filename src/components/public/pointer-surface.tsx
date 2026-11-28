"use client";

import type { ComponentProps, PointerEvent } from "react";

function positionSurface(event: PointerEvent<HTMLElement>) {
  if (
    event.pointerType !== "mouse" ||
    !matchMedia("(prefers-reduced-motion: no-preference)").matches
  )
    return;
  const element = event.currentTarget;
  const rect = element.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
  const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
  element.style.setProperty("--spot-x", `${100 * x}%`);
  element.style.setProperty("--spot-y", `${100 * y}%`);
}

export function Spotlight(props: ComponentProps<"article">) {
  return <article {...props} onPointerMove={positionSurface} />;
}
