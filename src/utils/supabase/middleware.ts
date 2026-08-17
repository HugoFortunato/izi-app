import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { ResponseCookie } from "next/dist/compiled/@edge-runtime/cookies";

import {
  hasActiveAccess,
  isPaywalledPath,
  trialEndsAtFromCreatedAt,
} from "@/lib/billing";

type CookieToSet = {
  name: string;
  value: string;
  options?: Partial<ResponseCookie>;
};

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isProtectedPath =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/appointments") ||
    pathname.startsWith("/availability") ||
    pathname.startsWith("/change-password") ||
    pathname.startsWith("/settings");

  if (!user && isProtectedPath) {
    const url = request.nextUrl.clone();

    url.pathname = "/signin";

    return NextResponse.redirect(url);
  }

  if (user && isPaywalledPath(pathname)) {
    const { data: subscription, error } = await supabase
      .from("subscriptions")
      .select("status, trial_ends_at, stripe_subscription_id, complimentary")
      .eq("user_id", user.id)
      .maybeSingle();

    const access = error
      ? true
      : hasActiveAccess(
          subscription ?? {
            status: "trialing",
            trial_ends_at: trialEndsAtFromCreatedAt(user.created_at),
            stripe_subscription_id: null,
          }
        );

    if (!access) {
      const url = request.nextUrl.clone();

      url.pathname = "/subscribe";
      url.search = "";

      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}
