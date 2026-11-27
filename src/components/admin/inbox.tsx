"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, Mail, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { csvCell } from "@/lib/csv";
import { inquiryCategories, type Contact } from "@/lib/schema";

export function Inbox({ initial }: { initial: Contact[] }) {
  const [messages, setMessages] = useState(initial);
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("active");
  const [date, setDate] = useState("");
  const [active, setActive] = useState<Contact | null>(null);
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let mounted = true;
    const timer = window.setInterval(async () => {
      if (document.hidden) return;
      try {
        const response = await fetch("/api/admin/inbox", { cache: "no-store" });
        if (mounted && response.ok)
          setMessages((await response.json()).records);
      } catch {
        /* Existing messages remain visible during a failed refresh. */
      }
    }, 20_000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, []);

  async function update(ids: string[], patch: Partial<Contact> | null) {
    if (pending || !ids.length) return;
    setPending(true);
    setFeedback("");
    const succeeded: string[] = [];
    try {
      for (const id of ids) {
        const response = await fetch(`/api/admin/inbox/${id}`, {
          method: patch === null ? "DELETE" : "PUT",
          ...(patch === null
            ? {}
            : {
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(patch),
              }),
        });
        if (!response.ok) throw new Error((await response.json()).error);
        succeeded.push(id);
      }
      setFeedback(patch ? "Inbox updated." : "Messages deleted.");
    } catch (error) {
      setFeedback(
        error instanceof Error ? error.message : "Inbox update failed.",
      );
    } finally {
      setMessages((previous) =>
        previous.flatMap((message) =>
          !succeeded.includes(message.id)
            ? [message]
            : patch
              ? [{ ...message, ...patch }]
              : [],
        ),
      );
      setActive((previous) =>
        previous && succeeded.includes(previous.id)
          ? patch
            ? { ...previous, ...patch }
            : null
          : previous,
      );
      if (!patch && active && succeeded.includes(active.id))
        dialog.current?.close();
      setSelected((previous) =>
        previous.filter((id) => !succeeded.includes(id)),
      );
      setPending(false);
    }
  }
  const visible = [...messages]
    .filter(
      (r) =>
        (!category || r.category === category) &&
        (!date || new Date(r.createdAt).toISOString().startsWith(date)) &&
        (status === "all" ||
          (status === "archive"
            ? r.archived
            : !r.archived &&
              (status === "unread"
                ? !r.read
                : status === "starred"
                  ? r.starred
                  : status === "follow-up"
                    ? r.followUp
                    : true))) &&
        [r.subject, r.name, r.email, r.message, r.organization].some((field) =>
          field?.toLowerCase().includes(query.toLowerCase()),
        ),
    )
    .sort((a, b) => b.createdAt - a.createdAt);
  const checked = visible
    .filter((r) => selected.includes(r.id))
    .map((r) => r.id);
  function exportCsv() {
    const columns = [
      "name",
      "email",
      "organization",
      "category",
      "subject",
      "message",
      "createdAt",
      "read",
      "followUp",
      "starred",
      "archived",
      "replied",
      "notes",
    ] as const;
    const records = checked.length
      ? visible.filter((r) => checked.includes(r.id))
      : visible;
    const csv = [
      columns.join(","),
      ...records.map((r) =>
        columns
          .map((field) =>
            csvCell(
              field === "createdAt"
                ? new Date(r[field]).toISOString()
                : r[field],
            ),
          )
          .join(","),
      ),
    ].join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const download = document.createElement("a");
    download.href = url;
    download.download = "portfolio-inquiries.csv";
    download.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <div className="admin-title">
        <div>
          <h1>Contact inbox</h1>
          <p>
            {messages.filter((r) => !r.read && !r.archived).length} unread
            inquiries
          </p>
        </div>
        <Button onClick={exportCsv} disabled={!visible.length}>
          <ArrowDownToLine size={17} /> Export CSV
        </Button>
      </div>
      <div className="admin-filters">
        <label className="field">
          Search messages
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="field">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {[
              ["active", "Active"],
              ["unread", "Unread"],
              ["starred", "Starred"],
              ["follow-up", "Follow-up"],
              ["archive", "Archived"],
              ["all", "All"],
            ].map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {inquiryCategories.map((key) => (
              <option key={key}>{key}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Date (UTC)
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
      </div>
      {checked.length > 0 && (
        <div className="link-group">
          <Button
            disabled={pending}
            onClick={() => update(checked, { read: true })}
          >
            Mark as read
          </Button>
          <Button
            disabled={pending}
            onClick={() => update(checked, { archived: status !== "archive" })}
          >
            {status === "archive" ? "Restore" : "Archive"}
          </Button>
          <Button
            disabled={pending}
            onClick={() => {
              if (
                window.confirm(
                  `Permanently delete ${checked.length} selected messages?`,
                )
              )
                void update(checked, null);
            }}
          >
            Delete selected
          </Button>
        </div>
      )}
      {feedback && (
        <p role="status" className="admin-feedback">
          {feedback}
        </p>
      )}
      {visible.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    aria-label="Select all visible messages"
                    checked={checked.length === visible.length}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked ? visible.map((r) => r.id) : [],
                      )
                    }
                  />
                </th>
                <th>Sender</th>
                <th>Subject</th>
                <th>Category</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((message) => (
                <tr key={message.id} data-unread={!message.read}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Select ${message.subject}`}
                      checked={selected.includes(message.id)}
                      onChange={(e) =>
                        setSelected(
                          e.target.checked
                            ? [...selected, message.id]
                            : selected.filter((id) => id !== message.id),
                        )
                      }
                    />
                  </td>
                  <td>{message.name}</td>
                  <td>
                    <button
                      type="button"
                      className="table-title"
                      onClick={() => {
                        setActive(message);
                        setNotes(message.notes ?? "");
                        setFeedback("");
                        dialog.current?.showModal();
                        if (!message.read)
                          void update([message.id], { read: true });
                      }}
                    >
                      {message.starred ? "★ " : ""}
                      {message.subject}
                    </button>
                  </td>
                  <td>{message.category}</td>
                  <td className="metadata">
                    {new Date(message.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty-state">
          {messages.length
            ? "No messages match this view."
            : "No inquiries yet."}
        </p>
      )}
      <dialog
        className="admin-dialog"
        ref={dialog}
        aria-labelledby="message-title"
      >
        {active && (
          <>
            <div className="viewer-header">
              <div>
                <span className="metadata">{active.category}</span>
                <h2 id="message-title">{active.subject}</h2>
              </div>
              <Button
                size="icon"
                variant="ghost"
                aria-label="Close message"
                onClick={() => dialog.current?.close()}
              >
                <X size={19} />
              </Button>
            </div>
            <div className="editor-form">
              <p>
                <strong>{active.name}</strong> · {active.email}
                {active.organization && ` · ${active.organization}`}
              </p>
              <p className="inbox-message">{active.message}</p>
              <div className="link-group">
                <Button asChild>
                  <a
                    href={`mailto:${active.email}?subject=${encodeURIComponent("Re: " + active.subject)}`}
                  >
                    <Mail size={15} /> Open email reply
                  </a>
                </Button>
                {(
                  [
                    ["read", "Mark unread", "Mark read"],
                    ["starred", "Remove star", "Star"],
                    ["followUp", "Clear follow-up", "Follow up"],
                    ["replied", "Clear replied", "Mark replied"],
                    ["archived", "Restore", "Archive"],
                  ] as const
                ).map(([field, on, off]) => (
                  <Button
                    key={field}
                    disabled={pending}
                    onClick={() =>
                      update([active.id], { [field]: !active[field] })
                    }
                  >
                    {active[field] ? on : off}
                  </Button>
                ))}
              </div>
              <label className="field">
                Private notes
                <textarea
                  rows={4}
                  maxLength={4000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </label>
              <div className="editor-actions">
                <Button
                  disabled={pending}
                  variant="primary"
                  onClick={() => update([active.id], { notes })}
                >
                  Save notes
                </Button>
                <Button
                  disabled={pending}
                  onClick={() => {
                    if (window.confirm("Permanently delete this message?"))
                      void update([active.id], null);
                  }}
                >
                  Delete message
                </Button>
              </div>
              {feedback && <p role="status">{feedback}</p>}
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
