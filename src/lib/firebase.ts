import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getDatabase, type Reference } from "firebase-admin/database";

export function firebaseConfigured() {
  const emulator =
    process.env.FIREBASE_AUTH_EMULATOR_HOST &&
    process.env.FIREBASE_DATABASE_EMULATOR_HOST;
  const credentials =
    process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY;
  return Boolean(
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_DATABASE_URL &&
    (emulator || credentials),
  );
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
  const email = process.env.FIREBASE_CLIENT_EMAIL;
  const key = process.env.FIREBASE_PRIVATE_KEY;
  if (!emulator && (!email || !key))
    throw new Error("Firebase service credentials unavailable.");
  return (
    getApps()[0] ??
    initializeApp({
      projectId,
      databaseURL,
      ...(emulator
        ? {}
        : {
            credential: cert({
              projectId,
              clientEmail: email!,
              privateKey: key!.replace(/\\n/g, "\n"),
            }),
          }),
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
