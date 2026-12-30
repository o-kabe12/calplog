import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "../src/features/auth/AuthProvider";
import { useFoodCalculatorStore as store, startMember } from "../src/lib/foodCalculatorStore";

type Account = { uid: string } | null;
const sdk = vi.hoisted(() => ({
  auth: { currentUser: null as Account },
  notify: (_user: Account) => {
    void _user;
  },
  popup: vi.fn(),
  signOut: vi.fn(),
  sync: vi.fn(),
  unsubscribe: vi.fn(),
}));
vi.mock("../src/lib/firebase", () => ({ getClientAuth: () => sdk.auth, getClientDb: () => ({}) }));
vi.mock("firebase/auth", () => ({
  GoogleAuthProvider: class {
    setCustomParameters() {}
  },
  onAuthStateChanged: (_: unknown, listener: typeof sdk.notify) => {
    sdk.notify = listener;
    return sdk.unsubscribe;
  },
  signInWithPopup: sdk.popup,
  signOut: sdk.signOut,
}));
vi.mock("firebase/firestore", () => ({ waitForPendingWrites: sdk.sync }));

function update(user: Account) {
  sdk.auth.currentUser = user;
  act(() => sdk.notify(user));
}
function Probe() {
  const { user, login, logout, busy } = useAuth();
  return (
    <button onClick={user ? logout : login} disabled={busy}>
      {user?.uid ?? "guest"}
    </button>
  );
}
beforeEach(() => {
  vi.resetAllMocks();
  sdk.auth.currentUser = null;
  startMember();
  localStorage.clear();
  vi.spyOn(window, "confirm").mockReturnValue(true);
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const click = () => userEvent.setup().click(screen.getByRole("button"));

it("初期判定中は情報を出さず、空のゲストは確認不要でログインできる", async () => {
  expect(screen.queryByRole("button")).toBeNull();
  update(null);
  await click();
  expect(window.confirm).not.toHaveBeenCalled();
  expect(sdk.popup).toHaveBeenCalledOnce();
  update({ uid: "A" });
  expect(screen.getByText("A")).toBeTruthy();
  cleanup();
  expect(sdk.unsubscribe).toHaveBeenCalledOnce();
});
it("確認のキャンセル・Googleの中断・通信失敗では保持し、認証成功でだけゲスト入力を破棄する", async () => {
  update(null);
  store.getState().updateEntry(0, "grams", "120");
  const key = localStorage.key(0)!;
  vi.mocked(window.confirm).mockReturnValueOnce(false);
  await click();
  expect(sdk.popup).not.toHaveBeenCalled();
  sdk.popup.mockRejectedValueOnce(
    Object.assign(new Error(), { code: "auth/popup-closed-by-user" }),
  );
  await click();
  expect(screen.queryByRole("alert")).toBeNull();
  sdk.popup.mockRejectedValueOnce(new Error());
  await click();
  expect(screen.getByRole("alert")).toBeTruthy();
  expect(localStorage.getItem(key)).toContain("120");
  expect(store.getState().entries[0].grams).toBe("120");
  await click();
  update({ uid: "A" });
  expect(localStorage.getItem(key)).toBeNull();
  expect(store.getState().entries[0].grams).toBe("");
});
it("同期完了を待機し、ログアウト・再ログイン・アカウント切替で前の入力を表示しない", async () => {
  update({ uid: "A" });
  store.getState().updateFreeEntry(0, "name", "Aの食事");
  expect(localStorage.length).toBe(0);
  const pending = Promise.withResolvers<void>();
  sdk.sync.mockReturnValueOnce(pending.promise);
  await click();
  expect(sdk.signOut).not.toHaveBeenCalled();
  pending.resolve();
  await waitFor(() => expect(sdk.signOut).toHaveBeenCalledOnce());
  update(null);
  expect(store.getState().freeEntries[0].name).toBe("");
  update({ uid: "A" });
  store.getState().updateEntry(0, "grams", "100");
  update({ uid: "B" });
  expect(screen.getByText("B")).toBeTruthy();
  expect(store.getState().entries[0].grams).toBe("");
});
it("同期中にアカウントが切り替わっても別ユーザーをログアウトさせない", async () => {
  update({ uid: "A" });
  const pending = Promise.withResolvers<void>();
  sdk.sync.mockReturnValueOnce(pending.promise);
  await click();
  update({ uid: "B" });
  await act(async () => pending.resolve());
  expect(sdk.signOut).not.toHaveBeenCalled();
});

it("日付が変わったら前日分を引き継がない", async () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date(2026, 0, 1, 23, 59, 59));
    update(null);
    store.getState().updateFreeEntry(0, "name", "昨日の食材");
    const key = localStorage.key(0)!;
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(localStorage.getItem(key)).toBeNull();
    expect(store.getState().freeEntries[0].name).toBe("");
  } finally {
    vi.useRealTimers();
  }
  await click();
  expect(window.confirm).not.toHaveBeenCalled();
});

it("同期失敗時はログアウトせず再試行できる", async () => {
  update({ uid: "A" });
  sdk.sync.mockRejectedValueOnce(new Error("offline"));
  await click();
  expect(screen.getByRole("alert")).toBeTruthy();
  expect(sdk.signOut).not.toHaveBeenCalled();
  await click();
  expect(sdk.signOut).toHaveBeenCalledOnce();
});

it("待機を取り消したら同期完了後もログインを維持し、改めてログアウトできる", async () => {
  update({ uid: "A" });
  const pending = Promise.withResolvers<void>();
  sdk.sync.mockReturnValueOnce(pending.promise);
  await click();
  await userEvent.setup().click(screen.getByRole("button", { name: "待機を取り消す" }));
  await act(async () => pending.resolve());
  expect(sdk.signOut).not.toHaveBeenCalled();
  await click();
  expect(sdk.signOut).toHaveBeenCalledOnce();
});
