"use client";

import Link from "next/link";
import { motion } from "framer-motion";

import DigitRain from "@/components/landing/digit-rain";
import HeroCalendar from "@/components/landing/hero-calendar";
import PricingCard from "@/components/landing/pricing-card";
import Reveal from "@/components/landing/reveal";
import UserCount from "@/components/landing/user-count";

const PROFESSIONS = [
  "Barbeiros",
  "Consultores",
  "Terapeutas",
  "Tutores",
  "Esteticistas",
  "Personal trainers",
  "Clínicas",
  "Professores",
];

const FEATURES = [
  {
    id: "01",
    title: "Um link. A agenda inteira.",
    body: "Cada profissional recebe uma URL única. O cliente escolhe o dia, o horário e preenche o contato — sem criar conta.",
    aside: "schedule/[id]",
  },
  {
    id: "02",
    title: "Você manda nos horários.",
    body: "Defina dias e slots, edite a agenda depois e remova horários quando a rotina mudar. O que está livre é o que aparece para o cliente.",
    aside: "available_days",
  },
  {
    id: "03",
    title: "Painel para quem atende.",
    body: "Veja o próximo horário, edite ou cancele agendamentos e limpe um dia inteiro quando precisar. Sem planilha paralela.",
    aside: "dashboard",
  },
  {
    id: "04",
    title: "Confirmação no WhatsApp.",
    body: "Depois de marcar, o cliente recebe um link com mensagem pronta. A conversa continua onde ela já acontece.",
    aside: "whatsapp",
  },
  {
    id: "05",
    title: "Sem vai-e-volta.",
    body: "izi existe para acabar com o pingue-pongue de “pode quinta?”, “e sexta de manhã?”. A disponibilidade fala por você.",
    aside: "self-service",
  },
];

const STEPS = [
  "Crie sua conta de profissional",
  "Monte os dias e os horários livres",
  "Compartilhe o link da agenda",
  "Receba o agendamento no painel",
];

const PROBLEMS = [
  {
    title: "O que ela resolve",
    items: [
      "Mensagens intermináveis para fechar um horário",
      "Agenda na cabeça, no caderno ou em três apps",
      "Cliente que some no meio da conversa",
      "Horário marcado em cima de outro",
    ],
  },
  {
    title: "Por que usar",
    items: [
      "O cliente agenda sozinho, no ritmo dele",
      "Só entram horários que você liberou",
      "Confirmação direta no WhatsApp",
      "Setup rápido: conta, disponibilidade, link",
    ],
  },
];

