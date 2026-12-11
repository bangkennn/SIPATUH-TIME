"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  FileText,
  FolderOpen,
  LayoutGrid,
  Lock,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  getNavigationByRole,
  type NavCategory,
  type NavIconKey,
  type NavItem,
  type NavSubItem,
} from "@/config/navigation";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { useUiStore } from "@/stores/ui.store";
import logoEmblem from "../../../img/Logo.png";

const ICON_MAP: Record<NavIconKey, React.ComponentType<{ className?: string }>> =
  {
    dashboard: LayoutGrid,
    clipboard: ClipboardCheck,
    shield: ShieldCheck,
    users: Users,
    book: BookOpen,
    fileText: FileText,
    folder: FolderOpen,
    barChart: BarChart3,
  };

function filterNavigation(
  categories: NavCategory[],
  rawQuery: string
): NavCategory[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return categories;

  return categories
    .map((category) => {
      const categoryMatches = category.label.toLowerCase().includes(query);
      if (categoryMatches) return category;

      const filteredItems: NavItem[] = [];
      for (const item of category.items) {
        const itemMatches = item.label.toLowerCase().includes(query);
        if (item.subItems && item.subItems.length > 0) {
          const matchingSubs = item.subItems.filter((sub) =>
            sub.label.toLowerCase().includes(query)
          );
          if (itemMatches) {
            filteredItems.push(item);
          } else if (matchingSubs.length > 0) {
            filteredItems.push({ ...item, subItems: matchingSubs });
          }
        } else if (itemMatches) {
          filteredItems.push(item);
        }
      }

      return { ...category, items: filteredItems };
    })
    .filter((category) => category.items.length > 0);
}

