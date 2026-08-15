import React from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import ChangePasswordForm from "@/components/change-password-form";

export default async function ChangePasswordPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data?.user) {
    redirect("/signin");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
          ~/senha#
        </p>
        <h1 className="mt-3 text-3xl font-medium tracking-tight text-zinc-100">
          Alterar Senha
        </h1>
        <p className="mt-2 text-zinc-400">
          Defina uma nova senha para sua conta
        </p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <ChangePasswordForm />
      </div>
    </div>
  );
}
