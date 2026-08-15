import ResetPasswordForm from "@/components/reset-password-form";
import AuthShell from "@/components/auth/auth-shell";

export default async function ResetPasswordPage() {
  return (
    <AuthShell
      kicker="auth · nova senha"
      title="Defina uma nova senha."
      description="Escolha uma senha segura para voltar a gerenciar sua agenda."
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
