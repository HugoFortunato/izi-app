export type PublicService = {
  id: string;
  name: string;
  duration_minutes: number;
  price_cents: number | null;
};

const MAX_PRICE_CENTS = 99_999_999;

export function parsePriceToCents(raw: string): number | null {
  const digits = raw.replace(/\D/g, "");

  if (!digits) {
    return null;
  }

  const cents = Number(digits);

  if (!Number.isInteger(cents) || cents < 0 || cents > MAX_PRICE_CENTS) {
    return null;
  }

  return cents;
}

export function formatServicePrice(
  cents: number | null | undefined
): string | null {
  if (cents == null || !Number.isInteger(cents) || cents < 0) {
    return null;
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

export function formatPriceInputFromDigits(digits: string): string {
  const cents = parsePriceToCents(digits);

  return cents == null ? "" : (formatServicePrice(cents) ?? "");
}
