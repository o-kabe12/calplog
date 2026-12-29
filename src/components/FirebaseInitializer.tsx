"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { signInWithCustomToken } from "firebase/auth";
import { getClientAuth } from "@/lib/firebase";

interface FirebaseInitializerProps {
  children: React.ReactNode;
}

export const FirebaseInitializer: React.FC<FirebaseInitializerProps> = ({ children }) => {
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status !== "authenticated" || !session.user) return;

    async function authenticateFirebase() {
      try {
        const auth = getClientAuth();
        if (auth.currentUser) return;

        const response = await fetch("/api/auth/firebase-custom-token");
        if (!response.ok) {
          console.error("Firebaseカスタムトークンの取得に失敗しました。", response.status);
          return;
        }
        const { token } = await response.json();
        if (token) await signInWithCustomToken(auth, token);
      } catch (error) {
        console.error("Firebaseの認証に失敗しました。", error);
      }
    }

    void authenticateFirebase();
  }, [session, status]);

  return <>{children}</>;
};
