"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { Instagram, MapPin, MessageCircle } from "lucide-react";

import {
  instagramProfileUrl,
  isValidInstagramHandle,
  normalizeInstagramHandle,
} from "@/lib/instagram";
import {
  buildWhatsAppChatUrl,
  formatWhatsAppDisplay,
} from "@/lib/whatsapp-messages";
import type { PublicTestimonial } from "@/lib/profile";
import type { PublicService } from "@/lib/services";
import { ServiceMeta } from "@/components/service-meta";
import { cn } from "@/lib/utils";
import { privateCardClass } from "@/components/private/styles";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="font-mono text-sm font-medium uppercase tracking-[0.2em] text-amber-200">
      {children}
    </h3>
  );
}

function InfoCard({
  name,
  photoUrl,
  address,
  instagram,
  whatsappPhone,
  featured = false,
  compact = false,
}: {
  name: string;
  photoUrl?: string | null;
  address?: string | null;
  instagram?: string | null;
  whatsappPhone?: string | null;
  featured?: boolean;
  compact?: boolean;
}) {
  const handle = instagram ? normalizeInstagramHandle(instagram) : "";
  const instagramOk = Boolean(handle && isValidInstagramHandle(handle));
  const whatsappUrl = buildWhatsAppChatUrl(whatsappPhone);
  const whatsappLabel = formatWhatsAppDisplay(whatsappPhone);

  return (
    <div
      className={cn(
        "min-w-0",
        privateCardClass,
        compact ? "flex gap-3 p-3" : featured ? "h-full p-5 sm:p-6" : "p-3"
      )}
    >
      {photoUrl ? (
        <div
          className={cn(
            "relative overflow-hidden rounded-xl border border-white/10",
            compact
              ? "h-[4.75rem] w-[5.5rem] shrink-0"
              : featured
                ? "aspect-[16/9] min-h-[10rem] w-full xl:min-h-[12rem]"
                : "aspect-[4/3] w-full"
          )}
        >
          <Image
            src={photoUrl}
            alt={name}
            fill
            className="object-cover"
            sizes={
              compact
                ? "88px"
                : featured
                  ? "(max-width: 1024px) 100vw, 24rem"
                  : "(max-width: 1024px) 100vw, 16rem"
            }
          />
        </div>
      ) : null}

      <div className={cn("min-w-0", photoUrl && !compact && "mt-3")}>
        <p
          className={cn(
            "truncate font-medium tracking-tight text-zinc-100",
            featured && !compact ? "text-xl" : "text-base"
          )}
        >
          {name}
        </p>
        {address ? (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "flex items-start gap-1.5 text-sm leading-snug text-zinc-400 hover:text-zinc-200",
              compact ? "mt-1" : "mt-2"
            )}
          >
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
            <span className={compact ? "line-clamp-1" : "line-clamp-2"}>
              {address}
            </span>
          </a>
        ) : null}
        {instagramOk ? (
          <a
            href={instagramProfileUrl(handle)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 flex items-center gap-1.5 text-sm text-zinc-300 hover:text-zinc-100"
          >
            <Instagram className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
            <span className="truncate">@{handle}</span>
          </a>
        ) : null}
        {whatsappUrl && whatsappLabel ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 flex min-w-0 items-center gap-1.5 text-sm text-zinc-300 hover:text-zinc-100"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
            <span className="shrink-0">WhatsApp</span>
            <span className="truncate text-zinc-500">{whatsappLabel}</span>
          </a>
        ) : null}
      </div>
    </div>
  );
}

