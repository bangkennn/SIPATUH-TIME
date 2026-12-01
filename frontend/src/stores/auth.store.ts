"use client";

import { create } from "zustand";
import type { AuthUser, RoleGroup } from "@/services/auth.service";

interface AuthState {
  user: AuthUser | null;
  groups: string[];
  roles: RoleGroup[];
  activeRole: string | null;
  redirectTo: string | null;
  setSession: (payload: {
    user: AuthUser;
    groups: string[];
    roles: RoleGroup[];
    activeRole: string;
    redirectTo: string;
  }) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  groups: [],
  roles: [],
  activeRole: null,
  redirectTo: null,
  setSession: (payload) =>
    set({
      user: payload.user,
      groups: payload.groups,
      roles: payload.roles,
      activeRole: payload.activeRole,
      redirectTo: payload.redirectTo,
    }),
  clearSession: () =>
    set({
      user: null,
      groups: [],
      roles: [],
      activeRole: null,
      redirectTo: null,
    }),
}));
