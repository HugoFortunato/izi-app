export default function SearchLoading() {
  return (
    <div>
      <header className="sticky top-0 z-40 border-b border-white/5 bg-[#09090b]/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center px-4">
          <span className="font-mono text-sm tracking-[0.28em]">izi</span>
        </div>
      </header>
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-14">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
          busca · profissionais
        </p>
        <h1 className="mt-4 text-3xl font-medium tracking-tight text-zinc-100 sm:text-4xl">
          Buscando…
        </h1>
        <p className="mt-3 text-sm text-zinc-400">
          Comparando com os profissionais cadastrados.
        </p>
        <div className="mt-8 h-11 animate-pulse rounded-full bg-white/5" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="h-36 animate-pulse rounded-2xl bg-white/5" />
          <div className="h-36 animate-pulse rounded-2xl bg-white/5" />
        </div>
      </div>
    </div>
  );
}
