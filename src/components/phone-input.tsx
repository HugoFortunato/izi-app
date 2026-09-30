"use client";

import { useEffect, useId, useState } from "react";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { usePhoneMask } from "@/hooks/usePhoneMask";
import { cn } from "@/lib/utils";
import {
  flagEmoji,
  formatNational,
  persistPhoneDigits,
  phoneFieldError,
  toDigits,
} from "@/lib/phone";
import { PHONE_COUNTRIES, findPhoneCountry } from "@/lib/phone-countries";

type PhoneInputProps = {
  name: string;
  id?: string;
  countryName?: string;
  required?: boolean;
  defaultValue?: string;
  error?: string | null;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  onDigitsChange?: (digits: string) => void;
};

export default function PhoneInput({
  name,
  id,
  countryName = "phone_country",
  required = false,
  defaultValue = "",
  error,
  disabled = false,
  className,
  placeholder,
  onDigitsChange,
}: PhoneInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const mask = usePhoneMask(defaultValue);
  const [fieldError, setFieldError] = useState(error ?? undefined);
  const country = findPhoneCountry(mask.iso2);
  const persisted = persistPhoneDigits(mask.value, mask.iso2);
  const displayError = fieldError;
  const invalid = Boolean(displayError);
  const inputPlaceholder =
    placeholder ??
    (country.iso2 === "BR"
      ? "(11) 99999-9999"
      : formatPlaceholder(country.nationalMax));

  useEffect(() => {
    setFieldError(error ?? undefined);
  }, [error]);

  const selectClass =
    "h-11 shrink-0 rounded-xl border-white/10 bg-white/[0.04] px-2.5 text-zinc-100 shadow-none focus-visible:border-white/25 focus-visible:ring-white/15";

  return (
    <div>
      <div className="mt-1 flex gap-2">
        <Select
          value={mask.iso2}
          disabled={disabled}
          onValueChange={(nextIso) => {
            const national = toDigits(mask.value);
            const formatted = formatNational(national, nextIso);
            mask.setCountry(nextIso);
            onDigitsChange?.(persistPhoneDigits(formatted, nextIso));
            setFieldError(phoneFieldError(formatted, nextIso, false));
          }}
        >
          <SelectTrigger
            aria-label="País do telefone"
            className={selectClass}
            disabled={disabled}
          >
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true">{flagEmoji(country.iso2)}</span>
              <span>+{country.dial}</span>
            </span>
          </SelectTrigger>
          <SelectContent className="border-white/10 bg-[#09090b] text-zinc-100">
            {PHONE_COUNTRIES.map((item) => (
              <SelectItem key={item.iso2} value={item.iso2}>
                <span className="flex items-center gap-2">
                  <span aria-hidden="true">{flagEmoji(item.iso2)}</span>
                  <span>{item.name}</span>
                  <span className="text-zinc-500">+{item.dial}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          id={inputId}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          value={mask.value}
          disabled={disabled}
          placeholder={inputPlaceholder}
          aria-invalid={invalid}
          aria-required={required}
          aria-describedby={invalid ? errorId : undefined}
          className={cn("min-w-0 flex-1", className, "mt-0")}
          onChange={(event) => {
            const formatted = mask.handleChange(event.target.value);
            onDigitsChange?.(persistPhoneDigits(formatted, mask.iso2));
            setFieldError((current) =>
              current ? phoneFieldError(formatted, mask.iso2, false) : undefined
            );
          }}
        />
      </div>

      <input type="hidden" name={name} value={persisted} />
      <input type="hidden" name={countryName} value={mask.iso2} />

      {displayError ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1 font-mono text-sm text-red-200"
        >
          {displayError}
        </p>
      ) : null}
    </div>
  );
}

function formatPlaceholder(nationalMax: number): string {
  const digits = "9".repeat(nationalMax);
  const parts: string[] = [];

  for (let index = 0; index < digits.length; index += 3) {
    parts.push(digits.slice(index, index + 3));
  }

  return parts.join(" ");
}
