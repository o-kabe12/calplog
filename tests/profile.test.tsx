import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ProfileForm, type Profile } from "../src/features/profile/ProfileForm";
afterEach(cleanup);
const profile: Profile = {
  age: 28,
  height: 172,
  sex: "male",
  purpose: "gain",
  activity: "moderate",
  bodyFat: null,
};
it("プロフィール変更だけで引き継いだ体重を実測にせず、変更した体重だけを渡す", async () => {
  const save = vi.fn(() => true);
  const form = (kg: number) => <ProfileForm profile={profile} kg={kg} busy={false} save={save} />;
  const { rerender } = render(form(70));
  const field = screen.getByLabelText(/体重（kg）/);
  rerender(form(69.8));
  await waitFor(() => expect((field as HTMLInputElement).value).toBe("69.8"));
  fireEvent.change(screen.getByLabelText(/身長/), { target: { value: "175" } });
  fireEvent.click(screen.getByText("プロフィールを保存"));
  await waitFor(() => expect(save).toHaveBeenCalledWith({ ...profile, height: 175 }, undefined));
  fireEvent.change(field, { target: { value: "71.5" } });
  fireEvent.click(screen.getByText("プロフィールを保存"));
  await waitFor(() => expect(save).toHaveBeenLastCalledWith({ ...profile, height: 175 }, 71.5));
});
it("成人から17歳に変更すると目的を健康維持・成長に限定する", async () => {
  const save = vi.fn(() => true);
  render(<ProfileForm profile={profile} kg={65} busy={false} save={save} />);
  fireEvent.change(screen.getByLabelText(/年齢/), { target: { value: "17" } });
  expect(screen.queryByText("筋肉をつけるための増量")).toBeNull();
  fireEvent.click(screen.getByText("プロフィールを保存"));
  await waitFor(() =>
    expect(save).toHaveBeenCalledWith({ ...profile, age: 17, purpose: "maintain" }, undefined),
  );
});
