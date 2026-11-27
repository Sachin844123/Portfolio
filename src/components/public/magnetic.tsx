"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import type { ReactNode } from "react";

// Pointer interaction inspired by React Bits Magnet. The hit area stays fixed.
export function Magnetic({ children }: { children: ReactNode }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 310, damping: 21 });
  const springY = useSpring(y, { stiffness: 310, damping: 21 });
  return (
    <span
      className="magnetic-target"
      onPointerMove={(event) => {
        if (
          event.pointerType !== "mouse" ||
          !matchMedia(
            "(hover: hover) and (prefers-reduced-motion: no-preference)",
          ).matches
        )
          return;
        const rect = event.currentTarget.getBoundingClientRect();
        x.set((event.clientX - rect.left - rect.width / 2) * 0.085);
        y.set((event.clientY - rect.top - rect.height / 2) * 0.12);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      <motion.span style={{ x: springX, y: springY }}>{children}</motion.span>
    </span>
  );
}
