import { createAdminClient } from "@/utils/supabase/admin";
import {
  hasActiveAccess,
  trialEndsAtFromCreatedAt,
  type SubscriptionAccess,
} from "@/lib/billing";

type SubscriptionRow = SubscriptionAccess;

export async function getSubscriptionForUser(
  userId: string
): Promise<SubscriptionRow | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("subscriptions")
    .select("status, trial_ends_at, stripe_subscription_id, complimentary")
    .eq("user_id", userId)
    .maybeSingle();

  return data;
}

export async function userHasActiveAccess(
  userId: string,
  createdAt?: string | null
): Promise<boolean> {
  const subscription = await getSubscriptionForUser(userId);

  if (subscription) {
    return hasActiveAccess(subscription);
  }

  if (createdAt) {
    return hasActiveAccess({
      status: "trialing",
      trial_ends_at: trialEndsAtFromCreatedAt(createdAt),
      stripe_subscription_id: null,
    });
  }

  return false;
}

export async function professionalAcceptsBookings(
  userId: string | null | undefined
): Promise<boolean> {
  if (!userId) {
    return true;
  }

  try {
    return await userHasActiveAccess(userId);
  } catch (error) {
    console.error("Failed to check professional billing access:", error);
    return false;
  }
}
