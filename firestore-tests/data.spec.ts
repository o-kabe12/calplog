import { entryWrite, subscribeEntries, type SavedEntry } from "../src/features/records/entries";
import { EntrySync } from "../src/features/records/sync";
import { readFileSync } from "node:fs";
import { it, expect, beforeAll, afterAll } from "vitest";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  updateDoc,
  deleteField,
  serverTimestamp,
  getDocs,
  query,
  orderBy,
  where,
  disableNetwork,
  enableNetwork,
  getDocFromCache,
} from "firebase/firestore";

let env: RulesTestEnvironment;
const day = "2026-12-30";
const food = { name: "ご飯", quantity: 150, unit: "g", calories: 234, protein: 3.8 };
const entry = { ...food, date: day };
const path = "entries/" + day + "_rice";
beforeAll(async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080")
    throw new Error("Run pnpm test:firestore on loopback");
  env = await initializeTestEnvironment({
    projectId: "demo-calplog",
    firestore: { host: "127.0.0.1", port: 8080, rules: readFileSync("firestore.rules", "utf8") },
  });
});
afterAll(async () => {
  await env?.cleanup();
});

it("本人だけが各コレクションを読み書きできる", async () => {
  const db = env.authenticatedContext("alice").firestore();
  const other = env.authenticatedContext("bob").firestore();
  const guest = env.unauthenticatedContext().firestore();
  const data: Record<string, object> = {
    [path]: entry,
    ["weights/" + day]: { kg: 60 },
    ["goals/" + day]: { calories: null, protein: 65 },
    "settings/profile": {
      age: 20,
      height: 170,
      sex: "female",
      activity: "moderate",
      purpose: "maintain",
    },
    "foods/milk": { name: "牛乳", basis: "100ml", calories: 60, protein: 3 },
    "menus/breakfast": { name: "朝食" },
    "menus/breakfast/items/rice": food,
    "favorites/rice": food,
    "history/rice": { item: food, usedAt: serverTimestamp() },
    "portions/rice": { grams: 150 },
  };
  for (const [key, value] of Object.entries(data)) {
    const address = "users/alice/" + key;
    const ref = doc(db, address);
    for (const outsider of [guest, other]) await assertFails(setDoc(doc(outsider, address), value));
    await assertSucceeds(setDoc(ref, value));
    expect((await getDoc(ref)).exists()).toBe(true);
    await assertSucceeds(setDoc(ref, value));
    await assertFails(updateDoc(ref, { admin: true }));
    for (const outsider of [guest, other]) {
      const denied = doc(outsider, address);
      await assertFails(getDoc(denied));
      await assertFails(setDoc(denied, value));
      await assertFails(deleteDoc(denied));
    }
  }
  for (const outsider of [guest, other])
    await assertFails(getDocs(collection(outsider, "users/alice/entries")));
  await assertSucceeds(
    getDocs(query(collection(db, "users/alice/entries"), where("date", "==", day))),
  );
  for (const key of Object.keys(data).reverse())
    await assertSucceeds(deleteDoc(doc(db, "users/alice/" + key)));
});

