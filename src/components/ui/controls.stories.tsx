import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button, Field, FavoriteButton, FoodRow, Nutrient, PortionBasis } from "./controls";
import { CloseOverlay, EntryTabs, Overlay, Surface } from "./overlay";

const meta = { title: "CalPlog/Core" } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Direct() {
  const [basis, setBasis] = useState("100ml");
  const [added, setAdded] = useState(false);
  return (
    <div className="grid gap-5">
      <Field label="食材名・商品名" defaultValue="オーツミルク" />
      <PortionBasis value={basis} onChange={setBasis} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="カロリー" defaultValue="46" unit="kcal" inputMode="decimal" />
        <Field label="タンパク質" defaultValue="1.2" unit="g" inputMode="decimal" />
      </div>
      <Field
        defaultValue="200"
        label="今回の分量"
        unit={basis.replace(/^\d+/, "")}
        inputMode="decimal"
      />
      <Button onClick={() => setAdded(true)}>追加する</Button>
      {added && <span role="status">追加しました（デモ）</span>}
    </div>
  );
}
function SearchList() {
  const [value, setValue] = useState("");
  const foods = [
    ["ご飯（白米）", "1杯（150 g） あたり 234 kcal"],
    ["鶏むね肉", "100 g あたり 105 kcal"],
    ["ゆで卵", "1個（50 g） あたり 67 kcal"],
    ["納豆", "1パック（45 g） あたり 83 kcal"],
  ];
  const results = foods.filter(([name]) => name.includes(value));
  const [chosen, setChosen] = useState("");
  return (
    <>
      <Field
        label="食材名"
        placeholder="食材名を入力"
        icon={<Search size={20} aria-hidden />}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <p className="cp-muted mt-6" role="status">
        {chosen ? chosen + "を選択" : value ? results.length + " 件" : "食材の例"}
      </p>
      {results.map(([name, detail]) => (
        <FoodRow key={name} name={name} detail={detail}>
          <Button tone="text" aria-label={name + "の分量を選ぶ"} onClick={() => setChosen(name)}>
            分量を選ぶ
          </Button>
        </FoodRow>
      ))}
    </>
  );
}

function Example() {
  const [selected, toggle] = useState(true);
  const food = "北海道産大豆を使った無調整豆乳とオートミールのグラノーラ";
  return (
    <main className="mx-auto grid min-h-dvh max-w-lg content-start gap-6 p-[var(--gutter)]">
      <h1 className="text-xl font-bold">CalPlog</h1>
      <div className="grid grid-cols-2 gap-4">
        <Nutrient label="カロリー" value="1,650" unit="kcal" percent={75} />
        <Nutrient label="タンパク質" value="98.0" unit="g" percent={70} />
      </div>
      <section>
        <h2 className="text-lg font-bold">今日の食事</h2>
        <FoodRow name="ご飯（白米）" detail="200 g">
          <div className="text-right font-semibold">
            312 kcal<div className="cp-muted">P 5.0 g</div>
          </div>
        </FoodRow>
        <FoodRow name={food} detail="1 食">
          <FavoriteButton name={food} selected={selected} onChange={toggle} />
        </FoodRow>
      </section>
      <EntrySheet />
      <div className="border-t border-[var(--rule)] pt-5">
        <h2 className="cp-muted">アカウント設定</h2>
        <Overlay
          trigger={<Button tone="danger">アカウントとデータを削除</Button>}
          title="すべて削除しますか？"
          description="削除の最終確認"
        >
          <p className="cp-muted my-4">削除後は元に戻せません。</p>
          <div className="flex flex-wrap justify-end gap-2">
            <CloseOverlay asChild>
              <Button tone="soft">キャンセル</Button>
            </CloseOverlay>
            <CloseOverlay asChild>
              <Button tone="danger">削除する</Button>
            </CloseOverlay>
          </div>
        </Overlay>
      </div>
    </main>
  );
}
export const System: Story = {
  name: "端末設定と操作",
  render: () => (
    <Surface>
      <Example />
    </Surface>
  ),
};
export const Compare: Story = {
  name: "テーマ比較",
  render: () => (
    <div className="grid md:grid-cols-2">
      {(["light", "dark"] as const).map((theme) => (
        <Surface key={theme} theme={theme}>
          <Example />
        </Surface>
      ))}
    </div>
  ),
};
export const Fields: Story = {
  name: "入力状態",
  render: () => (
    <div className="grid md:grid-cols-2">
      {(["light", "dark"] as const).map((theme) => (
        <Surface key={theme} theme={theme}>
          <div className="mx-auto grid min-h-dvh max-w-lg content-start gap-5 p-[var(--gutter)]">
            <h1 className="text-xl font-bold">直接入力</h1>
            <Field label="食材名・商品名" placeholder="食材名を入力" />
            <Field label="カロリー" defaultValue="46" unit="kcal" />
            <Field
              label="タンパク質"
              defaultValue="-1"
              unit="g"
              error="0以上の値を入力してください"
            />
            <Field label="今回の分量" unit="ml" disabled />
            <Button disabled>追加する</Button>
          </div>
        </Surface>
      ))}
    </div>
  ),
};

export const Guest: Story = {
  name: "ゲストの空状態",
  render: () => (
    <Surface>
      <main className="mx-auto grid max-w-lg min-h-dvh content-start gap-6 p-[var(--gutter)]">
        <h1 className="text-xl font-bold">CalPlog</h1>
        <div className="grid grid-cols-2 gap-4">
          <Nutrient label="カロリー" value="0" unit="kcal" />
          <Nutrient label="タンパク質" value="0.0" unit="g" />
        </div>
        <h2 className="text-lg font-bold">今日の食事</h2>
        <p className="text-center">食べたものを追加しましょう</p>
        <p className="cp-muted text-center">
          ログインせずに計算できます。
          <br />
          この端末で今日の23:59まで保持されます。
        </p>
        <EntrySheet />
      </main>
    </Surface>
  ),
};
export const History: Story = {
  name: "履歴の行",
  render: () => (
    <Surface>
      <section className="mx-auto max-w-lg min-h-dvh p-[var(--gutter)]">
        <h1 className="text-xl font-bold">履歴</h1>
        {[
          ["ご飯（白米）", "1 杯（150 g）"],
          ["鶏むね肉", "150 g"],
          ["ゆで卵", "2 個（100 g）"],
        ].map(([name, detail]) => (
          <FoodRow key={name} name={name} detail={detail}>
            <Button tone="soft" aria-label={name + "を追加"}>
              <Plus aria-hidden size={18} />
            </Button>
          </FoodRow>
        ))}
      </section>
    </Surface>
  ),
};

function EntrySheet() {
  return (
    <Overlay
      kind="sheet"
      trigger={
        <Button>
          <Plus aria-hidden size={20} />
          食事を追加
        </Button>
      }
      title="食事を追加"
      description="食材の検索か直接入力を選びます。"
    >
      <EntryTabs search={<SearchList />} direct={<Direct />} />
    </Overlay>
  );
}
