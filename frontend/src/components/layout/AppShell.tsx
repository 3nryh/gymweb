import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useMe } from "../../hooks/useMe";
import { useUnreadCount } from "../../hooks/useNotifications";
import { cn } from "../../lib/cn";
import { APP_NAME } from "../../lib/config";
import { logout } from "../../lib/session";
import { useUi } from "../../store/ui";
import { PageTransition } from "../visuals/animations/PageTransition";
import { Button } from "../ui/Button";

export type NavItem = { to: string; label: string; exact?: boolean };

type Props = {
  title: string;
  nav: NavItem[];
  children: ReactNode;
};

/** Sidebar + top bar used by both the member area and the admin area. */
export function AppShell({ title, nav, children }: Props) {
  const { data: me } = useMe();
  const unread = useUnreadCount(!!me).data ?? 0;
  const navigate = useNavigate();
  const sidebarOpen = useUi((s) => s.sidebarOpen);
  const setSidebar = useUi((s) => s.setSidebar);
  const toggleSidebar = useUi((s) => s.toggleSidebar);

  async function onLogout() {
    await logout();
    setSidebar(false);
    await navigate({ to: "/login" });
  }

  return (
    <div className="min-h-screen md:flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-navy-900/40 md:hidden"
          onClick={() => setSidebar(false)}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-navy-900 text-white transition-transform print:hidden",
          "md:static md:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="px-5 py-5 flex items-center gap-2 text-lg font-bold tracking-tight border-b border-white/10 pb-6">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-gold-500 flex items-center justify-center text-navy-900 font-bold text-lg">HB</div>
            <span className="text-white">{APP_NAME}</span>
          </div>
        </div>
        <nav className="space-y-1 px-3 mb-6">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.exact }}
              onClick={() => setSidebar(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-white hover:bg-white/10"
              activeProps={{ className: "bg-gold-500 text-navy-900" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        {me && (
          <div className="md:hidden px-3 pb-6 border-t border-white/10 mt-auto">
            <div className="flex items-center gap-2 px-2 mb-3">
              <span className="text-sm font-medium text-white">{me.name}</span>
              <span className="text-xs text-gold-400">{me.email}</span>
              <Link
                to="/app/notifications"
                className="ml-auto relative rounded-lg p-1 text-lg text-white hover:bg-white/10"
                aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"}
                onClick={() => setSidebar(false)}
              >
                <span aria-hidden="true" className="text-navy-900">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                </span>
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-500 px-0.5 text-[10px] font-bold text-navy-900">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Link>
            </div>
            <Button variant="secondary" size="sm" className="w-full mt-3 text-navy-900" onClick={onLogout}>
              Sign out
            </Button>
          </div>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-navy-900 bg-white px-4 py-3 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSidebar}
              className="rounded-lg p-2 text-navy-900 hover:bg-white md:hidden"
              aria-label="Open menu"
            >
              ☰
            </button>
            <h1 className="text-lg font-semibold text-navy-900">{title}</h1>
          </div>
          <div className="flex items-center gap-3">
            {me && (
              <div className="hidden sm:flex flex-col text-right">
                <p className="text-sm font-medium text-navy-900">{me.name}</p>
                <p className="text-xs text-navy-900">{me.email}</p>
              </div>
            )}
            <Button variant="secondary" size="sm" className="hidden sm:block" onClick={onLogout}>
              Sign out
            </Button>
            {me && (
              <div className="relative rounded-lg p-2 text-lg text-navy-900 hover:bg-white sm:flex">
                <Link
                  to="/app/notifications"
                  className="block"
                  aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"}
                >
                  <span aria-hidden="true" className="text-navy-900">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                  </span>
                  {unread > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-xs font-bold text-navy-900">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </Link>
              </div>
            )}
            {me && (
              <div className="relative rounded-lg p-2 text-lg text-navy-900 hover:bg-white sm:hidden">
                <Link
                  to="/app/notifications"
                  className="block"
                  aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"}
                >
                  <span aria-hidden="true" className="text-navy-900">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                  </span>
                  {unread > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-500 px-0.5 text-[10px] font-bold text-navy-900">
                      {unread > 9 ? "9+" : unread}
                    </span>
                  )}
                </Link>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
