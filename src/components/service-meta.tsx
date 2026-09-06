import { formatServicePrice } from "@/lib/services";
import { formatDurationMinutes } from "@/lib/time-slots";
import { cn } from "@/lib/utils";

export function ServiceMeta({
  durationMinutes,
  priceCents,
  onLight = false,
}: {
  durationMinutes: number;
  priceCents?: number | null;
  onLight?: boolean;
}) {
  const price = formatServicePrice(priceCents);

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={cn(
          "rounded-full px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.12em]",
          onLight ? "bg-zinc-950/15 text-zinc-800" : "bg-white/15 text-zinc-50"
        )}
      >
        {formatDurationMinutes(durationMinutes)}
      </span>
      {price ? (
        <span
          className={cn(
            "rounded-full px-1.5 py-0.5 font-mono text-[11px] tracking-[0.04em]",
            onLight
              ? "bg-amber-500/15 text-amber-800"
              : "bg-amber-400/20 text-amber-100"
          )}
        >
          {price}
        </span>
      ) : null}
    </span>
  );
}
