import SignInForm from "@/components/signin-form";
import AuthShell from "@/components/auth/auth-shell";
import { FlashToast } from "@/components/flash-toast";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{
    signup?: string;
    success?: string;
    error?: string;
    confirmed?: string;
  }>;
}) {
  const { signup, success, error, confirmed } = await searchParams;

  return (
    <AuthShell
      kicker="auth · entrar"
      title="Sua agenda te espera."
      description="Acesse para gerenciar horários, o link de agendamento e os próximos clientes."
    >
      {signup === "ok" && (
        <FlashToast
          type="success"
          title="Conta criada com sucesso"
          description="Confirme o e-mail que enviamos para entrar."
          replaceWith="/signin"
        />
      )}
      {confirmed === "ok" && (
        <FlashToast
          type="success"
          title="E-mail confirmado"
          description="Agora você já pode entrar na conta."
          replaceWith="/signin"
        />
      )}
      {success === "password_reset" && (
        <FlashToast
          type="success"
          title="Senha redefinida"
          description="Entre com a nova senha."
          replaceWith="/signin"
        />
      )}
      {error === "auth_error" && (
        <FlashToast
          type="error"
          title="Link inválido ou expirado"
          description="Peça um novo e-mail de acesso."
          replaceWith="/signin"
        />
      )}
      <SignInForm />
    </AuthShell>
  );
}
