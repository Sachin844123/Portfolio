"use client";
import { useEffect, useRef, useState } from "react";
import {
  Copy,
  Crosshair,
  FastForward,
  PenTool,
  TextCursor,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { sendMetric } from "@/components/public/metric";
import {
  duration,
  ready,
  roles,
  types,
  type Kind,
  type Task,
} from "./registry";
import { measureText, textPoint } from "./text-geometry";

let played = false;
const swarmPlaybackRate = 0.85;
const scrollIdleMs = 275;
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const rolePreference: Kind[] = [
  "structure",
  "text",
  "text",
  "interface",
  "media",
  "line",
  "structure",
  "container",
  "graphics",
  "duplicate",
];
const toolFor: Record<Kind, string> = {
  structure: "pen",
  container: "crosshair",
  text: "text",
  interface: "crosshair",
  line: "pen",
  media: "crosshair",
  graphics: "crosshair",
  duplicate: "copy",
};

function smooth(progress: number) {
  return progress * progress * (3 - 2 * progress);
}

function targetPoint(rect: DOMRect, height: number, top: number) {
  return { x: rect.left, y: clamp(rect.top, top, height) };
}

export function Swarm({ analytics }: { analytics?: boolean }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const stopRef = useRef<((skip: boolean) => void) | null>(null);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const layer = layerRef.current;
    const decoration = layer?.querySelector<HTMLElement>(".swarm-decoration");
    if (!layer || !decoration) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    if (played || media.matches || !("ResizeObserver" in window)) {
      layer.hidden = true;
      return;
    }
    const started = performance.now();
    const scrollInitial = window.scrollY;
    let frame = 0;
    let previous = started;
    let scrollY = scrollInitial;
    let speed = 0;
    let dirty = true;
    let textLayoutChanged = false;
    let lastScrollAt = -Infinity;
    let scrollDriven = scrollInitial >= 140;
    let finishingFooter = false;
    let exitAnimation: Animation | undefined;
    let stopped = false;
    let initialized = false;
    const tasks = new Map<string, Task>();
    const header = document.querySelector<HTMLElement>(".site-header");
    const boxes = layer.querySelectorAll<HTMLElement>(".swarm-box");
    const agents = [...layer.querySelectorAll<HTMLElement>(".swarm-cursor")]
      .slice(0, matchMedia("(max-width: 700px)").matches ? 4 : 10)
      .map((element, index) => ({
        element,
        index,
        x: 0,
        y: 0,
        fromX: 0,
        fromY: 0,
        elapsed: 0,
        travel: 0,
        atEnd: false,
        text: [] as ReturnType<typeof measureText>,
        task: undefined as Task | undefined,
        box: boxes[index],
      }));
    const mark = document
      .querySelector<HTMLElement>(".wordmark")
      ?.getBoundingClientRect();
    const origin = { x: (mark?.left ?? 50) + 15, y: (mark?.top ?? 36) + 21 };

    const clearMask = (task: Task) => {
      delete task.element.dataset.swarmBuild;
      task.element.style.removeProperty("--build");
      task.element.style.removeProperty("--swarm-text-mask");
    };
    const reveal = (task: Task) => {
      clearMask(task);
      task.state = "done";
      if (task.agent !== undefined) {
        const agent = agents[task.agent];
        agent.task = undefined;
        agent.element.hidden = true;
        agent.box.hidden = true;
        delete agent.element.dataset.target;
        delete task.agent;
      }
    };
    const pause = () => {
      decoration.hidden = true;
      // Release visible copy for reading. Only unfinished decorative strokes resume.
      for (const task of tasks.values()) {
        const rect = task.geometry;
        if (
          rect &&
          rect.top < window.innerHeight &&
          rect.bottom > 0 &&
          task.element.hasAttribute("data-swarm-build")
        )
          reveal(task);
      }
    };

    const resize = new ResizeObserver(() => {
      dirty = true;
      textLayoutChanged = true;
      wake();
    });

    const register = () => {
      const seen = new Set<string>();
      for (const element of document.querySelectorAll<HTMLElement>(
        "[data-swarm-id]",
      )) {
        const id = element.dataset.swarmId;
        if (!id || seen.has(id)) continue;
        seen.add(id);
        if (tasks.get(id)?.element === element) continue;
        const old = tasks.get(id);
        if (old) {
          reveal(old);
          resize.unobserve(old.element);
        }
        const raw = element.dataset.swarmType;
        const kind = types.includes(raw as Kind) ? (raw as Kind) : "container";
        const section = element.dataset.swarmSection ?? id;
        const task: Task = {
          id,
          section,
          kind,
          element,
          priority: Number(element.dataset.swarmPriority ?? 0),
          dependencies: (element.dataset.swarmDependency ?? "")
            .split(",")
            .map((dep) => dep.trim())
            .filter(Boolean),
          duration:
            kind === "structure" && section !== "intro" ? 390 : duration[kind],
          state: "queued",
        };
        if (old?.state === "done" || (section === "intro" && scrollDriven))
          task.state = "done";
        tasks.set(id, task);
        resize.observe(element);
        if (task.state !== "done" && kind !== "structure" && kind !== "line") {
          const rect = element.getBoundingClientRect();
          // Prepare upcoming content before a scroll can paint it, including anchor jumps.
          if (
            (!initialized && section === "intro" && scrollInitial < 140) ||
            rect.top >= window.innerHeight
          ) {
            element.dataset.swarmBuild = "waiting";
            element.style.setProperty("--build", "0%");
          } else {
            // Already readable on a restored page or after a content update.
            task.state = "done";
          }
        }
      }
      for (const [id, task] of tasks)
        if (!seen.has(id)) {
          reveal(task);
          resize.unobserve(task.element);
          tasks.delete(id);
        }
      dirty = true;
    };
    const mutation = new MutationObserver((changes) => {
      if (
        changes.some((change) =>
          [...change.addedNodes, ...change.removedNodes].some(
            (node) =>
              node instanceof HTMLElement &&
              (node.matches("[data-swarm-id]") ||
                node.querySelector("[data-swarm-id]")),
          ),
        )
      ) {
        register();
        wake();
      }
    });

    const onPreference = () => {
      if (media.matches) stop(false, true);
    };
    const keyboardFocus = (event: FocusEvent) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("[data-swarm-build]")
      )
        stop(true);
    };
    function wake() {
      if (frame || stopped || exitAnimation) return;
      previous = performance.now();
      speed = 0;
      frame = requestAnimationFrame(tick);
    }
    const onScroll = () => {
      if (window.scrollY !== scrollY) wake();
    };
    function stop(skip: boolean, silent = false) {
      if (stopped) return;
      stopped = true;
      if (initialized && (!silent || performance.now() - started > 90))
        played = true;
      tasks.forEach(reveal);
      resize.disconnect();
      mutation.disconnect();
      media.removeEventListener("change", onPreference);
      document.removeEventListener("focusin", keyboardFocus);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      exitAnimation?.cancel();
      stopRef.current = null;
      if (!silent) {
        setFinished(true);
        if (analytics) sendMetric(skip ? "swarm-skip" : "swarm-complete");
      } else if (layer) layer.hidden = true;
    }

    function complete() {
      if (progressRef.current) progressRef.current.textContent = "100%";
      if (!layer?.animate) return stop(false);
      exitAnimation = layer.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 180,
        easing: "ease-in",
        fill: "forwards",
      });
      exitAnimation.onfinish = () => stop(false);
    }

    const tick = (now: number) => {
      frame = 0;
      try {
        const dt = clamp(now - previous, 0, 40);
        previous = now;
        const currentY = window.scrollY;
        if (currentY !== scrollY) lastScrollAt = now;
        const scrolling = now - lastScrollAt <= scrollIdleMs;
        const height = window.innerHeight,
          width = window.innerWidth;
        const scrollEnd = document.documentElement.scrollHeight - height;
        scrollDriven ||= currentY >= 140;
        const delta = currentY - scrollY;
        const velocity = Math.abs(delta) / Math.max(dt, 1);
        speed += (velocity - speed) * 0.16;
        dirty ||= currentY !== scrollY;
        scrollY = currentY;
        const viewportTop = scrollDriven
          ? (header?.getBoundingClientRect().bottom ?? 0)
          : 0;
        if (dirty) {
          for (const task of tasks.values())
            if (task.state !== "done")
              task.geometry = task.element.getBoundingClientRect();
          dirty = false;
        }
        const footer = tasks.get("footer")?.geometry;
        const footerVisible =
          footer &&
          footer.height > 0 &&
          footer.top >= viewportTop &&
          footer.top < height;
        if (
          !finishingFooter &&
          currentY > 0 &&
          (currentY >= scrollEnd - 2 ||
            (footerVisible &&
              footer.top <= height - Math.min(24, footer.height)))
        ) {
          finishingFooter = true;
          for (const task of tasks.values())
            if (task.id !== "footer" && task.state !== "done") reveal(task);
        }
        if (finishingFooter && !footerVisible) {
          complete();
          return;
        }
        if (scrollDriven && !scrolling && !finishingFooter) {
          pause();
          return;
        }
        decoration.hidden = false;
        decoration.style.clipPath = `inset(${viewportTop}px 0 0)`;
        const available: Task[] = [];
        for (const task of tasks.values()) {
          if (task.state === "done") continue;
          if (task.id === "footer" && !finishingFooter) continue;
          if (!scrollDriven && task.section !== "intro") continue;
          const rect = task.geometry;
          if (!rect) continue;
          if (
            !rect.width ||
            !rect.height ||
            rect.bottom <= viewportTop ||
            (scrollDriven &&
              task.kind === "structure" &&
              rect.top < viewportTop)
          ) {
            reveal(task);
            continue;
          }
          if (rect.top >= height) {
            if (task.state === "running" || task.section === "intro")
              reveal(task);
            continue;
          }
          // Wait for a line of text to enter the reading area before dispatching a typist.
          if (
            scrollDriven &&
            task.kind === "text" &&
            task.state === "queued" &&
            height - rect.top < Math.min(32, rect.height, height - viewportTop)
          )
            continue;
          if (task.state !== "queued" || !ready(task, tasks)) continue;
          available.push(task);
        }
        available.sort((a, b) => {
          const score = (t: Task) =>
            Math.max(0, t.geometry!.top) - t.priority * 70;
          return score(a) - score(b);
        });
        const introElapsed = (now - started) * swarmPlaybackRate;
        const introPhase = clamp(introElapsed / 420, 0, 1);
        const gathering = !scrollDriven && introPhase < 1;
        if (!gathering) {
          const idle = agents.filter((agent) => !agent.task);
          for (const task of available) {
            if (!idle.length) break;
            const preferred = idle.findIndex(
              (agent) => rolePreference[agent.index] === task.kind,
            );
            const [agent] = idle.splice(Math.max(0, preferred), 1);
            agent.task = task;
            task.agent = agent.index;
            task.state = "running";
            agent.element.dataset.target = task.id;
            const rect = task.geometry!;
            const anchor = targetPoint(rect, height, viewportTop);
            // Start nearby on scroll so a cursor enters with the element it is building.
            agent.fromX = scrollDriven
              ? Math.min(rect.width * 0.13, 48)
              : agent.x - anchor.x;
            agent.fromY = scrollDriven
              ? Math.min(Math.max(0, rect.bottom - anchor.y) * 0.15, 28)
              : agent.y - anchor.y;
            agent.elapsed = 0;
            agent.atEnd = false;
            // A wheel step may only get a few paints on a busy device.
            agent.travel = scrollDriven
              ? 40
              : clamp(Math.hypot(agent.fromX, agent.fromY) * 0.47, 78, 340);
            agent.text =
              task.kind === "text" ? measureText(task.element, rect) : [];
          }
        }
        for (const agent of agents) {
          const { element, box, index, task } = agent;
          if (!task?.geometry) {
            box.hidden = true;
            element.hidden = !gathering;
            if (!gathering) continue;

            const angle =
              (index * Math.PI * 2) / agents.length + introPhase * 2.1;
            const spread = 9 + 37 * smooth(introPhase);
            agent.x = Math.max(2, origin.x + Math.cos(angle) * spread);
            agent.y = Math.max(2, origin.y + Math.sin(angle) * spread * 0.65);
            element.dataset.tool = "pointer";
            element.dataset.phase = "gather";
            element.style.transform = `translate3d(${agent.x}px,${agent.y}px,0)`;
            element.style.opacity = String(clamp(introElapsed / 140, 0, 1));
            continue;
          }

          const rect = task.geometry;
          // Keep the last endpoint on screen for a paint before retiring its cursor.
          if (agent.atEnd) {
            if (finishingFooter && task.id === "footer") {
              complete();
              return;
            }
            reveal(task);
            continue;
          }
          const anchor = targetPoint(rect, height, viewportTop);
          const visibleHeight = Math.max(
            0,
            Math.min(height, rect.bottom) - anchor.y,
          );
          const visibleWidth = Math.max(
            0,
            Math.min(width - rect.left, rect.width),
          );
          const isLine = task.kind === "line" || task.kind === "structure";
          const isText = task.kind === "text";
          const isMedia = task.kind === "media" || task.kind === "graphics";
          const cursorTime =
            dt * swarmPlaybackRate * (1 + Math.min(speed, 2.5) * 0.08);
          const nextElapsed = agent.elapsed + cursorTime;
          const travel = clamp(nextElapsed / agent.travel, 0, 1);
          const work = Math.max(0, nextElapsed - agent.travel);
          if (isText && textLayoutChanged)
            agent.text = measureText(task.element, rect);
          const workDuration = isText
            ? clamp(220 + agent.text.length * 6, 460, task.duration)
            : task.duration;
          const progress = clamp(work / workDuration, 0, 1);
          const sizing = isText || isMedia;
          const dragging = smooth(
            sizing ? Math.min(1, progress / 0.25) : progress,
          );
          // Below the hero, go straight from travel to the first glyph.
          const typeStart = task.section === "intro" ? 0.37 : 0;
          const typing = isText && travel >= 1 && progress >= typeStart;
          const revealProgress = isText
            ? clamp((progress - typeStart) / (1 - typeStart), 0, 1)
            : isMedia
              ? smooth(clamp((progress - 0.25) / 0.75, 0, 1))
              : dragging;
          let x = anchor.x;
          let y = anchor.y;
          const drawWidth = visibleWidth * dragging;
          const drawHeight = isLine
            ? 1
            : visibleHeight * (isMedia ? revealProgress : dragging);
          if (travel < 1) {
            const remainingTravel = 1 - smooth(travel);
            x += agent.fromX * remainingTravel;
            y += agent.fromY * remainingTravel;
          } else {
            x += drawWidth;
            y += isLine ? 0 : drawHeight;
            const caret =
              isText && (typing || progress >= 0.25)
                ? textPoint(agent.text, revealProgress, rect)
                : undefined;
            // Do not print lines below the fold while the cursor is pinned to its edge.
            if (scrollDriven && typing && caret && caret.y > height) {
              element.hidden = true;
              box.hidden = true;
              continue;
            }
            if (caret) {
              const placeCaret = typing
                ? 1
                : smooth(clamp((progress - 0.25) / 0.12, 0, 1));
              x += (caret.x - x) * placeCaret;
              y += (caret.y - y) * placeCaret;
            }
            if (task.element.hasAttribute("data-swarm-build")) {
              task.element.dataset.swarmBuild = task.kind;
              task.element.style.setProperty(
                "--build",
                `${100 * revealProgress}%`,
              );
              if (typing && caret)
                task.element.style.setProperty("--swarm-text-mask", caret.mask);
            }
          }

          agent.elapsed = nextElapsed;
          agent.atEnd = progress >= 1;

          if (scrollDriven) {
            x = clamp(x, rect.left, rect.right);
            y = clamp(y, anchor.y, Math.min(height, rect.bottom));
          }
          agent.x = x;
          agent.y = y;
          element.hidden = false;
          element.dataset.phase =
            travel < 1 ? "travel" : typing ? "type" : "draw";
          element.dataset.tool =
            travel < 1
              ? "pointer"
              : isText && !typing
                ? "crosshair"
                : toolFor[task.kind];
          element.style.transform = `translate3d(${x}px,${y}px,0) scale(${x > width - 34 ? -1 : 1},${y > height - 34 ? -1 : 1})`;
          element.style.opacity = String(clamp(agent.elapsed / 60, 0, 1));
          box.hidden = travel < 1 || typing || drawWidth < 1;
          if (!box.hidden) {
            box.dataset.kind = task.kind;
            box.style.transform = `translate3d(${anchor.x}px,${anchor.y}px,0)`;
            box.style.width = `${drawWidth}px`;
            box.style.height = `${Math.max(1, drawHeight)}px`;
            box.dataset.measure = isLine
              ? `${Math.round(drawWidth)} px`
              : `${Math.round(drawWidth)} × ${Math.round(drawHeight)}`;
          }
        }
        textLayoutChanged = false;
        let remaining = 0;
        let introPending = false;
        for (const task of tasks.values()) {
          if (task.state === "done") continue;
          remaining++;
          introPending ||= task.section === "intro";
        }
        scrollDriven ||= !introPending;
        if (progressRef.current)
          progressRef.current.textContent = `${Math.round(100 * (1 - remaining / Math.max(1, tasks.size)))}%`;
        if (!remaining || (scrollDriven && scrollEnd <= 2)) complete();
        else if (scrollDriven && !scrolling && !finishingFooter) pause();
        else frame = requestAnimationFrame(tick);
      } catch {
        stop(false, true);
      }
    };

    try {
      layer.hidden = false;
      agents.forEach((agent) => {
        agent.x = origin.x;
        agent.y = origin.y;
        agent.element.hidden = false;
      });
      register();
      initialized = true;
      mutation.observe(document.body, { subtree: true, childList: true });
      media.addEventListener("change", onPreference);
      document.addEventListener("focusin", keyboardFocus);
      window.addEventListener("scroll", onScroll, { passive: true });
      stopRef.current = stop;
      frame = requestAnimationFrame(tick);
    } catch {
      stop(false, true);
    }
    return () => stop(false, true);
  }, [analytics]);

  if (finished) return null;
  return (
    <div ref={layerRef} className="swarm-layer" data-testid="swarm" hidden>
      <div className="swarm-decoration" aria-hidden="true">
        {roles.map((role) => (
          <div className="swarm-box" key={role} hidden />
        ))}
        {roles.map((role) => (
          <div className="swarm-cursor" key={role} hidden>
            <svg
              className="swarm-icon-pointer"
              viewBox="0 0 26 26"
              aria-hidden="true"
            >
              <path d="M2 2 22 11 14 13 11 22Z" strokeLinejoin="round" />
            </svg>
            <Crosshair className="swarm-icon swarm-icon-crosshair" size={15} />
            <TextCursor className="swarm-icon swarm-icon-text" size={15} />
            <PenTool className="swarm-icon swarm-icon-pen" size={15} />
            <Copy className="swarm-icon swarm-icon-copy" size={15} />
          </div>
        ))}
      </div>
      <div className="swarm-control">
        <span aria-hidden="true" ref={progressRef}>
          0%
        </span>
        <Button
          variant="ghost"
          type="button"
          onClick={() => stopRef.current?.(true)}
        >
          <FastForward size={13} /> Skip animation
        </Button>
      </div>
    </div>
  );
}
