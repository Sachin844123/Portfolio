"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Copy, Eye, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SafeMarkdown } from "@/components/public/markdown";
import {
  assetFields,
  challengeCategories,
  modules,
  sections,
  singleton,
  type Collection,
  type Field,
  type RecordData,
} from "@/lib/schema";

const lists = new Set([
  "technologies",
  "categories",
  "skills",
  "tools",
  "references",
  "screenshots",
  "features",
  "challenges",
  "securityConsiderations",
  "results",
  "lessonsLearned",
  "sectionOrder",
  "hiddenSections",
]);
const long = new Set([
  "summary",
  "description",
  "problem",
  "solution",
  "architecture",
  "contribution",
  "solveSummary",
  "content",
  "metaDescription",
]);
const numbers = new Set([
  "year",
  "rank",
  "totalTeams",
  "points",
  "challengesSolved",
  "sortOrder",
]);
const booleans = new Set(["featured", "analyticsEnabled", "privacyReviewed"]);
const choices: Partial<Record<Field, readonly string[]>> = {
  publicationStatus: ["draft", "published"],
  participationType: ["individual", "team"],
  certificateType: [
    "participation",
    "achievement",
    "winner",
    "finalist",
    "qualification",
    "completion",
  ],
  eventStatus: [
    "Participated",
    "Completed",
    "Qualified",
    "Finalist",
    "Winner",
    "Upcoming",
  ],
  completionStatus: ["Completed", "In progress", "Expired"],
};
const labels: Partial<Record<Field, string>> = {
  eventId: "Associated CTF event",
  privacyReviewed: "Public release and privacy reviewed",
  pdfUrl: "PDF URL",
  ctfTimeUrl: "CTFtime URL",
  content: "Markdown content",
  sortOrder: "Display order",
};
const pretty = (field: Field) =>
  labels[field] ??
  field
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (char) => char.toUpperCase())
    .replace(/ Url$/, " URL");
const slugify = (title: string) =>
  title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 90);
type Values = Partial<Record<Field, unknown>>;
function recordValues(kind: Collection, record?: RecordData): Values {
  if (!record)
    return {
      title: "",
      publicationStatus: "draft",
      sortOrder: 0,
      featured: false,
    };
  return Object.fromEntries(
    modules[kind].fields
      .filter((key) => record[key] !== undefined)
      .map((key) => [key, record[key]]),
  );
}
function serial(values: Values) {
  return Object.fromEntries(
    Object.entries(values)
      .map(([field, value]) => [
        field,
        Array.isArray(value)
          ? value.map((item) => String(item).trim()).filter(Boolean)
          : value,
      ])
      .filter(
        ([, value]) =>
          value !== "" &&
          value !== undefined &&
          (!Array.isArray(value) || value.length > 0),
      ),
  );
}
function action(kind: Collection, id: string) {
  return `/api/admin/${kind}/${id}`;
}

