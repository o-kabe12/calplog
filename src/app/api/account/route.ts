import { createHash } from "node:crypto";
import { admin } from "../../../lib/deletionAdmin";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

export const runtime = "nodejs";

export async function DELETE(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (!token) return new Response(null, { status: 401 });
  if (
    request.headers.get("x-calplog-confirm") !== "delete" ||
    new URL(request.url).search ||
    (request.body && !(await request.body.getReader().read()).done)
  )
    return new Response(null, { status: 400 });
  try {
    const app = admin();
    const auth = getAuth(app);
    const identity = await auth.verifyIdToken(token, true).catch(() => null);
    if (
      !identity ||
      identity.firebase.sign_in_provider !== "google.com" ||
      !identity.email_verified ||
      !Number.isFinite(identity.auth_time) ||
      Math.abs(Date.now() / 1000 - identity.auth_time) > 300 ||
      !/^[A-Za-z0-9_-]{1,128}$/.test(identity.uid)
    )
      return new Response(null, { status: 401 });

    // Only the verified token identifies the account. Keep other devices from
    // restoring data during deletion or while an old ID token is still valid.
    const db = getFirestore(app);
    const uid = identity.uid;
    const lock = createHash("sha256").update(uid).digest("hex");
    await db
      .collection("deletionLocks")
      .doc(lock)
      .set({ expiresAt: Timestamp.fromMillis(Date.now() + 24 * 3600_000) });
    await db.recursiveDelete(db.collection("users").doc(uid));
    await auth.deleteUser(uid);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
