import { entryWrite, localDay } from "@/features/records/entries";
import { getClientDb } from "@/lib/firebase";
import { useAuth } from "@/features/auth/AuthProvider";
import Link from "next/link";

export function SaveButton({ result }: { result: { calories: number; protein: number } }) {
  const { user, busy, sync } = useAuth();

  const valid =
    Number.isFinite(result.calories) &&
    result.calories >= 0 &&
    result.calories <= 100000 &&
    Number.isFinite(result.protein) &&
    result.protein >= 0 &&
    result.protein <= 10000;

  function handleSave() {
    if (!user || busy || !valid) return;
    const date = localDay();
    // The current calculator replaces one daily total until itemized input in #15.
    const write = entryWrite(
      getClientDb(),
      user.uid,
      { date, name: "本日の計算結果", unit: "食", quantity: 1, ...result },
      "calculator",
    );
    sync.save(write.key, write.run);
  }

  return (
    <div className="mt-8">
      {!user ? (
        <Link
          href="/login"
          className="block w-full max-w-md mx-auto px-6 py-3 bg-gray-900 text-white text-center rounded-lg hover:bg-gray-800 transition-colors duration-200 cursor-pointer"
        >
          ログインして記録を始める
        </Link>
      ) : !valid ? (
        <p role="alert" className="text-red-800">
          数値を確認し、計算し直してください。
        </p>
      ) : (
        <button
          disabled={busy || ["saving", "waiting", "failed"].includes(sync.snapshot())}
          onClick={handleSave}
          className="block w-full max-w-md mx-auto px-6 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors duration-200 cursor-pointer"
        >
          本日の結果を保存
        </button>
      )}
    </div>
  );
}
