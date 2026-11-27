import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Crosshair } from "lucide-react";
import { publicContent } from "@/lib/repository";
import { EventArchive } from "@/components/public/archive";
import { CertificateGallery } from "@/components/public/certificates";
import { Metric } from "@/components/public/metric";
import { PageHero } from "@/components/public/page-parts";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "CTF Arena",
  alternates: { canonical: "/ctf" },
};
export default async function ArenaPage() {
  const data = await publicContent();
  const eventNames = Object.fromEntries(
    data.events.map((r) => [r.id, r.title]),
  );
  const refs = (items: typeof data.events) =>
    items.flatMap((r) =>
      r.eventId && eventNames[r.eventId] ? [r.eventId] : [],
    );
  const participation = data.events.filter(
    (r) => r.eventStatus?.toLowerCase() !== "upcoming",
  );
  const solved = participation.flatMap((r) =>
    r.challengesSolved === undefined ? [] : [r.challengesSolved],
  );
  const placement = participation.flatMap((r) =>
    r.rank === undefined ? [] : [r.rank],
  );
  const stats = [
    ["Recorded events", data.events.length],
    [
      "Team events",
      participation.filter((r) => r.participationType === "team").length,
    ],
    [
      "Individual events",
      participation.filter((r) => r.participationType === "individual").length,
    ],
    ["Certificates", data.certificates.length],
    ["Platforms", data.platforms.length],
    ...(solved.length === participation.length && solved.length
      ? [["Recorded solves", solved.reduce((a, b) => a + b, 0)]]
      : []),
    ...(placement.length
      ? [["Best recorded placement", Math.min(...placement)]]
      : []),
  ];
  return (
    <main id="main" className="shell archive-page">
      <Metric enabled={data.settings[0]?.analyticsEnabled} />
      <div className="arena-heading">
        <PageHero
          title="CTF Arena"
          description="Competitive security is a practical way to learn. I use CTFs to investigate unfamiliar systems and practice methodical problem-solving across tracks."
        >
          {data.writeups.length > 0 && (
            <Button asChild>
              <Link href="/ctf/writeups">
                Read write-ups <ArrowUpRight size={16} />
              </Link>
            </Button>
          )}
        </PageHero>
        <div className="arena-art" aria-hidden="true">
          <Crosshair size={37} strokeWidth={1} />
        </div>
      </div>
      {data.events.length > 0 && (
        <dl className="arena-stats">
          {stats.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <section className="archive-section">
        <h2>
          {data.events.length
            ? "Challenge categories & event history"
            : "Challenge categories"}
        </h2>
        <EventArchive
          events={data.events}
          certificateIds={refs(data.certificates)}
          writeupIds={refs(data.writeups)}
        />
      </section>
      {data.certificates.length > 0 && (
        <section className="archive-section">
          <h2>Competition certificates</h2>
          <CertificateGallery
            records={data.certificates}
            eventNames={eventNames}
            analytics={data.settings[0]?.analyticsEnabled}
          />
        </section>
      )}
      {data.platforms.length > 0 && (
        <section className="archive-section">
          <h2>CTF platforms</h2>
          <div className="platform-grid">
            {data.platforms.map((r) => (
              <article key={r.id}>
                <h3>{r.title}</h3>
                <p>{r.username}</p>
                {r.rank !== undefined && <p>Verified rank {r.rank}</p>}
                {r.challengesSolved !== undefined && (
                  <p>{r.challengesSolved} recorded solves</p>
                )}
                {r.verifiedBadge && <p>{r.verifiedBadge}</p>}
                {r.verifiedDate && (
                  <span className="metadata">Verified {r.verifiedDate}</span>
                )}
                {r.profileUrl && (
                  <a
                    className="inline-link"
                    href={r.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View profile <ArrowUpRight size={14} />
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
