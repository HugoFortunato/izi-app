import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

async function getFireflySrc() {
  const bytes = await readFile(join(process.cwd(), "public/izi-firefly.png"));

  return `data:image/png;base64,${bytes.toString("base64")}`;
}

export async function renderOgImage({
  kicker,
  title,
  subtitle,
}: {
  kicker: string;
  title: string;
  subtitle: string;
}) {
  const firefly = await getFireflySrc();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#09090b",
          color: "#fafafa",
          padding: 72,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <img src={firefly} width={56} height={56} alt="" />
          <span
            style={{
              display: "flex",
              fontSize: 22,
              letterSpacing: "0.32em",
              textTransform: "uppercase",
              color: "#e4e4e7",
              fontFamily: "monospace",
            }}
          >
            izi
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <span
            style={{
              display: "flex",
              fontSize: 20,
              letterSpacing: "0.24em",
              textTransform: "uppercase",
              color: "#71717a",
              fontFamily: "monospace",
            }}
          >
            {kicker}
          </span>
          <span
            style={{
              display: "flex",
              fontSize: title.length > 36 ? 48 : 60,
              fontWeight: 500,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              maxWidth: 980,
            }}
          >
            {title}
          </span>
          <span
            style={{
              display: "flex",
              fontSize: 26,
              color: "#a1a1aa",
              lineHeight: 1.4,
              maxWidth: 860,
            }}
          >
            {subtitle}
          </span>
        </div>
      </div>
    ),
    { ...ogSize }
  );
}
