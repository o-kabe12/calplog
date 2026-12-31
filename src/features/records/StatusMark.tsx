import type { metricStatus } from "../goals/model";
const shapes = {
  達成: "rounded-full bg-[var(--action)]",
  不足: "rounded-full border-2 border-[var(--secondary)]",
  範囲超過: "bg-[light-dark(#9c6013,#ffbf70)] [clip-path:polygon(50%_0,100%_100%,0_100%)]",
  目標なし: "rounded-sm bg-[var(--secondary)] scale-y-[0.25]",
};
export function StatusMark({ status }: { status: ReturnType<typeof metricStatus> }) {
  return <span aria-hidden className={"inline-block size-2 shrink-0 " + shapes[status]} />;
}
