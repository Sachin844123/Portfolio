"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ThemeSwitch } from "./theme";

export type NavLink = { label: string; href: string };

export function Monogram() {
  return (
    <span className="monogram" aria-hidden="true">
      S<span>S</span>
    </span>
  );
}

export function Navigation({
  links,
  resume,
  name,
}: {
  links: NavLink[];
  resume: boolean;
  name: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const pathname = usePathname();
  useEffect(() => {
    if (pathname !== "/") return;
    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting)
            visible.set(entry.target.id, entry.boundingClientRect.top);
          else visible.delete(entry.target.id);
        });
        setActive([...visible].sort((a, b) => a[1] - b[1])[0]?.[0] ?? "");
      },
      { rootMargin: "-18% 0px -57% 0px" },
    );
    for (const { href } of links) {
      if (!href.startsWith("/#")) continue;
      const element = document.getElementById(href.slice(2));
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [links, pathname]);
  const isActive = (href: string) =>
    href.startsWith("/#")
      ? pathname === "/" && href.slice(2) === active
      : pathname === href || pathname.startsWith(href + "/");
  return (
    <header
      className="site-header"
      data-swarm-id="navigation"
      data-swarm-section="intro"
      data-swarm-type="line"
    >
      <div className="shell nav-inner">
        <Link
          href="/"
          className="wordmark"
          aria-label={`${name} home`}
          onClick={() => setOpen(false)}
          data-swarm-id="mark"
          data-swarm-section="intro"
          data-swarm-type="interface"
          data-swarm-dependency="navigation"
        >
          <Monogram />
          <span>{name}</span>
        </Link>
        <nav
          className={`primary-nav ${open ? "is-open" : ""}`}
          aria-label="Main navigation"
          id="main-nav"
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
        >
          {links.map(({ label, href }) => (
            <Link
              href={href}
              key={href}
              aria-current={isActive(href) ? "location" : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
          {resume && (
            <a
              href="/api/resume/download"
              className="mobile-resume"
              onClick={() => setOpen(false)}
            >
              Download résumé <ArrowDownToLine size={15} />
            </a>
          )}
        </nav>
        <div
          className="nav-actions"
          data-swarm-id="nav-controls"
          data-swarm-section="intro"
          data-swarm-type="interface"
          data-swarm-dependency="navigation"
        >
          <ThemeSwitch />
          {resume && (
            <Button asChild className="nav-resume">
              <a href="/api/resume/download">
                <ArrowDownToLine size={14} /> Résumé
              </a>
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="mobile-menu"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="main-nav"
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </Button>
        </div>
      </div>
    </header>
  );
}
