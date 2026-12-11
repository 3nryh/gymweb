import { Outlet } from "@tanstack/react-router";
import { useMe } from "../../hooks/useMe";
import { AppShell, type NavItem } from "./AppShell";

export function MemberLayout() {
  const { data: me } = useMe();

  const nav: NavItem[] = [
    { to: "/app", label: "Dashboard", exact: true },
    { to: "/app/plans", label: "Plans" },
  ];
  // More links are added as features arrive: Billing (Day 5), Classes and Bookings (Day 6), ...
  if (me?.role === "admin") nav.push({ to: "/admin", label: "Admin area" });

  return (
    <AppShell title="My account" nav={nav}>
      <Outlet />
    </AppShell>
  );
}
