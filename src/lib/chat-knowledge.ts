import "server-only";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { extractText } from "unpdf";
import { publicContent } from "./repository";
import {
  collections,
  modules,
  type Collection,
  type RecordData,
} from "./schema";

type Source = { title: string; href: string; text: string };
const sections: Partial<Record<Collection, string>> = {
  profile: "about",
  skills: "expertise",
  experience: "experience",
  education: "education",
  credentials: "credentials",
  achievements: "research",
  socialLinks: "contact",
};
const omit = new Set([
  "sortOrder",
  "featured",
  "privacyReviewed",
  "publicationStatus",
  "title",
  "slug",
  "thumbnailUrl",
  "coverImageUrl",
  "logoUrl",
  "imageUrl",
  "screenshots",
  "pdfUrl",
]);
let cachedResume: { version: string; text: string } | undefined;

async function resumeText(record: RecordData) {
  if (!record.pdfUrl || !/^\/resume\/[\w-]+\.pdf$/.test(record.pdfUrl))
    return "";
  const path = join(process.cwd(), "public", record.pdfUrl.slice(1));
  const { size, mtimeMs } = await stat(path);
  if (size > 8_000_000) return "";
  const version = `${path}:${size}:${mtimeMs}`;
  if (cachedResume?.version === version) return cachedResume.text;
  const { text } = await extractText(new Uint8Array(await readFile(path)), {
    mergePages: true,
  });
  cachedResume = { version, text: text.trim() };
  return cachedResume.text;
}

function sourceLink(collection: Collection, record: RecordData) {
  if (collection === "projects")
    return record.slug ? `/projects/${record.slug}` : "/projects";
  if (collection === "events" && record.slug)
    return `/ctf/events/${record.slug}`;
  if (collection === "writeups" && record.slug)
    return `/ctf/writeups/${record.slug}`;
  if (collection === "socialLinks" && record.profileUrl)
    return record.profileUrl;
  return sections[collection] ? `/#${sections[collection]}` : "/ctf";
}

export async function chatKnowledge(question: string) {
  const data = await publicContent();
  const hidden = new Set(data.settings[0]?.hiddenSections);
  const sources: Source[] = [];
  for (const collection of collections) {
    if (
      collection === "settings" ||
      collection === "resume" ||
      hidden.has(sections[collection] ?? collection)
    )
      continue;
    for (const row of data[collection]) {
      const facts = modules[collection].fields.flatMap((field) => {
        const value = row[field];
        return omit.has(field) || value == null
          ? []
          : [`${field}: ${Array.isArray(value) ? value.join(", ") : value}`];
      });
      sources.push({
        title: row.title,
        href: sourceLink(collection, row),
        text: [modules[collection].label, ...facts].join("\n"),
      });
    }
  }
  const resume = data.resume[0];
  if (resume?.privacyReviewed && resume.pdfUrl) {
    const text = await resumeText(resume).catch(() => "");
    for (const section of text.split(/\n(?=[A-Z][A-Z &]{4,}\r?\n)/)) {
      sources.push({
        title: "Public résumé",
        href: "/api/resume/download",
        text: section || "The public résumé is available for download.",
      });
    }
  }
  // Fit larger portfolios into the prompt, prioritizing details mentioned in this exchange.
  const stop = new Set(
    "sachin singh portfolio about what which where when how does has his the and with from tell you can list that this are".split(
      " ",
    ),
  );
  const terms = [
    ...new Set(question.toLowerCase().match(/[\p{L}\p{N}+#]{3,}/gu)),
  ]
    .filter((word) => !stop.has(word))
    .map((word) => (word === "resume" ? "résumé" : word));
  const score = (source: Source) => {
    const heading = source.text.split("\n", 1)[0].toLowerCase();
    const title = source.title.toLowerCase();
    const text = source.text.toLowerCase();
    return terms.reduce(
      (sum, term) =>
        sum +
        (title.includes(term) ? 4 : 0) +
        (heading.includes(term) ? 3 : 0) +
        Number(text.includes(term)),
      0,
    );
  };
  const ranked = sources
    .map((source) => ({ source, score: score(source) }))
    .sort((a, b) => b.score - a.score);
  // Merge related excerpts so that each document has one citation.
  let remaining = 5200;
  const selected = new Map<string, Source>();
  for (const { source } of ranked) {
    if (remaining < 200) break;
    const key = JSON.stringify([source.href, source.title]);
    const existing = selected.get(key);
    const text = source.text.slice(0, Math.min(remaining, 1800));
    if (existing) existing.text += "\n" + text;
    else selected.set(key, { ...source, text });
    remaining -= text.length + source.title.length + 60;
  }
  return [...selected.values()];
}
