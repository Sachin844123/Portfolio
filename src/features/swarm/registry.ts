export const roles = [
  "Architect",
  "Type",
  "Content",
  "Interface",
  "Media",
  "Alignment",
  "Structure",
  "Styling",
  "Graphics",
  "Assembly",
] as const;
export const types = [
  "structure",
  "container",
  "text",
  "interface",
  "line",
  "media",
  "graphics",
  "duplicate",
] as const;
export type Kind = (typeof types)[number];
export type Task = {
  id: string;
  section: string;
  kind: Kind;
  element: HTMLElement;
  dependencies: string[];
  priority: number;
  duration: number;
  geometry?: DOMRect;
  progress: number;
  agent?: number;
  state: "queued" | "running" | "done";
};
export const duration: Record<Kind, number> = {
  structure: 410,
  container: 570,
  text: 635,
  interface: 560,
  line: 470,
  media: 680,
  graphics: 1020,
  duplicate: 580,
};
export function ready(task: Task, tasks: Map<string, Task>) {
  return task.dependencies.every(
    (id) => !tasks.has(id) || tasks.get(id)?.state === "done",
  );
}
export function pointerPoint(kind: Kind, progress: number, rect: DOMRect) {
  if (kind === "text") {
    const lines = Math.max(1, Math.min(4, Math.round(rect.height / 43)));
    const step = progress * lines;
    return {
      x: rect.left + rect.width * (progress >= 0.99 ? 0.98 : step % 1),
      y:
        rect.top +
        (rect.height * (Math.min(Math.floor(step), lines - 1) + 0.65)) / lines,
    };
  }
  const x = rect.left + Math.max(12, rect.width * progress);
  return { x, y: rect.top + (kind === "line" ? 0 : rect.height * progress) };
}
