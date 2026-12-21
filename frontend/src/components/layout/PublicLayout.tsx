import { Link, Outlet } from "@tanstack/react-router";
import { useMe } from "../../hooks/useMe";
import { APP_NAME } from "../../lib/config";
import { homeFor } from "../../lib/session";
import { buttonStyles } from "../ui/Button";
import { PageTransition } from "../visuals/animations/PageTransition";

export function PublicLayout() {
  const { data: me } = useMe();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="text-lg font-bold tracking-tight text-slate-900">
            🏋️ {APP_NAME}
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
          </nav>
        </div>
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
