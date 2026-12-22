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
      <header className="border-b border-gold-500 bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          {/* Brand: logo (HB in circle) + name */}
          <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-navy-900">
            <div className="h-8 w-8 rounded-full bg-gold-500 flex items-center justify-center text-navy-900 font-bold text-lg">HB</div>
            <span>{APP_NAME}</span>
          </Link>

          {/* Desktop navigation: Plans, Contact, Sign in (no hamburger on desktop) */}
          <nav className="hidden md:flex items-center gap-3">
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
              <Link to="/login" className={buttonStyles("primary", "sm")}>
                Sign in
              </Link>
            )}
          </nav>

          {/* Mobile: Sign in (gold) + hamburger menu */}
          <div className="flex items-center gap-2 md:hidden">
            <Link to="/login" className={buttonStyles("primary", "sm")}>
              Sign in
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-lg p-2 text-navy-900 hover:bg-white"
              aria-label="Open menu"
            >
              ☰
            </button>
          </div>
        </div>

        {/* Mobile hamburger dropdown */}
        {menuOpen && (
          <div className="md:hidden border-b border-gold-500 bg-white px-4 py-3 space-y-2">
            <Link to="/" className="block rounded-lg px-3 py-2 text-sm text-navy-900 hover:bg-white">
              Home
            </Link>
            <Link to="/plans" className="block rounded-lg px-3 py-2 text-sm text-navy-900 hover:bg-white">
              Plans
            </Link>
            <Link to="/contact" className="block rounded-lg px-3 py-2 text-sm text-navy-900 hover:bg-white">
              Contact
            </Link>
            <Link to="/login" className="block rounded-lg px-3 py-2 text-sm text-navy-900 hover:bg-white">
              Sign in
            </Link>
            {me && (
              <Link to={homeFor(me)} className="block rounded-lg px-3 py-2 text-sm text-navy-900 hover:bg-white bg-white/30">
                Open dashboard
              </Link>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>

      <footer className="border-t border-gold-500 bg-white py-6 text-center text-sm text-navy-900 print:hidden">
        &copy; {new Date().getFullYear()} {APP_NAME}
      </footer>
    </div>
  );
}
