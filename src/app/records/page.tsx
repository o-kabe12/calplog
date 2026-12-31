"use client";
import { DailyTotals } from "@/features/goals/DailyTotals";
import { useGoals } from "@/features/goals/useGoals";
import { DayWeight } from "@/features/profile/WeightEntry";
import { AddMeal } from "@/features/home/AddMeal";
import { useMealWrites } from "@/features/home/useMemberDay";
import { Button } from "@/components/ui/controls";
import { Navigation, dock } from "@/features/home/Navigation";
import { Surface } from "@/components/ui/overlay";
import { useEntries } from "@/features/records/useEntries";
import { useAuth } from "@/features/auth/AuthProvider";
import { redirect } from "next/navigation";

import RecordCard from "../component/RecordCard";
import { sumRows, displayTotals } from "@/features/foods/calculate";
import type { SavedEntry } from "@/features/records/entries";
import { useState, useMemo } from "react";
import FilteredTabs from "../component/FilteredTabs";

const FILTER_ALL = "all";

export default function MyPage() {
  const { user } = useAuth();
  if (!user) redirect("/");
  return (
    <Surface>
      <div className="min-h-dvh pb-24">
        <Records uid={user.uid} />
      </div>
      <div className={dock}>
        <Navigation />
      </div>
    </Surface>
  );
}
function Records({ uid }: { uid: string }) {
  const { today } = useAuth();
  const [day, setDay] = useState<string | null>(null);
  const { data, error, isLoading } = useEntries(uid, day);
  const records = useMemo(() => {
    const groups = new Map<string, SavedEntry[]>();
    for (const row of data ?? []) {
      const rows = groups.get(row.date) ?? [];
      rows.push(row);
      groups.set(row.date, rows);
    }
    return Array.from(groups, ([date, rows]) => ({ date, ...sumRows(rows) }));
  }, [data]);

  const [selectedMonth, setSelectedMonth] = useState<string>(FILTER_ALL);

  const recordMonthList = useMemo(() => {
    return [...new Set(records.map((record) => record.date.slice(0, 7)))];
  }, [records]);

  const filteredRecords = useMemo(() => {
    return selectedMonth === FILTER_ALL
      ? records
      : records.filter((record) => record.date.slice(0, 7) === selectedMonth);
  }, [records, selectedMonth]);

  const handleMonthClick = (month: string) => {
    setSelectedMonth(month);
  };

  const renderPageLayout = (content: React.ReactNode) => (
    <>
      <main className="py-12 px-6 max-w-[1200px] mx-auto">
        <div className="max-w-2xl mx-auto text-center">{content}</div>
      </main>
    </>
  );

  if (day)
    return renderPageLayout(
      <>
        <button onClick={() => setDay(null)} className="underline mb-5">
          記録一覧に戻る
        </button>
        <h1 className="text-xl font-bold">{day} の食事</h1>
        <DayWeight key={uid + day} uid={uid} day={day} />
        {error ? (
          <p role="alert">読み込みに失敗しました。</p>
        ) : isLoading ? (
          <p>読み込み中...</p>
        ) : (
          <DayMeals key={day} uid={uid} day={day} rows={data ?? []} />
        )}
      </>,
    );
  if (isLoading) {
    return renderPageLayout(<p className="text-gray-500">読み込み中...</p>);
  }

  if (error) {
    return renderPageLayout(<p className="text-red-500">データの読み込みに失敗しました。</p>);
  }

  return (
    <>
      <main className="py-12 px-6 max-w-[1200px] mx-auto">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl font-bold mb-8">記録</h1>
          <label className="flex items-center gap-3 mb-5">
            日付を選択
            <input
              type="date"
              max={today.day}
              className="rounded-xl bg-[var(--field)] p-3 min-w-0"
              onChange={(e) => {
                const d = e.target.value;
                if (d && d <= today.day && e.target.validity.valid) setDay(d);
              }}
            />
          </label>
          {!records.length && <p>記録はありません。</p>}{" "}
          <FilteredTabs
            recordMonthList={recordMonthList}
            selectedMonth={selectedMonth}
            handleMonthClick={handleMonthClick}
            filterAllValue={FILTER_ALL}
          />
          <div className="space-y-4">
            {filteredRecords.map((record) => (
              <div key={record.date}>
                <RecordCard record={record} />
                <button
                  className="underline p-2"
                  aria-label={record.date + "の明細を見る"}
                  onClick={() => setDay(record.date)}
                >
                  明細を見る
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}

function DayMeals({ uid, day, rows }: { uid: string; day: string; rows: SavedEntry[] }) {
  const writes = useMealWrites(uid, day);
  const props = { ...writes, day, historical: true };
  const targets = useGoals(uid, day);
  return (
    <>
      <div className="my-5 text-left">
        {targets?.error && <p role="alert">目標を読み込めませんでした。</p>}
        <DailyTotals rows={rows} goals={targets?.goals} label="この日の合計" />
      </div>
      {!rows.length ? (
        <p>記録はありません。</p>
      ) : (
        <ul>
          {rows.map((row) => (
            <li key={row.id}>
              <AddMeal
                {...props}
                original={row}
                trigger={
                  <button className="w-full py-3 border-b break-words">
                    {row.name}　{row.quantity} {row.unit}　{displayTotals(row).calories} kcal ／{" "}
                    {displayTotals(row).protein} g<span className="sr-only">記録を編集</span>
                  </button>
                }
              />
            </li>
          ))}
        </ul>
      )}
      <AddMeal
        {...props}
        existing={rows}
        count={rows.length}
        trigger={<Button className="mt-5">食事を追加</Button>}
      />
    </>
  );
}
