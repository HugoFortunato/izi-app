"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const DAYS_COMPACT = [
  { label: "SEG", date: "18", slots: ["08:00", "08:40", "09:20"] },
  { label: "TER", date: "19", slots: ["14:00", "14:40", "15:20"] },
  { label: "QUA", date: "20", slots: ["08:00", "10:00"] },
  { label: "QUI", date: "21", slots: ["09:20", "10:40", "11:20"] },
];

const DAYS_FULL = [
  ...DAYS_COMPACT,
  { label: "SEX", date: "22", slots: ["08:40", "09:20", "11:00"] },
  { label: "SAB", date: "23", slots: ["09:00", "10:20"] },
];

const DAYS_AUTH = [
  { label: "SEG", date: "18", slots: ["08:00", "08:40", "09:20"] },
  { label: "TER", date: "19", slots: ["14:00", "14:40", "15:20"] },
  { label: "QUA", date: "20", slots: ["08:00", "10:00", "11:20"] },
  { label: "QUI", date: "21", slots: ["09:20", "10:40", "11:20"] },
  { label: "SEX", date: "22", slots: ["08:40", "09:20", "11:00"] },
  { label: "SAB", date: "23", slots: ["09:00", "10:20"] },
];

const FEATURED_DAY = {
  compact: "QUI",
  auth: "SAB",
  full: "SAB",
} as const;

const SMOKE = [
  { left: "38%", delay: 0.2, duration: 3.4, size: 72 },
  { left: "50%", delay: 0.5, duration: 4.1, size: 110 },
  { left: "62%", delay: 0.15, duration: 3.7, size: 88 },
  { left: "45%", delay: 0.9, duration: 4.6, size: 120 },
  { left: "56%", delay: 0.35, duration: 3.2, size: 64 },
  { left: "33%", delay: 0.7, duration: 4.0, size: 80 },
  { left: "67%", delay: 0.4, duration: 3.8, size: 96 },
];