export default function LandingPage({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) {
  const primaryHref = isAuthenticated ? "/dashboard" : "/signup";
  const primaryLabel = isAuthenticated
    ? "Ir para o dashboard"
    : "Começar agora";
  const secondaryHref = isAuthenticated ? "/appointments" : "/signin";
  const secondaryLabel = isAuthenticated ? "Meus agendamentos" : "Entrar";

  return (
    <div className="min-h-screen bg-[#09090b] font-sans text-zinc-100 antialiased">
      <header className="sticky top-0 z-40 border-b border-white/5 bg-[#09090b]/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="font-mono text-sm tracking-[0.28em]">
            izi
          </Link>
          <nav className="hidden items-center gap-6 font-mono text-xs text-zinc-400 sm:flex">
            <Link href="/search" className="hover:text-zinc-100">
              Buscar profissionais
            </Link>
            <a href="#features" className="hover:text-zinc-100">
              Benefícios
            </a>
            <a href="#solve" className="hover:text-zinc-100">
              O que resolve
            </a>
            <a href="#why" className="hover:text-zinc-100">
              Por que usar
            </a>
            <a href="#preco" className="hover:text-zinc-100">
              Preço
            </a>
            <Link href={secondaryHref} className="hover:text-zinc-100">
              {secondaryLabel}
            </Link>
          </nav>
          <Link
            href={primaryHref}
            className="rounded-full bg-zinc-100 px-3 py-1.5 font-mono text-xs text-zinc-950 hover:bg-white"
          >
            {primaryLabel}
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-white/5">
        <DigitRain />
        <div className="relative z-10 mx-auto max-w-6xl px-4 pt-10">
          <motion.p
            className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            agendamento · self-service · whatsapp
          </motion.p>
          <motion.h1
            className="mt-5 max-w-3xl text-4xl font-medium leading-[1.05] tracking-tight sm:text-6xl"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.6 }}
          >
            Pare de perder tempo combinando horário.
          </motion.h1>
          <motion.p
            className="mt-5 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            izi é a agenda online para profissionais. Você abre os horários,
            compartilha um link, e o cliente marca sozinho — com confirmação no
            WhatsApp.
          </motion.p>
          <motion.div
            className="mt-6"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.58 }}
          >
            <UserCount />
          </motion.div>
          <motion.div
            className="mt-8 flex flex-wrap items-center gap-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.65 }}
          >
            <Link
              href={primaryHref}
              className="rounded-full bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-950 hover:bg-white"
            >
              {primaryLabel}
            </Link>
            <Link
              href={secondaryHref}
              className="rounded-full border border-white/15 px-5 py-2.5 text-sm text-zinc-300 hover:border-white/30 hover:text-white"
            >
              {secondaryLabel}
            </Link>
            <Link
              href="/search"
              className="rounded-full border border-white/15 px-5 py-2.5 text-sm text-zinc-300 hover:border-white/30 hover:text-white"
            >
              Buscar profissionais
            </Link>
            <span className="font-mono text-xs text-zinc-500">
              $ compartilhe o link · o cliente agenda
            </span>
          </motion.div>
        </div>
        <div className="relative z-10 px-4 pb-8">
          <HeroCalendar />
        </div>
      </section>

      <section className="border-b border-white/5 py-8">
        <p className="px-4 text-center font-mono text-[10px] uppercase tracking-[0.32em] text-zinc-500">
          feito para_
        </p>
        <div className="mt-5 w-full overflow-hidden">
          <div className="lp-marquee flex w-max">
            {[0, 1].map((copy) => (
              <div
                key={copy}
                className="flex min-w-[100vw] shrink-0 items-center justify-around gap-10 px-6 font-mono text-base text-zinc-300 sm:gap-16 sm:text-xl md:text-2xl"
              >
                {PROFESSIONS.map((item) => (
                  <span key={`${copy}-${item}`} className="whitespace-nowrap">
                    {item}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-white/5">
        <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-white/5 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            { k: "01", v: "link único", d: "um URL por profissional" },
            { k: "00", v: "cadastro do cliente", d: "ele marca sem conta" },
            { k: "WA", v: "confirmação", d: "mensagem pronta no WhatsApp" },
          ].map((stat, index) => (
            <Reveal key={stat.v} delay={index * 0.08} className="px-6 py-10">
              <p className="font-mono text-4xl text-zinc-100">{stat.k}</p>
              <p className="mt-3 font-mono text-xs uppercase tracking-[0.22em] text-zinc-500">
                {stat.v}
              </p>
              <p className="mt-2 text-sm text-zinc-400">{stat.d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="features" className="border-b border-white/5 py-20">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <p className="font-mono text-xs text-zinc-500">~/beneficios#</p>
            <h2 className="mt-3 max-w-xl text-3xl font-medium tracking-tight sm:text-5xl">
              Pequena rotina.
              <br />
              Agenda no piloto.
            </h2>
            <p className="mt-4 max-w-2xl text-zinc-400">
              O que um único link faz quando a disponibilidade, o agendamento e
              o WhatsApp param de viver em conversas soltas.
            </p>
          </Reveal>
          <div className="mt-14 space-y-16">
            {FEATURES.map((feature, index) => (
              <Reveal
                key={feature.id}
                delay={index * 0.04}
                className="grid gap-6 border-t border-white/5 pt-10 md:grid-cols-[88px_1fr_180px]"
              >
                <p className="font-mono text-sm text-zinc-500">{feature.id}</p>
                <div>
                  <h3 className="text-2xl tracking-tight">{feature.title}</h3>
                  <p className="mt-3 max-w-xl leading-relaxed text-zinc-400">
                    {feature.body}
                  </p>
                </div>
                <p className="font-mono text-xs text-zinc-500 md:text-right">
                  `{feature.aside}`
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="solve" className="border-b border-white/5 py-20">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 md:grid-cols-2">
          {PROBLEMS.map((block) => (
            <Reveal key={block.title}>
              <p className="font-mono text-xs text-zinc-500">
                {block.title === "O que ela resolve"
                  ? "~/problema#"
                  : "~/por-que#"}
              </p>
              <h2
                id={block.title === "Por que usar" ? "why" : undefined}
                className="mt-3 text-3xl font-medium tracking-tight"
              >
                {block.title}
              </h2>
              <ul className="mt-8 space-y-4">
                {block.items.map((item) => (
                  <li
                    key={item}
                    className="flex gap-3 border-b border-white/5 pb-4 font-mono text-sm text-zinc-300"
                  >
                    <span className="text-amber-200/80">→</span>
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-b border-white/5 py-20">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <p className="font-mono text-xs text-zinc-500">~/como-funciona#</p>
            <h2 className="mt-3 text-3xl font-medium tracking-tight sm:text-5xl">
              Quatro passos. Depois, o link trabalha.
            </h2>
          </Reveal>
          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => (
              <Reveal
                key={step}
                delay={index * 0.08}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
              >
                <p className="font-mono text-xs text-zinc-500">0{index + 1}</p>
                <p className="mt-4 text-lg leading-snug">{step}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section id="preco" className="border-b border-white/5 py-20">
        <div className="mx-auto max-w-6xl px-4">
          <Reveal>
            <p className="font-mono text-xs text-zinc-500">~/preco#</p>
            <h2 className="mt-3 max-w-xl text-3xl font-medium tracking-tight sm:text-5xl">
              Um plano.
              <br />A agenda no piloto.
            </h2>
            <p className="mt-4 max-w-2xl text-zinc-400">
              R$ 14,99 por mês. Sem pacotes escondidos. Teste 7 dias grátis
              depois de criar a conta.
            </p>
          </Reveal>
          <div className="mt-12 max-w-lg">
            <PricingCard isAuthenticated={isAuthenticated} />
          </div>
        </div>
      </section>

      <section className="py-24">
        <Reveal className="mx-auto max-w-3xl px-4 text-center">
          <h2 className="text-4xl font-medium tracking-tight sm:text-6xl">
            Sua última conversa
            <br />
            para marcar horário.
          </h2>
          <p className="mt-5 text-zinc-400">
            Abra a disponibilidade, copie o link, e deixe o cliente escolher.
            Sem cadastro do outro lado. Sem planilha do seu.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={primaryHref}
              className="rounded-full bg-zinc-100 px-6 py-3 text-sm font-medium text-zinc-950 hover:bg-white"
            >
              {primaryLabel}
            </Link>
            <Link
              href="/signin"
              className="rounded-full border border-white/15 px-6 py-3 text-sm text-zinc-300 hover:text-white"
            >
              Já tenho conta
            </Link>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-white/5 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 font-mono text-xs text-zinc-500 sm:flex-row">
          <p>izi · agenda para profissionais</p>
          <div className="flex gap-5">
            <Link href="/signin" className="hover:text-zinc-200">
              Entrar
            </Link>
            <Link href="/signup" className="hover:text-zinc-200">
              Criar conta
            </Link>
            <Link href="/forgot-password" className="hover:text-zinc-200">
              Recuperar senha
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
