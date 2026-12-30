import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import FreeFoodEntry from "../src/app/component/FreeFoodEntry";

afterEach(cleanup);
it("自由入力の編集・追加・削除を対応する行に通知する", async () => {
  const user = userEvent.setup();
  const update = vi.fn(),
    add = vi.fn(),
    remove = vi.fn();
  render(
    <FreeFoodEntry
      freeEntries={[{ name: "", calories: "", protein: "" }]}
      updateFreeEntry={update}
      addFreeEntry={add}
      removeFreeEntry={remove}
    />,
  );
  await user.type(screen.getByRole("spinbutton", { name: "カロリー" }), "8");
  expect(update).toHaveBeenCalledWith(0, "calories", "8");
  await user.click(screen.getByRole("button", { name: "＋ 自由入力欄を追加" }));
  expect(add).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "自由入力1行目を削除" }));
  expect(remove).toHaveBeenCalledWith(0);
});
