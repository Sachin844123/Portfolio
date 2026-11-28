"use client";
import { useEffect, useRef, useState } from "react";
import { FastForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sendMetric } from "@/components/public/metric";
import {
  duration,
  pointerPoint,
  ready,
  roles,
  types,
  type Kind,
  type Task,
} from "./registry";

let played = false;
const cursorPlaybackRate = 0.88;
const scrollIdleMs = 120;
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
const toolGlyph: Record<Kind, string> = {
  structure: "⊞",
  container: "+",
  text: "Ⅰ",
  interface: "↖",
  line: "◇",
  media: "⌗",
  graphics: "⊹",
  duplicate: "⧉",
};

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
    let lastScrollAt = -Infinity;
    let introComplete = scrollInitial >= 140;
    let stopped = false;
    let initialized = false;
    const tasks = new Map<string, Task>();
    const header = document.querySelector<HTMLElement>(".site-header");
    const agents = [...layer.querySelectorAll<HTMLElement>(".swarm-cursor")]
      .slice(0, matchMedia("(max-width: 700px)").matches ? 4 : 10)
      .map((element, index) => ({
        element,
        index,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        task: undefined as Task | undefined,
        box: layer.querySelectorAll<HTMLElement>(".swarm-box")[index],
      }));
    const mark = document
      .querySelector<HTMLElement>(".wordmark")
      ?.getBoundingClientRect();
    const origin = { x: (mark?.left ?? 50) + 15, y: (mark?.top ?? 36) + 21 };

    const clearMask = (task: Task) => {
      delete task.element.dataset.swarmBuild;
      task.element.style.removeProperty("--build");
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
      // Once shown for reading, a target must never be clipped again on resume.
      for (const task of tasks.values()) {
        if (
          task.state === "running" ||
          task.element.hasAttribute("data-swarm-build")
        )
          reveal(task);
      }
    };

    const resize = new ResizeObserver(() => {
      dirty = true;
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
          duration: duration[kind],
          progress: 0,
          state: "queued",
        };
        if (old?.state === "done" || (section === "intro" && introComplete))
          task.state = "done";
        tasks.set(id, task);
        resize.observe(element);
        if (
          !initialized &&
          section === "intro" &&
          scrollInitial < 140 &&
          kind !== "structure" &&
          kind !== "line"
        ) {
          element.dataset.swarmBuild = "waiting";
          element.style.setProperty("--build", "0%");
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
      )
        register();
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
    const onScroll = () => {
      if (frame || stopped || window.scrollY === scrollY) return;
      previous = performance.now();
      speed = 0;
      frame = requestAnimationFrame(tick);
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
      stopRef.current = null;
      if (!silent) {
        setFinished(true);
        if (analytics) sendMetric(skip ? "swarm-skip" : "swarm-complete");
      } else if (layer) layer.hidden = true;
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
        if (currentY > 0 && currentY >= scrollEnd - 2) {
          stop(false);
          return;
        }
        if (!introComplete && currentY >= 140) {
          for (const task of tasks.values())
            if (task.section === "intro") reveal(task);
          introComplete = true;
        }
        const delta = currentY - scrollY;
        const velocity = Math.abs(delta) / Math.max(dt, 1);
        speed += (velocity - speed) * 0.16;
        dirty ||= currentY !== scrollY;
        scrollY = currentY;
        if (introComplete && !scrolling) {
          pause();
          return;
        }
        decoration.hidden = false;
        const viewportTop = introComplete
          ? (header?.getBoundingClientRect().bottom ?? 0)
          : 0;
        decoration.style.clipPath = `inset(${viewportTop}px 0 0)`;
        if (dirty) {
          for (const task of tasks.values())
            if (task.state !== "done")
              task.geometry = task.element.getBoundingClientRect();
          dirty = false;
        }
        const available: Task[] = [];
        for (const task of tasks.values()) {
          if (task.state === "done") continue;
          if (!introComplete && task.section !== "intro") continue;
          const rect = task.geometry;
          if (!rect) continue;
          if (
            !rect.width ||
            !rect.height ||
            rect.bottom <= viewportTop ||
            (introComplete &&
              task.kind === "structure" &&
              rect.top < viewportTop) ||
            (speed > 2.8 && rect.top < height && task.section === "intro")
          ) {
            reveal(task);
            continue;
          }
          if (rect.top >= height) {
            if (task.state === "running" || task.section === "intro")
              reveal(task);
            continue;
          }
          // Arm a reveal as the target enters from below. Already visible
          // content (including an anchor landing) only gets the drawing guide.
          if (
            introComplete &&
            task.state === "queued" &&
            delta > 0 &&
            delta < height / 2 &&
            rect.top >= height - delta - 2 &&
            task.kind !== "structure" &&
            task.kind !== "line"
          ) {
            task.element.dataset.swarmBuild = "waiting";
            task.element.style.setProperty("--build", "0%");
          }
          if (task.state !== "queued" || !ready(task, tasks)) continue;
          available.push(task);
        }
        available.sort((a, b) => {
          const score = (t: Task) =>
            Math.max(0, t.geometry!.top) - t.priority * 70;
          return score(a) - score(b);
        });
        const cursorDt = dt * cursorPlaybackRate;
        const introElapsed = (now - started) * cursorPlaybackRate;
        const introPhase = clamp(introElapsed / 600, 0, 1);
        const gathering = !introComplete && introPhase < 1;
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
            if (introComplete) agent.element.hidden = true;
          }
        }
        for (const agent of agents) {
          const { element, box, index } = agent;
          const task = agent.task;
          let x: number,
            y: number,
            opacity = 1;
          if (task?.geometry) {
            const rect = task.geometry;
            task.progress = Math.min(
              1,
              task.progress +
                (cursorDt * (1 + Math.min(speed, 4) * 0.44)) / task.duration,
            );
            const eased = task.progress * (2 - task.progress);
            const top = Math.max(viewportTop, rect.top);
            const drawRect = DOMRect.fromRect({
              x: rect.left,
              y: top,
              width: rect.width,
              height: Math.min(height, rect.bottom) - top,
            });
            const point = pointerPoint(task.kind, eased, drawRect);
            x = point.x;
            y = point.y;
            if (task.element.hasAttribute("data-swarm-build")) {
              task.element.dataset.swarmBuild = task.kind;
              task.element.style.setProperty("--build", `${100 * eased}%`);
            }
            element.dataset.glyph = toolGlyph[task.kind];
            box.hidden = task.progress >= 1;
            if (!box.hidden) {
              box.dataset.kind = task.kind;
              const drawHeight =
                task.kind === "line" || task.kind === "structure"
                  ? 1
                  : Math.max(
                      1,
                      drawRect.height * (task.kind === "text" ? 1 : eased),
                    );
              box.style.transform = `translate3d(${rect.left}px,${top}px,0)`;
              box.style.width = `${Math.max(8, Math.min(rect.width, width - rect.left) * eased)}px`;
              box.style.height = `${drawHeight}px`;
              box.dataset.measure = `${Math.round(rect.width)} × ${Math.round(rect.height)}`;
            }
            if (task.progress >= 1) {
              reveal(task);
              continue;
            }
          } else if (gathering) {
            box.hidden = true;
            const angle =
              (index * Math.PI * 2) / agents.length + introElapsed / 1100;
            const spread = 9 + 48 * introPhase;
            x = origin.x + Math.cos(angle) * spread;
            y = origin.y + Math.sin(angle) * spread * 0.68;
            opacity = clamp((now - started) / 220, 0, 1);
            element.dataset.glyph = "↖";
          } else {
            element.hidden = true;
            box.hidden = true;
            continue;
          }
          if (introComplete) {
            if (element.hidden) {
              agent.x = x;
              agent.y = y;
              agent.vx = agent.vy = 0;
            } else {
              agent.y -= delta;
            }
          }
          element.hidden = false;
          const spring = Math.min(cursorDt / 16, 2);
          agent.vx =
            (agent.vx + (x - agent.x) * 0.075 * spring) * Math.pow(0.7, spring);
          agent.vy =
            (agent.vy + (y - agent.y) * 0.075 * spring) * Math.pow(0.7, spring);
          agent.x += agent.vx * spring;
          agent.y += agent.vy * spring;
          if (introComplete && task?.geometry) {
            agent.x = clamp(agent.x, task.geometry.left, task.geometry.right);
            agent.y = clamp(
              agent.y,
              Math.max(task.geometry.top, viewportTop),
              Math.min(task.geometry.bottom, height),
            );
          }
          element.style.transform = `translate3d(${agent.x}px,${agent.y}px,0)`;
          element.style.opacity = String(opacity);
        }
        let remaining = 0;
        let introPending = false;
        for (const task of tasks.values()) {
          if (task.state === "done") continue;
          remaining++;
          introPending ||= task.section === "intro";
        }
        introComplete = !introPending;
        if (progressRef.current)
          progressRef.current.textContent = `${Math.round(100 * (1 - remaining / Math.max(1, tasks.size)))}%`;
        if (!remaining || (introComplete && scrollEnd <= 2)) stop(false);
        else if (introComplete && !scrolling) pause();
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
            <span>{role}</span>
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
