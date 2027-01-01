import { saveMenu, previousDay } from "@/features/menus/storage";
import { localDay } from "@/features/records/entries";
import { connectFirestoreEmulator, doc, setDoc } from "firebase/firestore";
import { type User, GoogleAuthProvider } from "firebase/auth";
import { getClientDb } from "@/lib/firebase";
export { GoogleAuthProvider, type User };

const auth = { currentUser: null as User | null };
let notify: (user: User | null) => void;
let member: User;
export function getClientAuth() {
  return auth;
}
export function onAuthStateChanged(session: typeof auth, receive: typeof notify, fail: () => void) {
  notify = receive;
  if (sessionStorage.getItem("signed-out")) {
    receive(null);
    return () => {};
  }
  if (location.pathname === "/mypage/delete") {
    void googleSession().then(({ localId, idToken }) => {
      member = {
        uid: localId,
        email: "delete@example.com",
        getIdToken: async () => idToken,
      } as User;
      const db = getClientDb();
      connectFirestoreEmulator(db, "127.0.0.1", 8080, { mockUserToken: { sub: localId } });
      receive((session.currentUser = member));
    }, fail);
    return () => {};
  }
  const uid =
    location.pathname === "/"
      ? "release-member"
      : location.pathname === "/records"
        ? "calendar-member"
        : "guide-member";
  member = { uid, displayName: "Test", email: "sample@example.com" } as User;
  const db = getClientDb();
  connectFirestoreEmulator(db, "127.0.0.1", 8080, { mockUserToken: { sub: uid } });
  const items = [
    { name: "白米", quantity: 150, unit: "g" as const, calories: 234, protein: 3.8 },
    { name: "鶏むね肉", quantity: 100, unit: "g" as const, calories: 105, protein: 23 },
  ];
  const date = previousDay(localDay());
  Promise.all([
    ...(uid === "release-member"
      ? [
          saveMenu(db, uid, { id: "regular", name: "いつもの朝食", keys: [], items }),
          setDoc(doc(db, "users", uid, "entries", date + "_rice"), { ...items[0], date }),
        ]
      : []),
    setDoc(doc(db, "users", uid, "goals", "2024-02-01"), { calories: 1800, protein: 120 }),
    setDoc(doc(db, "users", uid, "weights", "2024-03-11"), { kg: 70.7 }),
  ]).then(() => receive((session.currentUser = member)), fail);
  return () => {};
}
export async function signOut(session: typeof auth) {
  sessionStorage.setItem("signed-out", "yes");
  notify((session.currentUser = null));
}
export async function signInWithPopup(session: typeof auth, provider: GoogleAuthProvider) {
  void provider;
  if (sessionStorage.getItem("reject-login")) throw new Error("test login failed");
  sessionStorage.removeItem("signed-out");
  notify((session.currentUser = member));
}

async function googleSession() {
  const response = await fetch(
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
            sub: "delete-browser",
            email: "delete@example.com",
            email_verified: true,
          }),
        }).toString(),
      }),
    },
  );
  if (!response.ok) throw new Error("Auth Emulator failed");
  return response.json() as Promise<{ localId: string; idToken: string }>;
}
export async function reauthenticateWithPopup(user: User, provider: GoogleAuthProvider) {
  void provider;
  if (sessionStorage.getItem("cancel-popup")) throw new Error("cancel");
  const { localId, idToken } = await googleSession();
  if (user.uid !== localId) throw new Error("Wrong user");
  return { user: { uid: localId, getIdToken: async (force: boolean) => (force ? idToken : "") } };
}
