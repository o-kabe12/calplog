"use client";
import Link from "next/link";
import { redirect, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Surface } from "@/components/ui/overlay";
import { useAuth } from "@/features/auth/AuthProvider";
import { topics } from "./topics";

export default function Guide() {
  const { user } = useAuth();
  if (!user) redirect("/");
  return (
    <Surface>
      <Suspense fallback={<p role="status">読み込み中…</p>}>
        <GuideContent />
      </Suspense>
    </Surface>
  );
}

function GuideContent() {
  const slug = useSearchParams().get("topic");
  const topic = topics.find((t) => t.slug === slug);
  return (
    <main className="mx-auto max-w-xl min-h-dvh px-[var(--gutter)] pt-2 pb-[calc(14px+env(safe-area-inset-bottom))] flex flex-col">
      <Link
        href={topic ? "/mypage/guide" : "/mypage"}
        className="inline-flex items-center -ml-1.5 gap-1.5 min-h-11 self-start font-medium text-sm text-[var(--action)]"
      >
        <ChevronLeft size={21} />
        {topic ? "使い方ガイド" : "マイページ"}
      </Link>
      {topic ? (
        <>
          <h1 className="text-[23px] font-bold mt-5">{topic.title}</h1>
          <ol className="mt-12 space-y-7">
            {topic.steps.map(({ title, body }, i) => (
              <li key={title}>
                <h2 className="flex items-center gap-[13px] text-[17px] font-semibold">
                  <span
                    aria-hidden
                    className="size-[30px] bg-[var(--soft)] text-[var(--action)] rounded-full text-[15px] grid place-items-center"
                  >
                    {i + 1}
                  </span>
                  {title}
                </h2>
                <p className="mt-[18px] whitespace-pre-line text-sm leading-[26px] text-[var(--secondary)]">
                  {body}
                </p>
              </li>
            ))}
          </ol>
          <aside className="mt-[42px] mb-8 bg-[var(--field)] rounded-[14px] px-[15px] py-[18px] whitespace-pre-line text-[13px] leading-[27px] text-[var(--secondary)]">
            {topic.note}
          </aside>
          <Link className="cp-button mt-auto" data-tone="primary" href={topic.href}>
            {topic.action}
          </Link>
        </>
      ) : (
        <>
          <h1 className="mt-3 text-[26px] font-bold">使い方ガイド</h1>
          <TopicLink topic={topics[0]} featured />
          <h2 className="mt-9 mb-3 text-sm font-semibold text-[var(--secondary)]">目的から探す</h2>
          {topics.slice(1).map((t) => (
            <TopicLink key={t.slug} topic={t} />
          ))}
        </>
      )}
    </main>
  );
}

function TopicLink({
  topic,
  featured = false,
}: {
  topic: (typeof topics)[number];
  featured?: boolean;
}) {
  return (
    <Link
      href={"/mypage/guide?topic=" + topic.slug}
      className={
        featured
          ? "mt-7 bg-[var(--soft)] rounded-[18px] p-5 min-h-[116px] flex flex-col justify-center gap-4"
          : "flex items-center min-h-[66px] border-b border-[var(--rule)] px-1"
      }
    >
      <span
        className={
          "flex w-full items-center " +
          (featured ? "text-lg font-bold text-[var(--action)] gap-3" : "font-medium gap-4")
        }
      >
        <svg
          aria-hidden
          width="23"
          height="23"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--action)"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.9"
        >
          <path d={topic.icon} />
        </svg>
        {topic.title}
        <ChevronRight
          className="ml-auto"
          size={18}
          color={featured ? "var(--action)" : "var(--secondary)"}
        />
      </span>
      {featured && (
        <span className="text-sm text-[var(--secondary)]">
          食材を検索して、食べた量を入力するまで
        </span>
      )}
    </Link>
  );
}
