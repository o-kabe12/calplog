import { cert, getApps, initializeApp } from "firebase-admin/app";

export function admin() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");
  const emulator =
    projectId === "demo-calplog" &&
    process.env.FIRESTORE_EMULATOR_HOST === "127.0.0.1:8080" &&
    process.env.FIREBASE_AUTH_EMULATOR_HOST === "127.0.0.1:9099";
  if (
    !projectId ||
    (!emulator &&
      (!clientEmail ||
        !privateKey ||
        process.env.FIRESTORE_EMULATOR_HOST ||
        process.env.FIREBASE_AUTH_EMULATOR_HOST))
  )
    throw new Error("Missing deletion configuration");
  const name = "calplog-deletion";
  return (
    getApps().find((a) => a.name === name) ??
    initializeApp(
      emulator
        ? { projectId }
        : { projectId, credential: cert({ projectId, clientEmail, privateKey }) },
      name,
    )
  );
}
