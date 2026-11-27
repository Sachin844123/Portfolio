import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { publicContent } from "@/lib/repository";
import { PageHero } from "@/components/public/page-parts";
import { Metric } from "@/components/public/metric";
export const metadata: Metadata = {
  title: "CTF write-ups",
  alternates: { canonical: "/ctf/writeups" },
};
export default async function WriteupsPage() {
  const data = await publicContent();
  return (
    <main id="main" className="shell archive-page">
      <Metric enabled={data.settings[0]?.analyticsEnabled} />
      <PageHero
        title="CTF write-ups"
        description="Published competition notes and lessons learned."
        back="/ctf"
        label="CTF Arena"
      />
      {data.writeups.length ? (
        <div className="event-list">
          {data.writeups.map((r) => (
            <article key={r.id} className="event-row">
              <span className="metadata">{r.category}</span>
              <div>
                <h3>
                  <Link href={`/ctf/writeups/${r.slug}`}>{r.title}</Link>
                </h3>
                <p>{r.summary}</p>
              </div>
              <Link
                href={`/ctf/writeups/${r.slug}`}
                className="button button-icon"
                aria-label={`Read ${r.title}`}
              >
                <ArrowUpRight size={18} />
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty-state">No write-ups have been published.</p>
      )}
    </main>
  );
}
