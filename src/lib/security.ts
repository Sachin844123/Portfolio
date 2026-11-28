import "server-only";
import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { database } from "./firebase";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const target = new URL(request.url);
  const trusted = new Set([target.origin]);
  if (process.env.NEXT_PUBLIC_SITE_URL)
    trusted.add(new URL(process.env.NEXT_PUBLIC_SITE_URL).origin);
  const loopback = request.headers
    .get("host")
    ?.match(/^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/)?.[0];
  if (loopback && process.env.FIREBASE_AUTH_EMULATOR_HOST)
    trusted.add(`http://${loopback}`);
  if (
    !origin ||
    !trusted.has(origin) ||
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    throw new HttpError(403, "Request origin rejected.");
  }
}

export async function jsonBody(
  request: Request,
  max = 48_000,
): Promise<unknown> {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    throw new HttpError(415, "Send JSON.");
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > max) throw new HttpError(413, "Request is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "Request body is required.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) {
        await reader.cancel();
        throw new HttpError(413, "Request is too large.");
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "Invalid JSON request.");
  } finally {
    reader.releaseLock();
  }
}

export function response(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export function failure(error: unknown) {
  if (error instanceof HttpError)
    return response({ error: error.message }, error.status);
  return response(
    { error: "Service temporarily unavailable. Please try again shortly." },
    503,
  );
}

export function digest(value: string) {
  const secret = process.env.RATE_LIMIT_SECRET;
  if (
    !secret ||
    (process.env.VERCEL_ENV === "production" &&
      (secret.length < 32 || secret.startsWith("local-only")))
  ) {
    console.error("RATE_LIMIT_SECRET is missing or invalid.");
    throw new Error("Rate limit secret unavailable.");
  }
  return createHmac("sha256", secret).update(value).digest("hex");
}

export function requestKey(request: Request) {
  if (process.env.VERCEL)
    return (
      request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
      "unknown"
    );
  return process.env.FIREBASE_AUTH_EMULATOR_HOST ? "local" : "shared";
}

export async function throttle(
  scope: string,
  identity: string,
  limit: number,
  windowMs: number,
) {
  const now = Date.now();
  const window = Math.floor(now / windowMs);
  const key = digest(identity);
  const ref = database().ref(`portfolio/private/rateLimits/${scope}/${key}`);
  const result = await ref.transaction(
    (before: { window: number; count: number } | null) => {
      if (!before || before.window !== window)
        return { window, count: 1, expiresAt: (window + 1) * windowMs };
      if (before.count >= limit) return undefined;
      return { ...before, count: before.count + 1 };
    },
  );
  if (!result.committed)
    throw new HttpError(429, "Too many requests. Please try again later.");
}
