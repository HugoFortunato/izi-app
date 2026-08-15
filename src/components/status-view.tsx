import Link from "next/link";

import { Button } from "@/components/ui/button";
import AuthShell from "@/components/auth/auth-shell";
import {
  authPrimaryButtonClass,
  authSecondaryButtonClass,
} from "@/components/auth/styles";

export default function StatusView({
  kicker,
  title,
  description,
  heading,
  detail,
}: {
  kicker: string;
  title: string;
  description: string;
  heading: string;
  detail: string;
}) {
  return (
    <AuthShell kicker={kicker} title={title} description={description}>
      <div className="space-y-8">
        <div className="lg:hidden">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
            {kicker}
          </p>
        </div>
        <div>
          <h2 className="text-3xl font-medium tracking-tight text-zinc-100">
            {heading}
          </h2>
          <p className="mt-2 text-zinc-400">{detail}</p>
        </div>
        <div className="space-y-3">
          <Button asChild className={authPrimaryButtonClass}>
            <Link href="/">Voltar à página inicial</Link>
          </Button>
          <Button asChild variant="ghost" className={authSecondaryButtonClass}>
            <Link href="/signin">Entrar</Link>
          </Button>
        </div>
      </div>
    </AuthShell>
  );
}
