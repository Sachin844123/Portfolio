import "server-only";
import { cache } from "react";
import seed from "@/content/seed.json";
import { database, firebaseConfigured, transactionOnCurrent } from "./firebase";
import {
  collections,
  type Collection,
  type EditableRecord,
  type RecordData,
  singleton,
  storedSchema,
} from "./schema";
import { HttpError } from "./security";

type Records = Partial<Record<Collection, Record<string, RecordData>>>;
type Content = { initialized?: boolean; public?: Records; drafts?: Records };
const root = "portfolio/content";
const databaseRoot = () => database().ref(root);
export const contentCollections = collections;
export const publicSeed = seed as unknown as Records;
const readContent = cache(async () => {
  const snapshot = await databaseRoot().get();
  return snapshot.val() as Content | null;
});

export function ordered(
  value: Record<string, RecordData> | undefined,
): RecordData[] {
  return Object.values(value ?? {})
    .flatMap((record) => {
      const parsed = storedSchema.safeParse(record);
      return parsed.success ? [parsed.data] : [];
    })
    .sort(
      (a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title),
    );
}

export const publicContent = cache(async () => {
  let data = publicSeed;
  if (firebaseConfigured()) {
    try {
      const snapshot = await databaseRoot().child("public").get();
      const marker = snapshot.child("_initialized").val();
      if (marker === true) data = snapshot.val() as Records;
    } catch {
      data = {};
    }
  }
  return Object.fromEntries(
    collections.map((collection) => [
      collection,
      ordered(data[collection]).filter(
        (record) => record.publicationStatus === "published",
      ),
    ]),
  ) as Record<Collection, RecordData[]>;
});

export async function adminContent(collection: Collection) {
  const data = await readContent();
  return ordered({
    ...data?.public?.[collection],
    ...data?.drafts?.[collection],
  });
}
export async function audit(uid: string, action: string, subject: string) {
  try {
    await database()
      .ref("portfolio/private/auditLogs")
      .push({ uid, action, subject, createdAt: Date.now() });
  } catch {
    console.error("Administrative audit write failed.");
  }
}

function withStores(state: Content | null) {
  return {
    initialized: true,
    public: state?.public ?? {},
    drafts: state?.drafts ?? {},
  };
}
function getRecord(state: Content, collection: Collection, id: string) {
  return state.drafts?.[collection]?.[id] ?? state.public?.[collection]?.[id];
}
function relatedRecords(state: Content, id: string) {
  return (["certificates", "writeups"] as const).flatMap((collection) =>
    (["public", "drafts"] as const).flatMap((store) =>
      Object.values(state[store]?.[collection] ?? {})
        .filter((record) => record.eventId === id)
        .map((record) => ({ collection, store, record })),
    ),
  );
}

export async function saveRecord(
  collection: Collection,
  id: string,
  data: EditableRecord,
  expected: number | null,
  uid: string,
) {
  const ref = databaseRoot();
  const timestamp = Date.now();
  let error = new HttpError(409, "The record changed. Reload and try again.");
  if (singleton.has(collection) && id !== "main")
    throw new HttpError(400, "Singleton record ID must be main.");
  const result = await transactionOnCurrent<Content>(ref, (before) => {
    const state = withStores(before);
    if (!before?.initialized) {
      error = new HttpError(409, "Seed the portfolio before editing content.");
      return;
    }
    const old = getRecord(state, collection, id);
    if ((old?.updatedAt ?? null) !== expected) {
      error = new HttpError(409, "The record changed. Reload and try again.");
      return;
    }
    if (
      data.slug &&
      [
        ...Object.values(state.public[collection] ?? {}),
        ...Object.values(state.drafts[collection] ?? {}),
      ].some((record) => record.id !== id && record.slug === data.slug)
    ) {
      error = new HttpError(409, "That slug is already in use.");
      return;
    }
    if (
      data.eventId &&
      (!getRecord(state, "events", data.eventId) ||
        (data.publicationStatus === "published" &&
          !state.public.events?.[data.eventId]))
    ) {
      error = new HttpError(
        409,
        "Choose an event available for this publication status.",
      );
      return;
    }
    if (
      collection === "events" &&
      data.publicationStatus === "draft" &&
      relatedRecords(state, id).some((item) => item.store === "public")
    ) {
      error = new HttpError(
        409,
        "Unpublish associated certificates and write-ups first.",
      );
      return;
    }
    const record: RecordData = {
      ...data,
      featured: data.featured ?? false,
      sortOrder: data.sortOrder ?? 0,
      publicationStatus: data.publicationStatus ?? "draft",
      id,
      createdAt: old?.createdAt ?? timestamp,
      updatedAt: Math.max(timestamp, (old?.updatedAt ?? 0) + 1),
    };
    if (record.publicationStatus === "published")
      record.publishedAt = old?.publishedAt ?? timestamp;
    const nextStore =
      record.publicationStatus === "published" ? "public" : "drafts";
    const previousStore = nextStore === "public" ? "drafts" : "public";
    delete state[previousStore][collection]?.[id];
    (state[nextStore][collection] ??= {})[id] = record;
    return state;
  });
  if (!result.committed) throw error;
  await audit(uid, "save", `${collection}/${id}`);
}

export async function deleteRecord(
  collection: Collection,
  id: string,
  expected: number,
  cascade: "archive" | "delete" | "reassign" | undefined,
  target: string | undefined,
  uid: string,
) {
  let error = new HttpError(409, "The record changed. Reload and try again.");
  const ref = databaseRoot();
  const result = await transactionOnCurrent<Content>(ref, (before) => {
    const state = withStores(before);
    const existing = getRecord(state, collection, id);
    if (!existing || existing.updatedAt !== expected) return;
    const related = collection === "events" ? relatedRecords(state, id) : [];
    if (related.length && !cascade) {
      error = new HttpError(
        409,
        "Choose what to do with related certificates and write-ups.",
      );
      return;
    }
    if (
      related.length &&
      cascade === "reassign" &&
      (!target ||
        target === id ||
        !getRecord(state, "events", target) ||
        (related.some((item) => item.store === "public") &&
          !state.public.events?.[target]))
    ) {
      error = new HttpError(
        409,
        "Choose a different event available for the related publication statuses.",
      );
      return;
    }
    for (const { collection: kind, store, record } of related) {
      if (cascade === "delete") delete state[store][kind]?.[record.id];
      if (cascade === "archive") {
        const archived = {
          ...record,
          publicationStatus: "draft" as const,
          updatedAt: Math.max(Date.now(), record.updatedAt + 1),
        };
        delete archived.eventId;
        delete state[store][kind]?.[record.id];
        (state.drafts[kind] ??= {})[record.id] = archived;
      }
      if (cascade === "reassign" && target)
        (state[store][kind] ??= {})[record.id] = {
          ...record,
          eventId: target,
          updatedAt: Math.max(Date.now(), record.updatedAt + 1),
        };
    }
    delete state.public[collection]?.[id];
    delete state.drafts[collection]?.[id];
    return state;
  });
  if (!result.committed) throw error;
  await audit(uid, "delete", `${collection}/${id}`);
}
