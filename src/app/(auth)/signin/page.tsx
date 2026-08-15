import SignInForm from "@/components/signin-form";
import AuthShell from "@/components/auth/auth-shell";

export default async function SignInPage() {
  return (
    <AuthShell
      kicker="auth · entrar"
      title="Sua agenda te espera."
      description="Acesse para gerenciar horários, o link de agendamento e os próximos clientes."
    >
      <SignInForm />
    </AuthShell>
  );
}
