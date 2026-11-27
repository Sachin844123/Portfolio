"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, FileBadge, Swords } from "lucide-react";
import type { RecordData } from "@/lib/schema";
import { challengeCategories } from "@/lib/schema";
import { Button } from "@/components/ui/button";
import { ProjectCard, Tags } from "./portfolio";

export function ProjectArchive({ projects }: { projects: RecordData[] }) {
  const [category, setCategory] = useState("");
  const categories = [
    ...new Set(projects.map((r) => r.category).filter(Boolean)),
  ] as string[];
  const visible = category
    ? projects.filter((r) => r.category === category)
    : projects;
  return (
    <>
      {categories.length > 1 && (
        <div className="filter-bar" aria-label="Project categories">
          {["", ...categories].map((option) => (
            <Button
              key={option}
              aria-pressed={category === option}
              variant={category === option ? "primary" : "outline"}
              onClick={() => setCategory(option)}
            >
              {option || "All projects"}
            </Button>
          ))}
        </div>
      )}
      {visible.length ? (
        <div className="project-grid" data-count={visible.length}>
          {visible.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={projects.indexOf(project)}
            />
          ))}
        </div>
      ) : (
        <p className="empty-state">No projects are available in this view.</p>
      )}
    </>
  );
}

export function EventArchive({
  events,
  certificateIds,
  writeupIds,
}: {
  events: RecordData[];
  certificateIds: string[];
  writeupIds: string[];
}) {
  const [filter, setFilter] = useState({
    year: "",
    category: "",
    type: "",
    achievement: "",
    evidence: "",
  });
  const years = [
    ...new Set(events.map((r) => r.eventDate?.slice(0, 4)).filter(Boolean)),
  ]
    .sort()
    .reverse();
  const categories = [
    ...new Set(events.flatMap((r) => r.categories ?? [])),
  ].sort();
  const achievements = [
    ...new Set(
      events.map((r) => r.achievement ?? r.eventStatus).filter(Boolean),
    ),
  ].sort();
  const types = [
    ...new Set(events.map((r) => r.participationType).filter(Boolean)),
  ];
  const visible = events.filter(
    (r) =>
      (!filter.year || r.eventDate?.startsWith(filter.year)) &&
      (!filter.category || r.categories?.includes(filter.category)) &&
      (!filter.type || r.participationType === filter.type) &&
      (!filter.achievement ||
        (r.achievement ?? r.eventStatus) === filter.achievement) &&
      (!filter.evidence ||
        (filter.evidence === "certificates"
          ? certificateIds
          : writeupIds
        ).includes(r.id)),
  );
  const evidence = [
    ...(certificateIds.length ? ["certificates"] : []),
    ...(writeupIds.length ? ["write-ups"] : []),
  ];
  const options = [
    ["year", "Year", years],
    ["category", "Challenge category", categories],
    ["type", "Participation", types],
    ["achievement", "Achievement", achievements],
    ["evidence", "With supporting records", evidence],
  ] as const;
  return (
    <>
      <div className="category-list" aria-label="CTF challenge categories">
        {challengeCategories.map((item) =>
          categories.includes(item) ? (
            <Button
              key={item}
              variant={filter.category === item ? "primary" : "outline"}
              aria-pressed={filter.category === item}
              onClick={() =>
                setFilter({
                  ...filter,
                  category: filter.category === item ? "" : item,
                })
              }
            >
              {item}
            </Button>
          ) : (
            <span key={item} className="status-tag">
              {item}
            </span>
          ),
        )}
      </div>
      {events.length > 0 && (
        <>
          <div className="event-filters">
            {options.map(
              ([key, label, choices]) =>
                choices.length > 0 && (
                  <label className="field" key={key}>
                    {label}
                    <select
                      value={filter[key]}
                      onChange={(event) =>
                        setFilter({ ...filter, [key]: event.target.value })
                      }
                    >
                      <option value="">All</option>
                      {choices.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                ),
            )}
            <Button
              onClick={() =>
                setFilter({
                  year: "",
                  category: "",
                  type: "",
                  achievement: "",
                  evidence: "",
                })
              }
            >
              Clear filters
            </Button>
          </div>
          {visible.length ? (
            <div className="event-list">
              {visible.map((event) => (
                <article key={event.id} className="event-row">
                  <span className="metadata">
                    {event.eventDate}
                    <br />
                    {event.participationType}
                  </span>
                  <div>
                    <h3>
                      <Link href={`/ctf/events/${event.slug}`}>
                        {event.title}
                      </Link>
                    </h3>
                    <p>
                      {event.organizer}
                      {event.teamName && ` / ${event.teamName}`}
                    </p>
                    <Tags values={event.categories} />
                  </div>
                  <div className="event-flags">
                    {event.rank && (
                      <span className="status-tag">Place {event.rank}</span>
                    )}
                    {certificateIds.includes(event.id) && (
                      <FileBadge
                        size={18}
                        aria-label="Certificates available"
                      />
                    )}
                    {writeupIds.includes(event.id) && (
                      <Swords size={18} aria-label="Write-ups available" />
                    )}
                  </div>
                  <Button asChild size="icon">
                    <Link
                      href={`/ctf/events/${event.slug}`}
                      aria-label={`View ${event.title}`}
                    >
                      <ArrowUpRight size={17} />
                    </Link>
                  </Button>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-state">No events match these filters.</p>
          )}
        </>
      )}
    </>
  );
}