function ServiceList({
  services,
  featured,
  compact,
}: {
  services: PublicService[];
  featured?: boolean;
  compact?: boolean;
}) {
  if (services.length === 0) {
    return null;
  }

  return (
    <div className="min-w-0">
      <SectionTitle>Serviços</SectionTitle>
      <ul
        className={cn(
          "flex flex-wrap gap-2",
          compact ? "mt-2" : featured ? "mt-4" : "mt-3"
        )}
      >
        {services.map((service) => (
          <li
            key={service.id}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-sm text-zinc-100"
          >
            <span>{service.name}</span>
            <ServiceMeta
              durationMinutes={service.duration_minutes}
              priceCents={service.price_cents}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

const PREVIEW_QUOTES = 4;

function QuoteCard({
  item,
  featured,
  compact,
  fullText = false,
}: {
  item: PublicTestimonial;
  featured?: boolean;
  compact?: boolean;
  fullText?: boolean;
}) {
  return (
    <li
      className={cn(
        "min-w-0",
        privateCardClass,
        compact ? "p-3" : featured ? "p-4" : "p-4"
      )}
    >
      <blockquote
        className={cn(
          "relative italic",
          compact
            ? "text-sm leading-snug tracking-tight text-amber-50 [text-shadow:0_0_20px_rgba(251,191,36,0.16)]"
            : featured
              ? "pl-0.5 text-sm leading-snug tracking-tight text-amber-50 [text-shadow:0_0_20px_rgba(251,191,36,0.16)]"
              : "text-base leading-relaxed text-zinc-200"
        )}
      >
        <p>
          <span
            aria-hidden
            className={cn(
              (featured || compact) &&
                "mr-0.5 align-top font-serif leading-none text-amber-200/50",
              featured && !compact && "text-2xl",
              compact && "text-xl"
            )}
          >
            “
          </span>
          <span
            className={cn(
              "break-words",
              !fullText && (compact ? "line-clamp-3" : "line-clamp-4")
            )}
          >
            {item.content}
          </span>
          <span
            aria-hidden
            className={cn(
              (featured || compact) &&
                "ml-0.5 font-serif leading-none text-amber-200/50",
              featured && !compact && "text-2xl",
              compact && "text-xl"
            )}
          >
            ”
          </span>
        </p>
        <footer
          className={cn(
            "mt-2 font-mono uppercase tracking-[0.18em] text-zinc-500 not-italic",
            featured && !compact ? "text-xs" : "text-[11px]"
          )}
        >
          {item.author_name}
        </footer>
      </blockquote>
    </li>
  );
}

function QuoteList({
  quotes,
  featured,
  compact,
}: {
  quotes: PublicTestimonial[];
  featured?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);

  if (quotes.length === 0) {
    return null;
  }

  const preview = quotes.slice(0, PREVIEW_QUOTES);
  const hasMore = quotes.length > PREVIEW_QUOTES;

  return (
    <div className="flex min-h-0 min-w-0 flex-col">
      <SectionTitle>Depoimentos</SectionTitle>
      <ul
        className={cn(
          "grid grid-cols-2 content-start gap-3",
          compact ? "mt-2" : featured ? "mt-4" : "mt-3"
        )}
      >
        {preview.map((item) => (
          <QuoteCard
            key={item.id}
            item={item}
            featured={featured}
            compact={compact}
          />
        ))}
      </ul>
      {hasMore ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-auto self-end pt-3 font-mono text-xs text-zinc-500 transition-colors hover:text-zinc-200"
        >
          ver mais →
        </button>
      ) : null}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="font-medium tracking-tight">
              Depoimentos
            </DialogTitle>
          </DialogHeader>
          <ul className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2">
            {quotes.map((item) => (
              <QuoteCard
                key={item.id}
                item={item}
                featured={featured}
                compact={compact}
                fullText
              />
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function PublicBusinessProfile({
  name,
  photoUrl,
  address,
  instagram,
  whatsappPhone,
  testimonials,
  services,
  className,
  variant = "card",
}: {
  name: string;
  photoUrl?: string | null;
  address?: string | null;
  instagram?: string | null;
  whatsappPhone?: string | null;
  testimonials?: PublicTestimonial[];
  services?: PublicService[];
  className?: string;
  variant?: "card" | "featured" | "compact";
}) {
  const quotes = testimonials ?? [];
  const offered = services ?? [];
  const hasInfo = Boolean(photoUrl || address || instagram || whatsappPhone);
  const hasAnything = hasInfo || quotes.length > 0 || offered.length > 0;

  if (!hasAnything) {
    return null;
  }

  if (variant === "featured") {
    return (
      <section className={cn("space-y-6", className)}>
        <div
          className={cn(
            "grid items-stretch gap-5",
            hasInfo &&
              quotes.length > 0 &&
              "grid-cols-[minmax(14rem,16rem)_minmax(0,1fr)] xl:grid-cols-[minmax(16rem,18rem)_minmax(0,1fr)]"
          )}
        >
          {hasInfo ? (
            <InfoCard
              name={name}
              photoUrl={photoUrl}
              address={address}
              instagram={instagram}
              whatsappPhone={whatsappPhone}
              featured
            />
          ) : null}
          <QuoteList quotes={quotes} featured />
        </div>
        <ServiceList services={offered} featured />
      </section>
    );
  }

  if (variant === "compact") {
    return (
      <section className={cn("space-y-3", className)}>
        <div
          className={cn(
            "grid items-stretch gap-3",
            hasInfo &&
              quotes.length > 0 &&
              "grid-cols-[minmax(0,11rem)_minmax(0,1fr)]"
          )}
        >
          {hasInfo ? (
            <InfoCard
              name={name}
              photoUrl={photoUrl}
              address={address}
              instagram={instagram}
              whatsappPhone={whatsappPhone}
              compact
            />
          ) : null}
          <QuoteList quotes={quotes} compact />
        </div>
        <ServiceList services={offered} compact />
      </section>
    );
  }

  return (
    <section className={cn("space-y-4", className)}>
      {hasInfo ? (
        <InfoCard
          name={name}
          photoUrl={photoUrl}
          address={address}
          instagram={instagram}
          whatsappPhone={whatsappPhone}
        />
      ) : null}
      <ServiceList services={offered} />
      <QuoteList quotes={quotes} />
    </section>
  );
}
