import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { AdminLayout } from "./components/layout/AdminLayout";
import { MemberLayout } from "./components/layout/MemberLayout";
import { PublicLayout } from "./components/layout/PublicLayout";
import { Toaster } from "./components/ui/Toast";
import { homeFor, meQuery, type Me } from "./lib/session";
import { queryClient } from "./lib/queryClient";
import { Overview } from "./routes/admin/Overview";
import { Dashboard } from "./routes/member/Dashboard";
import { ForgotPassword } from "./routes/public/ForgotPassword";
import { Landing } from "./routes/public/Landing";
import { Login } from "./routes/public/Login";
import { NotFound } from "./routes/public/NotFound";
import { Register } from "./routes/public/Register";
import { ResetPassword } from "./routes/public/ResetPassword";
import { VerifyEmail } from "./routes/public/VerifyEmail";

export interface RouterContext {
  queryClient: QueryClient;
}

// ---- guards (explicit return types keep TypeScript's inference simple) ----

/** Pages only for signed-in users. Sends everyone else to /login and remembers where they were going. */
async function requireUser(client: QueryClient, href: string): Promise<Me> {
  const me = await client.ensureQueryData(meQuery);
  if (!me) throw redirect({ to: "/login", search: { redirect: href } });
  return me;
}

/** Pages only for guests (login, register...). Signed-in users go to their dashboard. */
async function requireGuest(client: QueryClient): Promise<void> {
  const me = await client.ensureQueryData(meQuery);
  if (me) throw redirect({ to: homeFor(me) });
}

// ---- routes ----

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: () => (
    <>
      <Outlet />
      <Toaster />
    </>
  ),
  notFoundComponent: NotFound,
});

// A pathless layout (no URL segment) shared by all public pages
const publicLayout = createRoute({
  getParentRoute: () => rootRoute,
  id: "public",
  component: PublicLayout,
});

const landingRoute = createRoute({
  getParentRoute: () => publicLayout,
  path: "/",
  component: Landing,
});

const loginRoute = createRoute({
  getParentRoute: () => publicLayout,
  path: "/login",
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  beforeLoad: async ({ context }): Promise<void> => requireGuest(context.queryClient),
  component: Login,
});

const registerRoute = createRoute({
  getParentRoute: () => publicLayout,
  path: "/register",
  beforeLoad: async ({ context }): Promise<void> => requireGuest(context.queryClient),
  component: Register,
});

const forgotPasswordRoute = createRoute({
  getParentRoute: () => publicLayout,
  path: "/forgot-password",
  component: ForgotPassword,
});

const resetPasswordRoute = createRoute({
  getParentRoute: () => publicLayout,
  path: "/reset-password",
  component: ResetPassword,
});

const verifyEmailRoute = createRoute({
  getParentRoute: () => publicLayout,
  path: "/verify-email",
  component: VerifyEmail,
});

// Member area: /app
const memberRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/app",
  beforeLoad: async ({ context, location }): Promise<void> => {
    await requireUser(context.queryClient, location.href);
  },
  component: MemberLayout,
});

const dashboardRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/",
  component: Dashboard,
});

// Admin area: /admin (admins only)
const adminRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/admin",
  beforeLoad: async ({ context, location }): Promise<void> => {
    const me = await requireUser(context.queryClient, location.href);
    if (me.role !== "admin") throw redirect({ to: "/app" });
  },
  component: AdminLayout,
});

const adminOverviewRoute = createRoute({
  getParentRoute: () => adminRoute,
  path: "/",
  component: Overview,
});

const routeTree = rootRoute.addChildren([
  publicLayout.addChildren([
    landingRoute,
    loginRoute,
    registerRoute,
    forgotPasswordRoute,
    resetPasswordRoute,
    verifyEmailRoute,
  ]),
  memberRoute.addChildren([dashboardRoute]),
  adminRoute.addChildren([adminOverviewRoute]),
]);

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
});
