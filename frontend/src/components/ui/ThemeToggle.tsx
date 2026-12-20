import type { ReactNode } from "react";
import { useUi, type ThemeMode } from "../../store/ui";

const MODES: { mode: ThemeMode; label: string; icon: ReactNode }[] = [
  {
    mode: "light",
    label: "Light",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.4 11.4l1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>
    ),
  },
  {
    mode: "dark",
    label: "Dark",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79" />
      </svg>
    ),
  },
];

export function ThemeToggle() {
  const theme = useUi((s) => s.theme);
  const setTheme = useUi((s) => s.setTheme);

  return (
    <div className="flex items-center gap-1 rounded-lg border border-slate-100 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
      {MODES.map(({ mode, label, icon }) => (
        <button
          key={mode}
          type="button"
          onClick={() => setTheme(mode)}
          className={`rounded-md p-1 transition-colors ${
            theme === mode
              ? "bg-slate-100 text-brand-600 dark:bg-slate-600 dark:text-white"
              : "text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
          }`}
          title={`Theme: ${label}`}
          aria-label={`Theme: ${label}`}
        >
          {icon}
        </button>
      ))}
    </div>
  );
}