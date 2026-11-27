import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { currentAdmin } from "@/lib/auth";
import { database } from "@/lib/firebase";
import { adminContent } from "@/lib/repository";
import type { Collection, Contact } from "@/lib/schema";
import { AdminLogin } from "@/components/admin/login";
import { AdminShell } from "@/components/admin/shell";
import { CollectionEditor } from "@/components/admin/editor";
import { Inbox } from "@/components/admin/inbox";

export const metadata: Metadata = {
  title: "Control Room",
  robots: { index: false, follow: false },
};
const mappings: Record<string, Collection> = {
  projects: "projects",
  "ctf/events": "events",
  "ctf/certificates": "certificates",
  "ctf/writeups": "writeups",
  "ctf/profiles": "platforms",
  certifications: "credentials",
  skills: "skills",
  experience: "experience",
  achievements: "achievements",
  education: "education",
  profile: "profile",
  "social-links": "socialLinks",
  resume: "resume",
  settings: "settings",
};
type Audit = {
  uid: string;
  action: string;
  subject: string;
  createdAt: number;
};
const privateRef = (path: string) =>
  database().ref(`portfolio/private/${path}`);
async function listPrivate<T>(path: string, limit: number) {
  const result = await privateRef(path)
    .orderByChild("createdAt")
    .limitToLast(limit)
    .get();
  return (Object.values(result.val() ?? {}) as T[]).reverse();
}

export default async function AdminPage({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const path = (await params).path?.join("/") ?? "";
  const user = await currentAdmin();
  if (!user) {
    if (path) redirect("/user/who/admin");
    return <AdminLogin />;
  }
  const collection = Object.hasOwn(mappings, path) ? mappings[path] : undefined;
  if (
    !collection &&
    !["", "inbox", "analytics", "security", "ctf"].includes(path)
  )
    notFound();
  const content = await renderSection(path, collection).catch(() => (
    <>
      <h1>Firebase is unavailable</h1>
      <p role="alert" className="empty-state">
        Check the database connection and reload this page.
      </p>
    </>
  ));
  return <AdminShell path={path}>{content}</AdminShell>;
}

async function renderSection(path: string, collection?: Collection) {
  let content: React.ReactNode;
  if (collection) {
    const [records, events] = await Promise.all([
      adminContent(collection),
      ["certificates", "writeups"].includes(collection)
        ? adminContent("events")
        : Promise.resolve([]),
    ]);
    content = (
      <CollectionEditor
        key={collection}
        kind={collection}
        initial={records}
        events={events}
      />
    );
  } else if (path === "inbox")
    content = <Inbox initial={await listPrivate<Contact>("contacts", 500)} />;
  else if (path === "analytics") {
    const data = (
      await privateRef("analytics").limitToLast(30).get()
    ).val() as Record<string, Record<string, number>> | null;
    const totals: Record<string, number> = {};
    for (const day of Object.values(data ?? {}))
      for (const [name, count] of Object.entries(day))
        totals[name] = (totals[name] ?? 0) + count;
    content = (
      <>
        <div className="admin-title">
          <div>
            <h1>Analytics</h1>
            <p>Aggregate activity across the 30 most recent days with data.</p>
          </div>
        </div>
        {Object.keys(totals).length ? (
          <div className="dashboard-grid">
            {Object.entries(totals).map(([name, count]) => (
              <div key={name}>
                <span>{name.replaceAll("-", " ")}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-state">
            No analytics have been recorded. Analytics can be enabled in Website
            settings.
          </p>
        )}
      </>
    );
  } else if (path === "security") {
    content = (
      <>
        <div className="admin-title">
          <div>
            <h1>Security and activity</h1>
            <p>Recent administrative content and inbox changes.</p>
          </div>
        </div>
        <AuditRows entries={await listPrivate<Audit>("auditLogs", 30)} />
      </>
    );
  } else {
    const [
      contacts,
      projects,
      events,
      certificates,
      writeups,
      credentials,
      audit,
    ] = await Promise.all([
      listPrivate<Contact>("contacts", 500),
      adminContent("projects"),
      adminContent("events"),
      adminContent("certificates"),
      adminContent("writeups"),
      adminContent("credentials"),
      listPrivate<Audit>("auditLogs", 5),
    ]);
    const stats = [
      ...(!path
        ? [
            ["Inquiries (latest 500)", contacts.length],
            [
              "Unread inquiries",
              contacts.filter((item) => !item.read && !item.archived).length,
            ],
            [
              "Follow-up",
              contacts.filter((item) => item.followUp && !item.archived).length,
            ],
            [
              "Published projects",
              projects.filter((item) => item.publicationStatus === "published")
                .length,
            ],
            [
              "Draft projects",
              projects.filter((item) => item.publicationStatus === "draft")
                .length,
            ],
            ["Professional credentials", credentials.length],
          ]
        : []),
      ["CTF events", events.length],
      ["CTF certificates", certificates.length],
      [
        "Published write-ups",
        writeups.filter((item) => item.publicationStatus === "published")
          .length,
      ],
    ];
    const recent = [
      ...projects,
      ...events,
      ...certificates,
      ...writeups,
      ...credentials,
    ]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 5);
    content = (
      <>
        <div className="admin-title">
          <div>
            <h1>{path ? "CTF overview" : "Overview"}</h1>
            <p>Portfolio activity and publication status.</p>
          </div>
        </div>
        <div className="dashboard-grid">
          {stats.map(([name, count]) => (
            <div key={name}>
              <span>{name}</span>
              <strong>{count}</strong>
            </div>
          ))}
        </div>
        <div className="dashboard-recent">
          <section>
            <h2>Recent content updates</h2>
            {recent.length ? (
              <ul>
                {recent.map((item) => (
                  <li key={item.id}>
                    <span>{item.title}</span>
                    <span className="metadata">
                      {new Date(item.updatedAt).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No content updates.</p>
            )}
          </section>
          <section>
            <h2>Recent inquiries</h2>
            {contacts.length ? (
              <ul>
                {contacts.slice(0, 5).map((item) => (
                  <li key={item.id}>
                    <Link href="/user/who/admin/inbox">{item.subject}</Link>
                    <span className="metadata">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No inquiries yet.</p>
            )}
          </section>
        </div>
        <section className="archive-section">
          <h2>Recent administrative actions</h2>
          <AuditRows entries={audit} />
        </section>
      </>
    );
  }
  return content;
}

function AuditRows({ entries }: { entries: Audit[] }) {
  return entries.length ? (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Action</th>
            <th>Record</th>
            <th>When</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, i) => (
            <tr key={i}>
              <td>{entry.action}</td>
              <td>{entry.subject}</td>
              <td className="metadata">
                {new Date(entry.createdAt).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="empty-state">No administrative changes have been recorded.</p>
  );
}
