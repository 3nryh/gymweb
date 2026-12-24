import { Link, Outlet } from "@tanstack/react-router";
import { useState } from "react";
import { useMe } from "../../hooks/useMe";
import { APP_NAME } from "../../lib/config";
import { homeFor } from "../../lib/session";
import { buttonStyles } from "../ui/Button";
import { PageTransition } from "../visuals/animations/PageTransition";

function MobileLink({
  to,
  label,
  primary,
  onSelect,
}: {
  to: string;
  label: string;
  primary?: boolean;
  onSelect: () => void;
}) {
  return (
    <a
      href={to}
      onClick={(event) => {
        event.preventDefault();
        onSelect();
        window.location.assign(to);
      }}
      className={
        primary
          ? "block w-full rounded-lg bg-gold-500 px-4 py-3 text-left text-sm font-bold text-navy-900 transition-colors hover:bg-gold-400"
          : "block w-full rounded-lg px-4 py-3 text-left text-sm font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white"
      }
    >
      {label}
    </a>
  );
}

export function PublicLayout() {
  const { data: me } = useMe();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="relative z-50 border-b border-navy-900 bg-navy-900 print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          {/* Brand: logo (HB in circle) + name */}
          <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-white">
            <div className="h-8 w-8 rounded-full bg-gold-500 flex items-center justify-center text-navy-900 font-bold text-lg">HB</div>
            <span>{APP_NAME}</span>
          </Link>

          {/* Desktop navigation: Home, About, Plans, Contact, Sign in */}
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/" className={buttonStyles("ghostLight", "sm")}>
              Home
            </Link>
            <Link to="/about" className={buttonStyles("ghostLight", "sm")}>
              About us
            </Link>
            <Link to="/plans" className={buttonStyles("ghostLight", "sm")}>
              Plans
            </Link>
            <Link to="/contact" className={buttonStyles("ghostLight", "sm")}>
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
              onClick={() => setMenuOpen((open) => !open)}
              className="rounded-lg p-2 text-white hover:bg-white/10"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {/* Mobile hamburger dropdown: vertical list, full reload on select */}
        {menuOpen && (
          <div className="absolute top-full left-0 right-0 z-50 md:hidden border-b border-navy-900 bg-navy-900 px-4 py-4 shadow-xl">
            <nav className="flex flex-col gap-2" aria-label="Mobile">
              <MobileLink to="/" label="Home" onSelect={() => setMenuOpen(false)} />
              <MobileLink to="/about" label="About us" onSelect={() => setMenuOpen(false)} />
              <MobileLink to="/plans" label="Plans" onSelect={() => setMenuOpen(false)} />
              <MobileLink to="/contact" label="Contact" onSelect={() => setMenuOpen(false)} />
              <MobileLink to="/login" label="Sign in" onSelect={() => setMenuOpen(false)} />
              {me && (
                <MobileLink
                  to={homeFor(me)}
                  label="Open dashboard"
                  primary
                  onSelect={() => setMenuOpen(false)}
                />
              )}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>

      <footer className="border-t border-navy-900 bg-navy-900 py-6 text-center text-sm text-white print:hidden">
        &copy; {new Date().getFullYear()} {APP_NAME}
      </footer>
    </div>
  );
}
