"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { logoutRequest } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth.store";
import { useUiStore } from "@/stores/ui.store";

function getInitials(name: string | undefined): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function PortalNavbar() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [profileOpen, setProfileOpen] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const user = useAuthStore((state) => state.user);
  const roles = useAuthStore((state) => state.roles);
  const groups = useAuthStore((state) => state.groups);
  const activeRole = useAuthStore((state) => state.activeRole);
  const clearSession = useAuthStore((state) => state.clearSession);

  const toggleMobileSidebar = useUiStore((state) => state.toggleMobileSidebar);
  const sidebarSearch = useUiStore((state) => state.sidebarSearch);
  const setSidebarSearch = useUiStore((state) => state.setSidebarSearch);

  React.useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setProfileOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setProfileOpen(false);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const logoutMutation = useMutation({
    mutationFn: logoutRequest,
    onSuccess: () => {
      clearSession();
      queryClient.removeQueries({ queryKey: ["auth"] });
      queryClient.removeQueries({ queryKey: ["survey"] });
      toast.success("Anda telah keluar dari Portal SIPATUH.");
      router.push("/login");
      router.refresh();
    },
    onError: () => {
      toast.error("Gagal melakukan logout. Silakan coba lagi.");
    },
  });

  const activeRoleName =
    roles.find((role) => role.code === activeRole)?.name ??
    activeRole ??
    "Pengguna SIPATUH";

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 sm:px-6">
      {/* Kiri: Tombol Mobile Menu + Search Input */}
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={toggleMobileSidebar}
          aria-label="Buka menu navigasi"
          className="cursor-pointer rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="relative w-full max-w-xs">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={sidebarSearch}
            onChange={(e) => setSidebarSearch(e.target.value)}
            placeholder="Cari modul, dokumen..."
            aria-label="Cari modul atau dokumen"
            className="h-9 w-full rounded-lg border border-slate-200/80 bg-slate-50/70 pr-3 pl-9 text-xs text-slate-700 placeholder:text-slate-400 transition-colors focus:border-[#0B3B82] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3B82]/15"
          />
        </div>
      </div>

      {/* Kanan: Notifikasi & Dropdown Profil User */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          aria-label="Notifikasi"
          onClick={() =>
            toast.info("Notifikasi SIPATUH", {
              description: "Belum ada notifikasi baru untuk akun Anda.",
            })
          }
          className="relative cursor-pointer rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-[#0B3B82]"
          />
        </button>

        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={profileOpen}
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-slate-50"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0B3B82] text-xs font-bold text-white">
              {getInitials(user?.fullName)}
            </div>
            <div className="hidden min-w-0 sm:block">
              <p className="max-w-[170px] truncate text-xs font-semibold text-slate-800">
                {user?.fullName ?? "Memuat profil..."}
              </p>
              <p className="max-w-[170px] truncate text-[11px] font-medium text-[#0B3B82]">
                {activeRoleName}
              </p>
            </div>
            <ChevronDown
              className="hidden h-3.5 w-3.5 text-slate-400 sm:block"
              aria-hidden="true"
            />
          </button>

          {profileOpen ? (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg"
            >
              <div className="border-b border-slate-100 px-3 py-2.5">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {user?.fullName ?? "Pengguna SIPATUH"}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                  {user?.username ?? "-"}
                  {user?.nidn ? ` • NIDN ${user.nidn}` : ""}
                </p>
                {groups.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {groups.map((group) => (
                      <span
                        key={group}
                        className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#0B3B82]"
                      >
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        {group}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="mt-1 space-y-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    toast.info("Profil Pengguna", {
                      description: `Login aktif sebagai ${user?.fullName ?? "-"} (${activeRoleName}).`,
                    });
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>Informasi Akun</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={logoutMutation.isPending}
                  onClick={() => logoutMutation.mutate()}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {logoutMutation.isPending
                      ? "Sedang keluar..."
                      : "Keluar dari Portal"}
                  </span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
