"use client";

import { useCallback, useState } from "react";
import {
  formatNational,
  nationalDigits,
  parseStoredPhone,
  persistPhoneDigits,
  toDigits,
} from "@/lib/phone";
import { DEFAULT_PHONE_COUNTRY_ISO } from "@/lib/phone-countries";

export function usePhoneMask(initialValue: string = "") {
  const [iso2, setIso2] = useState(() => {
    const parsed = parseStoredPhone(initialValue);
    return parsed.iso2 || DEFAULT_PHONE_COUNTRY_ISO;
  });
  const [value, setValueState] = useState(() => {
    const parsed = parseStoredPhone(initialValue);
    return parsed.national ? formatNational(parsed.national, parsed.iso2) : "";
  });

  const handleChange = useCallback(
    (inputValue: string) => {
      const national = nationalDigits(inputValue, iso2);
      const formatted = formatNational(national, iso2);
      setValueState(formatted);
      return formatted;
    },
    [iso2]
  );

  const setCountry = useCallback((nextIso: string) => {
    setIso2(nextIso);
    setValueState((current) => formatNational(toDigits(current), nextIso));
  }, []);

  const getUnmaskedValue = useCallback(
    () => persistPhoneDigits(value, iso2),
    [iso2, value]
  );

  const setValue = useCallback(
    (newValue: string) => {
      const national = nationalDigits(newValue, iso2);
      setValueState(formatNational(national, iso2));
    },
    [iso2]
  );

  return {
    value,
    iso2,
    handleChange,
    getUnmaskedValue,
    setValue,
    setCountry,
  };
}
