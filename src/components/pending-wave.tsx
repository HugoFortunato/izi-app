import { cn } from "@/lib/utils";

const WAVE_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 44" preserveAspectRatio="none"><path fill="#facc15" d="M0 36C66.7 36 133.3 0 200 0C266.7 0 333.3 36 400 36L400 44L0 44Z"/></svg>`
);

export function PendingWave({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 z-[1] overflow-hidden",
        className
      )}
      aria-hidden
    >
      <div
        className="pending-wave h-full w-[400%]"
        style={{
          backgroundImage: `url("data:image/svg+xml,${WAVE_SVG}")`,
          backgroundRepeat: "repeat-x",
          backgroundSize: "50% 100%",
        }}
      />
    </div>
  );
}