it("不正な値・日付変更・必須キー削除・未定義パスを拒否する", async () => {
  const db = env.authenticatedContext("alice").firestore();
  const ref = doc(db, "users/alice/" + path);
  for (const invalid of [
    { name: "" },
    { name: "x".repeat(161) },
    { unit: "?" },
    { quantity: 0 },
    { protein: -1 },
    { calories: "100" },
    { calories: Infinity },
    { protein: NaN },
    { uid: "bob" },
    { date: "2026-12-29" },
  ]) {
    await assertFails(setDoc(ref, { ...entry, ...invalid }));
  }
  await setDoc(ref, entry);
  await assertFails(updateDoc(ref, { name: deleteField() }));
  await assertFails(updateDoc(ref, { quantity: -1 }));
  await assertFails(updateDoc(ref, { date: "2026-12-31" }));
  await assertFails(setDoc(doc(db, "users/alice/weights/2025-02-29"), { kg: 60 }));
  await assertFails(setDoc(doc(db, "users/alice/weights/" + day), { kg: 0 }));
  await assertFails(setDoc(doc(db, "users/alice/menus/unknown/items/id"), food));
  await assertFails(setDoc(doc(db, "users/alice/unknown/id"), food));
  await assertFails(
    setDoc(doc(db, "users/alice/settings/profile"), {
      age: 16,
      height: 170,
      sex: "male",
      activity: "low",
      purpose: "lose",
    }),
  );
});
it("通信を切った間の書き込みを復旧後に同期し、再送しても1件になる", async () => {
  const db = env.authenticatedContext("offline").firestore();
  const ref = doc(db, "users/offline/" + path);
  await disableNetwork(db);
  const sync = new EntrySync();
  const original = { ...entry, unit: "g" as const };
  const write = entryWrite(ref.firestore, "offline", original, "rice");
  sync.setOffline(true);
  sync.save(write.key, write.run);
  original.date = "2026-12-31";
  original.calories = 500;
  expect(sync.snapshot()).toBe("waiting");
  await Promise.resolve();
  try {
    expect((await getDocFromCache(ref)).metadata.hasPendingWrites).toBe(true);
  } finally {
    await enableNetwork(db);
  }
  sync.setOffline(false);
  await sync.drain(async () => {});
  expect(sync.snapshot()).toBe("saved");
  await write.run();
  const saved = await getDocs(collection(db, "users/offline/entries"));
  expect(saved.size).toBe(1);
  expect(saved.docs[0].data()).toEqual(entry);
  const receive = Promise.withResolvers<SavedEntry[]>();
  const stop = subscribeEntries(ref.firestore, "offline", day, receive.resolve, receive.reject);
  try {
    expect(await receive.promise).toEqual([{ ...entry, id: ref.id }]);
  } finally {
    stop();
  }
  expect(saved.metadata.hasPendingWrites).toBe(false);
});
it("食品番号と記録時の基準重量を検証する", async () => {
  const db = env.authenticatedContext("portion").firestore();
  const ref = doc(db, "users/portion/" + path);
  await assertSucceeds(setDoc(ref, { ...entry, foodId: "01088", standard: 150 }));
  await assertFails(updateDoc(ref, { standard: 0 }));
  await assertFails(updateDoc(ref, { foodId: "invalid" }));
  await assertFails(updateDoc(ref, { foodId: deleteField() }));
});
it("通信待ちに連続追加・編集・取消を行い、日付変更後も対象日だけに反映する", async () => {
  const db = env.authenticatedContext("delayed").firestore();
  const rows = collection(db, "users/delayed/entries");
  const first = doc(rows, day + "_first");
  const second = doc(rows, day + "_second");
  const sync = new EntrySync();
  await disableNetwork(db);
  try {
    sync.save(first.id, () => setDoc(first, entry));
    sync.save(second.id, () => setDoc(second, entry));
    sync.save(
      first.id,
      () => setDoc(first, { ...entry, quantity: 200, calories: 312, protein: 5 }),
      true,
    );
    sync.save(second.id, () => deleteDoc(second), true);
    await Promise.resolve();
    expect((await getDocFromCache(first)).data()?.quantity).toBe(200);
  } finally {
    await enableNetwork(db);
  }
  await sync.drain(async () => {});
  expect((await getDocs(rows)).docs.map((d) => [d.id, d.data().date, d.data().quantity])).toEqual([
    [first.id, day, 200],
  ]);
});

