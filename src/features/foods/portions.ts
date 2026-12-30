// Serving assumptions, separate from MEXT's nutrients per 100 g. See docs/foods.md.
type Portion = { unit: "杯" | "個" | "パック"; grams: number; source: string };
const rice = {
  unit: "杯",
  grams: 150,
  source: "https://www.maff.go.jp/j/syouan/keikaku/soukatu/okome_majime/content/health.html",
} as const;
const egg = {
  unit: "個",
  grams: 50,
  source: "https://www.ncgg.go.jp/hospital/guide/hepop/documents/data_eiyo2.pdf#page=6",
} as const;
export const portions: Partial<Record<string, Portion>> = {
  "01088": rice,
  "01085": rice,
  "12004": egg,
  "12005": egg,
  "04046": {
    unit: "パック",
    grams: 45,
    source: "https://web.pref.hyogo.lg.jp/kf17/documents/jinsei100nenjidai.pdf#page=5",
  },
};
