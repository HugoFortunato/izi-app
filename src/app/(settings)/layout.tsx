import { AppHeader } from "@/components/app-header";

export default async function SettingsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-[#09090b] font-sans text-zinc-100 antialiased [color-scheme:dark]">
      <AppHeader />
      {children}
    </div>
  );
}
