import rows from "../../data/foods.json";

export type Nutrient = number | string | null;
export function readValue(raw: Nutrient) {
  if (raw === null || raw === "-") return { value: null, note: "未測定" };
  if (raw === "Tr" || raw === "(Tr)")
    return { value: null, note: raw === "Tr" ? "微量" : "微量（推定）" };
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) return { value: raw, note: "" };
  if (typeof raw === "string" && /^\(\d+(?:\.\d+)?\)$/.test(raw))
    return { value: Number(raw.slice(1, -1)), note: "推定" };
  throw new Error("不正な成分値です");
}

const names: Record<string, string[]> = {
  "01088": ["ご飯（白米）", "ごはん", "ご飯", "白米", "白ごはん", "ライス", "飯"],
  "01085": ["玄米ご飯", "玄米ごはん"],
  "01026": ["食パン（角形）", "しょくぱん"],
  "11220": ["鶏むね肉（皮なし・生）", "鶏むね", "鶏胸肉", "とりむね肉", "鶏肉"],
  "12004": ["卵（全卵・生）", "たまご", "生卵", "卵"],
  "12005": ["ゆで卵", "ゆでたまご", "茹で卵", "ゆで玉子"],
  "04046": ["納豆（糸引き）", "納豆", "なっとう"],
  "04032": ["木綿豆腐", "もめんどうふ", "豆腐", "とうふ"],
  "04033": ["絹ごし豆腐", "きぬごしどうふ", "とうふ"],
  "10134": ["鮭（しろさけ・生）", "鮭", "さけ", "しゃけ"],
  "10144": ["サーモン（養殖・皮つき・生）", "サーモン", "アトランティックサーモン"],
  "10253": ["本マグロ（天然・赤身・生）", "鮪", "マグロ"],
  "11077": ["牛もも肉（輸入・赤肉・生）", "牛肉", "牛もも"],
  "11130": ["豚もも肉（脂身つき・生）", "豚肉", "豚もも"],
  "11224": ["鶏もも肉（皮なし・生）", "とりもも"],
  "11227": ["鶏ささみ（生）", "とりささみ", "ささみ"],
  "11230": ["鶏ひき肉（生）", "鶏ひき肉"],
  "11219": ["鶏むね肉（皮つき・生）"],
  "11221": ["鶏もも肉（皮つき・生）", "鶏もも", "とりもも肉"],
  "06182": ["トマト（生）", "トマト"],
  "06214": ["にんじん（皮なし・生）", "人参", "にんじん"],
  "06263": ["ブロッコリー（生）", "ブロッコリー"],
  "07107": ["バナナ（生）", "バナナ"],
  "07148": ["りんご（皮なし・生）", "林檎", "リンゴ"],
  "17007": ["濃口しょうゆ", "醤油", "しょうゆ", "濃口醤油"],
  "17012": ["食塩", "塩", "しお"],
};

function normalize(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96))
    .replace(/鶏胸|とりむね/g, "鶏むね")
    .replace(/^とり(?=もも|ささみ|肉|$)/g, "鶏")
    .replace(/茹で/g, "ゆで")
    .replace(/醤油/g, "しょうゆ")
    .replace(/[\s・()<>［］\[\]]/g, "");
}

const groups = [
  "",
  "穀類",
  "いも",
  "砂糖",
  "豆類",
  "種実",
  "野菜",
  "果物 フルーツ",
  "きのこ",
  "海藻",
  "魚介",
  "肉",
  "卵",
  "乳製品",
  "油脂",
  "お菓子",
  "飲料",
  "調味料",
  "調理済み",
];
const cooking = new Set([
  "生",
  "ゆで",
  "焼き",
  "蒸し",
  "油いため",
  "水煮",
  "素揚げ",
  "冷凍",
  "乾",
  "ソテー",
  "天ぷら",
  "電子レンジ調理",
  "フライ",
]);
const catalog = rows.map((row) => {
  const { id, name } = row;
  const parts = name.split(" ");
  const preparation = parts.findLast((part) => cooking.has(part));
  const label = names[id]?.[0] ?? name;
  const aliases = names[id] ?? [];
  const terms = [...aliases, name, id, groups[Number(id.slice(0, 2))]];
  if (name.includes("にわとり"))
    terms.push(
      "鶏肉",
      ...parts.filter((p) => p === "むね" || p === "もも").map((p) => "鶏" + p + "肉"),
    );
  if (name.includes("ぶた ")) terms.push("豚肉");
  if (name.includes("うし ")) terms.push("牛肉");
  if (name.includes("たいせいようさけ")) terms.push("サーモン");
  if (name.includes("しろさけ")) terms.push("鮭", "しゃけ", preparation === "焼き" ? "焼き鮭" : "");
  if (name.includes("鶏卵")) terms.push("たまご");
  return {
    id,
    label,
    name,
    preparation,
    calories: readValue(row.kcal),
    protein: readValue(row.protein),
    exact: aliases.map(normalize),
    index: terms.map(normalize).join("|"),
  };
});
export type Food = (typeof catalog)[number];
export const foodsById = new Map(catalog.map((item) => [item.id, item]));
const suggestions = ["01088", "11220", "12005", "04046", "06263", "07107", "10134", "17007"];

export function searchFoods(query: string) {
  const words = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  if (!words.length) return suggestions.map((id) => foodsById.get(id)!);
  const hits = catalog.filter((item) => words.every((word) => item.index.includes(word)));
  if (words[0] === "鶏") {
    const order = ["11220", "11224", "11227", "11219", "11230"];
    return hits.sort(
      (a, b) =>
        (order.includes(a.id) ? order.indexOf(a.id) : 99) -
        (order.includes(b.id) ? order.indexOf(b.id) : 99),
    );
  }
  const rank = (food: Food) =>
    food.id === words[0] ? 0 : food.exact.includes(words[0]) ? 1 : food.exact.length ? 2 : 3;
  return hits.sort((a, b) => rank(a) - rank(b));
}
