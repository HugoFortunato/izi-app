export function PrivateGlow() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden
    >
      <div className="absolute -top-40 left-[18%] h-[28rem] w-[40rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.14),transparent_68%)] blur-3xl" />
      <div className="absolute top-[40%] -right-24 h-80 w-80 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.07),transparent_70%)] blur-3xl" />
      <div className="absolute -bottom-28 left-[8%] h-64 w-[28rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.05),transparent_70%)] blur-3xl" />
    </div>
  );
}
