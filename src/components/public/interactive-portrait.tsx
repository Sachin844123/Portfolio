"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import portrait from "../../../public/images/sachin-singh-about.webp";
import type { preparePortrait } from "./portrait-renderer";

let revealedThisVisit = false;

function mountPortrait(
  root: HTMLElement,
  photo: HTMLImageElement,
  canvas: HTMLCanvasElement,
  plane: HTMLElement,
) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const hover = matchMedia(
    "(hover: hover) and (pointer: fine) and (min-width: 701px)",
  );
  let disposed = false,
    visible = false,
    near = false,
    loading = false;
  let complete = revealedThisVisit,
    elapsed = 0,
    previous = 0,
    frame = 0;
  let renderer: typeof import("./portrait-renderer") | undefined;
  let scene: ReturnType<typeof preparePortrait> | undefined;
  let fade: Animation | undefined;
  let targetX = 0.5,
    targetY = 0.5,
    x = 0.5,
    y = 0.5,
    strength = 0,
    pointing = false;

  function cancelFrame() {
    cancelAnimationFrame(frame);
    frame = previous = 0;
  }
  function rest() {
    cancelFrame();
    pointing = false;
    x = y = targetX = targetY = 0.5;
    strength = 0;
    plane.style.removeProperty("transform");
    photo.style.removeProperty("mask-image");
    canvas.hidden = true;
  }
  function showPhoto() {
    complete = revealedThisVisit = true;
    photo.style.removeProperty("opacity");
    if (root.dataset.portraitStage !== "photo")
      root.dataset.portraitStage = "photo";
    rest();
  }
  function schedule() {
    if (
      !disposed &&
      visible &&
      !document.hidden &&
      renderer &&
      !motion.matches &&
      !frame
    )
      frame = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    frame = 0;
    const dt = previous ? Math.min(64, now - previous) : 16;
    previous = now;
    try {
      if (complete && !pointing && strength === 0) {
        showPhoto();
        return;
      }
      if (!scene) {
        const compact = innerWidth < 1024 || navigator.hardwareConcurrency <= 4;
        scene = renderer!.preparePortrait(canvas, photo, compact);
        if (complete) scene.releaseEntrance();
      }
      canvas.hidden = false;
      if (!complete) {
        elapsed += dt;
        if (elapsed >= renderer!.entranceDuration) {
          scene.releaseEntrance();
          showPhoto();
          return;
        }
        scene.entrance(elapsed);
        photo.style.opacity = "0";
        const stage =
          elapsed < 300
            ? "scatter"
            : elapsed < 1500
              ? "assemble"
              : elapsed < 2500
                ? "ascii"
                : "reveal";
        if (root.dataset.portraitStage !== stage)
          root.dataset.portraitStage = stage;
        schedule();
        return;
      }
      const damp = 1 - Math.exp(-dt / 85);
      const nextStrength = pointing ? 1 : 0;
      x += (targetX - x) * damp;
      y += (targetY - y) * damp;
      strength += (nextStrength - strength) * damp;
      if (!pointing && strength < 0.002) {
        rest();
        return;
      }
      // A gently damped plane, with the lens moving in the same coordinates.
      const dx = (x - 0.5) * 2 * strength,
        dy = (y - 0.5) * 2 * strength;
      plane.style.transform = `translate3d(${dx * 2}px,${dy * 2}px,0) rotateX(${-dy * 4.5}deg) rotateY(${dx * 4.5}deg)`;
      scene.lens(x, y, strength);
      if (
        Math.abs(targetX - x) +
          Math.abs(targetY - y) +
          Math.abs(nextStrength - strength) >
        0.001
      )
        schedule();
      else previous = 0;
    } catch {
      scene = undefined;
      showPhoto();
    }
  }
  async function load() {
    if (disposed || loading || !near || motion.matches) return;
    if (renderer) {
      schedule();
      return;
    }
    loading = true;
    try {
      const [module] = await Promise.all([
        import("./portrait-renderer"),
        photo.decode(),
      ]);
      if (disposed) return;
      renderer = module;
      if (!complete && !visible && !motion.matches) photo.style.opacity = "0";
      schedule();
    } catch {
      if (!disposed) showPhoto();
    } finally {
      loading = false;
    }
  }
  function visibility() {
    if (!visible || document.hidden) {
      if (complete) rest();
      else cancelFrame();
      return;
    }
    if (motion.matches) {
      if (!complete) {
        showPhoto();
        fade = photo.animate([{ opacity: 0.65 }, { opacity: 1 }], {
          duration: 200,
        });
      }
      scene = undefined;
      rest();
      return;
    }
    void load();
  }
  const warm = new IntersectionObserver(
    ([entry]) => {
      near = entry.isIntersecting;
      if (near) void load();
    },
    { rootMargin: "300px 0px" },
  );
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio > 0;
    if (visible) near = true;
    visibility();
  });
  function invalidate() {
    scene = undefined;
    schedule();
  }
  const resize = new ResizeObserver(invalidate);
  const theme = new MutationObserver(invalidate);
  function move(event: PointerEvent) {
    if (
      !complete ||
      !hover.matches ||
      motion.matches ||
      event.pointerType === "touch"
    )
      return;
    const rect = root.getBoundingClientRect();
    targetX = Math.max(
      0,
      Math.min(1, (event.clientX - rect.left) / rect.width),
    );
    targetY = Math.max(
      0,
      Math.min(1, (event.clientY - rect.top) / rect.height),
    );
    pointing = true;
    schedule();
  }
  function leave() {
    pointing = false;
    schedule();
  }
  if (complete) showPhoto();
  warm.observe(root);
  observer.observe(root);
  resize.observe(root);
  theme.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  motion.addEventListener("change", visibility);
  hover.addEventListener("change", leave);
  document.addEventListener("visibilitychange", visibility);
  root.addEventListener("pointermove", move);
  root.addEventListener("pointerleave", leave);
  root.addEventListener("pointercancel", leave);
  return () => {
    disposed = true;
    rest();
    fade?.cancel();
    photo.style.removeProperty("opacity");
    warm.disconnect();
    observer.disconnect();
    resize.disconnect();
    theme.disconnect();
    motion.removeEventListener("change", visibility);
    hover.removeEventListener("change", leave);
    document.removeEventListener("visibilitychange", visibility);
    root.removeEventListener("pointermove", move);
    root.removeEventListener("pointerleave", leave);
    root.removeEventListener("pointercancel", leave);
  };
}

export function InteractivePortrait() {
  const rootRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current,
      photo = photoRef.current,
      canvas = canvasRef.current;
    const plane = canvas?.parentElement;
    if (
      !root ||
      !photo ||
      !canvas ||
      !plane ||
      !window.IntersectionObserver ||
      !window.ResizeObserver
    )
      return;
    return mountPortrait(root, photo, canvas, plane);
  }, []);

  return (
    <div
      className="about-portrait"
      ref={rootRef}
      data-swarm-id="about-portrait"
      data-swarm-section="about"
      data-swarm-type="media"
      data-swarm-dependency="about"
    >
      <div className="portrait-plane">
        <Image
          ref={photoRef}
          src={portrait}
          alt="Sachin Singh"
          sizes="(max-width: 620px) min(70vw, 260px), (max-width: 980px) 31vw, 330px"
        />
        <canvas ref={canvasRef} aria-hidden="true" hidden />
      </div>
    </div>
  );
}
