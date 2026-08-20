import SignUpForm from "@/components/signup-form";
import AuthShell from "@/components/auth/auth-shell";

export default async function RegisterPage() {
  return (
    <AuthShell
      kicker="auth · criar conta"
      title="Abra sua agenda em minutos."
      description="Cadastre-se, defina os horários e compartilhe um link. O cliente marca sozinho."
      note="Depois de criar a conta, enviamos um e-mail de confirmação. É preciso confirmar para entrar."
    >
      <SignUpForm />
    </AuthShell>
  );
}
