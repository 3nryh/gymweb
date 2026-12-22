import { useEffect } from "react";
import { Outlet, useNavigate } from "@tanstack/react-router";
import { useMe } from "../../hooks/useMe";
import { AppShell, type NavItem } from "./AppShell";

const GUIDE_SEEN_KEY = "hb_guide_seen";

export function MemberLayout() {
  const { data: me } = useMe();
  const navigate = useNavigate();

  // New users see the guide first, then continue to the dashboard.
  useEffect(() => {
    if (me && !localStorage.getItem(GUIDE_SEEN_KEY)) {
      void navigate({ to: "/app/guide" });
    }
  }, [me, navigate]);

  const nav: NavItem[] = [
    { to: "/app", label: "Dashboard", exact: true },
    { to: "/app/guide", label: "Guide" },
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
