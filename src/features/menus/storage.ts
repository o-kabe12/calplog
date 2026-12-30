import { collection, doc, onSnapshot, writeBatch, type Firestore } from "firebase/firestore";
import { snapshot, type Item } from "../library/model";
import { localDay, type SavedEntry, type Entry } from "../records/entries";
export type Menu = { id: string; name: string; items: Item[]; keys: string[] };
export type MealItem = Omit<Entry, "date">;
export function previousDay(day: string) {
  const date = new Date(day + "T12:00:00");
  date.setDate(date.getDate() - 1);
  return localDay(date);
}
export function prepareRows(day: string, items: MealItem[], operation = crypto.randomUUID()) {
  return items.map((item, index): SavedEntry => ({
    ...snapshot(item),
    ...(item.foodId ? { foodId: item.foodId } : {}),
    ...(item.standard ? { standard: item.standard } : {}),
    id: day + "_" + operation + "_" + index,
    date: day,
  }));
}
export function writeRows(db: Firestore, uid: string, rows: SavedEntry[]) {
  const batch = writeBatch(db);
  for (const { id, ...entry } of rows) batch.set(doc(db, "users", uid, "entries", id), entry);
  return batch.commit();
}

export function saveMenu(db: Firestore, uid: string, menu: Menu, remove = false) {
  const batch = writeBatch(db);
  const target = doc(db, "users", uid, "menus", menu.id);
  const remaining = new Set(menu.keys);
  if (remove) batch.delete(target);
  else {
    batch.set(target, { name: menu.name.trim() });
    menu.items.forEach((item, index) => {
      const key = String(index).padStart(6, "0");
      remaining.delete(key);
      batch.set(doc(target, "items", key), snapshot(item));
    });
  }
  for (const key of remaining) batch.delete(doc(target, "items", key));
  return batch.commit();
}

export function subscribeMenus(
  db: Firestore,
  uid: string,
  receive: (menus: Menu[]) => void,
  fail: () => void,
) {
  const parents = collection(db, "users", uid, "menus");
  const state = new Map<string, { name: string; menu?: Menu; stop: () => void }>();
  function publish() {
    const all = [...state.values()];
    if (all.every((row) => row.menu)) receive(all.map((row) => row.menu!));
  }
  const stop = onSnapshot(
    parents,
    (s) => {
      for (const change of s.docChanges()) {
        const { id, ref } = change.doc;
        const current = state.get(id);
        if (change.type === "removed") {
          current?.stop();
          state.delete(id);
          continue;
        }
        const name = change.doc.data().name;
        if (current) {
          current.name = name;
          if (current.menu) current.menu = { ...current.menu, name };
          continue;
        }
        const row: { name: string; menu?: Menu; stop: () => void } = {
          name,
          stop: onSnapshot(
            collection(ref, "items"),
            (items) => {
              if (state.get(id) !== row) return;
              row.menu = {
                id,
                name: row.name,
                items: items.docs.map((d) => d.data() as Item),
                keys: items.docs.map((d) => d.id),
              };
              publish();
            },
            fail,
          ),
        };
        state.set(id, row);
      }
      publish();
    },
    fail,
  );
  return () => {
    stop();
    for (const row of state.values()) row.stop();
    state.clear();
  };
}
