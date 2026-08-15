"use client";

import { useEffect, useState } from "react";

const COLUMNS = 18;
const ROWS = 4;

function randomDigit() {
  return String(Math.floor(Math.random() * 10));
}

function stableDigit(row: number, col: number) {
  return String((row * 7 + col * 3) % 10);
}

function createGrid(fill: (row: number, col: number) => string) {
  return Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: COLUMNS }, (_, col) => fill(row, col))
  );
}

export default function DigitRain() {
  const [grid, setGrid] = useState(() => createGrid(stableDigit));

  useEffect(() => {
    setGrid(createGrid(() => randomDigit()));

    const id = window.setInterval(() => {
      setGrid((current) =>
        current.map((row, rowIndex) =>
          row.map((cell, colIndex) =>
            (rowIndex + colIndex) % 7 === 0 ? randomDigit() : cell
          )
        )
      );
    }, 180);

    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden font-mono text-[11px] leading-4 text-zinc-500 select-none sm:text-xs sm:leading-5"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-[repeat(18,minmax(0,1fr))] gap-x-3 px-4 pt-16 opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent)]">
        {grid.flat().map((digit, index) => (
          <span
            key={index}
            className="inline-block text-center"
            style={{
              animation: `lp-digit ${1.6 + (index % 5) * 0.35}s ease-in-out infinite`,
              animationDelay: `${(index % 9) * 0.08}s`,
            }}
          >
            {digit}
          </span>
        ))}
      </div>
    </div>
  );
}
