import { Link, useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useMe } from "../../hooks/useMe";
import { useUnreadCount } from "../../hooks/useNotifications";
import { cn } from "../../lib/cn";
import { APP_NAME } from "../../lib/config";
import { logout } from "../../lib/session";
import { useUi } from "../../store/ui";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { UserAvatar } from "../ui/UserAvatar";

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
          className="fixed inset-0 z-30 bg-slate-900/50 md:hidden backdrop-blur-sm"
          onClick={() => setSidebar(false)}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 shrink-0 transition-transform duration-300",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
          "md:static md:translate-x-0 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-r border-slate-100 dark:border-slate-800",
        )}
      >
        <div className="px-6 py-6 flex items-center gap-2">
          <span className="rounded-md bg-brand-600 p-1 text-white">💪</span>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            {APP_NAME}
          </span>
        </div>
        <nav className="mt-4 space-y-0.5 px-3">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.exact }}
              onClick={() => setSidebar(false)}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
              activeProps={{
                className:
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-brand-600 bg-slate-100 dark:text-brand-400 dark:bg-slate-800/50",
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-100 bg-white/80 backdrop-blur-sm px-6 py-4 dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSidebar}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800 md:hidden"
              aria-label="Open menu"
            >
              ☰
            </button>
            <h1 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/app/notifications"
              className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
              aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"}
            >
              <span aria-hidden="true">🔔</span>
              {unread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-600 px-0.5 text-[10px] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
            {me && (
              <div className="flex items-center gap-3 pl-3 border-l border-slate-100 dark:border-slate-800">
                <div className="hidden sm:flex flex-col items-end">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{me.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{me.email}</p>
                  <Badge tone={me.role === "admin" ? "info" : "neutral"}>
                    {me.role}
                  </Badge>
                </div>
                <UserAvatar name={me.name} email={me.email} className="h-8 w-8" />
                <Button variant="secondary" size="sm" onClick={onLogout} className="hidden sm:inline-flex">
                  Sign out
                </Button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}