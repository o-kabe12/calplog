import { useRouter } from "next/navigation";
import { getClientDb } from "../../lib/firebase";
import { useAuth } from "../auth/AuthProvider";
import { localDay } from "../records/entries";
import { useGoals, writeGoals } from "./useGoals";
import { goalSchema, type Goals } from "./model";

export function useGoalEditor(uid: string, day: string) {
  const router = useRouter();
  const state = useGoals(uid, day);
  const { busy, sync } = useAuth();
  function save(values: Goals) {
    if (
      busy ||
      !state ||
      state.error ||
      day !== localDay() ||
      !goalSchema.safeParse(values).success ||
      !sync.save("goals_" + day, () => writeGoals(getClientDb(), uid, day, values), true)
    )
      return false;
    router.replace("/mypage");
    return true;
  }
  return { state, busy, save };
}
