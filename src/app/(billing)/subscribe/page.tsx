import { redirect } from "next/navigation";

import PricingCard from "@/components/landing/pricing-card";
import AuthShell from "@/components/auth/auth-shell";
import { getPlanNavbarTag, resolveSubscriptionAccess } from "@/lib/billing";
import { createClient } from "@/utils/supabase/server";

export default async function SubscribePage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    redirect("/signup");
  }

  const userName =
    data.user.user_metadata?.username ||
    data.user.email?.split("@")[0] ||
    data.user.email;

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("status, trial_ends_at, stripe_subscription_id, complimentary")
    .eq("user_id", data.user.id)
    .maybeSingle();

  const planTag = getPlanNavbarTag(
    resolveSubscriptionAccess(subscription, data.user.created_at)
  );

  return (
    <AuthShell
      kicker="plano · assinar"
      title="Seu trial acabou. Continue na izi."
      description="Assine o plano mensal para liberar o painel e o link de agendamento."
      align="start"
      wide
      userName={userName}
      planTag={planTag}
      showLogout
    >
      <div className="lg:hidden">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
          plano · assinar
        </p>
      </div>
      <PricingCard isAuthenticated className="mt-6 lg:mt-0" />
    </AuthShell>
  );
}