export function CollectionEditor({
  kind,
  initial,
  events,
}: {
  kind: Collection;
  initial: RecordData[];
  events: RecordData[];
}) {
  const definition = modules[kind];
  const [records, setRecords] = useState(initial);
  const [values, setValues] = useState<Values>({});
  const [original, setOriginal] = useState<Values>({});
  const [record, setRecord] = useState<RecordData | null>(null);
  const [target, setTarget] = useState<RecordData | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [issues, setIssues] = useState<Partial<Record<Field, string[]>>>({});
  const [preview, setPreview] = useState(false);
  const editor = useRef<HTMLDialogElement>(null);
  const confirmation = useRef<HTMLDialogElement>(null);
  const dirty = JSON.stringify(values) !== JSON.stringify(original);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function refresh() {
    const response = await fetch(`/api/admin/${kind}`, { cache: "no-store" });
    if (!response.ok)
      throw new Error("Changes saved. Reload to refresh the list.");
    setRecords((await response.json()).records);
  }
  function begin(item?: RecordData, duplicate = false) {
    setError("");
    setIssues({});
    setNotice("");
    setPreview(false);
    const next = recordValues(kind, item);
    if (duplicate) {
      next.title = `${item!.title} (copy)`;
      next.publicationStatus = "draft";
      next.slug = item!.slug ? `${item!.slug.slice(0, 84)}-copy` : undefined;
    }
    setRecord(duplicate ? null : (item ?? null));
    setValues(next);
    setOriginal(next);
    editor.current?.showModal();
  }
  function closeEditor() {
    if (pending || (dirty && !window.confirm("Discard unsaved changes?")))
      return;
    setValues(original);
    setError("");
    editor.current?.close();
  }
  const visible = records.filter(
    (item) =>
      (!filter || item.publicationStatus === filter) &&
      [item.title, item.slug, item.category, item.issuer].some((value) =>
        value?.toLowerCase().includes(query.toLowerCase()),
      ),
  );
  return (
    <>
      <div className="admin-title">
        <div>
          <h1>{definition.label}</h1>
          <p>
            {records.length} {records.length === 1 ? "record" : "records"}
          </p>
        </div>
        {(!singleton.has(kind) || !records.length) && (
          <Button variant="primary" onClick={() => begin()}>
            <Plus size={16} /> Add record
          </Button>
        )}
      </div>
      <div className="admin-filters">
        <label className="field">
          Search {definition.label.toLowerCase()}
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="field">
          Publication status
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </label>
      </div>
      {notice && (
        <p role="status" className="success-text">
          {notice}
        </p>
      )}
      {visible.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Status</th>
                <th>Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.id}>
                  <td>
                    <button
                      type="button"
                      className="table-title"
                      onClick={() => begin(item)}
                    >
                      {item.title}
                    </button>
                  </td>
                  <td>
                    <span className="status-tag">{item.publicationStatus}</span>
                  </td>
                  <td className="metadata">
                    {new Date(item.updatedAt).toLocaleDateString()}
                  </td>
                  <td>
                    <div className="table-actions">
                      <Button onClick={() => begin(item)}>Edit</Button>
                      {!singleton.has(kind) && (
                        <Button
                          size="icon"
                          aria-label={`Duplicate ${item.title}`}
                          onClick={() => begin(item, true)}
                        >
                          <Copy size={15} />
                        </Button>
                      )}
                      <Button
                        size="icon"
                        aria-label={`Delete ${item.title}`}
                        onClick={() => {
                          setTarget(item);
                          setError("");
                          setNotice("");
                          confirmation.current?.showModal();
                        }}
                      >
                        <Trash2 size={15} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty-state">
          {records.length
            ? "No records match your search."
            : "No records yet. Add a record to get started."}
        </p>
      )}
      <dialog
        className="admin-dialog"
        ref={editor}
        aria-labelledby="editor-title"
        onCancel={(event) => {
          event.preventDefault();
          closeEditor();
        }}
      >
        <div className="viewer-header">
          <h2 id="editor-title">{record ? "Edit record" : "Add record"}</h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close editor"
            onClick={closeEditor}
          >
            <X size={19} />
          </Button>
        </div>
        <form
          className="editor-form"
          onSubmit={async (event) => {
            event.preventDefault();
            if (pending) return;
            setPending(true);
            setError("");
            setIssues({});
            try {
              const id =
                record?.id ??
                (singleton.has(kind) ? "main" : crypto.randomUUID());
              const response = await fetch(action(kind, id), {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  expected: record?.updatedAt ?? null,
                  data: serial(values),
                }),
              });
              const body = await response.json();
              if (!response.ok) {
                setIssues(body.issues ?? {});
                throw new Error(body.error);
              }
              setOriginal(values);
              await refresh();
              editor.current?.close();
              setNotice("Record saved.");
            } catch (reason) {
              setError(
                reason instanceof Error
                  ? reason.message
                  : "The record could not be saved.",
              );
            } finally {
              setPending(false);
            }
          }}
        >
          <div className="form-grid">
            {definition.fields.map((field) => {
              const value = values[field];
              const set = (next: unknown) =>
                setValues((prior) => ({ ...prior, [field]: next }));
              const flags = {
                "aria-invalid": Boolean(issues[field]),
                "aria-describedby": issues[field]
                  ? `issue-${field}`
                  : undefined,
              };
              const error = issues[field] && (
                <span className="error-text" id={`issue-${field}`}>
                  {issues[field]?.[0]}
                </span>
              );
              if (booleans.has(field))
                return (
                  <label className="check wide" key={field}>
                    <input
                      type="checkbox"
                      checked={value === true}
                      onChange={(event) => set(event.target.checked)}
                      {...flags}
                    />
                    <span>
                      {pretty(field)}
                      {field === "privacyReviewed" && (
                        <small className="field-help">
                          {" "}
                          Review media and confirm permission before publishing.
                        </small>
                      )}
                      {error}
                    </span>
                  </label>
                );
              if (field === "eventId" || choices[field])
                return (
                  <label className="field" key={field}>
                    {pretty(field)}
                    <select
                      value={String(value ?? "")}
                      onChange={(event) => set(event.target.value)}
                      {...flags}
                    >
                      {field !== "publicationStatus" && (
                        <option value="">Choose an option</option>
                      )}
                      {field === "eventId"
                        ? events.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.title} ({item.publicationStatus})
                            </option>
                          ))
                        : choices[field]?.map((item) => (
                            <option key={item}>{item}</option>
                          ))}
                    </select>
                    {error}
                  </label>
                );
              if (long.has(field))
                return (
                  <label className="field wide" key={field}>
                    {pretty(field)}
                    <textarea
                      value={String(value ?? "")}
                      rows={field === "content" ? 12 : 4}
                      onChange={(event) => set(event.target.value)}
                      {...flags}
                    />
                    {error}
                  </label>
                );
              if (lists.has(field))
                return (
                  <ListField
                    key={field}
                    field={field}
                    value={Array.isArray(value) ? (value as string[]) : []}
                    onChange={set}
                    error={error}
                    {...flags}
                  />
                );
              return (
                <div className="editor-field" key={field}>
                  <label className="field">
                    {pretty(field)}
                    <input
                      type={
                        numbers.has(field)
                          ? "number"
                          : field.toLowerCase().endsWith("date")
                            ? "date"
                            : field === "email"
                              ? "email"
                              : "text"
                      }
                      required={field === "title"}
                      value={String(value ?? "")}
                      onChange={(event) =>
                        set(
                          numbers.has(field) && event.target.value
                            ? Number(event.target.value)
                            : event.target.value,
                        )
                      }
                      {...flags}
                    />
                    {error}
                  </label>
                  {field === "slug" && (
                    <button
                      className="inline-link"
                      type="button"
                      onClick={() => set(slugify(String(values.title ?? "")))}
                    >
                      Generate from title
                    </button>
                  )}
                  {assetFields.has(field) && (
                    <small className="field-help">
                      Trusted HTTPS or local public asset path.
                    </small>
                  )}
                </div>
              );
            })}
          </div>
          {preview && (
            <div className="preview-box">
              <h3>{String(values.title || "Untitled record")}</h3>
              {values.summary ? <p>{String(values.summary)}</p> : null}
              {values.description ? <p>{String(values.description)}</p> : null}
              {values.content ? (
                <SafeMarkdown content={String(values.content)} />
              ) : null}
            </div>
          )}
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          <div className="editor-actions">
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? "Saving…" : "Save record"}
            </Button>
            <Button onClick={() => setPreview(!preview)} type="button">
              <Eye size={15} /> {preview ? "Hide preview" : "Preview"}
            </Button>
            {record?.slug &&
              record.publicationStatus === "published" &&
              ["projects", "events", "writeups"].includes(kind) && (
                <Button asChild>
                  <Link
                    target="_blank"
                    href={
                      kind === "projects"
                        ? `/projects/${record.slug}`
                        : `/ctf/${kind}/${record.slug}`
                    }
                  >
                    Open public page
                  </Link>
                </Button>
              )}
          </div>
        </form>
      </dialog>
      <dialog
        className="admin-dialog confirm-dialog"
        ref={confirmation}
        aria-labelledby="delete-title"
      >
        <div className="viewer-header">
          <h2 id="delete-title">Delete record</h2>
          <Button
            aria-label="Cancel deletion"
            variant="ghost"
            size="icon"
            onClick={() => confirmation.current?.close()}
          >
            <X size={19} />
          </Button>
        </div>
        {target && (
          <form
            className="editor-form"
            onSubmit={async (event) => {
              event.preventDefault();
              setPending(true);
              setError("");
              const form = new FormData(event.currentTarget);
              try {
                const response = await fetch(action(kind, target.id), {
                  method: "DELETE",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    expected: target.updatedAt,
                    cascade: form.get("cascade") || undefined,
                    target: form.get("target") || undefined,
                  }),
                });
                const body = await response.json();
                if (!response.ok) throw new Error(body.error);
                await refresh();
                confirmation.current?.close();
                setNotice("Record deleted.");
              } catch (reason) {
                setError(
                  reason instanceof Error
                    ? reason.message
                    : "The record could not be deleted.",
                );
              } finally {
                setPending(false);
              }
            }}
          >
            <p>
              Delete <strong>{target.title}</strong>?
            </p>
            {kind === "events" && (
              <>
                <label className="field">
                  Related certificates and write-ups
                  <select name="cascade" defaultValue="">
                    <option value="">
                      Choose how to handle related records
                    </option>
                    <option value="archive">
                      Preserve as unpublished, detached records
                    </option>
                    <option value="reassign">Reassign to another event</option>
                    <option value="delete">Delete related records</option>
                  </select>
                </label>
                <label className="field">
                  Reassignment event
                  <select name="target">
                    <option value="">Choose a different event</option>
                    {records
                      .filter((item) => item.id !== target.id)
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title}
                        </option>
                      ))}
                  </select>
                </label>
              </>
            )}
            {error && (
              <p role="alert" className="error-text">
                {error}
              </p>
            )}
            <div className="editor-actions">
              <Button type="submit" variant="primary" disabled={pending}>
                Delete record
              </Button>
              <Button
                type="button"
                onClick={() => confirmation.current?.close()}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}

function ListField({
  field,
  value,
  onChange,
  error,
  ...aria
}: {
  field: Field;
  value: string[];
  onChange: (value: unknown) => void;
  error: React.ReactNode;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
}) {
  const hints =
    field === "categories"
      ? challengeCategories.join(", ")
      : field === "sectionOrder" || field === "hiddenSections"
        ? sections.join(", ")
        : "";
  return (
    <label className="field wide">
      {pretty(field)}{" "}
      <small className="field-help">One item per line. {hints}</small>
      <textarea
        rows={3}
        value={value.join("\n")}
        onChange={(event) => onChange(event.target.value.split("\n"))}
        {...aria}
      />
      {error}
    </label>
  );
}
