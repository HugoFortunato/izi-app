import { renderOgImage, ogContentType, ogSize } from "@/lib/og-image";
import { getPublicProfessional } from "@/lib/professionals-public";

export const runtime = "nodejs";
export const alt = "Agendar na izi";
export const size = ogSize;
export const contentType = ogContentType;

export default async function ScheduleOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const professional = await getPublicProfessional(id);
  const name = professional?.name || "o profissional";

  return renderOgImage({
    kicker: "agenda · agendar",
    title: `Agendar com ${name}.`,
    subtitle: "Escolha o dia e o horário. Sem criar conta.",
  });
}
