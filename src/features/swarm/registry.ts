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
  const x = rect.left + rect.width * progress;
  if (kind === "line" || kind === "structure") return { x, y: rect.top };
  if (kind === "text")
    return { x, y: rect.top + Math.min(24, rect.height / 2) };
  return { x, y: rect.top + rect.height * progress };
}
