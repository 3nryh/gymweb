import { Outlet } from "@tanstack/react-router";
import { AppShell, type NavItem } from "./AppShell";

const nav: NavItem[] = [
  { to: "/admin", label: "Overview", exact: true },
  { to: "/admin/members", label: "Members" },
  { to: "/admin/classes", label: "Classes" },
  { to: "/admin/sessions", label: "Sessions" },
  { to: "/admin/subscriptions", label: "Subscriptions" },
  { to: "/admin/payments", label: "Payments" },
  { to: "/admin/messages", label: "Messages" },
  { to: "/admin/gallery", label: "Gallery" },
  { to: "/admin/front-desk", label: "Front desk" },
  { to: "/app", label: "Member view" },
];

export function AdminLayout() {
  return (
    <AppShell title="Admin" nav={nav}>
      <Outlet />
    </AppShell>
  );
}
