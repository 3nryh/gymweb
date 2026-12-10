import { create } from "zustand";

// UI state only (sidebar, toasts). Server data lives in TanStack Query, never here.

export type ToastKind = "success" | "error" | "info";
export type Toast = { id: number; kind: ToastKind; message: string };

type UiState = {
  sidebarOpen: boolean;
  setSidebar: (open: boolean) => void;
  toggleSidebar: () => void;
  toasts: Toast[];
  pushToast: (kind: ToastKind, message: string) => void;
  dismissToast: (id: number) => void;
};

let nextToastId = 1;

export const useUi = create<UiState>()((set, get) => ({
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
}));

/** Use anywhere, even outside React: toast.success("Saved") */
export const toast = {
  success: (message: string) => useUi.getState().pushToast("success", message),
  error: (message: string) => useUi.getState().pushToast("error", message),
  info: (message: string) => useUi.getState().pushToast("info", message),
};
