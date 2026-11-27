import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { database, transactionOnCurrent } from "@/lib/firebase";
import {
  adminContent,
  audit,
  deleteRecord,
  saveRecord,
} from "@/lib/repository";
import {
  collectionSchema,
  idSchema,
  inboxPatch,
  validateRecord,
} from "@/lib/schema";
import {
  failure,
  HttpError,
  jsonBody,
  response,
  sameOrigin,
} from "@/lib/security";

type Context = { params: Promise<{ path: string[] }> };
const save = z.strictObject({
  expected: z.number().int().nullable(),
  data: z.unknown(),
});
const remove = z.strictObject({
  expected: z.number().int(),
  cascade: z.enum(["archive", "delete", "reassign"]).optional(),
  target: idSchema.optional(),
});
const inbox = () => database().ref("portfolio/private/contacts");

function collection(value: string) {
  const parsed = collectionSchema.safeParse(value);
  if (!parsed.success) throw new HttpError(404, "Collection unavailable.");
  return parsed.data;
}

export async function GET(_request: Request, context: Context) {
  try {
    await requireAdmin();
    const [kind, ...rest] = (await context.params).path;
    if (rest.length) throw new HttpError(404, "Collection unavailable.");
    if (kind === "inbox") {
      const snapshot = await inbox()
        .orderByChild("createdAt")
        .limitToLast(500)
        .get();
      return response({ records: Object.values(snapshot.val() ?? {}) });
    }
    return response({ records: await adminContent(collection(kind)) });
  } catch (error) {
    return failure(error);
  }
}

async function mutate(request: Request, context: Context, deleting: boolean) {
  try {
    sameOrigin(request);
    const admin = await requireAdmin();
    const [kind, rawId, ...rest] = (await context.params).path;
    const parsedId = idSchema.safeParse(rawId);
    if (!parsedId.success || rest.length)
      throw new HttpError(404, "Record unavailable.");
    const id = parsedId.data;
    if (kind === "inbox") {
      const ref = inbox().child(id);
      const changes = deleting
        ? null
        : inboxPatch.safeParse(await jsonBody(request, 7000));
      if (changes && !changes.success)
        throw new HttpError(400, "Check the inbox changes.");
      const result = await transactionOnCurrent<Record<string, unknown>>(
        ref,
        (old) =>
          old ? (changes ? { ...old, ...changes.data } : null) : undefined,
      );
      if (!result.committed) throw new HttpError(404, "Message unavailable.");
      await audit(admin.uid, deleting ? "delete" : "update", `inbox/${id}`);
    } else {
      const key = collection(kind);
      const body = await jsonBody(request, 70_000);
      if (deleting) {
        const parsed = remove.safeParse(body);
        if (!parsed.success)
          throw new HttpError(400, "Check the deletion options.");
        await deleteRecord(
          key,
          id,
          parsed.data.expected,
          parsed.data.cascade,
          parsed.data.target,
          admin.uid,
        );
      } else {
        const parsed = save.safeParse(body);
        if (!parsed.success) throw new HttpError(400, "Check the record data.");
        const values = validateRecord(key, parsed.data.data);
        if (!values.success)
          return response(
            {
              error: "Check the highlighted fields.",
              issues: values.error.flatten().fieldErrors,
            },
            400,
          );
        await saveRecord(key, id, values.data, parsed.data.expected, admin.uid);
      }
    }
    return response({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
export function PUT(request: Request, context: Context) {
  return mutate(request, context, false);
}
export function DELETE(request: Request, context: Context) {
  return mutate(request, context, true);
}
