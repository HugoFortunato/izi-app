"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

import { Input } from "@/components/ui/input";
import { authInputClass } from "@/components/auth/styles";
import { cn } from "@/lib/utils";

export function isValidClockTime(value: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value);

  if (!match) {
    return false;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  return hours <= 23 && minutes <= 59;
}

function digitsToDisplay(digits: string): string {
  const next = digits.replace(/\D/g, "").slice(0, 4);

  if (next.length <= 2) {
    return next;
  }

  return `${next.slice(0, 2)}:${next.slice(2)}`;
}

function completeClockTime(digits: string): string {
  const hours = Math.min(23, Number(digits.slice(0, 2)));
  const minutes = Math.min(59, Number(digits.slice(2, 4)));

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function TimeInput({
  value,
  onChange,
  disabled,
  id,
  placeholder = "20:40",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  id?: string;
  placeholder?: string;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const handleChange = (raw: string) => {
    const next = digitsToDisplay(raw);
    setDraft(next);

    if (next === "" || isValidClockTime(next)) {
      onChange(next);
      return;
    }

    if (isValidClockTime(value)) {
      onChange("");
    }
  };

  const handleBlur = () => {
    const digits = draft.replace(/\D/g, "");

    if (digits.length === 4) {
      const next = completeClockTime(digits);
      setDraft(next);
      onChange(next);
    }
  };

  return (
    <div className="relative">
      <Input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        maxLength={5}
        placeholder={placeholder}
        value={draft}
        disabled={disabled}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={handleBlur}
        aria-label="Horário"
        className={cn(
          authInputClass,
          "mt-0 pr-11 font-mono tabular-nums tracking-wide",
          className
        )}
      />
      <span className="pointer-events-none absolute inset-y-0 right-0 flex w-11 items-center justify-center text-zinc-500">
        <Clock className="h-4 w-4" />
      </span>
    </div>
  );
}
