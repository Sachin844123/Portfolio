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
  maskReleased?: boolean;
  agent?: number;
  state: "queued" | "running" | "done";
};
export const duration: Record<Kind, number> = {
  structure: 190,
  container: 260,
  text: 1100,
  interface: 210,
  line: 200,
  media: 370,
  graphics: 440,
  duplicate: 235,
};
export function ready(task: Task, tasks: Map<string, Task>) {
  return task.dependencies.every(
    (id) => !tasks.has(id) || tasks.get(id)?.state === "done",
  );
}
