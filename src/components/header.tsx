"use client";

import Link from "next/link";
import { useState } from "react";
import { LogOut, ArrowLeft, Settings2 } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import AccountSettingsDialog from "@/components/account-settings-dialog";
import PlanStatusTag from "@/components/plan-status-tag";
import type { PlanNavbarTag } from "@/lib/billing";
import { cn } from "@/lib/utils";
import { logout } from "@/app/logout/actions";

interface HeaderProps {
  userAvatar?: string;
  userEmail?: string;
  userPhone?: string;
  canManagePlan?: boolean;
  planTag?: Exclude<PlanNavbarTag, "cancelado">;
  pushEnabled?: boolean;
}

const NAV = [
  { href: "/dashboard", label: "Painel" },
  { href: "/appointments", label: "Agendamentos" },
  { href: "/availability", label: "Disponibilidade" },
  { href: "/profile", label: "Perfil" },
];

export function Header({
  userAvatar,
  userEmail,
  userPhone,
  canManagePlan = false,
  planTag,
  pushEnabled = false,
}: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleLogout = async () => {
    document.cookie =
      "activity-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    await logout();
  };

  const handleGoBack = () => {
    router.back();
  };

  const userName = userAvatar || userAvatar?.split("@")[0] || "Usuário";

  const showBackButton = pathname !== "/dashboard";

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-amber-200/10 bg-[#09090b]/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-4">
            {showBackButton && (
              <button
                type="button"
                onClick={handleGoBack}
                className="text-zinc-400 hover:text-zinc-100"
                aria-label="Voltar"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}

            <Link href="/" className="font-mono text-sm tracking-[0.28em]">
              izi
            </Link>

            <nav className="hidden items-center gap-5 font-mono text-xs text-zinc-400 sm:flex">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "hover:text-zinc-100",
                    pathname === item.href && "text-zinc-100"
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {planTag ? <PlanStatusTag tag={planTag} /> : null}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="rounded-full outline-none ring-white/20 focus-visible:ring-2"
                  aria-label="Menu da conta"
                >
                  <Avatar className="h-8 w-8 border border-white/10">
                    <AvatarImage
                      src={userAvatar || "/placeholder.svg"}
                      alt={userName}
                    />
                    <AvatarFallback className="bg-white/10 font-mono text-xs text-zinc-200">
                      {userName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="min-w-44 border-white/10 bg-[#09090b] text-zinc-100"
              >
                <DropdownMenuItem
                  onSelect={() => setSettingsOpen(true)}
                  className="cursor-pointer focus:bg-white/10 focus:text-zinc-100"
                >
                  <Settings2 className="h-4 w-4" />
                  Configurações da conta
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem
                  onSelect={() => {
                    void handleLogout();
                  }}
                  className="cursor-pointer text-zinc-300 focus:bg-white/10 focus:text-zinc-100"
                >
                  <LogOut className="h-4 w-4" />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>
      <AccountSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        userName={userName}
        email={userEmail}
        phone={userPhone}
        canManagePlan={canManagePlan}
        pushEnabled={pushEnabled}
      />
    </>
  );
}
