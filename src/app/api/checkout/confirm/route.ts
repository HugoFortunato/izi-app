import { NextResponse } from "next/server";

import { hasActiveAccess } from "@/lib/billing";
import { fulfillCheckoutSessionForUser } from "@/lib/stripe-subscription-sync";
import { createClient } from "@/utils/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const sessionId = new URL(request.url).searchParams.get("session_id");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/signin", request.url));
  }

  if (sessionId) {
    try {
      await fulfillCheckoutSessionForUser(sessionId, user.id);
    } catch (error) {
      console.error("Checkout confirm error:", error);
    }
  }

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("status, trial_ends_at, stripe_subscription_id, complimentary")
    .eq("user_id", user.id)
    .maybeSingle();

  if (hasActiveAccess(subscription)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.redirect(new URL("/checkout/success", request.url));
}
