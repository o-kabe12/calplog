import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { admin } from "../../../lib/deletionAdmin";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret)
    return new Response(null, { status: 401 });
  const db = getFirestore(admin());
  const expired = await db
    .collection("deletionLocks")
    .where("expiresAt", "<=", Timestamp.now())
    .limit(400)
    .get();
  if (!expired.empty) {
    const batch = db.batch();
    // Never release a lock renewed by a retry while the cleanup was running.
    for (const doc of expired.docs) batch.delete(doc.ref, { lastUpdateTime: doc.updateTime });
    await batch.commit();
  }
  return new Response(null, { status: 204 });
}