it("登録・星・履歴を本人に限定し、編集・削除と基準変更が明細に遡及しない", async () => {
  const { recordMeal, storeProduct } = await import("../src/features/library/storage");
  const uid = "library";
  const db = collection(env.authenticatedContext(uid).firestore(), "users").firestore;
  const other = env.authenticatedContext("other").firestore();
  const product = { name: "オーツミルク", basis: "100ml" as const, calories: 46, protein: 1.2 };
  const saved = {
    name: product.name,
    date: day,
    quantity: 200,
    unit: "ml" as const,
    calories: 92,
    protein: 2.4,
  };
  const id = "my_oat";
  const root = "users/" + uid + "/";
  await recordMeal(db, uid, day + "_oat", saved, { id, product, favorite: true });
  for (const key of ["foods", "favorites", "history"]) {
    await assertFails(getDocs(collection(other, root + key)));
    expect((await getDocs(collection(db, root + key))).size).toBe(1);
  }
  expect((await getDoc(doc(db, root + "foods/" + id))).data()).toEqual(product);
  expect((await getDoc(doc(db, root + "favorites/" + id))).data()?.quantity).toBe(100);
  expect((await getDoc(doc(db, root + "history/" + id))).data()?.item.quantity).toBe(200);
  await storeProduct(db, uid, id, { ...product, calories: 50 }, false);
  expect((await getDoc(doc(db, root + "favorites/" + id))).exists()).toBe(false);
  const getMeal = async () => (await getDoc(doc(db, root + "entries/" + day + "_oat"))).data();
  expect(await getMeal()).toEqual(saved);
  await storeProduct(db, uid, id, null, false);
  expect(await getMeal()).toEqual(saved);
  for (const key of ["foods", "favorites", "history"])
    expect((await getDocs(collection(db, root + key))).empty).toBe(true);
  const rice = { ...entry, foodId: "01088", standard: 150, unit: "杯" as const, quantity: 1 };
  await recordMeal(db, uid, day + "_rice", rice, { id: "food_01088" });
  await setDoc(doc(db, root + "portions/01088_cup"), { grams: 180 });
  expect((await getDoc(doc(db, root + "entries/" + day + "_rice"))).data()).toEqual(rice);
  await recordMeal(db, uid, day + "_again", saved, { id: "direct_milk" });
  await recordMeal(db, uid, day + "_rice2", rice, { id: "food_01088" });
  const history = await getDocs(query(collection(db, root + "history"), orderBy("usedAt", "desc")));
  expect(history.docs.map((d) => d.id)).toEqual(["food_01088", "direct_milk"]);
});

it("メニューの更新・削除で子の食材を残さず、追加済みの明細は保持する", async () => {
  const { saveMenu, prepareRows, writeRows } = await import("../src/features/menus/storage");
  const uid = "menus";
  const db = collection(env.authenticatedContext(uid).firestore(), "users").firestore;
  const rice = { ...food, unit: "g" as const };
  const menu = { id: "lunch", name: "お弁当", keys: [], items: [rice, { ...rice, name: "卵" }] };
  const ref = collection(db, "users", uid, "menus", menu.id, "items");
  await saveMenu(db, uid, menu);
  const keys = (await getDocs(ref)).docs.map((d) => d.id);
  expect(keys).toHaveLength(2);
  await writeRows(db, uid, prepareRows(day, menu.items));
  await saveMenu(db, uid, { ...menu, keys, items: [rice] });
  expect((await getDocs(ref)).size).toBe(1);
  await saveMenu(db, uid, { ...menu, keys }, true);
  expect((await getDocs(ref)).empty).toBe(true);
  expect((await getDocs(collection(db, "users", uid, "entries"))).size).toBe(2);
});
it("一括追加は不正な明細があれば全件失敗し、応答消失後の再送でも重複しない", async () => {
  const { prepareRows, writeRows } = await import("../src/features/menus/storage");
  const uid = "retry";
  const db = collection(env.authenticatedContext(uid).firestore(), "users").firestore;
  const rice = { ...food, unit: "g" as const };
  const rows = prepareRows(day, [rice, rice]);
  const ref = collection(db, "users", uid, "entries");
  await assertFails(writeRows(db, uid, [rows[0], { ...rows[1], quantity: 0 }]));
  expect((await getDocs(ref)).empty).toBe(true);
  const sync = new EntrySync();
  let attempts = 0;
  sync.save("group", async () => {
    await writeRows(db, uid, rows);
    if (++attempts === 1) throw new Error("lost response");
  });
  await expect(sync.drain(async () => {})).rejects.toThrow();
  sync.unlock();
  sync.retry();
  await sync.drain(async () => {});
  expect(attempts).toBe(2);
  expect((await getDocs(ref)).size).toBe(2);
  await writeRows(db, uid, prepareRows(day, [rice]));
  expect((await getDocs(ref)).size).toBe(3);
});

