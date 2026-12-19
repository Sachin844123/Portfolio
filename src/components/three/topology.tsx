"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import type { Controls } from "./companion-motion";
import { useEveVoice } from "../public/eve-voice";
const Model = dynamic(() => import("./topology-model"), { ssr: false });

// Avoid downloading the renderer and throwing a context creation error on
// browsers where WebGL is disabled. Only probe on the first visible frame.
function supportsWebGL() {
  try {
    const probe = document.createElement("canvas").getContext("webgl2");
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(probe);
  } catch {
    return false;
  }
}

class Boundary extends Component<{ children: ReactNode; onLoss: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onLoss();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export function Topology() {
  const { caption, greet } = useEveVoice();
  const ref = useRef<HTMLDivElement>(null);
  const controls = useRef<Controls>({
    x: 0,
    y: 0,
    scroll: 0,
    chat: "idle",
    clicks: 0,
  });
  const [mounted, mount] = useState(false);
  const [active, setActive] = useState(false);
  const [light, setLight] = useState(false);
  const [lost, setLost] = useState(false);
  useEffect(() => {
    controls.current.speaking = Boolean(caption);
  }, [caption]);
  useEffect(() => {
    const node = ref.current!;
    const c = controls.current;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let supported: boolean | undefined;
    function update() {
      const enabled = visible && !document.hidden && !media.matches;
      if (enabled) supported ??= supportsWebGL();
      mount(!media.matches && supported === true);
      setActive(enabled && supported === true);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(node);
    const chat = document.querySelector<HTMLDialogElement>(".portfolio-chat");
    function sync() {
      setLight(document.documentElement.dataset.theme === "light");
      c.chat = !chat?.open
        ? "idle"
        : chat.dataset.state === "pending"
          ? "thinking"
          : chat.dataset.state === "error"
            ? "error"
            : chat.dataset.state === "answered"
              ? "reply"
              : "open";
    }
    const attributes = new MutationObserver(sync);
    attributes.observe(document.documentElement, {
      attributeFilter: ["data-theme"],
    });
    if (chat)
      attributes.observe(chat, { attributeFilter: ["open", "data-state"] });
    sync();
    document.addEventListener("visibilitychange", update);
    media.addEventListener("change", update);
    return () => {
      observer.disconnect();
      attributes.disconnect();
      document.removeEventListener("visibilitychange", update);
      media.removeEventListener("change", update);
    };
  }, []);
  useEffect(() => {
    if (!active || lost) return;
    const node = ref.current!,
      c = controls.current;
    const clamp = (x: number) => Math.max(-1, Math.min(x, 1));
    let rect = node.getBoundingClientRect();
    const measure = () => {
      rect = node.getBoundingClientRect();
      c.scroll = Math.max(0, clamp(-rect.top / rect.height));
      node.style.opacity = String(1 - Math.max(0, (c.scroll - 0.36) / 0.64));
    };
    let resting: number | undefined;
    const reset = () => {
      window.clearTimeout(resting);
      c.x = c.y = 0;
    };
    const move = (e: PointerEvent) => {
      window.clearTimeout(resting);
      resting = window.setTimeout(reset, 3800);
      c.x = clamp(
        (e.clientX - rect.left - rect.width * 0.57) / (rect.width * 0.67),
      );
      c.y = clamp(
        (rect.top + rect.height * 0.25 - e.clientY) / (rect.height * 0.72),
      );
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", move);
      document.documentElement.removeEventListener("pointerleave", reset);
      reset();
      node.style.removeProperty("opacity");
    };
  }, [active, lost]);
  const fail = () => setLost(true);
  return (
    <div className="topology" ref={ref}>
      <picture className="sculpture-still">
        <Image
          src="/images/companion.webp"
          alt=""
          fill
          unoptimized
          loading="eager"
        />
      </picture>
      {mounted && !lost && (
        <Boundary onLoss={fail}>
          <Model
            active={active}
            light={light}
            controls={controls}
            onLoss={fail}
          />
          <button
            type="button"
            className="companion-action"
            aria-label="Play a companion animation"
            title="Say hi to Eve"
            onClick={() => {
              controls.current.clicks++;
              greet();
            }}
          />
        </Boundary>
      )}
    </div>
  );
}
