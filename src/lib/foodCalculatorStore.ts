import { create } from "zustand";

import { sampleFoods } from "../data/sampleFoods";
import { FoodEntryInput, FreeEntry, CalculationResult } from "../types";

// エントリの型定義は types/index.ts から import

// ストアの状態とアクション
interface FoodCalculatorStore {
  entries: FoodEntryInput[];
  freeEntries: FreeEntry[];
  result: CalculationResult | null;
  sampleFoods: typeof sampleFoods;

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
  entries: [{ foodId: sampleFoods[0]?.id || "", grams: "", units: "" }],
  freeEntries: [{ name: "", calories: "", protein: "" }],
  result: null,
  sampleFoods,

  addEntry: () =>
    set((state) => ({
      entries: [...state.entries, { foodId: sampleFoods[0]?.id || "", grams: "", units: "" }],
    })),

  addFreeEntry: () =>
    set((state) => ({
      freeEntries: [...state.freeEntries, { name: "", calories: "", protein: "" }],
    })),

  updateEntry: (index, key, value) =>
    set((state) => ({
      entries: state.entries.map((entry, i) => (i === index ? { ...entry, [key]: value } : entry)),
    })),

  updateFreeEntry: (index, key, value) =>
    set((state) => ({
      freeEntries: state.freeEntries.map((entry, i) =>
        i === index ? { ...entry, [key]: value } : entry,
      ),
    })),

  removeEntry: (index) =>
    set((state) => ({
      entries: state.entries.filter((_, i) => i !== index),
    })),

  removeFreeEntry: (index) =>
    set((state) => ({
      freeEntries: state.freeEntries.filter((_, i) => i !== index),
    })),

  calculate: () => {
    const { entries, freeEntries } = get();
    let totalCalories = 0;
    let totalProtein = 0;

    // プルダウン分
    entries.forEach((entry) => {
      const food = sampleFoods.find((f) => f.id === entry.foodId);
      if (!food) return;

      // 個数入力タイプ
      if (food.unitType === "個" && food.perUnit) {
        const units = parseFloat(entry.units);
        if (!isNaN(units)) {
          const grams = food.perUnit * units;
          totalCalories += (food.caloriesPer100g * grams) / 100;
          totalProtein += (food.proteinPer100g * grams) / 100;
        }
      } else {
        // グラム入力タイプ
        const grams = parseFloat(entry.grams);
        if (!isNaN(grams)) {
          totalCalories += (food.caloriesPer100g * grams) / 100;
          totalProtein += (food.proteinPer100g * grams) / 100;
        }
      }
    });

    // 自由入力分
    freeEntries.forEach((entry) => {
      const cal = parseFloat(entry.calories);
      const pro = parseFloat(entry.protein);
      if (entry.name && !isNaN(cal) && !isNaN(pro)) {
        totalCalories += cal;
        totalProtein += pro;
      }
    });

    set({
      result: {
        calories: Math.round(totalCalories),
        protein: Math.round(totalProtein * 10) / 10,
      },
    });
  },

  resetEntries: () =>
    set({
      entries: [{ foodId: sampleFoods[0]?.id || "", grams: "", units: "" }],
      freeEntries: [{ name: "", calories: "", protein: "" }],
      result: null,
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
      JSON.stringify({ state: { entries, freeEntries, result }, version: 0 }),
    );
  } catch {
    /* Use memory if private browsing blocks storage. */
  }
});

export function startGuest() {
  const key = todayKey();
  if (guestKey === key) return;
  const expired = guestKey;
  guestKey = null;
  store.getState().resetEntries();
  try {
    if (expired) localStorage.removeItem(expired);
    const raw = localStorage.getItem(key);
    const draft: Draft | undefined = raw ? JSON.parse(raw)?.state : undefined;
    if (draft && Array.isArray(draft.entries) && Array.isArray(draft.freeEntries)) {
      store.setState({
        entries: draft.entries,
        freeEntries: draft.freeEntries,
        result: draft.result ?? null,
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
