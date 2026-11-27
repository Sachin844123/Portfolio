import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

export function PageHero({
  title,
  description,
  back,
  label,
  children,
}: {
  title: string;
  description?: string;
  back?: string;
  label?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="page-hero">
      {back && (
        <Link href={back} className="back-link">
          <ArrowLeft size={15} /> {label ?? "Back"}
        </Link>
      )}
      <h1>{title}</h1>
      {description && <p>{description}</p>}
      {children}
    </header>
  );
}
export function ExternalLinks({
  links,
}: {
  links: [string, string | undefined][];
}) {
  return (
    <div className="link-group">
      {links.map(
        ([label, href]) =>
          href && (
            <a
              key={label}
              className="button"
              href={href}
              target="_blank"
              rel="noreferrer"
            >
              {label}
              <ArrowUpRight size={15} />
            </a>
          ),
      )}
    </div>
  );
}
