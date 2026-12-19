import { Outlet } from "@tanstack/react-router";
import { useMe } from "../../hooks/useMe";
import { AppShell, type NavItem } from "./AppShell";

export function MemberLayout() {
  const { data: me } = useMe();

  const nav: NavItem[] = [
    { to: "/app", label: "Dashboard", exact: true },
    { to: "/app/classes", label: "Classes" },
    { to: "/app/bookings", label: "My bookings" },
    { to: "/app/plans", label: "Plans" },
    { to: "/app/billing", label: "Billing" },
  ];
  // More links are added as features arrive: Workouts and Notifications (Day 8), ...
  if (me?.role === "admin") nav.push({ to: "/admin", label: "Admin area" });

  return (
    <AppShell title="My account" nav={nav}>
      <Outlet />
    </AppShell>
  );
}
