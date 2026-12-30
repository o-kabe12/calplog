"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, CalendarDays, UserRound } from "lucide-react";

export function Navigation() {
  const path = usePathname();
  return (
    <nav aria-label="メイン" className="flex justify-around border-t border-[var(--rule)] pt-2">
      {(
        [
          ["/", "ホーム", House],
          ["/records", "記録", CalendarDays],
          ["/mypage", "マイページ", UserRound],
        ] as const
      ).map(([href, name, Icon]) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : undefined}
          className="flex flex-1 flex-col items-center gap-1 text-xs text-[var(--secondary)] aria-[current=page]:text-[var(--action)] aria-[current=page]:font-bold"
        >
          <Icon size={22} strokeWidth={path === href ? 2.7 : 1.7} aria-hidden />
          {name}
        </Link>
      ))}
    </nav>
  );
}
export const dock =
  "fixed inset-x-0 bottom-0 mx-auto max-w-xl bg-[var(--surface)] px-[var(--gutter)] pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]";
