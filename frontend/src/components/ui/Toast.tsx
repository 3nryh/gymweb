import { cn } from "../../lib/cn";
import { useUi, type ToastKind } from "../../store/ui";

const styles: Record<ToastKind, string> = {
  success: "border-navy-900 bg-white text-navy-900 border-navy-900 bg-navy-900/30 text-navy-900",
  error: "border-navy-900 bg-white text-navy-900 border-navy-900 bg-navy-900/30 text-navy-900",
  info: "border-navy-900 bg-white text-navy-900 border-navy-900 bg-navy-900 text-white",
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


