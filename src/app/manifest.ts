import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "CalPlog",
    short_name: "CalPlog",
    description: "カロリーとタンパク質を簡単に計算・記録できるアプリです。",
    lang: "ja",
    scope: "/",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#11664e",
    icons: [
      { src: "/icons/calplog-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/calplog-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/calplog-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
