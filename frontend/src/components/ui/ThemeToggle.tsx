import { useUi } from "../../store/ui";

export function ThemeToggle() {
  const theme = useUi((s) => s.theme);
  const setTheme = useUi((s) => s.setTheme);

  return (
    <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800">
      {(["system", "light", "dark"] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          onClick={() => setTheme(mode)}
          className={`rounded-md px-2 py-1 text-xs font-medium capitalize transition-colors ${
            theme === mode
              ? "bg-slate-100 text-slate-900 dark:bg-slate-700 dark:text-slate-100"
              : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
          title={`Theme: ${mode}`}
        >
          {mode}
        </button>
      ))}
    </div>
  );
}