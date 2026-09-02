import type { Metadata } from "next";

import { getAppUrl } from "@/lib/app-url";

export const SITE_NAME = "izi";

export const SITE_TITLE = "izi — Agendamento online para profissionais";

export const SITE_DESCRIPTION =
  "Defina sua disponibilidade, compartilhe um link e deixe o cliente marcar sozinho. Confirmação no WhatsApp, sem vai-e-volta.";

export function getMetadataBase(): URL {
  return new URL(`${getAppUrl()}/`);
}

export const siteMetadata: Metadata = {
  metadataBase: getMetadataBase(),
  title: {
    default: SITE_TITLE,
    template: "%s · izi",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};
