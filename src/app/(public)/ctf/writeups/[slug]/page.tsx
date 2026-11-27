import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { publicContent } from "@/lib/repository";
import { ExternalLinks, PageHero } from "@/components/public/page-parts";
import { Metric } from "@/components/public/metric";
import { SafeMarkdown } from "@/components/public/markdown";
import { Tags } from "@/components/public/portfolio";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const r = (await publicContent()).writeups.find((item) => item.slug === slug);
  return r
    ? {
        title: r.title,
        description: r.summary,
        alternates: { canonical: `/ctf/writeups/${slug}` },
      }
    : { robots: { index: false } };
}
export default async function WriteupPage({ params }: Props) {
  const slug = (await params).slug;
  const data = await publicContent();
  const r = data.writeups.find((item) => item.slug === slug);
  if (!r) notFound();
  const event = data.events.find((item) => item.id === r.eventId);
  return (
    <main id="main" className="shell detail-page">
      <Metric enabled={data.settings[0]?.analyticsEnabled} metric="writeup" />
      <PageHero
        title={r.title}
        description={r.summary}
        back="/ctf/writeups"
        label="All write-ups"
      >
        <div className="metadata detail-meta">
          {[
            r.category,
            r.difficulty,
            r.challengeName,
            r.publishedAt
              ? new Date(r.publishedAt).toISOString().slice(0, 10)
              : undefined,
          ]
            .filter(Boolean)
            .join(" / ")}
        </div>
        <Tags values={r.tools} />
        {event && (
          <Link className="inline-link" href={`/ctf/events/${event.slug}`}>
            {event.title}
          </Link>
        )}
      </PageHero>
      {r.coverImageUrl && (
        <Image
          width={900}
          height={520}
          unoptimized
          className="detail-image"
          src={r.coverImageUrl}
          alt={`${r.title} illustration`}
        />
      )}
      <div className="detail-body">
        {r.description && (
          <section>
            <h2>Challenge</h2>
            <p>{r.description}</p>
          </section>
        )}
        <SafeMarkdown content={r.content ?? ""} />
        {r.lessonsLearned?.length ? (
          <section>
            <h2>Lessons learned</h2>
            <ul>
              {r.lessonsLearned.map((lesson) => (
                <li key={lesson}>{lesson}</li>
              ))}
            </ul>
          </section>
        ) : null}
        {r.references?.length ? (
          <section>
            <h2>References</h2>
            <ExternalLinks
              links={r.references.map((url, i) => [`Reference ${i + 1}`, url])}
            />
          </section>
        ) : null}
      </div>
    </main>
  );
}
