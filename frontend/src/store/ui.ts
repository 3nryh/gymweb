import { create } from "zustand";

// UI state only (sidebar, toasts, celebrations). Server data lives in TanStack Query, never here.

export type ToastKind = "success" | "error" | "info";
export type Toast = { id: number; kind: ToastKind; message: string };
export type Celebration = { id: number; emoji: string; title: string; subtitle?: string };
export type ThemeMode = "light" | "dark";

type UiState = {
  sidebarOpen: boolean;
  setSidebar: (open: boolean) => void;
  toggleSidebar: () => void;

  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;

  toasts: Toast[];
  pushToast: (kind: ToastKind, message: string) => void;
  dismissToast: (id: number) => void;

  celebration: Celebration | null;
  celebrate: (celebration: Omit<Celebration, "id">) => void;
  dismissCelebration: () => void;
};

let nextToastId = 1;
let nextCelebrationId = 1;

export const useUi = create<UiState>()((set, get) => ({
  sidebarOpen: false,
  setSidebar: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

  theme: "light",
  setTheme: (theme) => set({ theme }),

  toasts: [],
  pushToast: (kind, message) => {
    const id = nextToastId++;
    set((s) => ({ toasts: [...s.toasts, { id, kind, message }] }));
    setTimeout(() => get().dismissToast(id), 4500);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  celebration: null,
  celebrate: (celebration) => {
    const id = nextCelebrationId++;
    set({ celebration: { ...celebration, id } });
    // Only clear it if no newer celebration replaced it in the meantime
    setTimeout(() => {
      if (get().celebration?.id === id) set({ celebration: null });
    }, 3400);
  },
  dismissCelebration: () => set({ celebration: null }),
}));

/** Use anywhere, even outside React: toast.success("Saved") */
export const toast = {
  success: (message: string) => useUi.getState().pushToast("success", message),
  error: (message: string) => useUi.getState().pushToast("error", message),
  info: (message: string) => useUi.getState().pushToast("info", message),
};

/** Full-screen confetti moment for big wins (new personal record, streak milestone). */
export function celebrate(emoji: string, title: string, subtitle?: string) {
  useUi.getState().celebrate({ emoji, title, subtitle });
}
