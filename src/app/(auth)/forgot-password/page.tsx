import ForgotPasswordForm from "@/components/forgot-password-form";
import AuthShell from "@/components/auth/auth-shell";

export default async function ForgotPasswordPage() {
  return (
    <AuthShell
      kicker="auth · recuperar"
      title="Recupere o acesso."
      description="Informe o e-mail da conta e enviaremos um link para redefinir a senha."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
