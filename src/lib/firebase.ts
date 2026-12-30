import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
};

// ゲストの計算・静的生成では Firebase の接続設定を必要としない。
function getFirebaseApp() {
  // Separate browser auth persistence from the previous custom-token app.
  const name = "calplog-google";
  return getApps().find((app) => app.name === name) ?? initializeApp(firebaseConfig, name);
}

export function getClientDb() {
  return getFirestore(getFirebaseApp());
}

export function getClientAuth() {
  if (
    !firebaseConfig.apiKey ||
    !firebaseConfig.authDomain ||
    !firebaseConfig.projectId ||
    !firebaseConfig.appId
  )
    return null;
  return getAuth(getFirebaseApp());
}
