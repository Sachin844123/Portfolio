"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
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
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const rolePreference: Kind[] = [
  "structure",
  "text",
  "text",
  "interface",
  "media",
  "container",
  "line",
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
    if (!layer) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    if (
      played ||
      media.matches ||
      !("IntersectionObserver" in window) ||
      !("ResizeObserver" in window)
    ) {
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
    let completeAt: number | null = null;
    let stopped = false;
    let initialized = false;
    const tasks = new Map<string, Task>();
    const near = new Set<string>();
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
    const intro = { phase: 0 };
    let animation: gsap.core.Timeline | undefined;
    let trigger: ScrollTrigger | undefined;
    const mark = document
      .querySelector<HTMLElement>(".wordmark")
      ?.getBoundingClientRect();
    const origin = { x: (mark?.left ?? 50) + 15, y: (mark?.top ?? 36) + 21 };

    const reveal = (task: Task) => {
      delete task.element.dataset.swarmBuild;
      task.element.style.removeProperty("--build");
      task.state = "done";
      if (task.agent !== undefined) agents[task.agent].task = undefined;
    };

    const intersection = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.swarmId;
          if (!id) continue;
          if (entry.isIntersecting) near.add(id);
          else near.delete(id);
        }
      },
      { rootMargin: "200px 0px 380px 0px" },
    );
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
          intersection.unobserve(old.element);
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
        if (old?.state === "done" || completeAt !== null) task.state = "done";
        tasks.set(id, task);
        intersection.observe(element);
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
          intersection.unobserve(task.element);
          resize.unobserve(task.element);
          tasks.delete(id);
          near.delete(id);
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
    function stop(skip: boolean, silent = false) {
      if (stopped) return;
      stopped = true;
      if (initialized && (!silent || performance.now() - started > 90))
        played = true;
      tasks.forEach(reveal);
      intersection.disconnect();
      resize.disconnect();
      mutation.disconnect();
      animation?.kill();
      trigger?.kill();
      media.removeEventListener("change", onPreference);
      document.removeEventListener("focusin", keyboardFocus);
      cancelAnimationFrame(frame);
      stopRef.current = null;
      if (!silent) {
        setFinished(true);
        if (analytics) sendMetric(skip ? "swarm-skip" : "swarm-complete");
      } else if (layer) layer.hidden = true;
    }

    const tick = (now: number) => {
      try {
        const dt = clamp(now - previous, 0, 40);
        previous = now;
        const currentY = window.scrollY;
        const velocity = (currentY - scrollY) / Math.max(dt, 1);
        speed +=
          (Math.abs(trigger?.getVelocity() ?? velocity * 1000) / 1000 - speed) *
          0.16;
        dirty ||= currentY !== scrollY;
        scrollY = currentY;
        const height = window.innerHeight,
          width = window.innerWidth;
        if (dirty) {
          for (const task of tasks.values())
            if (task.state !== "done")
              task.geometry = task.element.getBoundingClientRect();
          dirty = false;
        }
        const available: Task[] = [];
        let remaining = 0;
        for (const task of tasks.values()) {
          if (task.state === "done") continue;
          const rect = task.geometry;
          if (!rect) continue;
          if (
            !rect.width ||
            !rect.height ||
            rect.bottom < -height * 0.35 ||
            (speed > 2.8 && rect.top < height && task.section === "intro")
          ) {
            reveal(task);
            continue;
          }
          remaining++;
          if (task.state !== "queued" || !ready(task, tasks)) continue;
          if (
            task.section === "intro" ||
            near.has(task.id) ||
            rect.top < height * 1.22 ||
            scrollY + height >= document.documentElement.scrollHeight - 12
          )
            available.push(task);
        }
        if (!remaining && completeAt === null) completeAt = now;
        available.sort((a, b) => {
          const score = (t: Task) =>
            (t.section === "intro" && scrollY < 100
              ? -600
              : Math.max(0, t.geometry!.top)) -
            t.priority * 70;
          return score(a) - score(b);
        });
        for (const agent of agents) {
          const { element, box, index } = agent;
          if (intro.phase >= 0.88 && !agent.task && available.length) {
            const preferred = available.findIndex(
              (task, i) => i < 5 && task.kind === rolePreference[index],
            );
            const [task] = available.splice(preferred >= 0 ? preferred : 0, 1);
            agent.task = task;
            task.agent = index;
            task.state = "running";
            if (task.kind !== "structure" && task.kind !== "line") {
              task.element.dataset.swarmBuild = task.kind;
              task.element.style.setProperty(
                "--build",
                task.section === "intro" && scrollY < 160 ? "0%" : "78%",
              );
            }
          }
          const task = agent.task;
          let x: number,
            y: number,
            opacity = 1;
          if (task?.geometry) {
            const rect = task.geometry;
            task.progress = Math.min(
              1,
              task.progress +
                (dt * (1 + Math.min(speed, 4) * 0.44)) / task.duration,
            );
            const eased = gsap.parseEase("power2.out")(task.progress);
            const point = pointerPoint(task.kind, eased, rect);
            x = point.x;
            y = point.y;
            const start = task.section === "intro" && scrollY < 160 ? 0 : 78;
            task.element.style.setProperty(
              "--build",
              `${start + (100 - start) * eased}%`,
            );
            element.dataset.glyph = toolGlyph[task.kind];
            box.hidden =
              task.progress >= 1 ||
              rect.top > height + 50 ||
              task.kind === "structure";
            if (!box.hidden) {
              box.dataset.kind = task.kind;
              const drawHeight =
                task.kind === "line"
                  ? 1
                  : Math.max(6, Math.min(rect.height, 250) * eased);
              const top = clamp(rect.top, -15, height + 15);
              box.style.transform = `translate3d(${rect.left}px,${top}px,0)`;
              box.style.width = `${Math.max(8, Math.min(rect.width, width - rect.left) * eased)}px`;
              box.style.height = `${drawHeight}px`;
              box.dataset.measure = `${Math.round(rect.width)} × ${Math.round(rect.height)}`;
            }
            if (task.progress >= 1) reveal(task);
          } else {
            box.hidden = true;
            const angle =
              (index * Math.PI * 2) / agents.length + (now - started) / 1100;
            const concluding =
              completeAt === null ? 0 : clamp((now - completeAt) / 430, 0, 1);
            const spread = 9 + 48 * intro.phase * (1 - concluding);
            const awaitingScroll =
              intro.phase >= 0.99 &&
              completeAt === null &&
              now - started > 3500;
            x =
              (completeAt === null ? origin.x : width - 101) +
              Math.cos(angle) * spread;
            y =
              (completeAt === null ? origin.y : height - 67) +
              Math.sin(angle) * spread * 0.68;
            opacity = awaitingScroll
              ? 0.22
              : (1 - concluding) * clamp((now - started) / 220, 0, 1);
            element.dataset.glyph = completeAt === null ? "↖" : "✓";
          }
          const spring = Math.min(dt / 16, 2);
          agent.vx =
            (agent.vx + (x - agent.x) * 0.075 * spring) * Math.pow(0.7, spring);
          agent.vy =
            (agent.vy + (y - agent.y) * 0.075 * spring) * Math.pow(0.7, spring);
          agent.x += agent.vx * spring;
          agent.y += agent.vy * spring;
          element.style.transform = `translate3d(${clamp(agent.x, 7, width - 80)}px,${clamp(agent.y, 4, height - 24)}px,0)`;
          element.style.opacity = String(opacity);
        }
        if (progressRef.current)
          progressRef.current.textContent = `${Math.round(100 * (1 - remaining / Math.max(1, tasks.size)))}%`;
        if (completeAt !== null && now - completeAt > 440) stop(false);
        else frame = requestAnimationFrame(tick);
      } catch {
        stop(false, true);
      }
    };

    try {
      layer.hidden = false;
      gsap.registerPlugin(ScrollTrigger);
      trigger = ScrollTrigger.create({ start: 0, end: "max" });
      animation = gsap
        .timeline()
        .to(intro, { phase: 1, duration: 0.78, ease: "power2.inOut" });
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
