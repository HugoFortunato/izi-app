import Link from "next/link";

import AuthShell from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import {
  authPrimaryButtonClass,
  authSecondaryButtonClass,
} from "@/components/auth/styles";
import { createClient } from "@/utils/supabase/server";

export default async function CheckoutSuccessPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  const userName =
    data.user?.user_metadata?.username ||
    data.user?.email?.split("@")[0] ||
    data.user?.email;

  return (
    <AuthShell
      kicker="checkout · sucesso"
      title="Pagamento recebido. Estamos confirmando."
      description="Aguarde alguns segundos. Se o painel ainda pedir assinatura, atualize a página."
      userName={userName}
    >
      <div className="space-y-8">
        <div className="lg:hidden">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
            checkout · sucesso
          </p>
        </div>
        <div>
          <h2 className="text-3xl font-medium tracking-tight text-zinc-100">
            Quase lá
          </h2>
          <p className="mt-2 text-zinc-400">
            Pode levar alguns segundos. Se o painel ainda pedir assinatura,
            atualize a página.
          </p>
        </div>
        <div className="space-y-3">
          <Button asChild className={authPrimaryButtonClass}>
            <Link href="/dashboard">Ir para o dashboard</Link>
          </Button>
          <Button asChild variant="ghost" className={authSecondaryButtonClass}>
            <Link href="/subscribe">Ver o plano</Link>
          </Button>
        </div>
      </div>
    </AuthShell>
  );
}
