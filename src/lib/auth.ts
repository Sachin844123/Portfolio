import "server-only";
import { cookies } from "next/headers";
import { auth } from "./firebase";
import { HttpError } from "./security";

export const sessionName = process.env.VERCEL ? "__Host-ss_admin" : "ss_admin";
export const sessionMaxAge = 5 * 24 * 60 * 60;
function allowed(uid: string) {
  return (process.env.ADMIN_UID ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .includes(uid);
}
export async function currentAdmin() {
  const cookie = (await cookies()).get(sessionName)?.value;
  if (!cookie) return null;
  try {
    const session = await auth().verifySessionCookie(cookie, true);
    return allowed(session.uid) ? session : null;
  } catch {
    return null;
  }
}
export async function requireAdmin() {
  const admin = await currentAdmin();
  if (!admin) throw new HttpError(401, "Administrator sign-in required.");
  return admin;
}
export async function identity(
  method: "signInWithPassword" | "sendOobCode",
  payload: Record<string, unknown>,
) {
  const apiKey =
    process.env.FIREBASE_WEB_API_KEY ??
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) throw new HttpError(503, "Authentication is unavailable.");
  const host = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  if (
    host &&
    (!process.env.FIREBASE_PROJECT_ID?.startsWith("demo-") ||
      process.env.VERCEL_ENV === "production")
  )
    throw new HttpError(503, "Authentication is unavailable.");
  const base = host
    ? `http://${host}/identitytoolkit.googleapis.com`
    : "https://identitytoolkit.googleapis.com";
  return fetch(
    `${base}/v1/accounts:${method}?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
}
export async function issueSession(idToken: string) {
  const decoded = await auth().verifyIdToken(idToken);
  if (!allowed(decoded.uid) || Date.now() / 1000 - decoded.auth_time > 300)
    throw new HttpError(401, "Sign-in failed. Check your credentials.");
  const session = await auth().createSessionCookie(idToken, {
    expiresIn: sessionMaxAge * 1000,
  });
  (await cookies()).set(sessionName, session, {
    maxAge: sessionMaxAge,
    path: "/",
    httpOnly: true,
    sameSite: "strict",
    secure:
      Boolean(process.env.VERCEL) ||
      process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") === true,
  });
}
