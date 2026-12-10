import { Outlet } from "@tanstack/react-router";
import { AppShell, type NavItem } from "./AppShell";

const nav: NavItem[] = [
  { to: "/admin", label: "Overview", exact: true },
  { to: "/app", label: "Member view" },
];
// Members, Classes, Sessions, Payments... are added on Day 7.

export function AdminLayout() {
  return (
    <AppShell title="Admin" nav={nav}>
      <Outlet />
    </AppShell>
  );
}
