import { NextResponse } from "next/server";

import { getAppUrl, getStripe } from "@/lib/stripe";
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
    .select("stripe_customer_id, complimentary")
    .eq("user_id", user.id)
    .maybeSingle();

  if (subscription?.complimentary) {
    return NextResponse.json(
      { error: "Conta cortesia não tem portal de assinatura." },
      { status: 400 }
    );
  }

  if (!subscription?.stripe_customer_id) {
    return NextResponse.json(
      { error: "Não há assinatura Stripe nesta conta." },
      { status: 400 }
    );
  }

  try {
    const session = await getStripe().billingPortal.sessions.create({
      customer: subscription.stripe_customer_id,
      return_url: `${getAppUrl()}/dashboard`,
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Não foi possível abrir o portal." },
        { status: 500 }
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe billing portal error:", error);

    return NextResponse.json(
      {
        error:
          "Portal indisponível. Confira se o Customer Portal está ligado na Stripe.",
      },
      { status: 500 }
    );
  }
}
