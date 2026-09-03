import { AppHeader } from "@/components/app-header";
import { PrivateGlow } from "@/components/private/ambient";

export default async function SettingsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative min-h-screen bg-[#09090b] font-sans text-zinc-100 antialiased [color-scheme:dark]">
      <PrivateGlow />
      <div className="relative z-10">
        <AppHeader />
        {children}
      </div>
    </div>
  );
}
