import { initializeTestEnvironment, assertFails } from "@firebase/rules-unit-testing";
import { expect, it } from "vitest";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp as clientApp, deleteApp as closeClient } from "firebase/app";
import {
  connectAuthEmulator,
  getAuth as clientAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signOut,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  getFirestore as clientDb,
  doc,
  setDoc,
  getDocFromServer,
} from "firebase/firestore";

it("旧版だけを切り替え、同じ Google 利用者が新しい記録を再取得できる", async () => {
  if (
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099" ||
    process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080"
  )
    throw new Error("Use pnpm test:firestore with loopback emulators");
  const projectId = "demo-calplog";
  const admin = initializeApp({ projectId }, "cutover");
  const auth = getAuth(admin);
  const db = getFirestore(admin);
  const app = clientApp({ projectId, apiKey: "demo" }, "cutover");
  const session = clientAuth(app);
  connectAuthEmulator(session, "http://127.0.0.1:9099", { disableWarnings: true });
  const store = clientDb(app);
  connectFirestoreEmulator(store, "127.0.0.1", 8080);
  try {
    const old = "legacy@example.com";
    const other = "outside@example.com";
    const current = "new-member";
    const records = db.collection(`users/${old}/records`);
    const days = ["2025-01-01", "2025-01-02"];
    const meal = {
      date: "2026-12-30",
      name: "白米",
      quantity: 150,
      unit: "g",
      calories: 234,
      protein: 3.8,
    };
    const legacy = (day: string) => ({
      date: day.replaceAll("-", "/"),
      calories: 1500,
      protein: 80,
    });
    const protectedDocs = [
      db.doc(`users/${other}/records/${days[0]}`),
      db.doc(`users/${current}/entries/${meal.date}_rice`),
      db.doc(`users/${old}/unrelated/setting`),
    ];
    for (const uid of [old, other, current]) await auth.createUser({ uid });
    for (const day of days) await records.doc(day).create(legacy(day));
    await protectedDocs[0].create(legacy(days[0]));
    await protectedDocs[1].create(meal);
    await protectedDocs[2].create({ keep: true });
    const env = await initializeTestEnvironment({
      projectId,
      firestore: { host: "127.0.0.1", port: 8080 },
    });
    try {
      const stale = env.authenticatedContext(old).firestore();
      await assertFails(stale.doc(`users/${old}/records/2025-01-03`).set(legacy("2025-01-03")));
    } finally {
      await env.cleanup();
    }
    const before = await db.getAll(...protectedDocs);
    // Fixed allowlist in a disposable emulator. Never infer ownership from an email-shaped UID.
    async function rehearse(expectedCount: number) {
      const snapshot = await records.get();
      const user = await auth.getUser(old);
      if (
        snapshot.size !== expectedCount ||
        snapshot.size !== days.length ||
        snapshot.docs.some((d) => !days.includes(d.id)) ||
        user.providerData.length
      )
        throw new Error("対象不一致");
      for (const d of snapshot.docs) expect(d.data()).toEqual(legacy(d.id));
      const batch = db.batch();
      for (const d of snapshot.docs) batch.delete(d.ref, { lastUpdateTime: d.updateTime });
      await batch.commit();
      expect((await records.get()).size).toBe(0);
      await auth.deleteUser(old);
    }
    await expect(rehearse(1)).rejects.toThrow("対象不一致");
    expect((await records.get()).size).toBe(2);
    expect((await auth.getUser(old)).uid).toBe(old);
    await rehearse(2);
    await expect(auth.getUser(old)).rejects.toMatchObject({ code: "auth/user-not-found" });
    const after = await db.getAll(...protectedDocs);
    expect(after.map((d) => d.data())).toEqual(before.map((d) => d.data()));
    for (const uid of [other, current]) expect((await auth.getUser(uid)).uid).toBe(uid);

    const login = async () =>
      (
        await signInWithCredential(
          session,
          GoogleAuthProvider.credential(
            JSON.stringify({ sub: "cutover-google", email: old, email_verified: true }),
          ),
        )
      ).user;
    const user = await login();
    expect(user.uid).not.toBe(old);
    expect(user.providerData[0].providerId).toBe("google.com");
    const entry = doc(store, `users/${user.uid}/entries/${meal.date}_rice`);
    expect((await getDocFromServer(entry)).exists()).toBe(false);
    await setDoc(entry, meal);
    await signOut(session);
    await expect(getDocFromServer(entry)).rejects.toMatchObject({ code: "permission-denied" });
    expect((await login()).uid).toBe(user.uid);
    expect((await getDocFromServer(entry)).data()).toEqual(meal);
    expect((await records.get()).empty).toBe(true);
  } finally {
    await closeClient(app);
    await deleteApp(admin);
  }
});
