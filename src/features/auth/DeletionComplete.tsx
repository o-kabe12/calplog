import { Check } from "lucide-react";
import { Surface } from "../../components/ui/overlay";
import { Button } from "../../components/ui/controls";

export function DeletionComplete() {
  return (
    <Surface>
      <main className="mx-auto max-w-xl min-h-dvh flex flex-col items-center text-center px-[var(--gutter)] pt-6 pb-[calc(15px+env(safe-area-inset-bottom))]">
        <p className="text-[25px] font-extrabold tracking-tight text-[var(--action)]">CalPlog</p>
        <span className="mt-[143px] size-16 grid place-items-center rounded-full bg-[var(--soft)] text-[var(--action)]">
          <Check size={34} strokeWidth={2.5} aria-hidden />
        </span>
        <h1 className="mt-9 text-[22px] font-bold">削除が完了しました</h1>
        <p className="mt-5 text-[15px] leading-[27px]">
          CalPlogのアカウントと保存データを
          <br />
          削除しました。
        </p>
        <p className="mt-8 mb-12 text-sm text-[var(--secondary)]">
          ログインせずに食事の計算を続けられます。
        </p>
        <Button className="mt-auto" onClick={() => window.location.replace("/")}>
          ホームに戻る
        </Button>
      </main>
    </Surface>
  );
}
