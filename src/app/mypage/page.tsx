"use client";
import Header from "../component/Header";
import { useEntries } from "@/features/records/useEntries";
import { useAuth } from "@/features/auth/AuthProvider";
import { redirect } from "next/navigation";

import RecordCard from "../component/RecordCard";
import { RecordType } from "@/types";
import { useState, useMemo } from "react";
import FilteredTabs from "../component/FilteredTabs";

const FILTER_ALL = "all";

export default function MyPage() {
  const { user } = useAuth();
  if (!user) redirect("/");
  return <Records uid={user.uid} />;
}
function Records({ uid }: { uid: string }) {
  const [day, setDay] = useState<string | null>(null);
  const { data, error, isLoading } = useEntries(uid, day);
  const records = useMemo(() => {
    const totals = new Map<string, RecordType>();
    for (const row of data ?? []) {
      const current = totals.get(row.date) ?? { date: row.date, calories: 0, protein: 0 };
      current.calories += row.calories;
      current.protein += row.protein;
      totals.set(row.date, current);
    }
    return Array.from(totals.values(), (r) => ({
      ...r,
      calories: Math.round(r.calories),
      protein: Math.round(r.protein * 10) / 10,
    }));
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
      <Header />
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
        {error ? (
          <p role="alert">読み込みに失敗しました。</p>
        ) : isLoading ? (
          <p>読み込み中...</p>
        ) : !data?.length ? (
          <p>記録はありません。</p>
        ) : (
          <ul>
            {data.map((row) => (
              <li className="py-3 border-b break-words" key={row.id}>
                {row.name}　{row.quantity} {row.unit}　{row.calories} kcal ／ {row.protein} g
              </li>
            ))}
          </ul>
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
      <Header />
      <main className="py-12 px-6 max-w-[1200px] mx-auto">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl font-bold text-gray-900 text-center mb-3">こんにちは！</h1>
          <h2 className="text-xl text-gray-600 text-center mb-12">マイページへようこそ</h2>
          <p className="text-center text-gray-500 mb-12">
            ここでは、あなたのログの記録を確認できます。
          </p>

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
