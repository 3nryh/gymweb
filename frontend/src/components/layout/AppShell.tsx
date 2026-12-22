import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useMe } from "../../hooks/useMe";
import { useUnreadCount } from "../../hooks/useNotifications";
import { cn } from "../../lib/cn";
import { APP_NAME } from "../../lib/config";
import { logout } from "../../lib/session";
import { useUi } from "../../store/ui";
import { PageTransition } from "../visuals/animations/PageTransition";
import { Badge } from "../ui/Badge";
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
          className="fixed inset-0 z-30 bg-slate-900/40 md:hidden"
          onClick={() => setSidebar(false)}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-navy-900 text-slate-100 transition-transform print:hidden",
          "md:static md:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="px-5 py-5 flex items-center gap-2 text-lg font-bold tracking-tight">
          <div className="h-8 w-8 rounded-full bg-navy-900 flex items-center justify-center text-white font-bold text-lg">HB</div>
          <span className="text-navy-900">{APP_NAME}</span>
        </div>
        <nav className="space-y-1 px-3">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.exact }}
              onClick={() => setSidebar(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
              activeProps={{ className: "bg-slate-800 text-white" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 print:hidden">
          <button
            type="button"
            onClick={toggleSidebar}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
            aria-label="Open menu"
          >
            ☰
          </button>
          <h1 className="flex-1 text-lg font-semibold text-slate-900">{title}</h1>
          {me && (
            <div className="flex items-center gap-3">
              <Link
                to="/app/notifications"
                className="relative rounded-lg p-2 text-lg text-slate-700 hover:bg-slate-100"
                aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"}
              >
                <span aria-hidden="true">🔔</span>
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-xs font-bold text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Link>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium text-slate-900">{me.name}</p>
                <p className="text-xs text-slate-500">{me.email}</p>
              </div>
              <span className="hidden sm:inline-flex">
                <Badge tone={me.role === "admin" ? "info" : "neutral"}>{me.role}</Badge>
              </span>
              <Button variant="secondary" size="sm" onClick={onLogout}>
                Sign out
              </Button>
            </div>
          )}
        </header>

        <main className="flex-1 p-4 md:p-6">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
