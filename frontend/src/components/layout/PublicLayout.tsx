import { Link, Outlet } from "@tanstack/react-router";
import { useState } from "react";
import { useMe } from "../../hooks/useMe";
import { APP_NAME } from "../../lib/config";
import { homeFor } from "../../lib/session";
import { buttonStyles } from "../ui/Button";
import { ThemeToggle } from "../ui/ThemeToggle";

export function PublicLayout() {
  const { data: me } = useMe();
  const [menuOpen, setMenuOpen] = useState(false);

  const isAuthed = !!me;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-3 sm:px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            <span className="rounded bg-brand-600 p-1">🏋️</span>
            {APP_NAME}
          </Link>

          <nav className="hidden sm:flex items-center gap-6">
            <Link to="/plans" className="text-sm font-medium text-slate-600 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-400 transition-colors">
              Plans
            </Link>
            <Link to="/contact" className="text-sm font-medium text-slate-600 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-400 transition-colors">
              Contact
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isAuthed ? (
              <Link to={homeFor(me)} className={buttonStyles("primary", "sm")}>
                Open dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className={buttonStyles("ghost", "sm")}>
                  Sign in
                </Link>
                <Link to="/register" className={buttonStyles("primary", "sm")}>
                  Join now
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            {menuOpen ? "✕" : "☰"}
          </button>
        </div>

        {menuOpen && (
          <div className="absolute top-full left-0 right-0 mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-slate-600 dark:bg-slate-800 z-40">
            <div className="grid gap-2">
              <Link to="/plans" className={buttonStyles("ghost", "sm")}>
                Plans
              </Link>
              <Link to="/contact" className={buttonStyles("ghost", "sm")}>
                Contact
              </Link>
              <div className="flex items-center gap-2">
                <ThemeToggle />
              </div>
              {isAuthed ? (
                <Link to={homeFor(me)} className={buttonStyles("primary", "sm")}>
                  Open dashboard
                </Link>
              ) : (
                <div className="grid gap-2">
                  <Link to="/login" className={buttonStyles("ghost", "sm")}>
                    Sign in
                  </Link>
                  <Link to="/register" className={buttonStyles("primary", "sm")}>
                    Join now
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
        &copy; {new Date().getFullYear()} {APP_NAME}
      </footer>
    </div>
  );
}