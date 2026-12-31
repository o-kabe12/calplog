import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { getClientDb } from "../../lib/firebase";
import type { Profile } from "./ProfileForm";

export function useProfile(uid: string) {
  const [state, set] = useState<{ uid: string; profile?: Profile; error?: boolean }>();
  useEffect(
    () =>
      onSnapshot(
        doc(getClientDb(), "users", uid, "settings", "profile"),
        (s) => set({ uid, profile: s.data() as Profile | undefined }),
        () => set({ uid, error: true }),
      ),
    [uid],
  );
  return state?.uid === uid ? state : undefined;
}
