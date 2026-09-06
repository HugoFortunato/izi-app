export type SubscriptionAccess = {
  status: string | null;
  trial_ends_at: string | null;
  stripe_subscription_id?: string | null;
  complimentary?: boolean | null;
};

export const PAYWALLED_PATHS = [
  "/dashboard",
  "/appointments",
  "/availability",
  "/settings",
  "/profile",
] as const;

export function isPaywalledPath(pathname: string): boolean {
  return PAYWALLED_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

export function hasActiveAccess(
  subscription: SubscriptionAccess | null | undefined,
  now: Date = new Date()
): boolean {
  if (!subscription) {
    return false;
  }

  if (subscription.complimentary) {
    return true;
  }

  if (subscription.status === "active") {
    return true;
  }

  if (
    subscription.status === "trialing" &&
    subscription.stripe_subscription_id
  ) {
    return true;
  }

  if (subscription.trial_ends_at) {
    return new Date(subscription.trial_ends_at).getTime() > now.getTime();
  }

  return false;
}

export type PlanNavbarTag = "teste" | "ativo" | "cancelado";

export function resolveSubscriptionAccess(
  subscription: SubscriptionAccess | null | undefined,
  userCreatedAt?: string | null
): SubscriptionAccess | null {
  if (subscription) {
    return subscription;
  }

  if (!userCreatedAt) {
    return null;
  }

  return {
    status: "trialing",
    trial_ends_at: trialEndsAtFromCreatedAt(userCreatedAt),
    stripe_subscription_id: null,
    complimentary: false,
  };
}

export function getPlanNavbarTag(
  subscription: SubscriptionAccess | null | undefined,
  now: Date = new Date()
): PlanNavbarTag {
  if (!subscription) {
    return "cancelado";
  }

  if (subscription.complimentary || subscription.status === "active") {
    return "ativo";
  }

  if (hasActiveAccess(subscription, now)) {
    return "teste";
  }

  return "cancelado";
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function getTrialDurationMs(): number {
  const seconds = Number(process.env.BILLING_TRIAL_SECONDS);

  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds * 1000;
  }

  return SEVEN_DAYS_MS;
}

export function trialEndsAtFromCreatedAt(createdAt: string): string {
  return new Date(
    new Date(createdAt).getTime() + getTrialDurationMs()
  ).toISOString();
}
