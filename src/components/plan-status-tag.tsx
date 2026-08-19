import type { PlanNavbarTag } from "@/lib/billing";
import { cn } from "@/lib/utils";

const TAG_CLASS: Record<PlanNavbarTag, string> = {
  teste: "border-amber-400/35 bg-amber-400/10 text-amber-200",
  ativo: "border-emerald-400/35 bg-emerald-400/10 text-emerald-200",
  cancelado: "border-red-400/35 bg-red-400/10 text-red-200",
};

export default function PlanStatusTag({
  tag,
}: {
  tag: PlanNavbarTag;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center justify-center rounded-full border px-2.5 font-mono text-[10px] uppercase leading-none tracking-[0.18em]",
        TAG_CLASS[tag]
      )}
    >
      <span className="translate-x-[0.09em]">{tag}</span>
    </span>
  );
}
