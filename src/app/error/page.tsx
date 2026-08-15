import StatusView from "@/components/status-view";

export default function ErrorPage() {
  return (
    <StatusView
      kicker="erro · confirmação"
      title="Não foi possível continuar."
      description="O link de confirmação é inválido ou expirou. Peça um novo e-mail ou entre na conta."
      heading="Algo deu errado"
      detail="Não conseguimos validar o link. Tente entrar de novo ou recuperar a senha."
    />
  );
}
