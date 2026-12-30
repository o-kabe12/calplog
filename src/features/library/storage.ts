import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import {
  snapshot,
  productItem,
  type Product,
  type Item,
  type Library,
  type Registration,
} from "./model";
import type { Entry } from "../records/entries";

export function subscribeLibrary(
  db: Firestore,
  uid: string,
  publish: (data: Partial<Library>) => void,
  failed: () => void,
) {
  const ref = (name: string) => collection(db, "users", uid, name);
  const stops = [
    onSnapshot(
      ref("foods"),
      (s) =>
        publish({ products: Object.fromEntries(s.docs.map((d) => [d.id, d.data() as Product])) }),
      failed,
    ),
    onSnapshot(
      ref("favorites"),
      (s) =>
        publish({ favorites: Object.fromEntries(s.docs.map((d) => [d.id, d.data() as Item])) }),
      failed,
    ),
    onSnapshot(
      query(ref("history"), orderBy("usedAt", "desc"), limit(50)),
      (s) => publish({ history: s.docs.map((d) => ({ id: d.id, item: d.data().item as Item })) }),
      failed,
    ),
  ];
  return () => stops.forEach((stop) => stop());
}

export function storeProduct(
  db: Firestore,
  uid: string,
  id: string,
  product: Product | null,
  favorite: boolean,
) {
  const batch = writeBatch(db);
  const target = doc(db, "users", uid, "foods", id);
  const star = doc(db, "users", uid, "favorites", id);
  if (product) batch.set(target, product);
  else {
    batch.delete(target);
    batch.delete(doc(db, "users", uid, "history", id));
  }
  if (product && favorite) batch.set(star, productItem(product));
  else batch.delete(star);
  return batch.commit();
}

export function recordMeal(
  db: Firestore,
  uid: string,
  entryId: string,
  entry: Entry,
  registration: Registration,
) {
  const batch = writeBatch(db);
  const { id, product, favorite } = registration;
  batch.set(doc(db, "users", uid, "entries", entryId), entry);
  batch.set(doc(db, "users", uid, "history", id), {
    item: snapshot(entry),
    usedAt: serverTimestamp(),
  });
  if (product) batch.set(doc(db, "users", uid, "foods", id), product);
  if (favorite)
    batch.set(
      doc(db, "users", uid, "favorites", id),
      product ? productItem(product) : snapshot(entry),
    );
  return batch.commit();
}
