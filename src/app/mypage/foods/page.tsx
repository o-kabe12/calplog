"use client";
import { redirect } from "next/navigation";
import { useAuth } from "@/features/auth/AuthProvider";
import { Manage } from "@/features/library/Manage";
import { useLibrary } from "@/features/library/useLibrary";
export default function Page() {
  const { user } = useAuth();
  if (!user) redirect("/");
  return <Foods uid={user.uid} />;
}
function Foods({ uid }: { uid: string }) {
  const library = useLibrary(uid);
  return <Manage library={library} />;
}
