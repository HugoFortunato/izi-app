export default function ScheduleLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-dvh bg-[#09090b] font-sans text-zinc-100 antialiased [color-scheme:dark]">
      {children}
    </div>
  );
}
