import { it, expect, vi } from "vitest";
import { getApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import { doc, setDoc } from "firebase/firestore";
import { GET } from "../src/app/api/cleanup-deletion-locks/route";
import { DELETE } from "../src/app/api/account/route";

it("Google本人のデータだけを再帰削除し、部分失敗を再試行できる", async () => {
  if (
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099" ||
    process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080"
  )
    throw new Error("Use loopback emulators");
  const projectId = "demo-calplog";
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", projectId);
  const env = await initializeTestEnvironment({
    projectId,
    firestore: { host: "127.0.0.1", port: 8080 },
  });
  try {
    const signIn = await fetch(
      "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=demo",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          requestUri: "http://localhost",
          returnSecureToken: true,
          postBody: new URLSearchParams({
            providerId: "google.com",
            id_token: JSON.stringify({
              sub: "deletion-test",
              email: "delete@example.com",
              email_verified: true,
            }),
          }).toString(),
        }),
      },
    );
    const { localId: uid, idToken } = await signIn.json();
    expect(uid).toBeTruthy();
    const request = (token = idToken, query = "", confirm = "delete") =>
      DELETE(
        new Request("http://localhost/api/account" + query, {
          method: "DELETE",
          headers: { Authorization: "Bearer " + token, "x-calplog-confirm": confirm },
        }),
      );
    expect((await request("invalid")).status).toBe(401);
    const app = getApp("calplog-deletion");
    const db = getFirestore(app);
    const auth = getAuth(app);
    const self = env.authenticatedContext(uid).firestore();
    const other = env.authenticatedContext("other").firestore();
    const weight = "weights/2026-12-30";
    const paths = [
      "settings/profile",
      "entries/meal",
      weight,
      "goals/day",
      "foods/apple",
      "menus/menu",
      "menus/menu/items/one",
      "menus/orphan/items/two",
      "favorites/a",
      "history/a",
      "portions/a",
    ];
    const own = (path: string) => db.doc("users/" + uid + "/" + path);
    await Promise.all(paths.map((path) => own(path).set({ sample: true })));
    await setDoc(doc(other, "users/other/" + weight), { kg: 50 });
    expect((await request(idToken, "?uid=other")).status).toBe(400);
    expect((await request(idToken, "", "cancel")).status).toBe(400);
    expect((await own(weight).get()).exists).toBe(true);
    const identity = await auth.verifyIdToken(idToken);
    vi.spyOn(auth, "verifyIdToken")
      .mockResolvedValueOnce({ ...identity, auth_time: identity.auth_time - 600 })
      .mockResolvedValueOnce({
        ...identity,
        firebase: { ...identity.firebase, sign_in_provider: "password" },
      });
    expect((await request()).status).toBe(401);
    expect((await request()).status).toBe(401);
    const deletion = vi.spyOn(db, "recursiveDelete").mockRejectedValueOnce(new Error("retry"));
    expect((await request()).status).toBe(503);
    expect((await auth.getUser(uid)).uid).toBe(uid);
    expect((await own(weight).get()).exists).toBe(true);
    deletion.mockRestore();
    const failure = vi.spyOn(auth, "deleteUser").mockRejectedValueOnce(new Error("temporary"));
    expect((await request()).status).toBe(503);
    expect(failure).toHaveBeenCalledWith(uid);
    expect((await auth.getUser(uid)).uid).toBe(uid);
    await assertFails(setDoc(doc(self, "users/" + uid + "/" + weight), { kg: 60 }));
    await assertFails(setDoc(doc(self, "deletionLocks/other"), { enabled: true }));
    await assertSucceeds(setDoc(doc(other, "users/other/" + weight), { kg: 51 }));
    expect((await request()).status).toBe(204);
    await expect(auth.getUser(uid)).rejects.toMatchObject({ code: "auth/user-not-found" });
    for (const path of paths) expect((await own(path).get()).exists, path).toBe(false);
    expect((await db.doc("users/other/" + weight).get()).data()).toEqual({ kg: 51 });

    const expired = db.doc("deletionLocks/expired");
    await expired.set({ expiresAt: new Date(0) });
    vi.stubEnv("CRON_SECRET", "local-test");
    const cleanup = (secret: string) =>
      GET(
        new Request("http://localhost/api/cleanup-deletion-locks", {
          headers: { Authorization: "Bearer " + secret },
        }),
      );
    expect((await cleanup("wrong")).status).toBe(401);
    expect((await expired.get()).exists).toBe(true);
    expect((await cleanup("local-test")).status).toBe(204);
    expect((await expired.get()).exists).toBe(false);
    await assertFails(setDoc(doc(self, "users/" + uid + "/" + weight), { kg: 60 }));
  } finally {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    await env.cleanup();
  }
});
