import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getDatabase, type Reference } from "firebase-admin/database";
import { z } from "zod";

const serviceAccountKey = z.object({
  project_id: z.string(),
  client_email: z.email(),
  private_key: z.string().min(1),
});

export function firebaseConfigured() {
  const emulator =
    process.env.FIREBASE_AUTH_EMULATOR_HOST &&
    process.env.FIREBASE_DATABASE_EMULATOR_HOST;
  const credentials =
    process.env.FIREBASE_SERVICE_ACCOUNT_KEY ||
    (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY);
  return Boolean(
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_DATABASE_URL &&
    (emulator || credentials),
  );
}

function serviceCredential(projectId: string) {
  const json = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (json) {
    try {
      const key = serviceAccountKey.parse(JSON.parse(json));
      if (key.project_id !== projectId)
        throw new Error(
          "The Firebase service account belongs to another project.",
        );
      return cert({
        projectId,
        clientEmail: key.client_email,
        privateKey: key.private_key,
      });
    } catch {
      console.error(
        "FIREBASE_SERVICE_ACCOUNT_KEY must be a valid service-account JSON key for FIREBASE_PROJECT_ID.",
      );
      throw new Error("Firebase service credentials unavailable.");
    }
  }
  const email = process.env.FIREBASE_CLIENT_EMAIL;
  const key = process.env.FIREBASE_PRIVATE_KEY;
  if (!email || !key)
    throw new Error("Firebase service credentials unavailable.");
  return cert({
    projectId,
    clientEmail: email,
    privateKey: key.replace(/\\n/g, "\n"),
  });
}

function adminApp() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const databaseURL = process.env.FIREBASE_DATABASE_URL;
  if (!projectId || !databaseURL)
    throw new Error("Firebase configuration unavailable.");
  const emulator =
    process.env.FIREBASE_AUTH_EMULATOR_HOST ||
    process.env.FIREBASE_DATABASE_EMULATOR_HOST;
  if (
    emulator &&
    (!projectId.startsWith("demo-") || process.env.VERCEL_ENV === "production")
  )
    throw new Error("Emulators require a local demo project.");
  return (
    getApps()[0] ??
    initializeApp({
      projectId,
      databaseURL,
      ...(emulator ? {} : { credential: serviceCredential(projectId) }),
    })
  );
}
export const database = () => getDatabase(adminApp());
export const auth = () => getAuth(adminApp());

export async function transactionOnCurrent<T>(
  ref: Reference,
  update: (current: T | null) => unknown,
) {
  // A one-time get does not keep the SDK's transaction cache populated.
  // Keep the current value subscribed so an initial cache miss cannot abort a valid update.
  let ready: () => void = () => {};
  try {
    await new Promise<void>((resolve, reject) => {
      ready = () => resolve();
      ref.on("value", ready, reject);
    });
    return await ref.transaction((current) => update(current as T | null));
  } finally {
    ref.off("value", ready);
  }
}