export default function HeroCalendar({
  compact = false,
  size,
}: {
  compact?: boolean;
  size?: "compact" | "auth" | "full";
}) {
  const [floating, setFloating] = useState(false);
  const [dayLit, setDayLit] = useState(false);
  const variant = size ?? (compact ? "compact" : "full");
  const isCompact = variant === "compact";
  const isAuth = variant === "auth";
  const days = isCompact ? DAYS_COMPACT : isAuth ? DAYS_AUTH : DAYS_FULL;
  const puffScale = isCompact ? 0.7 : isAuth ? 0.95 : 1;

  useEffect(() => {
    const floatId = window.setTimeout(() => setFloating(true), 1600);
    const lightId = window.setTimeout(() => setDayLit(true), 2850);
    return () => {
      window.clearTimeout(floatId);
      window.clearTimeout(lightId);
    };
  }, []);

  return (
    <div
      className={
        isCompact
          ? "relative mx-auto mt-10 flex h-[420px] w-full max-w-lg items-end justify-center sm:h-[480px]"
          : isAuth
            ? "relative mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col items-center justify-end overflow-hidden"
            : "relative mx-auto mt-40 flex min-h-[520px] w-full max-w-5xl flex-col items-center justify-start sm:min-h-[580px]"
      }
    >
      <div
        className={
          isCompact
            ? "absolute inset-x-0 bottom-10 h-40 bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.28),transparent_65%)] blur-2xl"
            : isAuth
              ? "absolute inset-x-0 bottom-16 h-52 bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.3),transparent_65%)] blur-3xl"
              : "absolute inset-x-0 top-40 h-64 bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.32),transparent_65%)] blur-3xl"
        }
      />

      {SMOKE.map((puff, index) => (
        <motion.div
          key={index}
          aria-hidden
          className="absolute bottom-24 rounded-full bg-amber-100/30 blur-xl sm:bottom-32"
          style={{
            left: puff.left,
            width: puff.size * puffScale,
            height: puff.size * puffScale,
            marginLeft: -(puff.size * puffScale) / 2,
          }}
          initial={{ opacity: 0, y: 24, scale: 0.4 }}
          animate={{
            opacity: [0, 0.45, 0],
            y: [20, isCompact ? -160 : isAuth ? -200 : -240],
            scale: [0.4, 1.35],
            x: index % 2 === 0 ? [-8, 12] : [10, -14],
          }}
          transition={{
            delay: 0.35 + puff.delay,
            duration: puff.duration,
            repeat: Infinity,
            ease: "easeOut",
          }}
        />
      ))}

      <div
        className={
          isCompact ? "absolute bottom-[10px] z-20" : "relative z-20 w-full"
        }
        style={{ perspective: 1600 }}
      >
        <motion.div
          className="origin-bottom"
          initial={{
            opacity: 0,
            y: 120,
            scale: 0.18,
            rotateX: 78,
            rotateY: -24,
            rotateZ: -16,
          }}
          animate={
            floating
              ? {
                  opacity: 1,
                  y: [0, isCompact ? -12 : isAuth ? -14 : -18, 0],
                  scale: 1,
                  rotateX: [10, 16, 10],
                  rotateY: [14, -12, 14],
                  rotateZ: [-3, 4, -3],
                }
              : {
                  opacity: 1,
                  y: 0,
                  scale: 1,
                  rotateX: 12,
                  rotateY: 16,
                  rotateZ: -4,
                }
          }
          transition={
            floating
              ? {
                  y: { duration: 7, repeat: Infinity, ease: "easeInOut" },
                  rotateX: {
                    duration: 8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                  rotateY: {
                    duration: 10,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                  rotateZ: {
                    duration: 9,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                }
              : { type: "spring", stiffness: 68, damping: 14, delay: 0.45 }
          }
        >
          <div
            className={
              isCompact
                ? "w-[300px] rounded-2xl border border-white/15 bg-zinc-950/90 p-4 shadow-[0_30px_80px_rgba(0,0,0,0.55)] backdrop-blur-md sm:w-[340px]"
                : isAuth
                  ? "mx-auto w-full max-w-[640px] rounded-3xl border border-white/15 bg-zinc-950/90 p-5 shadow-[0_40px_120px_rgba(0,0,0,0.55)] backdrop-blur-md xl:max-w-[720px] xl:p-6"
                  : "w-[min(92vw,760px)] rounded-3xl border border-white/15 bg-zinc-950/90 p-5 shadow-[0_40px_120px_rgba(0,0,0,0.55)] backdrop-blur-md sm:p-7"
            }
          >
            <div
              className={
                isCompact
                  ? "mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-500"
                  : "mb-5 flex items-center justify-between font-mono text-xs uppercase tracking-[0.22em] text-zinc-500"
              }
            >
              <span>agenda</span>
              <span className="text-amber-200/80">izi · ao vivo</span>
            </div>
            <div
              className={
                isCompact
                  ? "grid grid-cols-4 gap-2"
                  : isAuth
                    ? "grid grid-cols-6 gap-2 xl:gap-3"
                    : "grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-3"
              }
            >
              {days.map((day, dayIndex) => {
                const featured = day.label === FEATURED_DAY[variant];
                const lit = featured && dayLit;

                return (
                  <div key={day.label} className="relative space-y-2">
                    <motion.div
                      className={
                        lit
                          ? isCompact
                            ? "rounded-md bg-amber-400/15 py-2 text-center ring-1 ring-amber-200/40"
                            : "rounded-xl bg-amber-400/15 py-3 text-center ring-1 ring-amber-200/40"
                          : isCompact
                            ? "rounded-md bg-white/5 py-2 text-center"
                            : "rounded-xl bg-white/5 py-3 text-center"
                      }
                      animate={
                        lit
                          ? {
                              scale: [1, 1.08, 1],
                              boxShadow: [
                                "0 0 0 0 rgba(251,191,36,0)",
                                "0 0 28px 8px rgba(251,191,36,0.35)",
                                "0 0 18px 4px rgba(251,191,36,0.18)",
                              ],
                            }
                          : {
                              scale: 1,
                              boxShadow: "0 0 0 0 rgba(251,191,36,0)",
                            }
                      }
                      transition={{ duration: 0.55, ease: "easeOut" }}
                    >
                      <p
                        className={
                          lit
                            ? "font-mono text-[10px] text-amber-200/80 sm:text-xs"
                            : "font-mono text-[10px] text-zinc-500 sm:text-xs"
                        }
                      >
                        {day.label}
                      </p>
                      <p
                        className={
                          lit
                            ? isCompact
                              ? "font-mono text-lg text-amber-100"
                              : "font-mono text-2xl text-amber-100 xl:text-3xl"
                            : isCompact
                              ? "font-mono text-lg text-zinc-100"
                              : isAuth
                                ? "font-mono text-2xl text-zinc-100 xl:text-3xl"
                                : "font-mono text-2xl text-zinc-100 sm:text-3xl"
                        }
                      >
                        {day.date}
                      </p>
                    </motion.div>
                    {day.slots.map((slot, slotIndex) => (
                      <motion.div
                        key={slot}
                        className={
                          isCompact
                            ? "rounded-md border border-emerald-400/20 bg-emerald-400/10 px-1 py-1.5 text-center font-mono text-[10px] text-emerald-200"
                            : isAuth
                              ? "rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-1 py-2.5 text-center font-mono text-xs text-emerald-200"
                              : "rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-1 py-2.5 text-center font-mono text-xs text-emerald-200 sm:text-sm"
                        }
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: 1.15 + dayIndex * 0.12 + slotIndex * 0.08,
                        }}
                      >
                        {slot}
                      </motion.div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>

      <motion.div
        className={isCompact ? "absolute bottom-0 z-30" : "relative z-30 -mt-6"}
        initial={{ opacity: 0, y: 24, scale: 0.85 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
      >
        <MagicLamp size={variant} />
      </motion.div>
    </div>
  );
}

function MagicLamp({ size }: { size: "compact" | "auth" | "full" }) {
  const width = size === "compact" ? 220 : size === "auth" ? 300 : 340;
  const bodyHeight = size === "compact" ? 92 : size === "auth" ? 126 : 142;
  const height = size === "compact" ? 210 : size === "auth" ? 280 : 320;
  const uid = `lamp-${size}`;
  const restD = "M168 34C168 22 176 16 186 16";
  const reachD =
    size === "compact"
      ? "M168 34C176 8 196 -36 206 -72"
      : "M168 34C186 6 214 -48 236 -92";
  const restTip = { cx: 186, cy: 16 };
  const reachTip =
    size === "compact" ? { cx: 206, cy: -72 } : { cx: 236, cy: -92 };

  return (
    <div className="relative" style={{ width, height: bodyHeight }}>
      <svg
        width={width}
        height={height}
        viewBox="0 -110 220 202"
        fill="none"
        aria-hidden
        overflow="visible"
        className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 drop-shadow-[0_12px_30px_rgba(251,191,36,0.35)]"
      >
        <ellipse cx="110" cy="86" rx="70" ry="6" fill={`url(#${uid}-shadow)`} />
        <path
          d="M48 62c8-18 28-28 62-28s54 10 62 28c-16 10-38 16-62 16s-46-6-62-16Z"
          fill={`url(#${uid}-body)`}
        />
        <path
          d="M36 58c-10 2-18 8-22 16 14 2 28 2 38-4 2-4 0-10-16-12Z"
          fill={`url(#${uid}-spout)`}
        />
        <path
          d="M154 40c10-2 22 2 28 10-8 6-20 8-30 4-2-4 0-12 2-14Z"
          fill={`url(#${uid}-lid)`}
        />
        <motion.path
          d={restD}
          stroke="#FDE68A"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
          animate={{ d: [restD, restD, reachD, reachD, restD] }}
          transition={{
            duration: 2.6,
            delay: 1.55,
            times: [0, 0.1, 0.5, 0.62, 1],
            ease: "easeInOut",
          }}
        />
        <motion.circle
          cx={restTip.cx}
          cy={restTip.cy}
          r="5"
          fill="#FDE68A"
          animate={{
            cx: [restTip.cx, restTip.cx, reachTip.cx, reachTip.cx, restTip.cx],
            cy: [restTip.cy, restTip.cy, reachTip.cy, reachTip.cy, restTip.cy],
            scale: [1, 1, 1.45, 1.45, 1],
            opacity: [0.75, 0.75, 1, 1, 0.8],
          }}
          transition={{
            duration: 2.6,
            delay: 1.55,
            times: [0, 0.1, 0.5, 0.62, 1],
            ease: "easeInOut",
          }}
          style={{
            filter: "drop-shadow(0 0 10px #FDE68A)",
          }}
        />
        <defs>
          <linearGradient id={`${uid}-body`} x1="48" y1="34" x2="172" y2="78">
            <stop stopColor="#F59E0B" />
            <stop offset="0.5" stopColor="#FBBF24" />
            <stop offset="1" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id={`${uid}-spout`} x1="14" y1="58" x2="52" y2="74">
            <stop stopColor="#FCD34D" />
            <stop offset="1" stopColor="#D97706" />
          </linearGradient>
          <linearGradient id={`${uid}-lid`} x1="154" y1="38" x2="182" y2="54">
            <stop stopColor="#FDE68A" />
            <stop offset="1" stopColor="#F59E0B" />
          </linearGradient>
          <radialGradient
            id={`${uid}-shadow`}
            cx="0"
            cy="0"
            r="1"
            gradientTransform="translate(110 86) scale(70 6)"
          >
            <stop stopColor="#F59E0B" stopOpacity="0.45" />
            <stop offset="1" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
}
