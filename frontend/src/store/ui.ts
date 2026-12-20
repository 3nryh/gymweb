import { create } from "zustand";
import { persist } from "zustand/middleware";

// UI state only (sidebar, toasts, theme). Server data lives in TanStack Query, never here.

export type ToastKind = "success" | "error" | "info";
export type Toast = { id: number; kind: ToastKind; message: string };
export type ThemeMode = "light" | "dark" | "system";

type UiState = {
  sidebarOpen: boolean;
  setSidebar: (open: boolean) => void;
  toggleSidebar: () => void;
  toasts: Toast[];
  pushToast: (kind: ToastKind, message: string) => void;
  dismissToast: (id: number) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
};

let nextToastId = 1;

function applyTheme(mode: ThemeMode) {
  const dark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

export const useUi = create<UiState>()(
  persist(
    (set, get) => ({
      sidebarOpen: false,
      setSidebar: (open) => set({ sidebarOpen: open }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

      toasts: [],
      pushToast: (kind, message) => {
        const id = nextToastId++;
        set((s) => ({ toasts: [...s.toasts, { id, kind, message }] }));
        setTimeout(() => get().dismissToast(id), 4500);
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      theme: "system",
      setTheme: (theme) => {
        set({ theme });
        applyTheme(theme);
      },
    }),
    {
      name: "gym-ui",
      onRehydrateStorage: () => (state) => {
        if (state) applyTheme(state.theme);
      },
    },
  ),
);

/** Use anywhere, even outside React: toast.success("Saved") */
export const toast = {
  success: (message: string) => useUi.getState().pushToast("success", message),
  error: (message: string) => useUi.getState().pushToast("error", message),
  info: (message: string) => useUi.getState().pushToast("info", message),
};
