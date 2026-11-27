import "server-only";
import { database, firebaseConfigured } from "./firebase";
import { publicContent } from "./repository";
export const analyticsKeys = [
  "page",
  "project",
  "event",
  "certificate",
  "writeup",
  "resume",
  "contact",
  "swarm-complete",
  "swarm-skip",
] as const;
export async function recordMetric(key: (typeof analyticsKeys)[number]) {
  if (
    !firebaseConfigured() ||
    !(await publicContent()).settings[0]?.analyticsEnabled
  )
    return;
  const date = new Date().toISOString().slice(0, 10);
  await database()
    .ref(`portfolio/private/analytics/${date}/${key}`)
    .transaction((count: number | null) => (count ?? 0) + 1);
}
