"use client";
import { Suspense } from "react";
import { redirect, useSearchParams } from "next/navigation";
import { Surface } from "@/components/ui/overlay";
import { useAuth } from "@/features/auth/AuthProvider";
import { Navigation, dock } from "@/features/home/Navigation";
import { Calendar } from "@/features/records/MonthCalendar";
import { DayDetail } from "@/features/records/DayDetail";
import { shiftDate, validDay } from "@/features/records/calendar";

export default function Page() {
  const { user, today } = useAuth();
  if (!user) redirect("/");
  return (
    <Surface>
      <Suspense fallback={<p role="status">読み込み中…</p>}>
        <Records key={user.uid} uid={user.uid} today={today.day} />
      </Suspense>
    </Surface>
  );
}

function Records({ uid, today }: { uid: string; today: string }) {
  const params = useSearchParams();
  const selected = params.get("day");
  const monthStart = params.get("month") + "-01";
  const month = (validDay(monthStart, today) ? monthStart : today).slice(0, 7);
  function move(value: string) {
    window.history.replaceState(
      null,
      "",
      "/records?month=" +
        value +
        (new URLSearchParams(window.location.search).get("tab") === "graph" ? "&tab=graph" : ""),
    );
    window.scrollTo(0, 0);
  }
  if (validDay(selected, today)) {
    function change(delta: number) {
      // Use the current URL even if a previous transition has not rendered yet.
      const active = new URLSearchParams(window.location.search).get("day");
      if (!validDay(active, today)) return;
      const next = shiftDate(active, delta);
      if (!validDay(next, today)) return;
      window.history.replaceState(null, "", "/records?day=" + next);
      window.scrollTo(0, 0);
    }
    return (
      <DayDetail
        key={selected}
        uid={uid}
        day={selected}
        today={today}
        change={change}
        back={() => move(selected.slice(0, 7))}
      />
    );
  }
  return (
    <>
      <main className="mx-auto max-w-xl min-h-dvh px-[var(--gutter)] pt-3 pb-[calc(112px+env(safe-area-inset-bottom))]">
        <Calendar
          key={month}
          graph={params.get("tab") === "graph"}
          uid={uid}
          month={month}
          today={today}
          move={move}
          open={(day) => {
            window.history.pushState(null, "", "/records?day=" + day);
            window.scrollTo(0, 0);
          }}
        />
      </main>
      <div className={dock}>
        <Navigation />
      </div>
    </>
  );
}
