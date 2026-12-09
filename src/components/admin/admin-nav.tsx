"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ClipboardList, KeyRound, LayoutDashboard, MessageSquareText, Settings, UserRound } from "lucide-react";

export const ADMIN_NAV = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/admin/votes", label: "Votes", icon: BarChart3 },
  { href: "/admin/avis", label: "Avis", icon: MessageSquareText },
  { href: "/admin/codes", label: "Codes", icon: KeyRound },
  { href: "/admin/reglages", label: "Réglages", icon: Settings },
  { href: "/admin/journal", label: "Journal", icon: ClipboardList },
  { href: "/admin/compte", label: "Mon compte", icon: UserRound },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

export function AdminNav({ layout }: { layout: "side" | "bar" }) {
  const pathname = usePathname();

  if (layout === "bar") {
    return (
      <nav aria-label="Administration" className="overflow-x-auto [scrollbar-width:none]">
        <ul className="flex min-w-max gap-1 px-4 pb-3">
          {ADMIN_NAV.map(({ href, label }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-10 items-center px-3.5 text-[13px] font-semibold transition-colors ${
                    active ? "bg-salmon text-white" : "text-ivory hover:bg-ivory/10"
                  }`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="Administration">
      <ul className="space-y-1">
        {ADMIN_NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 px-4 text-[14px] font-semibold transition-colors ${
                  active ? "bg-salmon text-white" : "text-ivory hover:bg-ivory/10"
                }`}
              >
                <Icon className="size-[18px]" aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
