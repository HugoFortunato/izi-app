import Stripe from "stripe";

let stripe: Stripe | null = null;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;

  if (!key) {
    throw new Error("Missing STRIPE_SECRET_KEY");
  }

  if (!stripe) {
    stripe = new Stripe(key);
  }

  return stripe;
}

export function getAppUrl(): string {
  const url = process.env.NEXT_PUBLIC_URL ?? "http://localhost:3000";

  return url.replace(/\/$/, "");
}

export function getStripePriceId(): string {
  const priceId = process.env.STRIPE_PRICE_ID;

  if (!priceId) {
    throw new Error("Missing STRIPE_PRICE_ID");
  }

  return priceId;
}

export function getCurrentPeriodEnd(
  subscription: Stripe.Subscription
): string | null {
  const unix = subscription.items.data[0]?.current_period_end;

  if (typeof unix !== "number") {
    return null;
  }

  return new Date(unix * 1000).toISOString();
}

export function getSubscriptionPriceId(
  subscription: Stripe.Subscription
): string | null {
  const price = subscription.items.data[0]?.price;

  if (!price) {
    return null;
  }

  return typeof price === "string" ? price : price.id;
}

export function getStripeId(
  value: string | { id: string } | null | undefined
): string | null {
  if (!value) {
    return null;
  }

  return typeof value === "string" ? value : value.id;
}
