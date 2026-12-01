"use client";

import { create } from "zustand";

interface UiState {
  mobileSidebarOpen: boolean;
  sidebarSearch: string;
  expandedMenus: Record<string, boolean>;
  setMobileSidebarOpen: (open: boolean) => void;
  toggleMobileSidebar: () => void;
  setSidebarSearch: (query: string) => void;
  toggleMenuExpanded: (menuId: string, fallbackDefault?: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  mobileSidebarOpen: false,
  sidebarSearch: "",
  expandedMenus: {},
  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
  toggleMobileSidebar: () =>
    set((state) => ({ mobileSidebarOpen: !state.mobileSidebarOpen })),
  setSidebarSearch: (query) => set({ sidebarSearch: query }),
  toggleMenuExpanded: (menuId, fallbackDefault = false) =>
    set((state) => {
      const current =
        menuId in state.expandedMenus
          ? state.expandedMenus[menuId]
          : fallbackDefault;
      return {
        expandedMenus: {
          ...state.expandedMenus,
          [menuId]: !current,
        },
      };
    }),
}));
