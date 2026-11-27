import type { MetadataRoute } from "next";
import { publicContent } from "@/lib/repository";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await publicContent();
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const url = (path: string) => new URL(path, base).href;
  return [
    ...[
      "/",
      "/projects",
      "/ctf",
      "/privacy",
      ...(data.writeups.length ? ["/ctf/writeups"] : []),
    ].map((path) => ({ url: url(path) })),
    ...(
      [
        ["projects", "/projects"],
        ["events", "/ctf/events"],
        ["writeups", "/ctf/writeups"],
      ] as const
    ).flatMap(([key, path]) =>
      data[key]
        .filter((r) => r.slug)
        .map((r) => ({
          url: url(`${path}/${r.slug}`),
          lastModified: new Date(r.updatedAt),
        })),
    ),
  ];
}
