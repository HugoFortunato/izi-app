import {
  DEFAULT_PHONE_COUNTRY_ISO,
  countriesMatchingDialPrefix,
  findPhoneCountry,
} from "@/lib/phone-countries";

export const PHONE_FIELD_ERROR = "Telefone inválido.";

export type ParsedPhone = {
  iso2: string;
  national: string;
};

const BR_AREA_CODES = new Set([
  ...range(11, 19),
  "21",
  "22",
  "24",
  "27",
  "28",
  ...range(31, 35),
  "37",
  "38",
  ...range(41, 49),
  "51",
  "53",
  "54",
  "55",
  ...range(61, 69),
  "71",
  "73",
  "74",
  "75",
  "77",
  "79",
  ...range(81, 89),
  ...range(91, 99),
]);

function range(from: number, to: number): string[] {
  const codes: string[] = [];

  for (let value = from; value <= to; value += 1) {
    codes.push(String(value));
  }

  return codes;
}

export function toDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function flagEmoji(iso2: string): string {
  const code = iso2.trim().toUpperCase();

  if (!/^[A-Z]{2}$/.test(code)) {
    return "";
  }

  return String.fromCodePoint(
    code.charCodeAt(0) + 127397,
    code.charCodeAt(1) + 127397
  );
}

export function nationalDigits(raw: string, iso2: string): string {
  const country = findPhoneCountry(iso2);
  const hadPlus = raw.includes("+") || /^\s*00/.test(raw);
  let digits = toDigits(raw);

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  const { dial, nationalMax } = country;

  if (digits.startsWith(dial) && (hadPlus || digits.length > nationalMax)) {
    const rest = digits.slice(dial.length);

    if (rest.length > 0) {
      return rest.slice(0, nationalMax);
    }
  }

  return digits.slice(0, nationalMax);
}

function formatBrazil(digits: string): string {
  if (digits.length === 0) {
    return "";
  }

  if (digits.length <= 2) {
    return digits;
  }

  if (digits.length <= 6) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }

  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }

  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

function formatGrouped(digits: string): string {
  const parts: string[] = [];

  for (let index = 0; index < digits.length; index += 3) {
    parts.push(digits.slice(index, index + 3));
  }

  return parts.join(" ");
}

export function formatNational(raw: string, iso2: string): string {
  const country = findPhoneCountry(iso2);
  const digits = toDigits(raw).slice(0, country.nationalMax);

  if (country.iso2 === DEFAULT_PHONE_COUNTRY_ISO) {
    return formatBrazil(digits);
  }

  return formatGrouped(digits);
}

export function parseStoredPhone(raw: string): ParsedPhone {
  const digits = toDigits(raw);

  if (!digits) {
    return { iso2: DEFAULT_PHONE_COUNTRY_ISO, national: "" };
  }

  if (digits.length === 10 || digits.length === 11) {
    return { iso2: DEFAULT_PHONE_COUNTRY_ISO, national: digits };
  }

  if (
    (digits.length === 12 || digits.length === 13) &&
    digits.startsWith("55")
  ) {
    return { iso2: DEFAULT_PHONE_COUNTRY_ISO, national: digits.slice(2) };
  }

  for (const country of countriesMatchingDialPrefix()) {
    if (!digits.startsWith(country.dial)) {
      continue;
    }

    const national = digits.slice(country.dial.length);

    if (
      national.length >= country.nationalMin &&
      national.length <= country.nationalMax
    ) {
      return { iso2: country.iso2, national };
    }
  }

  return {
    iso2: DEFAULT_PHONE_COUNTRY_ISO,
    national: digits.slice(0, 11),
  };
}

function isValidBrazilNational(national: string): boolean {
  if (national.length !== 10 && national.length !== 11) {
    return false;
  }

  const areaCode = national.slice(0, 2);

  if (!BR_AREA_CODES.has(areaCode)) {
    return false;
  }

  const subscriberLead = national[2];

  if (national.length === 11) {
    return subscriberLead === "9";
  }

  return subscriberLead >= "2" && subscriberLead <= "5";
}

export function isValidPhone(raw: string, iso2: string): boolean {
  const country = findPhoneCountry(iso2);
  const national = nationalDigits(raw, iso2);

  if (country.iso2 === DEFAULT_PHONE_COUNTRY_ISO) {
    return isValidBrazilNational(national);
  }

  return (
    national.length >= country.nationalMin &&
    national.length <= country.nationalMax
  );
}

export function persistPhoneDigits(raw: string, iso2: string): string {
  const country = findPhoneCountry(iso2);
  const national = nationalDigits(raw, iso2);

  if (!national) {
    return "";
  }

  if (country.iso2 === DEFAULT_PHONE_COUNTRY_ISO) {
    return national;
  }

  return `${country.dial}${national}`;
}

export function phoneFieldError(
  raw: string,
  iso2: string,
  required: boolean
): string | undefined {
  const national = nationalDigits(raw, iso2);

  if (!national) {
    return required ? PHONE_FIELD_ERROR : undefined;
  }

  if (!isValidPhone(raw, iso2)) {
    return PHONE_FIELD_ERROR;
  }

  return undefined;
}
