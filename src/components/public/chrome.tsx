import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { Navigation, Monogram, type NavLink } from "./navigation";
import { publicContent } from "@/lib/repository";
import { PageCrossfade } from "./page-crossfade";
import { SocialIcon } from "./social-icon";
import { PortfolioChat } from "./portfolio-chat";
import { EveVoice } from "./eve-voice";

export async function SiteChrome({ children }: { children: React.ReactNode }) {
  const data = await publicContent();
  const hidden = new Set(data.settings[0]?.hiddenSections ?? []);
  const links: NavLink[] = [
    ...(!hidden.has("about") && data.profile.length
      ? [{ label: "About", href: "/#about" }]
      : []),
    ...(!hidden.has("projects") && data.projects.length
      ? [{ label: "Projects", href: "/#projects" }]
      : []),
    { label: "CTF Arena", href: "/ctf" },
    ...(!hidden.has("experience") && data.experience.length
      ? [{ label: "Experience", href: "/#experience" }]
      : []),
    ...(!hidden.has("credentials") && data.credentials.length
      ? [{ label: "Credentials", href: "/#credentials" }]
      : []),
    ...(!hidden.has("contact")
      ? [{ label: "Contact", href: "/#contact" }]
      : []),
  ];
  const name = data.profile[0]?.title ?? "Sachin Singh";
  return (
    <EveVoice>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div id="top" />
      <Navigation
        links={links}
        name={name}
        resume={Boolean(data.resume[0]?.pdfUrl)}
      />
      <PageCrossfade>{children}</PageCrossfade>
      <footer className="site-footer">
        <div className="shell footer-grid">
          <div>
            <Link href="/" className="wordmark">
              <Monogram /> {name}
            </Link>
            <p>{data.profile[0]?.statement}</p>
          </div>
          <nav aria-label="Footer navigation">
            <Link href="/projects">Projects</Link>
            <Link href="/ctf">CTF Arena</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
          <nav aria-label="Professional profiles">
            {data.socialLinks.map(
              (record) =>
                record.profileUrl && (
                  <a
                    key={record.id}
                    href={record.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <SocialIcon href={record.profileUrl} />
                    {record.title}
                  </a>
                ),
            )}
            {data.platforms.map(
              (record) =>
                record.profileUrl && (
                  <a
                    key={record.id}
                    href={record.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <SocialIcon href={record.profileUrl} platform />
                    {record.title}
                  </a>
                ),
            )}
          </nav>
        </div>
        <div
          className="shell footer-bottom"
          data-swarm-id="footer"
          data-swarm-section="footer"
          data-swarm-type="line"
        >
          <small>
            © {new Date().getFullYear()} {name}
          </small>
          <a href="#top">
            Back to top <ArrowUp size={14} />
          </a>
        </div>
      </footer>
      {process.env.GROQ_API_KEY && <PortfolioChat />}
    </EveVoice>
  );
}
