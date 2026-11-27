import { database, firebaseConfigured } from "@/lib/firebase";
import { contactSchema } from "@/lib/schema";
import {
  digest,
  failure,
  HttpError,
  jsonBody,
  requestKey,
  response,
  sameOrigin,
  throttle,
} from "@/lib/security";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const parsed = contactSchema.safeParse(await jsonBody(request, 12_000));
    if (!parsed.success)
      throw new HttpError(
        400,
        "Check the fields and confirm the privacy acknowledgment.",
      );
    if (!firebaseConfigured())
      throw new HttpError(
        503,
        "The inbox is unavailable. Please use the email link.",
      );
    const { requestId, website, privacy, ...fields } = parsed.data;
    if (website || !privacy)
      throw new HttpError(400, "The message could not be accepted.");
    const id = digest(`${fields.email.toLowerCase()}:${requestId}`);
    const ref = database().ref(`portfolio/private/contacts/${id}`);
    const existing = await ref.get();
    if (existing.exists()) return response({ ok: true });
    await throttle("contact-network", requestKey(request), 12, 900_000);
    await throttle("contact-email", fields.email.toLowerCase(), 4, 900_000);
    const result = await ref.transaction((record) =>
      record === null
        ? { ...fields, id, createdAt: Date.now(), read: false }
        : undefined,
    );
    if (!result.committed && !result.snapshot.exists())
      throw new HttpError(503, "The message could not be saved.");
    return response({ ok: true }, 201);
  } catch (error) {
    return failure(error);
  }
}
