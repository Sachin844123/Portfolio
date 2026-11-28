import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  Crosshair,
  GitBranch,
  Network,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RecordData } from "@/lib/schema";
import { Topology } from "@/components/three/topology";
import { InteractivePortrait } from "./interactive-portrait";
import { CertificateGallery } from "./certificates";
import { ContactForm } from "./contact";
import { Magnetic } from "./magnetic";

export function Section({
  id,
  title,
  intro,
  children,
  action,
}: {
  id: string;
  title: string;
  intro?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section
      className="home-section shell"
      id={id}
      data-swarm-id={id}
      data-swarm-section={id}
      data-swarm-type="structure"
    >
      <header
        className="section-header"
        data-swarm-id={`${id}-title`}
        data-swarm-section={id}
        data-swarm-type="text"
        data-swarm-dependency={id}
      >
        <div>
          <h2>{title}</h2>
          {intro && <p>{intro}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export function Hero({
  profile,
  resume,
  social,
}: {
  profile?: RecordData;
  resume: boolean;
  social: RecordData[];
}) {
  const statement = (
    profile?.statement ?? "Beyond the surface. Beneath the system."
  ).match(/^(.*?\.)\s+(.+)$/);
  return (
    <section
      className="hero shell"
      id="home"
      aria-labelledby="hero-title"
      data-swarm-id="hero"
      data-swarm-section="intro"
      data-swarm-type="structure"
    >
      <div className="hero-body">
        <div className="hero-copy">
          <div
            className="hero-identity"
            data-swarm-id="hero-identity"
            data-swarm-section="intro"
            data-swarm-type="text"
            data-swarm-dependency="hero"
          >
            <span className="identity-line" />{" "}
            {profile?.title ?? "Sachin Singh"}
          </div>
          <h1
            id="hero-title"
            data-swarm-id="hero-title"
            data-swarm-section="intro"
            data-swarm-type="text"
            data-swarm-priority="1"
            data-swarm-dependency="hero"
          >
            {statement ? (
              <>
                {statement[1]}
                <br />
                <span>{statement[2]}</span>
              </>
            ) : (
              (profile?.statement ?? "Cybersecurity portfolio")
            )}
          </h1>
          <div
            className="hero-summary"
            data-swarm-id="hero-summary"
            data-swarm-section="intro"
            data-swarm-type="text"
            data-swarm-dependency="hero-title"
          >
            <p className="hero-role">{profile?.headline}</p>
            <p>{profile?.summary}</p>
          </div>
          <div
            className="hero-actions"
            data-swarm-id="hero-action"
            data-swarm-section="intro"
            data-swarm-type="interface"
            data-swarm-dependency="hero"
          >
            <Magnetic>
              <Button asChild variant="primary">
                <Link href="/projects">
                  Explore my work <ArrowUpRight size={17} />
                </Link>
              </Button>
            </Magnetic>
            {resume && (
              <Button asChild>
                <a href="/api/resume/download">
                  <ArrowDownToLine size={16} /> Download résumé
                </a>
              </Button>
            )}
          </div>
        </div>
        <figure
          className="hero-figure"
          aria-label="A three-dimensional model of connected nodes"
          data-swarm-id="topology"
          data-swarm-section="intro"
          data-swarm-type="graphics"
          data-swarm-dependency="hero"
        >
          <div className="figure-grid">
            <span className="corner corner-tl" />
            <span className="corner corner-tr" />
            <span className="corner corner-bl" />
            <span className="corner corner-br" />
            <Topology />
          </div>
          <figcaption>
            <span>
              <Network size={15} /> Network topology
            </span>
            <span>Interactive model</span>
          </figcaption>
        </figure>
      </div>
      <div
        className="hero-rail"
        data-swarm-id="hero-rail"
        data-swarm-section="intro"
        data-swarm-type="line"
        data-swarm-dependency="hero"
      >
        {profile?.availability && (
          <span className="availability">
            <span />
            {profile.availability}
          </span>
        )}
        <div className="social-rail">
          {social.map(
            (link) =>
              link.profileUrl && (
                <a
                  href={link.profileUrl}
                  target="_blank"
                  rel="noreferrer"
                  key={link.id}
                >
                  {link.title === "GitHub" ? (
                    <GitBranch size={16} />
                  ) : (
                    <ArrowUpRight size={16} />
                  )}
                  {link.title}
                </a>
              ),
          )}
        </div>
        <a className="scroll-cue" href="#first-section">
          Scroll to explore <ArrowDown size={15} />
        </a>
      </div>
    </section>
  );
}

export function Tags({ values }: { values?: string[] }) {
  return values?.length ? (
    <ul className="tags">
      {values.map((value, i) => (
        <li key={`${value}-${i}`}>{value}</li>
      ))}
    </ul>
  ) : null;
}

export function ProjectCard({
  project,
  index = 0,
  swarm = false,
  master,
}: {
  project: RecordData;
  index?: number;
  swarm?: boolean;
  master?: string;
}) {
  const image = project.thumbnailUrl ?? project.coverImageUrl;
  return (
    <article
      className="project-card"
      {...(swarm
        ? {
            "data-swarm-id": `project-${project.id}`,
            "data-swarm-section": "projects",
            "data-swarm-type": master ? "duplicate" : "media",
            "data-swarm-dependency": master
              ? `projects,project-${master}`
              : "projects",
          }
        : {})}
    >
      <Link className="project-link" href={`/projects/${project.slug}`}>
        <div className={`project-visual variant-${index % 3}`}>
          {image ? (
            <Image
              width={900}
              height={520}
              unoptimized
              src={image}
              alt={`${project.title} project media`}
              loading="lazy"
            />
          ) : (
            <div
              role="img"
              aria-label={`Conceptual illustration for ${project.title}`}
              className="project-art"
            />
          )}
          <span className="project-open">
            <ArrowUpRight size={21} />
          </span>
        </div>
        <div className="project-meta">
          <span>{project.category}</span>
          {project.year && <span>{project.year}</span>}
        </div>
        <h3>{project.title}</h3>
        <p>{project.summary}</p>
      </Link>
      <Tags values={project.technologies?.slice(0, 4)} />
    </article>
  );
}

export function RecordRows({
  records,
  section,
}: {
  records: RecordData[];
  section: string;
}) {
  return (
    <div className="record-list">
      {records.map((r) => (
        <article
          className="record-row"
          key={r.id}
          data-swarm-id={`${section}-${r.id}`}
          data-swarm-section={section}
          data-swarm-type="line"
          data-swarm-dependency={section}
        >
          <div className="metadata">
            {r.dateLabel ?? r.year ?? r.category}
            {r.location && <small>{r.location}</small>}
          </div>
          <div>
            <h3>{r.title}</h3>
            {r.issuer && <span className="record-issuer">{r.issuer}</span>}
            {r.description && <p>{r.description}</p>}
            <Tags values={r.skills} />
          </div>
          {r.achievement && <span className="status-tag">{r.achievement}</span>}
          {r.verificationUrl && (
            <a
              className="inline-link"
              href={r.verificationUrl}
              target="_blank"
              rel="noreferrer"
            >
              Verify <ArrowUpRight size={14} />
            </a>
          )}
        </article>
      ))}
    </div>
  );
}

export function HomeSections({
  data,
  contactEnabled,
}: {
  data: Record<string, RecordData[]>;
  contactEnabled: boolean;
}) {
  const profile = data.profile[0];
  const settings = data.settings[0];
  const selected = [...data.projects]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, 3);
  const credentialMedia = data.credentials.filter(
    (record) => record.imageUrl || record.pdfUrl,
  );
  const panels: Record<string, React.ReactNode> = {
    about: profile?.description && (
      <Section id="about" title="About">
        <div className="about-grid">
          <p
            className="about-statement"
            data-swarm-id="about-statement"
            data-swarm-section="about"
            data-swarm-type="text"
            data-swarm-dependency="about"
          >
            {profile.description}
          </p>
          <InteractivePortrait />
          <div
            className="about-details"
            data-swarm-id="about-focus"
            data-swarm-section="about"
            data-swarm-type="text"
            data-swarm-dependency="about"
          >
            <span className="metadata">Current focus</span>
            <ul>
              <li>Web application security</li>
              <li>Competitive security practice</li>
              <li>Security engineering and research</li>
            </ul>
            {data.resume.length > 0 && (
              <a className="inline-link" href="/api/resume/download">
                Download résumé <ArrowDownToLine size={15} />
              </a>
            )}
          </div>
        </div>
      </Section>
    ),
    expertise: data.skills.length > 0 && (
      <Section id="expertise" title="Security expertise">
        <div className="expertise-grid">
          {data.skills.map((r, i) => (
            <article
              key={r.id}
              data-swarm-id={`skill-${r.id}`}
              data-swarm-section="expertise"
              data-swarm-type={i ? "duplicate" : "container"}
              data-swarm-dependency={
                i ? `expertise,skill-${data.skills[0].id}` : "expertise"
              }
            >
              <Crosshair size={19} aria-hidden />
              <h3>{r.title}</h3>
              <Tags values={r.skills} />
            </article>
          ))}
        </div>
      </Section>
    ),
    projects: selected.length > 0 && (
      <Section
        id="projects"
        title="Selected security projects"
        action={
          <Button asChild>
            <Link href="/projects">
              All projects <ArrowRight size={16} />
            </Link>
          </Button>
        }
      >
        <div className="project-grid" data-count={selected.length}>
          {selected.map((project, index) => (
            <ProjectCard
              swarm
              key={project.id}
              project={project}
              index={index}
              master={index ? selected[0].id : undefined}
            />
          ))}
        </div>
      </Section>
    ),
    ctf: (
      <Section id="ctf" title="CTF Arena">
        <div
          className="arena-teaser"
          data-swarm-id="arena-teaser"
          data-swarm-section="ctf"
          data-swarm-type="media"
          data-swarm-dependency="ctf"
        >
          <div>
            <Crosshair size={24} />
            <h3>Inside the arena.</h3>
            <p>
              Hands-on practice across web security, cryptography, digital
              forensics, reverse engineering, and OSINT.
            </p>
            <Button asChild variant="primary">
              <Link href="/ctf">
                Explore CTF Arena <ArrowUpRight size={17} />
              </Link>
            </Button>
          </div>
          <div className="arena-art" aria-hidden="true" />
        </div>
      </Section>
    ),
    experience: data.experience.length > 0 && (
      <Section id="experience" title="Experience">
        <RecordRows records={data.experience} section="experience" />
      </Section>
    ),
    credentials: data.credentials.length > 0 && (
      <Section id="credentials" title="Professional credentials">
        <div className="credential-list">
          {data.credentials.map((r) => (
            <article
              key={r.id}
              data-swarm-id={`credential-${r.id}`}
              data-swarm-section="credentials"
              data-swarm-type="container"
              data-swarm-dependency="credentials"
            >
              <div className="metadata">
                {r.issuer} {r.year && `/ ${r.year}`}
              </div>
              <h3>{r.title}</h3>
              <p>{r.description}</p>
              <div className="credential-status">
                <span className="status-tag">{r.credentialType}</span>
                {r.completionStatus && (
                  <span className="metadata">{r.completionStatus}</span>
                )}
              </div>
              {r.verificationUrl && (
                <a
                  className="inline-link"
                  href={r.verificationUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Verify <ArrowUpRight size={14} />
                </a>
              )}
            </article>
          ))}
        </div>
        {credentialMedia.length > 0 && (
          <CertificateGallery
            records={credentialMedia}
            analytics={settings?.analyticsEnabled}
          />
        )}
      </Section>
    ),
    research: data.achievements.length > 0 && (
      <Section id="research" title="Research & activities">
        <RecordRows records={data.achievements} section="research" />
      </Section>
    ),
    education: data.education.length > 0 && (
      <Section id="education" title="Education">
        <RecordRows records={data.education} section="education" />
      </Section>
    ),
    contact: (
      <Section id="contact" title="Contact">
        <div className="contact-grid">
          <div
            data-swarm-id="contact-copy"
            data-swarm-section="contact"
            data-swarm-type="text"
            data-swarm-dependency="contact"
          >
            <h3>Let’s start a conversation.</h3>
            <p>
              I’m open to cybersecurity opportunities, research collaborations,
              and CTF team invitations.
            </p>
            {profile?.email && (
              <a className="inline-link" href={`mailto:${profile.email}`}>
                {profile.email} <ArrowUpRight size={16} />
              </a>
            )}
          </div>
          <div
            data-swarm-id="contact-form"
            data-swarm-section="contact"
            data-swarm-type="interface"
            data-swarm-dependency="contact"
          >
            <ContactForm
              enabled={contactEnabled}
              analytics={settings?.analyticsEnabled}
            />
          </div>
        </div>
      </Section>
    ),
  };
  const order = [
    ...new Set([...(settings?.sectionOrder ?? []), ...Object.keys(panels)]),
  ];
  const hidden = new Set(settings?.hiddenSections ?? []);
  return (
    <>
      <div id="first-section" />
      {order
        .filter((id) => Object.hasOwn(panels, id) && !hidden.has(id))
        .map((id) => (
          <div key={id}>{panels[id]}</div>
        ))}
    </>
  );
}
