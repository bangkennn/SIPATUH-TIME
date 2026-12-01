"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, LogOut, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getMeRequest, logoutRequest } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth.store";
import logoHorizontal from "../../../../img/STMIK TIME HORIZONTAL.png";

export default function SurveyDashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const clearSession = useAuthStore((state) => state.clearSession);

  const meQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: getMeRequest,
  });

  const logoutMutation = useMutation({
    mutationFn: logoutRequest,
    onSuccess: () => {
      clearSession();
      queryClient.removeQueries({ queryKey: ["auth"] });
      toast.success("Anda telah keluar dari Survey SIPATUH.");
      router.push("/login");
      router.refresh();
    },
    onError: () => {
      toast.error("Gagal melakukan logout. Silakan coba lagi.");
    },
  });

  const user = meQuery.data?.user;

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#F3F6FB] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-[0_16px_40px_-16px_rgba(11,59,130,0.14)]">
        <div className="flex justify-center">
          <Image
            src={logoHorizontal}
            alt="Logo STMIK TIME"
            className="h-9 w-auto object-contain"
            priority
          />
        </div>

        <div className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0B3B82]">
          <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Survey SIPATUH</span>
        </div>

        <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 p-5">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#0B3B82] text-white">
            <UserCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-xs font-medium text-slate-500">
            Selamat datang,
          </p>
          <h1 className="mt-1 text-lg font-bold tracking-tight text-slate-900">
            {meQuery.isPending
              ? "Memuat nama pengguna..."
              : user?.fullName ?? "Pengguna Survey"}
          </h1>
          {user?.username ? (
            <p className="mt-0.5 text-xs text-slate-500">{user.username}</p>
          ) : null}
        </div>

        <div className="mt-6">
          <Button
            type="button"
            variant="outline"
            disabled={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
            className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>
              {logoutMutation.isPending ? "Sedang keluar..." : "Logout"}
            </span>
          </Button>
        </div>
      </div>
    </main>
  );
}
