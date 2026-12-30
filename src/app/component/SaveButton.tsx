import { doc, setDoc } from "firebase/firestore";
import { getClientDb } from "@/lib/firebase";
import { useAuth } from "@/features/auth/AuthProvider";
import Link from "next/link";
import { toast } from "react-toastify";

export function SaveButton({ result }: { result: { calories: number; protein: number } }) {
  const { user, busy } = useAuth();

  const handleSave = async () => {
    if (!user || busy) {
      alert("ログインしていません！");
      return;
    }

    const today = new Date().toLocaleDateString("ja-JP", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }); //　記録用の日付フォーマット(xx/xx/xx)
    const formattedToday = today.replace(/\//g, "-"); // db用 YYYY-MM-DD形式に変換
    try {
      await setDoc(doc(getClientDb(), "users", user.uid, "records", formattedToday), {
        calories: result.calories,
        protein: result.protein,
        date: today,
      });
      toast.success("保存しました！", { autoClose: 1000, hideProgressBar: true });
    } catch (e) {
      console.error(e);
      toast.error("保存に失敗しました", { autoClose: 1000, hideProgressBar: true });
    }
  };

  return (
    <div className="mt-8">
      {!user ? (
        <Link
          href="/login"
          className="block w-full max-w-md mx-auto px-6 py-3 bg-gray-900 text-white text-center rounded-lg hover:bg-gray-800 transition-colors duration-200 cursor-pointer"
        >
          ログインして記録を始める
        </Link>
      ) : (
        <button
          disabled={busy}
          onClick={handleSave}
          className="block w-full max-w-md mx-auto px-6 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors duration-200 cursor-pointer"
        >
          本日の結果を保存
        </button>
      )}
    </div>
  );
}
