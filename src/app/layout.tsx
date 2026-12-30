import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/features/auth/AuthProvider";

import { ToastContainer } from "react-toastify";

export const metadata: Metadata = {
  title: "CalPlog - TOP",
  description: "カロリーとタンパク質を簡単に計算・記録できるアプリです。",
  keywords: ["カロリー", "タンパク質", "計算", "記録", "アプリ", "calplog"],
  openGraph: {
    title: "CalPlog",
    description: "カロリーとタンパク質を簡単に計算・記録できるアプリです。",
    url: "https://calplog.vercel.app/",
    siteName: "CalPlog",
    images: [
      {
        url: "https://calplog.vercel.app/ogp.jpg",
        width: 1280,
        height: 670,
        alt: "CalPlog OGP Image",
      },
    ],
    locale: "ja_JP",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>
        <AuthProvider>
          {children}
          <ToastContainer />
        </AuthProvider>
      </body>
    </html>
  );
}
