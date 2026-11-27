import { readFile } from "node:fs/promises";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getDatabase } from "firebase-admin/database";

const projectId = process.env.FIREBASE_PROJECT_ID;
const databaseURL = process.env.FIREBASE_DATABASE_URL;
const emulator = Boolean(
  process.env.FIREBASE_AUTH_EMULATOR_HOST &&
  process.env.FIREBASE_DATABASE_EMULATOR_HOST,
);
const live = process.argv.includes("--production");
if (
  !projectId ||
  !databaseURL ||
  (!emulator && !live) ||
  (emulator && !projectId.startsWith("demo-"))
) {
  throw new Error(
    "Configure a demo emulator, or pass --production for an explicitly selected Firebase project.",
  );
}
if (
  live &&
  (process.env.FIREBASE_AUTH_EMULATOR_HOST ||
    process.env.FIREBASE_DATABASE_EMULATOR_HOST)
)
  throw new Error("Remove emulator host variables for production.");
const app = initializeApp({
  projectId,
  databaseURL,
  ...(emulator
    ? {}
    : {
        credential: cert({
          projectId,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
        }),
      }),
});
const db = getDatabase(app);
const data = JSON.parse(
  await readFile(new URL("../src/content/seed.json", import.meta.url), "utf8"),
);
const result = await db
  .ref("portfolio/content")
  .transaction((existing) =>
    existing?.initialized
      ? undefined
      : { initialized: true, public: { ...data, _initialized: true } },
  );
console.log(
  result.committed
    ? "Published baseline seeded."
    : "Portfolio already initialized.",
);
if (emulator && process.env.SEED_ADMIN_PASSWORD) {
  const email = process.env.SEED_ADMIN_EMAIL;
  const uid = process.env.ADMIN_UID;
  if (!email || !uid || uid.includes(","))
    throw new Error("Provide one emulator admin UID and email.");
  const auth = getAuth(app);
  try {
    await auth.getUser(uid);
    console.log("Emulator administrator already exists.");
  } catch (error) {
    if (error.code !== "auth/user-not-found") throw error;
    await auth.createUser({
      uid,
      email,
      password: process.env.SEED_ADMIN_PASSWORD,
      emailVerified: true,
    });
    console.log("Emulator administrator provisioned.");
  }
}
db.goOffline();
