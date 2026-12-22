import { Link, Outlet } from "@tanstack/react-router";
import { useState } from "react";
import { useMe } from "../../hooks/useMe";
import { APP_NAME } from "../../lib/config";
import { homeFor } from "../../lib/session";
import { buttonStyles } from "../ui/Button";
import { PageTransition } from "../visuals/animations/PageTransition";

export function PublicLayout() {
  const { data: me } = useMe();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          {/* Brand: logo (HB in circle) + name */}
          <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-navy-900">
            <div className="h-8 w-8 rounded-full bg-navy-900 flex items-center justify-center text-white font-bold text-lg">HB</div>
            <span>{APP_NAME}</span>
          </Link>

          <nav className="flex items-center gap-2">
            <Link to="/plans" className={buttonStyles("ghost", "sm")}>
              Plans
            </Link>
            <Link to="/contact" className={buttonStyles("ghost", "sm")}>
              Contact
            </Link>
            {me ? (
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
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-lg p-2 text-navy-900 hover:bg-slate-100 md:hidden"
              aria-label="Open menu"
            >
              ☰
            </button>
          </nav>
        </div>

        {/* Mobile hamburger dropdown */}
        {menuOpen && (
          <div className="md:hidden border-b border-slate-200 bg-white px-4 py-3 space-y-2">
            <Link to="/" className="block rounded-lg px-3 py-2 text-sm text-slate-900 hover:bg-slate-50">
              Home
            </Link>
            <Link to="/plans" className="block rounded-lg px-3 py-2 text-sm text-slate-900 hover:bg-slate-50">
              Plans
            </Link>
            <Link to="/contact" className="block rounded-lg px-3 py-2 text-sm text-slate-900 hover:bg-slate-50">
              Contact
            </Link>
            <Link to="/login" className="block rounded-lg px-3 py-2 text-sm text-slate-900 hover:bg-slate-50">
              Sign in
            </Link>
            <Link to="/register" className="block rounded-lg px-3 py-2 text-sm text-slate-900 hover:bg-slate-50">
              Join now
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-sm text-slate-500 print:hidden">
        &copy; {new Date().getFullYear()} {APP_NAME}
      </footer>
    </div>
  );
}