export function PortalSidebar() {
  const pathname = usePathname();
  const activeRole = useAuthStore((state) => state.activeRole);
  const groups = useAuthStore((state) => state.groups);
  const redirectTo = useAuthStore((state) => state.redirectTo);

  const mobileSidebarOpen = useUiStore((state) => state.mobileSidebarOpen);
  const setMobileSidebarOpen = useUiStore(
    (state) => state.setMobileSidebarOpen
  );
  const sidebarSearch = useUiStore((state) => state.sidebarSearch);
  const expandedMenus = useUiStore((state) => state.expandedMenus);
  const toggleMenuExpanded = useUiStore((state) => state.toggleMenuExpanded);

  const inferredRole = React.useMemo(() => {
    if (activeRole) return activeRole;
    if (pathname.startsWith("/survey/admin")) return "SURVEY_ADMIN";
    if (pathname.startsWith("/survey/")) return "SURVEY";
    if (pathname.startsWith("/audit/admin")) return "ADMIN_SPMI";
    if (pathname.startsWith("/audit/auditor")) return "AUDITOR";
    if (pathname.startsWith("/audit/auditee")) return "AUDITEE";
    if (pathname.startsWith("/audit/pimpinan")) return "PIMPINAN";
    return null;
  }, [activeRole, pathname]);

  const inferredFallbackRoute = React.useMemo(() => {
    if (redirectTo) return redirectTo;
    if (pathname.startsWith("/survey/") && !pathname.startsWith("/survey/admin")) {
      const seg = pathname.split("/")[2];
      if (seg && seg !== "dashboard") return `/survey/${seg}/dashboard`;
    }
    return "/dashboard";
  }, [redirectTo, pathname]);

  const categories = React.useMemo(
    () =>
      filterNavigation(
        getNavigationByRole(inferredRole, groups, inferredFallbackRoute),
        sidebarSearch
      ),
    [inferredRole, groups, inferredFallbackRoute, sidebarSearch]
  );

  const handlePlannedClick = (label: string, locked?: boolean) => {
    if (locked) {
      toast.info("Akses Tahap Terkunci", {
        description: `Menu "${label}" akan terbuka setelah tahap sebelumnya diselesaikan.`,
      });
      return;
    }
    toast.info(`Modul ${label}`, {
      description:
        "Halaman modul ini siap dikembangkan pada tahap implementasi berikutnya.",
    });
  };

  const renderSubItem = (sub: NavSubItem) => {
    const isActive = pathname === sub.href;
    const dotClass =
      sub.statusColor === "emerald"
        ? "bg-emerald-500"
        : sub.statusColor === "blue"
          ? "bg-[#0B3B82]"
          : "bg-slate-300";

    if (sub.locked || sub.comingSoon) {
      return (
        <button
          key={sub.id}
          type="button"
          onClick={() => handlePlannedClick(sub.label, sub.locked)}
          className={cn(
            "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
            sub.locked
              ? "cursor-not-allowed text-slate-400 hover:bg-slate-50"
              : "cursor-pointer text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          )}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClass)}
            />
            <span className="truncate">{sub.label}</span>
          </span>
          {sub.locked ? (
            <Lock
              className="h-3.5 w-3.5 shrink-0 text-slate-300"
              aria-hidden="true"
            />
          ) : null}
        </button>
      );
    }

    return (
      <Link
        key={sub.id}
        href={sub.href}
        onClick={() => setMobileSidebarOpen(false)}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors",
          isActive
            ? "bg-blue-50 font-semibold text-[#0B3B82]"
            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        )}
      >
        <span
          aria-hidden="true"
          className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dotClass)}
        />
        <span className="truncate">{sub.label}</span>
      </Link>
    );
  };

  const renderNavItem = (item: NavItem) => {
    const Icon = ICON_MAP[item.icon];
    const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);

    if (hasSubItems && item.subItems) {
      const hasActiveChild = item.subItems.some((sub) => pathname === sub.href);
      const isExpanded =
        sidebarSearch.trim().length > 0
          ? true
          : item.id in expandedMenus
            ? expandedMenus[item.id]
            : Boolean(item.defaultExpanded || hasActiveChild);

      return (
        <div key={item.id} className="space-y-0.5">
          <button
            type="button"
            aria-expanded={isExpanded}
            onClick={() =>
              toggleMenuExpanded(
                item.id,
                Boolean(item.defaultExpanded || hasActiveChild)
              )
            }
            className={cn(
              "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors",
              hasActiveChild
                ? "bg-blue-50/70 text-[#0B3B82]"
                : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  hasActiveChild ? "text-[#0B3B82]" : "text-slate-400"
                )}
              />
              <span className="truncate">{item.label}</span>
            </span>
            {isExpanded ? (
              <ChevronUp
                className="h-3.5 w-3.5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
            ) : (
              <ChevronDown
                className="h-3.5 w-3.5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
            )}
          </button>

          {isExpanded ? (
            <div className="ml-4 space-y-0.5 border-l border-slate-100 pl-3">
              {item.subItems.map(renderSubItem)}
            </div>
          ) : null}
        </div>
      );
    }

    const isActive = item.href ? pathname === item.href : false;

    if (item.comingSoon || !item.href) {
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => handlePlannedClick(item.label)}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <Icon className="h-4 w-4 shrink-0 text-slate-400" />
          <span className="truncate">{item.label}</span>
        </button>
      );
    }

    return (
      <Link
        key={item.id}
        href={item.href}
        onClick={() => setMobileSidebarOpen(false)}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors",
          isActive
            ? "bg-blue-50 font-semibold text-[#0B3B82]"
            : "font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        )}
      >
        <Icon
          className={cn(
            "h-4 w-4 shrink-0",
            isActive ? "text-[#0B3B82]" : "text-slate-400"
          )}
        />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  const sidebarContent = (
    <aside
      aria-label="Navigasi Sidebar SIPATUH"
      className="flex h-full w-64 flex-col border-r border-slate-200/80 bg-white"
    >
      {/* Header Brand Sidebar */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
        <div className="flex items-center gap-2.5">
          <Image
            src={logoEmblem}
            alt="Logo STMIK TIME"
            width={34}
            height={34}
            className="h-8 w-8 shrink-0 object-contain"
            priority
          />
          <div>
            <p className="text-[15px] leading-none font-extrabold tracking-tight text-[#0B3B82]">
              SIPATUH
            </p>
            <p className="mt-1 text-[10px] leading-none font-semibold tracking-wider text-slate-400 uppercase">
              STMIK TIME
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Tutup menu sidebar"
          className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Kategori Menu + Menu + Sub-Menu */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {categories.length === 0 ? (
          <p className="px-3 text-xs text-slate-400">
            Menu tidak ditemukan untuk &ldquo;{sidebarSearch}&rdquo;.
          </p>
        ) : (
          categories.map((category) => (
            <div key={category.id}>
              <p className="mb-2 px-3 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                {category.label}
              </p>
              <div className="space-y-1">
                {category.items.map(renderNavItem)}
              </div>
            </div>
          ))
        )}
      </nav>

      {/* Footer Status Sidebar */}
      <div className="shrink-0 border-t border-slate-100 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
            S
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-800">
              STMIK TIME
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-emerald-600">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
              />
              <span>Sistem Terhubung</span>
            </p>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:shrink-0">
        {sidebarContent}
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileSidebarOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
          />
          <div className="relative z-10 flex h-full">{sidebarContent}</div>
        </div>
      ) : null}
    </>
  );
}
