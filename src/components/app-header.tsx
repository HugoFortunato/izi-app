import { Header } from "@/components/header";
import { getPlanNavbarTag, resolveSubscriptionAccess } from "@/lib/billing";
import { createClient } from "@/utils/supabase/server";

export async function AppHeader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let canManagePlan = false;
  let planTag: "teste" | "ativo" | undefined;
  let pushEnabled = false;

  if (user) {
    const { data: professional } = await supabase
      .from("professionals")
      .select("id, email")
      .eq("user_id", user.id)
      .maybeSingle();

    if (
      professional &&
      user.email &&
      professional.email?.toLowerCase() !== user.email.toLowerCase()
    ) {
      await supabase
        .from("professionals")
        .update({ email: user.email })
        .eq("id", professional.id);
    }

    const { data: subscription } = await supabase
      .from("subscriptions")
      .select(
        "status, trial_ends_at, stripe_customer_id, stripe_subscription_id, complimentary"
      )
      .eq("user_id", user.id)
      .maybeSingle();

    canManagePlan = Boolean(
      subscription?.stripe_customer_id && !subscription.complimentary
    );

    const resolved = getPlanNavbarTag(
      resolveSubscriptionAccess(subscription, user.created_at)
    );

    if (resolved === "teste" || resolved === "ativo") {
      planTag = resolved;
    }

    const { count, error: pushError } = await supabase
      .from("push_subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    pushEnabled = !pushError && (count ?? 0) > 0;
  }

  return (
    <Header
      userAvatar={user?.user_metadata?.username}
      userEmail={user?.email}
      userPhone={user?.user_metadata?.phone}
      canManagePlan={canManagePlan}
      planTag={planTag}
      pushEnabled={pushEnabled}
    />
  );
}
