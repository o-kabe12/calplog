import { act, renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { useEntries } from "../src/features/records/useEntries";
import { subscribeEntries, type SavedEntry } from "../src/features/records/entries";
import { EntrySync } from "../src/features/records/sync";

vi.mock("../src/lib/firebase", () => ({ getClientDb: () => ({}) }));
vi.mock("../src/features/records/entries", () => ({ subscribeEntries: vi.fn() }));

it("日付とUIDの切替で購読を解除し、以前の通知を無視する", () => {
  const mock = vi.mocked(subscribeEntries);
  const stop = vi.fn();
  mock.mockReturnValue(stop);
  const first = { uid: "a", day: "2026-12-01" };
  const { result, rerender, unmount } = renderHook(({ uid, day }) => useEntries(uid, day), {
    initialProps: first,
  });
  const send = mock.mock.calls[0][3];
  const rows: SavedEntry[] = [
    { date: first.day, id: "1", name: "米", quantity: 1, unit: "杯", calories: 234, protein: 3 },
  ];
  act(() => send(rows));
  expect(result.current.data).toEqual(rows);
  rerender({ ...first, day: "2026-12-02" });
  expect(stop).toHaveBeenCalledOnce();
  expect(result.current.data).toBeUndefined();
  act(() => send(rows));
  expect(result.current.data).toBeUndefined();
  rerender({ ...first, uid: "b" });
  act(() => mock.mock.calls[1][3](rows));
  expect(result.current.data).toBeUndefined();
  unmount();
  expect(stop).toHaveBeenCalledTimes(3);
});

it("未同期・拒否・再試行を区別し、再試行中の連打とログアウト時の追加を防ぐ", async () => {
  const sync = new EntrySync();
  const write = vi.fn().mockRejectedValueOnce(new Error("rejected")).mockResolvedValue(undefined);
  sync.setOffline(true);
  expect(sync.save("entry", write)).toBe(true);
  expect(sync.snapshot()).toBe("waiting");
  expect(sync.save("entry", write)).toBe(false);
  sync.setOffline(false);
  expect(sync.snapshot()).toBe("saving");
  await expect(sync.drain(async () => {})).rejects.toThrow();
  expect(sync.snapshot()).toBe("failed");
  sync.unlock();
  sync.retry();
  sync.retry();
  await sync.drain(async () => {});
  expect(sync.save("new", write)).toBe(false);
  expect(sync.snapshot()).toBe("saved");
  expect(write).toHaveBeenCalledTimes(2);
});
it("遅延した登録の失敗を取り消し後に再送しない", async () => {
  const sync = new EntrySync();
  const pending = Promise.withResolvers<void>();
  const first = vi.fn(() => pending.promise);
  const remove = vi.fn(async () => {});
  sync.save("day_uuid", first);
  sync.save("day_uuid", remove, true);
  await sync.drain(async () => {});
  pending.reject(new Error("late"));
  await Promise.resolve();
  sync.unlock();
  sync.retry();
  expect(first).toHaveBeenCalledOnce();
  expect(remove).toHaveBeenCalledOnce();
  expect(sync.snapshot()).toBe("saved");
});
