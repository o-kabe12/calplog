import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/features/auth/AuthProvider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#101714" },
  ],
};

export const metadata: Metadata = {
  title: "CalPlog",
  applicationName: "CalPlog",
  appleWebApp: { capable: true, title: "CalPlog", statusBarStyle: "default" },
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
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
