import { Outlet } from "@tanstack/react-router";
import { useMe } from "../../hooks/useMe";
import { AppShell, type NavItem } from "./AppShell";

export function MemberLayout() {
  const { data: me } = useMe();

  const nav: NavItem[] = [
    { to: "/app", label: "Dashboard", exact: true },
    { to: "/app/classes", label: "Classes" },
    { to: "/app/bookings", label: "My bookings" },
    { to: "/app/check-in", label: "Check-in" },
    { to: "/app/workouts", label: "Workouts" },
    { to: "/app/progress", label: "Progress" },
    { to: "/app/notifications", label: "Notifications" },
    { to: "/app/plans", label: "Plans" },
    { to: "/app/billing", label: "Billing" },
    { to: "/app/profile", label: "Profile" },
  ];
  if (me?.role === "admin") nav.push({ to: "/admin", label: "Admin area" });

  return (
    <AppShell title="My account" nav={nav}>
      <Outlet />
    </AppShell>
  );
}
