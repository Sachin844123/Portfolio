import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { publicContent } from "@/lib/repository";
import { ExternalLinks, PageHero } from "@/components/public/page-parts";
import { CertificateGallery } from "@/components/public/certificates";
import { Metric } from "@/components/public/metric";
import { Tags } from "@/components/public/portfolio";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const event = (await publicContent()).events.find(
    (item) => item.slug === slug,
  );
  return event
    ? {
        title: event.title,
        description: event.description,
        alternates: { canonical: `/ctf/events/${slug}` },
      }
    : { robots: { index: false } };
}
export default async function EventPage({ params }: Props) {
  const slug = (await params).slug;
  const data = await publicContent();
  const event = data.events.find((item) => item.slug === slug);
  if (!event) notFound();
  const certificates = data.certificates.filter(
    (item) => item.eventId === event.id,
  );
  const writeups = data.writeups.filter((item) => item.eventId === event.id);
  const fields = [
    ["Organizer", event.organizer],
    ["Date", [event.eventDate, event.endDate].filter(Boolean).join(" – ")],
    ["Format", event.format],
    ["Participation", event.participationType],
    ["Team", event.teamName],
    ["Status", event.eventStatus],
    ["Placement", event.rank],
    ["Total teams", event.totalTeams],
    ["Points", event.points],
    ["Challenges solved", event.challengesSolved],
    ["Achievement", event.achievement],
  ] as const;
  return (
    <main id="main" className="shell detail-page">
      <Metric enabled={data.settings[0]?.analyticsEnabled} metric="event" />
      <PageHero
        title={event.title}
        description={event.description}
        back="/ctf"
        label="CTF Arena"
      >
        <Tags values={event.categories} />
        <ExternalLinks
          links={[
            ["Event website", event.eventUrl],
            ["Scoreboard", event.scoreboardUrl],
            ["CTFtime", event.ctfTimeUrl],
          ]}
        />
      </PageHero>
      {event.logoUrl && (
        <Image
          width={900}
          height={520}
          unoptimized
          className="event-logo"
          src={event.logoUrl}
          alt={`${event.title} logo`}
        />
      )}
      <dl className="event-details">
        {fields.map(
          ([label, value]) =>
            value !== undefined &&
            value !== "" && (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ),
        )}
      </dl>
      {event.solveSummary && (
        <section className="archive-section">
          <h2>Solve highlight</h2>
          <p>{event.solveSummary}</p>
        </section>
      )}
      {certificates.length > 0 && (
        <section className="archive-section">
          <h2>Competition certificates</h2>
          <CertificateGallery
            records={certificates}
            eventNames={{ [event.id]: event.title }}
            analytics={data.settings[0]?.analyticsEnabled}
          />
        </section>
      )}
      {writeups.length > 0 && (
        <section className="archive-section">
          <h2>Write-ups</h2>
          <div className="detail-body">
            {writeups.map((item) => (
              <Link
                key={item.id}
                href={`/ctf/writeups/${item.slug}`}
                className="inline-link"
              >
                {item.title}
                <ArrowUpRight size={15} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
