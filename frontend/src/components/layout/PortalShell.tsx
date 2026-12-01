"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { PortalFooter } from "@/components/layout/PortalFooter";
import { PortalNavbar } from "@/components/layout/PortalNavbar";
import { PortalSidebar } from "@/components/layout/PortalSidebar";
import { getMeRequest } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth.store";

export function PortalShell({ children }: { children: React.ReactNode }) {
  const setSession = useAuthStore((state) => state.setSession);

  const meQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: getMeRequest,
  });

  React.useEffect(() => {
    if (meQuery.data) {
      setSession({
        user: meQuery.data.user,
        groups: meQuery.data.groups,
        roles: meQuery.data.roles,
        activeRole: meQuery.data.activeRole,
        redirectTo: meQuery.data.redirectTo,
      });
    }
  }, [meQuery.data, setSession]);

  return (
    <div className="flex min-h-screen w-full bg-[#F4F7FB] text-slate-900">
      <PortalSidebar />

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <PortalNavbar />
        <main className="flex-1 px-5 py-6 sm:px-8">{children}</main>
        <PortalFooter />
      </div>
    </div>
  );
}
