import { cn } from "../../lib/cn";
import { useUi, type ToastKind } from "../../store/ui";

const styles: Record<ToastKind, string> = {
  success: "border-green-300 bg-green-50 text-green-900 dark:border-green-900 dark:bg-green-900/30 dark:text-green-200",
  error: "border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-900/30 dark:text-red-200",
  info: "border-slate-300 bg-white text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-white",
};

export function Toaster() {
  const toasts = useUi((s) => s.toasts);
  const dismiss = useUi((s) => s.dismissToast);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg",
            styles[t.kind],
          )}
        >
          <p className="flex-1">{t.message}</p>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            className="text-lg leading-none opacity-60 hover:opacity-100"
            aria-label="Dismiss"
          >
            &times;
          </button>
        </div>
      ))}
    </div>
  );
}
