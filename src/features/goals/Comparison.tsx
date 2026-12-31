import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronLeft } from "lucide-react";
import { Button } from "../../components/ui/controls";
import type { Profile } from "../profile/ProfileForm";
import { applySelection, suggest } from "./suggestions";
import { metrics, labels, units, type Goals } from "./model";

type Props = {
  profile?: Profile;
  kg?: number;
  current: Goals;
  busy: boolean;
  save: (goals: Goals) => boolean;
};
function format(value: number | null, key: keyof Goals) {
  return value === null
    ? "未設定"
    : value.toLocaleString("ja-JP", { maximumSignificantDigits: 15 }) + " " + units[key];
}
export function Comparison(props: Props) {
  const { profile, kg, current } = props;
  // Discard choices when the source of either column changes during a review.
  return <Review key={JSON.stringify([profile, kg, current])} {...props} />;
}
function Review({ profile, kg, current, busy, save }: Props) {
  const [selected, select] = useState<(keyof Goals)[]>([]);
  const [confirmed, confirm] = useState(false);
  const [error, setError] = useState(false);
  const { values, note, missing, confirm: condition } = suggest(profile, kg, confirmed);
  const next = applySelection(current, values, selected);
  const available = metrics.filter((key) => values[key] !== null);
  return (
    <main className="mx-auto min-h-dvh max-w-xl px-[var(--gutter)] pt-2 pb-12 flex flex-col">
      <header className="relative flex h-12 items-center justify-center">
        <Link
          href="/mypage/goals"
          aria-label="目標の編集に戻る"
          className="absolute -left-3 p-3 text-[var(--action)]"
        >
          <ChevronLeft size={22} />
        </Link>
        <h1 className="text-[19px] font-bold">おすすめの目標</h1>
      </header>
      {condition && (
        <label className="flex items-center gap-3 mt-7 text-sm bg-[var(--field)] p-4 rounded-2xl">
          <input
            type="checkbox"
            className="size-5 shrink-0 accent-[var(--action)]"
            checked={confirmed}
            onChange={(e) => {
              confirm(e.target.checked);
              select([]);
            }}
          />
          {condition}
        </label>
      )}
      {available.length > 0 && (
        <>
          <h2 className="mt-10 text-[21px] font-bold">反映する項目を選択</h2>
          <p className="cp-muted mt-3 mb-9">選ばなかった項目は今の設定を維持します。</p>
          <div className="grid gap-5">
            {available.map((key) => {
              const active = selected.includes(key);
              const same = current[key] === values[key];
              return (
                <label
                  key={key}
                  className={
                    "block rounded-2xl p-5 min-h-[142px] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--action)] " +
                    (active ? "bg-[var(--soft)]" : "bg-[var(--field)]")
                  }
                >
                  <span className="flex items-center gap-3 font-semibold">
                    <input
                      className="sr-only"
                      type="checkbox"
                      checked={active}
                      disabled={same || busy}
                      onChange={() =>
                        select(active ? selected.filter((x) => x !== key) : [...selected, key])
                      }
                    />
                    <span
                      aria-hidden
                      className={
                        "size-[22px] rounded-md grid place-items-center " +
                        (active
                          ? "bg-[var(--action)] text-[var(--surface)]"
                          : "border-2 border-[var(--secondary)]")
                      }
                    >
                      {active && <Check size={18} />}
                    </span>
                    {labels[key]}
                    {same && <span className="cp-muted ml-auto">設定済み</span>}
                  </span>
                  <span className="mt-5 grid grid-cols-[1fr_auto_1fr] gap-3 items-end">
                    <span>
                      <span className="text-[13px] text-[var(--secondary)]">現在</span>
                      <span className="block text-lg font-medium mt-1">
                        {format(current[key], key)}
                      </span>
                    </span>
                    <ArrowRight className="mb-1 text-[var(--secondary)]" aria-hidden size={18} />
                    <span className="text-[var(--action)]">
                      <span className="text-[13px] font-medium">おすすめ</span>
                      <strong className="block text-[19px] mt-1">{format(values[key], key)}</strong>
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </>
      )}
      <div className="mt-9 mb-7 text-[13px] leading-5 text-[var(--secondary)] space-y-2">
        <p>{note}</p>
        {available.length > 0 && (
          <>
            <p>変更は今日から反映されます。</p>
            <p>妊娠・授乳中、療養中、食事制限の指示がある方は、専門家にご相談ください。</p>
          </>
        )}
        {!missing && (
          <Link href="/mypage/profile" className="inline-block underline text-[var(--action)] py-2">
            プロフィールを確認
          </Link>
        )}
      </div>
      <div className="mt-auto">
        {error && <p role="alert">目標を保存できませんでした。再度お試しください。</p>}
        {available.length ? (
          <Button
            className="w-full"
            disabled={!next || busy}
            onClick={() => {
              if (next && !save(next)) setError(true);
            }}
          >
            選択した目標を反映
          </Button>
        ) : (
          <>
            {missing && (
              <Link
                className="block text-center text-[var(--action)] font-semibold py-4"
                href="/mypage/profile"
              >
                プロフィールを設定
              </Link>
            )}
            <Link
              className="block text-center rounded-full bg-[var(--soft)] text-[var(--action)] py-4 font-semibold"
              href="/mypage/goals"
            >
              目標を手動で設定
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
