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
import { RouteError } from "./components/ui/ErrorState";
import { PageSpinner } from "./components/ui/PageSpinner";
import { Toaster } from "./components/ui/Toast";
import { PRCelebration } from "./components/visuals/animations/PRCelebration";
import { MockCheckout } from "./features/billing/MockCheckout";
import { PaymentResult } from "./features/billing/PaymentResult";
import { homeFor, meQuery, type Me } from "./lib/session";
import { queryClient } from "./lib/queryClient";
import { AdminClasses } from "./routes/admin/Classes";
import { FrontDesk } from "./routes/admin/FrontDesk";
import { AdminGallery } from "./routes/admin/Gallery";
import { AdminMessages } from "./routes/admin/Messages";
import { Members } from "./routes/admin/Members";
import { Overview } from "./routes/admin/Overview";
import { AdminPayments } from "./routes/admin/Payments";
import { AdminSessions } from "./routes/admin/Sessions";
import { AdminSubscriptions } from "./routes/admin/Subscriptions";
import { Billing } from "./routes/member/Billing";
import { CheckIn } from "./routes/member/CheckIn";
import { Classes } from "./routes/member/Classes";
import { ClassDetail } from "./routes/member/ClassDetail";
import { Dashboard } from "./routes/member/Dashboard";
import { Guide } from "./routes/member/Guide";
import { MyBookings } from "./routes/member/MyBookings";
import { Notifications } from "./routes/member/Notifications";
import { MemberPlans } from "./routes/member/Plans";
import { Profile } from "./routes/member/Profile";
import { Progress } from "./routes/member/Progress";
import { Workouts } from "./routes/member/Workouts";
import { Contact } from "./routes/public/Contact";
import { About } from "./routes/public/About";
import { ForgotPassword } from "./routes/public/ForgotPassword";
import { Landing } from "./routes/public/Landing";
import { Login } from "./routes/public/Login";
import { NotFound } from "./routes/public/NotFound";
import { PublicPlans } from "./routes/public/Plans";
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
      <PRCelebration />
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

const aboutRoute = createRoute({
  getParentRoute: () => publicLayout,
  path: "/about",
  component: About,
});

const publicPlansRoute = createRoute({
  getParentRoute: () => publicLayout,
  path: "/plans",
  component: PublicPlans,
});

const contactRoute = createRoute({
  getParentRoute: () => publicLayout,
  path: "/contact",
  component: Contact,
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

const guideRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/guide",
  component: Guide,
});

const memberPlansRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/plans",
  component: MemberPlans,
});

const classesRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/classes",
  component: Classes,
});

const classDetailRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/classes/$classId",
  component: ClassDetail,
});

const myBookingsRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/bookings",
  component: MyBookings,
});

const notificationsRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/notifications",
  component: Notifications,
});

const checkInRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/check-in",
  component: CheckIn,
});

const workoutsRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/workouts",
  component: Workouts,
});

const progressRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/progress",
  component: Progress,
});

const profileRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/profile",
  component: Profile,
});

const billingRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/billing",
  component: Billing,
});

const mockCheckoutRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/checkout/mock",
  component: MockCheckout,
});

const paymentResultRoute = createRoute({
  getParentRoute: () => memberRoute,
  path: "/payment/result",
  component: PaymentResult,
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

const adminMembersRoute = createRoute({
  getParentRoute: () => adminRoute,
  path: "/members",
  component: Members,
});

const adminClassesRoute = createRoute({
  getParentRoute: () => adminRoute,
  path: "/classes",
  component: AdminClasses,
});

const adminSessionsRoute = createRoute({
  getParentRoute: () => adminRoute,
  path: "/sessions",
  component: AdminSessions,
});

const adminSubscriptionsRoute = createRoute({
  getParentRoute: () => adminRoute,
  path: "/subscriptions",
  component: AdminSubscriptions,
});

const adminPaymentsRoute = createRoute({
  getParentRoute: () => adminRoute,
  path: "/payments",
  component: AdminPayments,
});

const adminMessagesRoute = createRoute({
  getParentRoute: () => adminRoute,
  path: "/messages",
  component: AdminMessages,
});

const adminFrontDeskRoute = createRoute({
  getParentRoute: () => adminRoute,
  path: "/front-desk",
  component: FrontDesk,
});

const adminGalleryRoute = createRoute({
  getParentRoute: () => adminRoute,
  path: "/gallery",
  component: AdminGallery,
});

const routeTree = rootRoute.addChildren([
  publicLayout.addChildren([
    landingRoute,
    aboutRoute,
    publicPlansRoute,
    contactRoute,
    loginRoute,
    registerRoute,
    forgotPasswordRoute,
    resetPasswordRoute,
    verifyEmailRoute,
  ]),
  memberRoute.addChildren([
    dashboardRoute,
    guideRoute,
    classesRoute,
    classDetailRoute,
    myBookingsRoute,
    checkInRoute,
    workoutsRoute,
    progressRoute,
    notificationsRoute,
    profileRoute,
    memberPlansRoute,
    billingRoute,
    mockCheckoutRoute,
    paymentResultRoute,
  ]),
  adminRoute.addChildren([
    adminOverviewRoute,
    adminMembersRoute,
    adminClassesRoute,
    adminSessionsRoute,
    adminSubscriptionsRoute,
    adminPaymentsRoute,
    adminMessagesRoute,
    adminFrontDeskRoute,
    adminGalleryRoute,
  ]),
]);

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  // Shown while a route is still working out who you are (first load) and if a page crashes
  defaultPendingComponent: PageSpinner,
  defaultPendingMs: 400,
  defaultErrorComponent: RouteError,
});
