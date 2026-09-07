import type Stripe from "stripe";

import {
  getCurrentPeriodEnd,
  getStripe,
  getStripeId,
  getSubscriptionPriceId,
} from "@/lib/stripe";
import { createAdminClient } from "@/utils/supabase/admin";

export function getInvoiceSubscriptionId(
  invoice: Stripe.Invoice
): string | null {
  const fromParent = invoice.parent?.subscription_details?.subscription;

  if (fromParent) {
    return getStripeId(fromParent);
  }

  const legacy = (
    invoice as Stripe.Invoice & {
      subscription?: string | Stripe.Subscription | null;
    }
  ).subscription;

  return getStripeId(legacy);
}

export async function syncCheckoutSession(session: Stripe.Checkout.Session) {
  const subscriptionId = getStripeId(session.subscription);

  if (!subscriptionId) {
    return;
  }

  const subscription = await getStripe().subscriptions.retrieve(subscriptionId);
  const userId =
    session.client_reference_id ||
    session.metadata?.user_id ||
    subscription.metadata?.user_id;

  await upsertSubscriptionRow(subscription, { userId });
}

export async function fulfillCheckoutSessionForUser(
  sessionId: string,
  expectedUserId: string
): Promise<boolean> {
  const session = await getStripe().checkout.sessions.retrieve(sessionId);

  if (session.mode !== "subscription" || session.status !== "complete") {
    return false;
  }

  if (
    session.payment_status !== "paid" &&
    session.payment_status !== "no_payment_required"
  ) {
    return false;
  }

  const sessionUser =
    session.client_reference_id || session.metadata?.user_id || null;

  if (!sessionUser) {
    console.error("Checkout session missing user_id metadata");
    return false;
  }

  if (sessionUser !== expectedUserId) {
    return false;
  }

  await syncCheckoutSession(session);
  return true;
}

export async function upsertSubscriptionRow(
  subscription: Stripe.Subscription,
  options?: { userId?: string | null; status?: string }
) {
  const admin = createAdminClient();
  const customerId = getStripeId(subscription.customer);
  let userId = options?.userId || subscription.metadata?.user_id || null;

  if (!userId && customerId) {
    const { data: existing } = await admin
      .from("subscriptions")
      .select("user_id")
      .eq("stripe_customer_id", customerId)
      .maybeSingle();

    userId = existing?.user_id ?? null;
  }

  if (!userId && subscription.id) {
    const { data: existing } = await admin
      .from("subscriptions")
      .select("user_id")
      .eq("stripe_subscription_id", subscription.id)
      .maybeSingle();

    userId = existing?.user_id ?? null;
  }

  if (!userId && customerId) {
    userId = await userIdFromStripeCustomerEmail(admin, customerId);
  }

  if (!userId) {
    console.error("Stripe webhook: user_id not found", subscription.id);
    return;
  }

  const { data: current } = await admin
    .from("subscriptions")
    .select("trial_ends_at, complimentary")
    .eq("user_id", userId)
    .maybeSingle();

  const { error } = await admin.from("subscriptions").upsert(
    {
      user_id: userId,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      status: options?.status ?? subscription.status,
      price_id: getSubscriptionPriceId(subscription),
      current_period_end: getCurrentPeriodEnd(subscription),
      trial_ends_at: current?.trial_ends_at ?? null,
      complimentary: current?.complimentary ?? false,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (error) {
    throw error;
  }
}

async function userIdFromStripeCustomerEmail(
  admin: ReturnType<typeof createAdminClient>,
  customerId: string
): Promise<string | null> {
  const customer = await getStripe().customers.retrieve(customerId);

  if ("deleted" in customer && customer.deleted) {
    return null;
  }

  const email = customer.email?.trim().toLowerCase();

  if (!email) {
    return null;
  }

  const { data } = await admin
    .from("professionals")
    .select("user_id")
    .ilike("email", escapeIlikePattern(email))
    .limit(3);

  const userIds = [
    ...new Set(
      (data ?? [])
        .map((row) => row.user_id)
        .filter((id): id is string => Boolean(id))
    ),
  ];

  if (userIds.length !== 1) {
    if (userIds.length > 1) {
      console.error("Stripe webhook: multiple users for customer email");
    }
    return null;
  }

  return userIds[0];
}

function escapeIlikePattern(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}
