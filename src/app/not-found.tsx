import StatusView from "@/components/status-view";

export default function NotFound() {
  return (
    <StatusView
      kicker="erro · 404"
      title="Página não encontrada."
      description="Esse endereço não existe ou foi movido."
      heading="Nada por aqui"
      detail="Confira o link ou volte ao início para continuar."
    />
  );
}
