import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { AddMeal } from "../src/features/home/AddMeal";
afterEach(cleanup);
it("未入力は記録せず、ゼロを含む直接入力を明細として一度追加する", async () => {
  const add = vi.fn(() => true);
  const user = userEvent.setup();
  render(<AddMeal day="2026-12-30" historical trigger={<button>開く</button>} add={add} />);
  await user.click(screen.getByText("開く"));
  await user.click(screen.getByRole("tab", { name: "直接入力" }));
  await user.click(screen.getByText("追加する"));
  expect(add).not.toHaveBeenCalled();
  await user.type(screen.getByLabelText(/食材名/), "お茶");
  await user.type(screen.getByLabelText(/カロリー/), "1");
  await user.type(screen.getByLabelText(/タンパク質/), "0");
  await user.click(screen.getByText("追加する"));
  expect(add).toHaveBeenCalledExactlyOnceWith(
    {
      date: "2026-12-30",
      name: "お茶",
      calories: 1,
      protein: 0,
      quantity: 1,
      unit: "食",
    },
    expect.stringMatching(/^2026-12-30_/),
    "add",
  );
});
