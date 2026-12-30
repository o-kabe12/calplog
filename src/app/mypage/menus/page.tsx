"use client";
import { redirect } from "next/navigation";
import { useAuth } from "@/features/auth/AuthProvider";
import { getClientDb } from "@/lib/firebase";
import { useMenus } from "@/features/menus/useMenus";
import { ManageMenus } from "@/features/menus/ManageMenus";
import { saveMenu } from "@/features/menus/storage";
import { useMealWrites } from "@/features/home/useMemberDay";
import { localDay } from "@/features/records/entries";

export default function Page() {
  const { user } = useAuth();
  if (!user) redirect("/");
  return <Menus uid={user.uid} />;
}
function Menus({ uid }: { uid: string }) {
  const { sync, busy } = useAuth();
  const state = useMenus(uid);
  const { library, weights } = useMealWrites(uid, localDay());
  if (state?.error) return <p role="alert">メニューを読み込めませんでした。</p>;
  return (
    <ManageMenus
      uid={uid}
      menus={state?.menus}
      library={library}
      weights={weights}
      save={(menu, remove) =>
        !busy &&
        sync.save("menu_" + menu.id, () => saveMenu(getClientDb(), uid, menu, remove), true)
      }
    />
  );
}
