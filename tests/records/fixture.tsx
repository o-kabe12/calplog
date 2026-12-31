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
  const uid = location.pathname === "/records" ? "calendar-member" : "guide-member";
  member = { uid, displayName: "Test", email: "sample@example.com" } as User;
  notify = receive;
  const db = getClientDb();
  connectFirestoreEmulator(db, "127.0.0.1", 8080, { mockUserToken: { sub: uid } });
  Promise.all([
    setDoc(doc(db, "users", uid, "goals", "2024-02-01"), { calories: 1800, protein: 120 }),
    setDoc(doc(db, "users", uid, "weights", "2024-03-11"), { kg: 70.7 }),
  ]).then(() => receive((session.currentUser = member)), fail);
  return () => {};
}
export async function signOut(session: typeof auth) {
  notify((session.currentUser = null));
}
export async function signInWithPopup(session: typeof auth, provider: GoogleAuthProvider) {
  void provider;
  notify((session.currentUser = member));
}
