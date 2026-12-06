import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { publicContent } from "@/lib/repository";
import { ExternalLinks, PageHero } from "@/components/public/page-parts";
import { Tags } from "@/components/public/portfolio";
import { Metric } from "@/components/public/metric";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug;
  const record = (await publicContent()).projects.find((p) => p.slug === slug);
  if (!record) return { robots: { index: false } };
  return {
    title: record.title,
    description: record.summary,
    alternates: { canonical: `/projects/${slug}` },
    openGraph: {
      title: record.title,
      description: record.summary,
      images: [
        record.coverImageUrl ??
          record.thumbnailUrl ??
          "/images/social-card.svg",
      ],
    },
  };
}
export default async function ProjectDetail({ params }: Props) {
  const slug = (await params).slug;
  const data = await publicContent();
  const record = data.projects.find((p) => p.slug === slug);
  if (!record) notFound();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const structured = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: record.title,
    description: record.summary,
    author: {
      "@type": "Person",
      name: data.profile[0]?.title ?? "Sachin Singh",
    },
  }).replace(/</g, "\\u003c");
  const text = [
    ["Overview", record.description],
    ["Problem", record.problem],
    ["Approach", record.solution],
    ["System architecture", record.architecture],
  ];
  const bullets = [
    ["Core features", record.features],
    ["Technical challenges", record.challenges],
    ["Security considerations", record.securityConsiderations],
    ["Verified results", record.results],
    ["Lessons learned", record.lessonsLearned],
  ] as const;
  const image = record.coverImageUrl ?? record.thumbnailUrl;
  const demoImage = "/images/projects/attack-chain.webp";
  const hasDemo = slug === "attack-chain-autopsy-engine";
  return (
    <main id="main" className="shell detail-page">
      <script
        nonce={nonce}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: structured }}
      />
      <Metric enabled={data.settings[0]?.analyticsEnabled} metric="project" />
      <PageHero
        title={record.title}
        description={record.summary}
        back="/projects"
        label="All projects"
      >
        <div className="metadata detail-meta">
          {[record.category, record.year, record.projectStatus]
            .filter(Boolean)
            .join(" / ")}
        </div>
        <Tags values={record.technologies} />
        <ExternalLinks
          links={[
            ["GitHub", record.githubUrl],
            ["Live demo", record.liveUrl],
            ["Documentation", record.documentationUrl],
          ]}
        />
      </PageHero>
      {hasDemo && (
        <section className="case-proof" aria-labelledby="case-proof-title">
          <span className="metadata">Project evidence / Simulated data</span>
          <h2 id="case-proof-title">What the reconstruction shows</h2>
          {record.contribution && (
            <p>
              <strong>My contribution:</strong> {record.contribution}
            </p>
          )}
          <figure>
            <div className="case-proof-image">
              <Image
                width={1320}
                height={835}
                unoptimized
                className="detail-image"
                src={demoImage}
                alt="Attack graph view with a timeline filter, event nodes, and a path summary"
              />
              <span
                className="case-proof-marker marker-filter"
                aria-hidden="true"
              >
                1
              </span>
              <span
                className="case-proof-marker marker-graph"
                aria-hidden="true"
              >
                2
              </span>
              <span
                className="case-proof-marker marker-summary"
                aria-hidden="true"
              >
                3
              </span>
            </div>
            <figcaption>
              <p>
                Screenshot from a simulated demo scenario inspired by AIIMS
                Delhi 2022, not original incident telemetry.
              </p>
              <ol>
                <li>
                  <strong>Timeline filter:</strong> Select a point in the replay
                  to narrow the view.
                </li>
                <li>
                  <strong>Event graph:</strong> See the main sequence and
                  branches in one view.
                </li>
                <li>
                  <strong>Path summary:</strong> Review the demo’s path and node
                  counts at a glance.
                </li>
              </ol>
            </figcaption>
          </figure>
        </section>
      )}
      {!hasDemo && record.contribution && (
        <section className="case-proof">
          <h2>My contribution</h2>
          <p>{record.contribution}</p>
        </section>
      )}
      {image && (!hasDemo || image !== demoImage) && (
        <Image
          width={900}
          height={520}
          unoptimized
          className="detail-image"
          src={image}
          alt={`${record.title} project media`}
        />
      )}
      <div className="detail-body">
        {text.map(
          ([label, value]) =>
            value && (
              <section key={label}>
                <h2>{label}</h2>
                <p>{value}</p>
              </section>
            ),
        )}
        {bullets.map(([label, values]) =>
          values?.length ? (
            <section key={label}>
              <h2>{label}</h2>
              <ul>
                {values.map((value, index) => (
                  <li key={index}>{value}</li>
                ))}
              </ul>
            </section>
          ) : null,
        )}
        {record.screenshots?.length ? (
          <section>
            <h2>Screenshots</h2>
            <div className="screenshot-grid">
              {record.screenshots.map((src, i) => (
                <Image
                  width={900}
                  height={520}
                  unoptimized
                  key={i}
                  src={src}
                  alt={`${record.title} screenshot ${i + 1}`}
                  loading="lazy"
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
