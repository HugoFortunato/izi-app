import { Header } from "@/components/header";
import { createClient } from "@/utils/supabase/server";

export default async function SettingsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  return (
    <div className="min-h-screen bg-[#09090b] font-sans text-zinc-100 antialiased [color-scheme:dark]">
      <Header userAvatar={data?.user?.user_metadata.username} />
      {children}
    </div>
  );
}
