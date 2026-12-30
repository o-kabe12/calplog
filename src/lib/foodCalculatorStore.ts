import { create } from "zustand";

import { total } from "../features/foods/calculate";
import { FoodEntryInput, FreeEntry, CalculationResult } from "../types";

// エントリの型定義は types/index.ts から import

// ストアの状態とアクション
interface FoodCalculatorStore {
  entries: FoodEntryInput[];
  freeEntries: FreeEntry[];
  result: CalculationResult | null;
  error: string | null;

  // アクション
  addEntry: () => void;
  addFreeEntry: () => void;
  updateEntry: (index: number, key: keyof FoodEntryInput, value: string) => void;
  updateFreeEntry: (index: number, key: keyof FreeEntry, value: string) => void;
  removeEntry: (index: number) => void;
  removeFreeEntry: (index: number) => void;
  calculate: () => void;
  resetEntries: () => void;
}

export const useFoodCalculatorStore = create<FoodCalculatorStore>()((set, get) => ({
  entries: [{ foodId: "01088", grams: "", units: "" }],
  freeEntries: [{ name: "", calories: "", protein: "" }],
  result: null,
  error: null,

  addEntry: () =>
    set((state) => ({
      result: null,
      error: null,
      entries: [...state.entries, { foodId: "01088", grams: "", units: "" }],
    })),

  addFreeEntry: () =>
    set((state) => ({
      result: null,
      error: null,
      freeEntries: [...state.freeEntries, { name: "", calories: "", protein: "" }],
    })),

  updateEntry: (index, key, value) =>
    set((state) => ({
      result: null,
      error: null,
      entries: state.entries.map((entry, i) =>
        i !== index
          ? entry
          : key === "foodId"
            ? { foodId: value, grams: "", units: "" }
            : key === "unit"
              ? { ...entry, unit: value, grams: "", units: "" }
              : { ...entry, [key]: value },
      ),
    })),

  updateFreeEntry: (index, key, value) =>
    set((state) => ({
      result: null,
      error: null,
      freeEntries: state.freeEntries.map((entry, i) =>
        i === index ? { ...entry, [key]: value } : entry,
      ),
    })),

  removeEntry: (index) =>
    set((state) => ({
      result: null,
      error: null,
      entries: state.entries.filter((_, i) => i !== index),
    })),

  removeFreeEntry: (index) =>
    set((state) => ({
      result: null,
      error: null,
      freeEntries: state.freeEntries.filter((_, i) => i !== index),
    })),

  calculate: () => {
    const { entries, freeEntries } = get();
    try {
      set({ result: total(entries, freeEntries), error: null });
    } catch (error) {
      set({
        result: null,
        error: error instanceof Error ? error.message : "入力を確認してください。",
      });
    }
  },

  resetEntries: () =>
    set({
      entries: [{ foodId: "01088", grams: "", units: "" }],
      freeEntries: [{ name: "", calories: "", protein: "" }],
      result: null,
      error: null,
    }),
}));

type Draft = Pick<FoodCalculatorStore, "entries" | "freeEntries" | "result">;
function todayKey() {
  const date = new Date();
  return (
    "calplog_entries_" +
    [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-")
  );
}

let guestKey: string | null = null;
const store = useFoodCalculatorStore;
store.subscribe(({ entries, freeEntries, result }) => {
  if (!guestKey || guestKey !== todayKey()) return;
  try {
    localStorage.setItem(
      guestKey,
      JSON.stringify({ state: { entries, freeEntries, result }, version: 1 }),
    );
  } catch {
    /* Use memory if private browsing blocks storage. */
  }
});

// Previous same-day drafts used sample IDs and a different weight per unit.
const legacyIds = [
  "",
  "11220",
  "01088",
  "12004",
  "04032",
  "10144",
  "06263",
  "07006",
  "07107",
  "11077",
  "11130",
  "04046",
  "11221",
];
function restoreEntry(entry: FoodEntryInput) {
  if (!/^(?:[1-9]|1[0-2])$/.test(entry.foodId)) return entry;
  const foodId = legacyIds[Number(entry.foodId)];
  const gramsPerItem: Record<string, number> = { "3": 50, "7": 150, "8": 100, "11": 40 };
  return {
    foodId,
    grams: entry.units ? String(Number(entry.units) * gramsPerItem[entry.foodId]) : entry.grams,
    units: "",
  };
}

export function startGuest() {
  const key = todayKey();
  if (guestKey === key) return;
  const expired = guestKey;
  guestKey = null;
  store.getState().resetEntries();
  try {
    if (expired) localStorage.removeItem(expired);
    const raw = localStorage.getItem(key);
    const saved = raw ? JSON.parse(raw) : undefined;
    const draft: Draft | undefined = saved?.state;
    if (draft && Array.isArray(draft.entries) && Array.isArray(draft.freeEntries)) {
      store.setState({
        entries: draft.entries.map(restoreEntry),
        freeEntries: draft.freeEntries,
        result: saved.version === 1 ? (draft.result ?? null) : null,
      });
    }
  } catch {
    /* An unreadable draft must not prevent sign-in. */
  }
  guestKey = key;
}

// A queued focus event from the guest view must not re-enable persistence after login.
export function refreshGuestDay() {
  if (guestKey !== null) startGuest();
}

export function hasGuestInput() {
  startGuest();
  const { entries, freeEntries } = store.getState();
  return (
    entries.some((e) => e.grams || e.units) ||
    freeEntries.some((e) => e.name.trim() || e.calories || e.protein)
  );
}

export function startMember() {
  const key = guestKey;
  guestKey = null;
  store.getState().resetEntries();
  if (key) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* Storage unavailable. */
    }
  }
}
