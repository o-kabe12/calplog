"use client";
import { useAuth } from "@/features/auth/AuthProvider";
import { Home } from "@/features/home/Home";
import { useMemberDay } from "@/features/home/useMemberDay";

export default function Page() {
  const { user, today, addGuest } = useAuth();
  return user ? (
    <Member key={today.day} uid={user.uid} day={today.day} />
  ) : (
    <Home key={today.day} rows={today.rows} add={addGuest} unavailable={today.unavailable} />
  );
}
function Member({ uid, day }: { uid: string; day: string }) {
  const member = useMemberDay(uid, day);
  return <Home rows={member.data} add={member.add} member={member} />;
}
