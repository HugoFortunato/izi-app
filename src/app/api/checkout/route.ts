import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { hasActiveAccess } from "@/lib/billing";
import { getAppUrl, getStripe, getStripePriceId } from "@/lib/stripe";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";

export const runtime = "nodejs";

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select(
      "status, trial_ends_at, stripe_customer_id, stripe_subscription_id, complimentary"
    )
    .eq("user_id", user.id)
    .maybeSingle();

  if (subscription?.complimentary) {
    return NextResponse.json({ url: `${getAppUrl()}/dashboard` });
  }

  if (
    subscription?.status === "active" &&
    subscription.stripe_subscription_id
  ) {
    return NextResponse.json({ url: `${getAppUrl()}/dashboard` });
  }

  if (
    hasActiveAccess(subscription) &&
    subscription?.stripe_subscription_id &&
    subscription.status === "trialing"
  ) {
    return NextResponse.json({ url: `${getAppUrl()}/dashboard` });
  }

  try {
    const stripe = getStripe();
    const priceId = getStripePriceId();
    const appUrl = getAppUrl();
    const customerId = await reusableStripeCustomerId(
      stripe,
      user.id,
      subscription?.stripe_customer_id
    );

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/api/checkout/confirm?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/#preco`,
      client_reference_id: user.id,
      metadata: { user_id: user.id },
      subscription_data: {
        metadata: { user_id: user.id },
      },
      ...(customerId
        ? { customer: customerId }
        : { customer_email: user.email ?? undefined }),
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Não foi possível iniciar o checkout." },
        { status: 500 }
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe checkout error:", error);

    return NextResponse.json(
      { error: "Erro ao criar a sessão de pagamento." },
      { status: 500 }
    );
  }
}

async function reusableStripeCustomerId(
  stripe: Stripe,
  userId: string,
  customerId: string | null | undefined
): Promise<string | null> {
  if (!customerId) {
    return null;
  }

  try {
    const customer = await stripe.customers.retrieve(customerId);

    if ("deleted" in customer && customer.deleted) {
      throw new Error("deleted");
    }

    return customer.id;
  } catch {
    const admin = createAdminClient();

    await admin
      .from("subscriptions")
      .update({
        stripe_customer_id: null,
        stripe_subscription_id: null,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);

    return null;
  }
}
