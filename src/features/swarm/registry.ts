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
  return task.dependencies.every((id) => {
    const parent = tasks.get(id);
    if (!parent || parent.state === "done") return true;
    // A section divider can draw alongside its contents on a short scroll.
    return (
      id === task.section &&
      parent.kind === "structure" &&
      parent.state === "running"
    );
  });
}
