import { useEffect, useState } from "react";
import { doc, deleteDoc, setDoc } from "firebase/firestore";
import { getClientDb } from "../../lib/firebase";
import { useAuth } from "../auth/AuthProvider";
import { type Library, snapshot } from "./model";
import { subscribeLibrary, storeProduct } from "./storage";

type State = Pick<Library, "products" | "favorites" | "history" | "error">;
const empty: State = { products: {}, favorites: {}, history: [], error: false };
export function useLibrary(uid: string): Library {
  const { busy, sync } = useAuth();
  const [state, setState] = useState<State & { uid: string }>();
  useEffect(() => {
    let active = true;
    function update(change: Partial<State>) {
      if (active) setState((prev) => ({ ...(prev?.uid === uid ? prev : empty), uid, ...change }));
    }
    const stop = subscribeLibrary(getClientDb(), uid, update, () => update({ error: true }));
    return () => {
      active = false;
      stop();
    };
  }, [uid]);
  const data = state?.uid === uid ? state : empty;
  return {
    ...data,
    toggle: ({ id, item }) => {
      const target = doc(getClientDb(), "users", uid, "favorites", id);
      return (
        !busy &&
        sync.save(
          "library_" + id,
          () => (data.favorites[id] ? deleteDoc(target) : setDoc(target, snapshot(item))),
          true,
        )
      );
    },
    store: (id, product, favorite) =>
      !busy &&
      sync.save(
        "library_" + id,
        () => storeProduct(getClientDb(), uid, id, product, favorite),
        true,
      ),
  };
}
