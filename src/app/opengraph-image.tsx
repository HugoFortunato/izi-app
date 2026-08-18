import { renderOgImage, ogContentType, ogSize } from "@/lib/og-image";

export const runtime = "nodejs";
export const alt = "izi — agenda online para profissionais";
export const size = ogSize;
export const contentType = ogContentType;

export default async function OpenGraphImage() {
  return renderOgImage({
    kicker: "agenda · self-service",
    title: "Agendamento online para profissionais.",
    subtitle: "Um link. O cliente escolhe o horário sozinho.",
  });
}
