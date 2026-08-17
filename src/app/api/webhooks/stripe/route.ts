import { NextResponse } from "next/server";
import type Stripe from "stripe";

import {
  getCurrentPeriodEnd,
  getStripe,
  getStripeId,
  getSubscriptionPriceId,
} from "@/lib/stripe";
import { createAdminClient } from "@/utils/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Webhook inválido." }, { status: 400 });
  }

  const body = await request.text();
  let event: Stripe.Event;

  try {
    event = getStripe().webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    console.error("Stripe webhook signature error:", error);

    return NextResponse.json(
      { error: "Assinatura inválida." },
      { status: 400 }
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        if (session.mode === "subscription") {
          await syncCheckoutSession(session);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        await syncSubscription(event.data.object as Stripe.Subscription);
        break;
      }
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const subscriptionId = getInvoiceSubscriptionId(invoice);

        if (subscriptionId) {
          const subscription =
            await getStripe().subscriptions.retrieve(subscriptionId);
          await upsertSubscriptionRow(subscription, { status: "past_due" });
        }
        break;
      }
      default:
        break;
    }
  } catch (error) {
    console.error("Stripe webhook handler error:", error);

    return NextResponse.json(
      { error: "Erro ao processar o evento." },
      { status: 500 }
    );
  }

  return NextResponse.json({ received: true });
}

function getInvoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  const subscription = invoice.parent?.subscription_details?.subscription;

  return getStripeId(subscription);
}

async function syncCheckoutSession(session: Stripe.Checkout.Session) {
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

async function syncSubscription(subscription: Stripe.Subscription) {
  await upsertSubscriptionRow(subscription);
}

async function upsertSubscriptionRow(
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
