"use client";

import { useEffect, useRef } from "react";

const edgePadding = 30;
const linkOpacity = [0.028, 0.055, 0.09, 0.135];

function createParticle(width: number, height: number) {
  const angle = Math.random() * Math.PI * 2;
  const depth = Math.random();
  const speed = 5 + depth * 9;
  const driftX = Math.cos(angle) * speed;
  const driftY = Math.sin(angle) * speed;
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    depth,
    driftX,
    driftY,
    vx: driftX,
    vy: driftY,
    screenX: 0,
    screenY: 0,
  };
}

type Particle = ReturnType<typeof createParticle>;

export function Plexus() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = { x: 0, y: 0, active: false };
    const particles: Particle[] = [];
    let light = document.documentElement.dataset.theme === "light";
    let context: CanvasRenderingContext2D | null = null;
    let frame = 0;
    let lastTime = 0;
    let width = 1;
    let height = 1;
    let tiltX = 0;
    let tiltY = 0;
    let frameInterval = 1000 / 30;
    let linkRange = 155;
    let needsResize = true;

    const resize = () => {
      needsResize = false;
      const nextWidth = window.innerWidth;
      const nextHeight = window.innerHeight;
      const compact = nextWidth < 680;
      const scale = Math.min(window.devicePixelRatio || 1, 1.25);
      const density = compact ? 20_000 : 22_000;
      const count = Math.min(
        compact ? 30 : 72,
        Math.max(15, Math.round((nextWidth * nextHeight) / density)),
      );

      for (const particle of particles) {
        particle.x *= nextWidth / width;
        particle.y *= nextHeight / height;
      }
      particles.length = Math.min(particles.length, count);
      while (particles.length < count) {
        particles.push(createParticle(nextWidth, nextHeight));
      }
      width = nextWidth;
      height = nextHeight;
      frameInterval = 1000 / (compact ? 24 : 30);
      linkRange = compact ? 126 : 155;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context?.setTransform(scale, 0, 0, scale, 0, 0);
    };

    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (!context || (lastTime && time - lastTime < frameInterval - 1)) return;

      if (needsResize) resize();
      const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.06) : 0;
      lastTime = time;
      const ease = 1 - Math.exp(-delta * 3);
      const cursorX = pointer.active ? (pointer.x / width - 0.5) * 2 : 0;
      const cursorY = pointer.active ? (pointer.y / height - 0.5) * 2 : 0;
      tiltX += (cursorX - tiltX) * ease;
      tiltY += (cursorY - tiltY) * ease;

      const blueNodes = new Path2D();
      const greyNodes = new Path2D();
      for (const particle of particles) {
        particle.vx += (particle.driftX - particle.vx) * ease;
        particle.vy += (particle.driftY - particle.vy) * ease;
        if (pointer.active) {
          const dx = pointer.x - particle.x;
          const dy = pointer.y - particle.y;
          const distanceSquared = dx * dx + dy * dy;
          if (distanceSquared > 1 && distanceSquared < 180 ** 2) {
            const distance = Math.sqrt(distanceSquared);
            // Draw nearby particles in gently, then push them away close to the cursor.
            const force =
              Math.min(1, (distance - 48) / 55) * (1 - distance / 180) * 105;
            particle.vx += (dx / distance) * force * delta;
            particle.vy += (dy / distance) * force * delta;
          }
        }

        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        if (particle.x < -edgePadding) particle.x = width + edgePadding;
        if (particle.x > width + edgePadding) particle.x = -edgePadding;
        if (particle.y < -edgePadding) particle.y = height + edgePadding;
        if (particle.y > height + edgePadding) particle.y = -edgePadding;

        const parallax = 4 + particle.depth * 19;
        particle.screenX = particle.x + tiltX * parallax;
        particle.screenY = particle.y + tiltY * parallax;
        const radius = 0.62 + particle.depth * 0.89;
        const nodes = particle.depth > 0.47 ? blueNodes : greyNodes;
        nodes.moveTo(particle.screenX + radius, particle.screenY);
        nodes.arc(particle.screenX, particle.screenY, radius, 0, Math.PI * 2);
      }

      // A few opacity bands keep varied connections in a handful of canvas strokes.
      const links = linkOpacity.map(() => new Path2D());
      const rangeSquared = linkRange * linkRange;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.screenX - b.screenX;
          const dy = a.screenY - b.screenY;
          const dz = (a.depth - b.depth) * 65;
          const distanceSquared = dx * dx + dy * dy + dz * dz;
          if (distanceSquared >= rangeSquared) continue;
          const proximity = 1 - Math.sqrt(distanceSquared) / linkRange;
          const band = Math.min(
            links.length - 1,
            Math.floor(proximity * links.length),
          );
          links[band].moveTo(a.screenX, a.screenY);
          links[band].lineTo(b.screenX, b.screenY);
        }
      }

      context.clearRect(0, 0, width, height);
      context.lineWidth = 0.8;
      context.strokeStyle = light ? "#536b82" : "#7d9ab7";
      for (let i = 0; i < links.length; i++) {
        context.globalAlpha = linkOpacity[i] * (light ? 0.86 : 1);
        context.stroke(links[i]);
      }
      context.globalAlpha = light ? 0.25 : 0.36;
      context.fillStyle = light ? "#4e6c87" : "#9db6cd";
      context.fill(blueNodes);
      context.globalAlpha = light ? 0.19 : 0.27;
      context.fillStyle = light ? "#67717b" : "#a9b4c0";
      context.fill(greyNodes);
    };

    const clearPointer = () => {
      pointer.active = false;
    };
    const onPointer = (event: PointerEvent) => {
      pointer.active = event.pointerType !== "touch";
      pointer.x = event.clientX;
      pointer.y = event.clientY;
    };
    const onPointerOut = (event: PointerEvent) => {
      if (!event.relatedTarget) clearPointer();
    };
    const onResize = () => {
      needsResize = true;
    };
    const syncMotion = () => {
      cancelAnimationFrame(frame);
      lastTime = 0;
      clearPointer();
      if (!document.hidden && !reducedMotion.matches) {
        context ??= canvas.getContext("2d");
        if (context) frame = requestAnimationFrame(draw);
      }
    };
    const theme = new MutationObserver(() => {
      light = document.documentElement.dataset.theme === "light";
    });

    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerout", onPointerOut, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("blur", clearPointer);
    document.addEventListener("visibilitychange", syncMotion);
    reducedMotion.addEventListener("change", syncMotion);
    syncMotion();

    return () => {
      cancelAnimationFrame(frame);
      theme.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerout", onPointerOut);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("blur", clearPointer);
      document.removeEventListener("visibilitychange", syncMotion);
      reducedMotion.removeEventListener("change", syncMotion);
    };
  }, []);

  return <canvas ref={ref} className="plexus-background" aria-hidden="true" />;
}
