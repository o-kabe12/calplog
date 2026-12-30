"use client";
import { useAuth } from "@/features/auth/AuthProvider";
import { redirect } from "next/navigation";
export default function LoginPage() {
  const { user, login, busy } = useAuth();
  if (user) redirect("/");
  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4">
      <div className="w-full max-w-md p-8 bg-white rounded-xl shadow-sm border border-gray-100">
        <h1 className="text-3xl font-bold text-center text-gray-900 mb-8">CalPlog</h1>
        <p className="text-center text-gray-600 mb-8">Googleアカウントでログインしてください</p>
        <button
          disabled={busy}
          onClick={login}
          className="w-full px-6 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors duration-200 flex items-center justify-center gap-2 md:cursor-pointer"
        >
          {busy ? "ログイン中…" : "Googleでログイン"}
        </button>
      </div>
    </main>
  );
}
