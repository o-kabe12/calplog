import {
  collection,
  documentId,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
  type Firestore,
  type QueryDocumentSnapshot,
} from "firebase/firestore";

// Only actual records are stored. The latest date at or before the selected day
// stays effective until the next record, even across month and year boundaries.
export function subscribeLatest(
  db: Firestore,
  uid: string,
  kind: "weights" | "goals",
  day: string,
  receive: (doc?: QueryDocumentSnapshot) => void,
  fail: () => void,
) {
  const eligible = query(collection(db, "users", uid, kind), where(documentId(), "<=", day));
  let stop = onSnapshot(
    query(eligible, orderBy(documentId(), "desc"), limit(1)),
    { includeMetadataChanges: true },
    (s) => receive(s.docs[0]),
    (err) => {
      // Some Firestore backends (including the local emulator) reject descending
      // document ID scans. Their default order is ascending document ID.
      if (!err.message.includes("does not support descending key scans")) return fail();
      stop = onSnapshot(
        eligible,
        { includeMetadataChanges: true },
        (s) => receive(s.docs.at(-1)),
        fail,
      );
    },
  );
  return () => stop();
}
