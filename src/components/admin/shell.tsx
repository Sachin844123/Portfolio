"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Command, LogOut, PanelLeft, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeSwitch } from "@/components/public/theme";
import { Monogram } from "@/components/public/navigation";

const base = "/user/who/admin";
export const adminPaths = [
  ["", "Overview"],
  ["inbox", "Contact inbox"],
  ["projects", "Projects"],
  ["ctf/events", "CTF events"],
  ["ctf/certificates", "CTF certificates"],
  ["ctf/writeups", "CTF write-ups"],
  ["ctf/profiles", "CTF profiles"],
  ["certifications", "Professional credentials"],
  ["skills", "Skills"],
  ["experience", "Experience"],
  ["achievements", "Research and achievements"],
  ["education", "Education"],
  ["profile", "Profile"],
  ["social-links", "Social links"],
  ["resume", "Résumé manager"],
  ["settings", "Website settings"],
  ["analytics", "Analytics"],
  ["security", "Security and activity"],
] as const;
export function AdminShell({
  path,
  children,
}: {
  path: string;
  children: React.ReactNode;
}) {
  const [sidebar, setSidebar] = useState(true);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const palette = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const open = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k" &&
        !palette.current?.open
      ) {
        event.preventDefault();
        palette.current?.showModal();
      }
    };
    window.addEventListener("keydown", open);
    return () => window.removeEventListener("keydown", open);
  }, []);
  return (
    <div className={`admin-shell ${sidebar ? "sidebar-open" : ""}`}>
      <a className="skip-link" href="#admin-main">
        Skip to content
      </a>
      <header className="admin-top">
        <div>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Toggle sidebar"
            aria-expanded={sidebar}
            aria-controls="admin-nav"
            onClick={() => setSidebar(!sidebar)}
          >
            <PanelLeft size={19} />
          </Button>
          <Link href={base} className="wordmark">
            <Monogram /> SS / Control Room
          </Link>
        </div>
        <div>
          <Button
            onClick={() => palette.current?.showModal()}
            aria-label="Search dashboard"
          >
            <Search size={15} />
            <span className="admin-search-label">Search</span>
            <kbd>
              <Command size={11} /> K
            </kbd>
          </Button>
          <ThemeSwitch />
          <Button
            size="icon"
            variant="ghost"
            aria-label="Sign out"
            onClick={async () => {
              try {
                const response = await fetch("/api/auth/session", {
                  method: "DELETE",
                });
                if (!response.ok) throw new Error();
                window.location.replace(base);
              } catch {
                setError("Sign-out failed. Try again.");
              }
            }}
          >
            <LogOut size={18} />
          </Button>
        </div>
      </header>
      <nav className="admin-nav" aria-label="Admin navigation" id="admin-nav">
        {adminPaths.map(([slug, label]) => (
          <Link
            key={slug}
            href={base + (slug ? `/${slug}` : "")}
            aria-current={path === slug ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      <main className="admin-main" id="admin-main">
        {error && (
          <p role="alert" className="error-text">
            {error}
          </p>
        )}
        {children}
      </main>
      <dialog
        className="admin-dialog palette"
        ref={palette}
        aria-labelledby="palette-title"
      >
        <div className="viewer-header">
          <h2 id="palette-title">Find a dashboard section</h2>
          <Button
            aria-label="Close search"
            variant="ghost"
            size="icon"
            onClick={() => palette.current?.close()}
          >
            <X size={19} />
          </Button>
        </div>
        <label className="field palette-input">
          Search
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <nav aria-label="Search results">
          {adminPaths
            .filter(([, title]) =>
              title.toLowerCase().includes(query.toLowerCase()),
            )
            .map(([slug, title]) => (
              <Link
                key={slug}
                href={base + (slug ? `/${slug}` : "")}
                onClick={() => palette.current?.close()}
              >
                {title}
              </Link>
            ))}
        </nav>
      </dialog>
    </div>
  );
}
