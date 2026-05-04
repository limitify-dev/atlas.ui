"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookMarked,
  Repeat,
  Boxes,
  Users,
  BarChart3,
  Search,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface LibraryModuleLayoutProps {
  children: React.ReactNode;
}
 
type LibraryNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

const libraryNavItems: LibraryNavItem[] = [
  { label: "Dashboard", href: "/library", icon: LayoutDashboard },
  {
    label: "Catalog Management",
    href: "/library/catalog-management",
    icon: BookMarked,
  },
  { label: "Circulation", href: "/library/circulation", icon: Repeat },
  {
    label: "Inventory & Stock",
    href: "/library/inventory-stock",
    icon: Boxes,
  },
  { label: "Members & Users", href: "/library/members-users", icon: Users },
  { label: "Reports & Analytics", href: "/library/reports", icon: BarChart3 },
];

function isActive(pathname: string, href: string) {
  if (href === "/library") return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

function LibraryNavLink({
  item,
  pathname,
}: {
  item: LibraryNavItem;
  pathname: string;
}) {
  const active = isActive(pathname, item.href);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      className={cn(
        "group flex items-center gap-3 rounded-lg border px-2.5 py-2 transition-all duration-150",
        active
          ? "border-[#427AB5]/20 bg-[#EEF4FB]"
          : "border-transparent hover:bg-white/70",
      )}
    >
      <span
        className={cn(
          "inline-flex shrink-0 rounded-md p-1.25",
          active
            ? "bg-[#427AB5] text-white"
            : "bg-zinc-100 text-zinc-500 group-hover:bg-zinc-200",
        )}
      >
        <Icon size={13} strokeWidth={2} />
      </span>
      <span
        className={cn(
          "block body-font text-[13px] leading-none",
          active ? "font-semibold text-[#1A1020]" : "font-medium text-zinc-600",
        )}
      >
        {item.label}
      </span>
    </Link>
  );
}

export default function LibraryModuleLayout({
  children,
}: LibraryModuleLayoutProps) {
  const pathname = usePathname();

  return (
    <div className="bg-[#ffffff]">
      <div className="mx-auto w-full max-w-400 bg-white shadow-[0_2px_10px_rgba(16,24,40,0.04)]">
        <div className="lg:flex lg:items-start">
          <aside className="border-b border-zinc-200/70 bg-[#F8FAFD] p-3 lg:sticky lg:top-0 lg:h-[calc(100vh-4rem)] lg:w-60 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r lg:p-2">
            <div className="hidden lg:block">
              <div className="relative mt-4">
                <Search
                  size={13}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  type="text"
                  placeholder="Search in library"
                  className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-8 pr-3 text-xs text-zinc-600 outline-none transition-colors placeholder:text-zinc-400 focus:border-[#427AB5]"
                />
              </div>
            </div>

            <nav className="mt-0 flex gap-1.5 overflow-x-auto pb-1 lg:mt-4 lg:block lg:space-y-1 lg:pb-0 lg:pr-1">
              {libraryNavItems.map((item) => (
                <div key={item.href} className="min-w-36 lg:min-w-0">
                  <LibraryNavLink item={item} pathname={pathname} />
                </div>
              ))}
            </nav>
          </aside>

          <section className="min-w-0 flex-1 p-4 sm:p-5 lg:p-6">
            {children}
          </section>
        </div>
      </div>
    </div>
  );
}