import { subscribeLatest } from "../src/features/records/latest";
import { saveWeight } from "../src/features/profile/weight";
it("測定前は空欄。期間前の実測を連日引き継ぎ、過去の訂正は次の実測日以降に影響しない", async () => {
  const uid = "weight-history";
  const db = collection(env.authenticatedContext(uid).firestore(), "users").firestore;
  const read = (day: string) =>
    new Promise<unknown[]>((resolve, reject) => {
      const stop = subscribeLatest(
        db,
        uid,
        "weights",
        day,
        (row) => {
          if (row?.metadata.fromCache) return;
          stop();
          resolve(row ? [[row.id, row.data().kg]] : []);
        },
        () => reject(new Error("読み込み失敗")),
      );
    });
  const sync = new EntrySync();
  const measure = async (day: string, kg: number) => {
    expect(saveWeight(sync, db, uid, day, kg)).toBe(true);
    await sync.drain(async () => {});
    sync.unlock();
  };
  await measure("2024-12-30", 68);
  await measure("2025-01-04", 69);
  expect(await read("2024-12-29")).toEqual([]);
  for (const day of ["2025-01-01", "2025-01-02", "2025-01-03"])
    expect(await read(day)).toEqual([["2024-12-30", 68]]);
  await measure("2024-12-30", 68.5);
  expect(await read("2025-01-03")).toEqual([["2024-12-30", 68.5]]);
  expect(await read("2025-01-04")).toEqual([["2025-01-04", 69]]);
  expect(await read("2025-01-05")).toEqual([["2025-01-04", 69]]);
  expect((await getDocs(collection(db, "users", uid, "weights"))).size).toBe(2);
});

import { writeGoals } from "../src/features/goals/useGoals";
import { emptyGoals } from "../src/features/goals/model";
it("変更当日からの目標を使い、同日の再設定・解除や過去の食事の変更で以前の目標が変わらない", async () => {
  const uid = "goals-history";
  const db = collection(env.authenticatedContext(uid).firestore(), "users").firestore;
  const read = (day: string) =>
    new Promise((resolve, reject) => {
      const stop = subscribeLatest(
        db,
        uid,
        "goals",
        day,
        (row) => {
          if (row?.metadata.fromCache) return;
          stop();
          resolve(row?.data());
        },
        () => reject(new Error("取得失敗")),
      );
    });
  const old = { calories: 2200, protein: 140 };
  const newer = { calories: null, protein: 120 };
  await writeGoals(db, uid, "2025-01-01", old);
  await writeGoals(db, uid, "2025-01-03", { calories: 1900, protein: null });
  await writeGoals(db, uid, "2025-01-03", newer);
  expect(await read("2024-12-31")).toBeUndefined();
  expect(await read("2025-01-03")).toEqual(newer);
  expect(await read("2025-01-04")).toEqual(newer);
  await writeGoals(db, uid, "2025-01-03", emptyGoals);
  const ref = doc(db, "users", uid, "entries", "2025-01-02_rice");
  await setDoc(ref, { ...food, date: "2025-01-02" });
  await updateDoc(ref, { calories: 150 });
  expect(await read("2025-01-02")).toEqual(old);
  expect(await read("2025-01-04")).toEqual(emptyGoals);
  expect((await getDocs(collection(db, "users", uid, "goals"))).size).toBe(2);
});

import { applySelection } from "../src/features/goals/suggestions";
it("目標提案は選んだ項目だけ当日から反映し以前の文書を維持する", async () => {
  const uid = "suggestions";
  const db = collection(env.authenticatedContext(uid).firestore(), "users").firestore;
  const original = { calories: 2200, protein: 140 };
  await writeGoals(db, uid, "2025-03-01", original);
  const values = applySelection(original, { calories: 2600, protein: 65 }, ["calories"]);
  if (!values) throw new Error("変更なし");
  await writeGoals(db, uid, "2025-03-08", values);
  expect((await getDoc(doc(db, "users", uid, "goals", "2025-03-01"))).data()).toEqual(original);
  expect((await getDoc(doc(db, "users", uid, "goals", "2025-03-08"))).data()).toEqual({
    calories: 2600,
    protein: 140,
  });
});
