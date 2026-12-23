import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api, unwrap, unwrapPage } from "../lib/api";

export type AdminStats = InferResponseType<typeof api.v1.admin.stats.$get, 200>["data"];
export type AdminMember = InferResponseType<typeof api.v1.admin.members.$get, 200>["data"][number];
export type AdminSubscription = InferResponseType<
  typeof api.v1.admin.subscriptions.$get,
  200
>["data"][number];
export type AdminPayment = InferResponseType<typeof api.v1.admin.payments.$get, 200>["data"][number];
export type AdminMessage = InferResponseType<typeof api.v1.admin.messages.$get, 200>["data"][number];
export type AdminClass = InferResponseType<typeof api.v1.admin.classes.$get, 200>["data"][number];
export type AdminSession = InferResponseType<typeof api.v1.admin.sessions.$get, 200>["data"][number];
export type AdminAudit = InferResponseType<typeof api.v1.admin.audit.$get, 200>["data"][number];
export type AdminTrainer = InferResponseType<typeof api.v1.admin.trainers.$get, 200>["data"][number];
export type AdminGalleryPhoto = InferResponseType<typeof api.v1.admin.gallery.$get, 200>["data"][number];

const PAGE_SIZE = 20;

/** After any admin change, refresh admin lists and everything members see. */
function useRefreshAdmin() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin"] }),
      queryClient.invalidateQueries({ queryKey: ["sessions"] }),
      queryClient.invalidateQueries({ queryKey: ["classes"] }),
      queryClient.invalidateQueries({ queryKey: ["class"] }),
      queryClient.invalidateQueries({ queryKey: ["bookings"] }),
      queryClient.invalidateQueries({ queryKey: ["subscription"] }),
    ]);
}

// ---------------------------------------------------------------- reading

export function useAdminStats() {
  return useQuery({
    queryKey: ["admin", "stats"],
    staleTime: 30_000,
    queryFn: async () => unwrap<AdminStats>(await api.v1.admin.stats.$get()),
  });
}

export function useAdminAudit(page = 1, pageSize = 8) {
  return useQuery({
    queryKey: ["admin", "audit", page, pageSize],
    placeholderData: keepPreviousData,
    queryFn: async () =>
      unwrapPage<AdminAudit>(
        await api.v1.admin.audit.$get({ query: { page: String(page), pageSize: String(pageSize) } }),
      ),
  });
}

export function useAdminMembers(p: { q?: string; role?: string; status?: string; page: number }) {
  return useQuery({
    queryKey: ["admin", "members", p],
    placeholderData: keepPreviousData,
    queryFn: async () =>
      unwrapPage<AdminMember>(
        await api.v1.admin.members.$get({
          query: {
            q: p.q || undefined,
            role: p.role || undefined,
            status: p.status || undefined,
            page: String(p.page),
            pageSize: String(PAGE_SIZE),
          },
        }),
      ),
  });
}

export function useAdminSubscriptions(p: { status?: string; page: number }) {
  return useQuery({
    queryKey: ["admin", "subscriptions", p],
    placeholderData: keepPreviousData,
    queryFn: async () =>
      unwrapPage<AdminSubscription>(
        await api.v1.admin.subscriptions.$get({
          query: { status: p.status || undefined, page: String(p.page), pageSize: String(PAGE_SIZE) },
        }),
      ),
  });
}

export function useAdminPayments(p: { q?: string; status?: string; page: number }) {
  return useQuery({
    queryKey: ["admin", "payments", p],
    placeholderData: keepPreviousData,
    queryFn: async () =>
      unwrapPage<AdminPayment>(
        await api.v1.admin.payments.$get({
          query: {
            q: p.q || undefined,
            status: p.status || undefined,
            page: String(p.page),
            pageSize: String(PAGE_SIZE),
          },
        }),
      ),
  });
}

export function useAdminMessages(p: { status?: string; page: number }) {
  return useQuery({
    queryKey: ["admin", "messages", p],
    placeholderData: keepPreviousData,
    queryFn: async () =>
      unwrapPage<AdminMessage>(
        await api.v1.admin.messages.$get({
          query: { status: p.status || undefined, page: String(p.page), pageSize: String(PAGE_SIZE) },
        }),
      ),
  });
}

export function useAdminClasses() {
  return useQuery({
    queryKey: ["admin", "classes"],
    queryFn: async () => unwrap<AdminClass[]>(await api.v1.admin.classes.$get()),
  });
}

export function useAdminTrainers() {
  return useQuery({
    queryKey: ["admin", "trainers"],
    queryFn: async () => unwrap<AdminTrainer[]>(await api.v1.admin.trainers.$get()),
  });
}

export function useAdminGallery(p: { page?: number }) {
  return useQuery({
    queryKey: ["admin", "gallery", p.page ?? 1],
    placeholderData: keepPreviousData,
    queryFn: async () =>
      unwrapPage<AdminGalleryPhoto>(
        await api.v1.admin.gallery.$get({ query: { page: String(p.page ?? 1), pageSize: "20" } }),
      ),
  });
}

export function useCreateGalleryPhoto() {
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: async (input: { url: string; caption?: string | null; alt?: string | null; sortOrder?: number }) =>
      unwrap<unknown>(
        await api.v1.admin.gallery.$post({
          json: {
            url: input.url,
            caption: input.caption ?? null,
            alt: input.alt ?? null,
            sortOrder: input.sortOrder ?? 0,
          },
        }),
      ),
    onSuccess: refresh,
  });
}

export function useDeleteGalleryPhoto() {
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap<unknown>(await api.v1.admin.gallery[":id"].$delete({ param: { id } })),
    onSuccess: refresh,
  });
}

export function useAdminSessions(p: { classId?: string }) {
  return useQuery({
    queryKey: ["admin", "sessions", p],
    queryFn: async () =>
      unwrap<AdminSession[]>(
        await api.v1.admin.sessions.$get({ query: { classId: p.classId || undefined } }),
      ),
  });
}

// ---------------------------------------------------------------- changing

export function useUpdateMember() {
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: async (input: {
      id: string;
      status?: "active" | "suspended";
      role?: "member" | "trainer" | "admin";
    }) =>
      unwrap<unknown>(
        await api.v1.admin.members[":id"].$patch({
          param: { id: input.id },
          json: { status: input.status, role: input.role },
        }),
      ),
    onSuccess: refresh,
  });
}

export type SubscriptionAction = { action: "cancel" } | { action: "extend"; days: number };

export function useUpdateSubscription() {
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: async (input: { id: string; body: SubscriptionAction }) =>
      unwrap<unknown>(
        await api.v1.admin.subscriptions[":id"].$patch({ param: { id: input.id }, json: input.body }),
      ),
    onSuccess: refresh,
  });
}

export function useUpdateMessage() {
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: async (input: { id: string; status: "new" | "read" | "resolved" }) =>
      unwrap<unknown>(
        await api.v1.admin.messages[":id"].$patch({
          param: { id: input.id },
          json: { status: input.status },
        }),
      ),
    onSuccess: refresh,
  });
}

export type ClassBody = {
  name: string;
  description: string | null;
  trainerId: string | null;
  defaultCapacity: number;
  muscleGroups: Array<
    | "chest"
    | "shoulders"
    | "biceps"
    | "triceps"
    | "forearms"
    | "abs"
    | "obliques"
    | "traps"
    | "lats"
    | "lower_back"
    | "glutes"
    | "quads"
    | "hamstrings"
    | "calves"
  >;
  difficulty: "beginner" | "intermediate" | "advanced";
  active: boolean;
};

export function useCreateClass() {
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: async (body: ClassBody) =>
      unwrap<unknown>(await api.v1.admin.classes.$post({ json: body })),
    onSuccess: refresh,
  });
}

export function useUpdateClass() {
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: async (input: { id: string; body: ClassBody }) =>
      unwrap<unknown>(
        await api.v1.admin.classes[":id"].$patch({ param: { id: input.id }, json: input.body }),
      ),
    onSuccess: refresh,
  });
}

export function useCreateSessions() {
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: async (body: {
      classId: string;
      startsAt: string;
      endsAt: string;
      capacity?: number;
      repeatWeeks?: number;
    }) => unwrap<{ created: number }>(await api.v1.admin.sessions.$post({ json: body })),
    onSuccess: refresh,
  });
}

export function useUpdateSession() {
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: async (input: {
      id: string;
      body: { capacity?: number; startsAt?: string; endsAt?: string };
    }) =>
      unwrap<unknown>(
        await api.v1.admin.sessions[":id"].$patch({ param: { id: input.id }, json: input.body }),
      ),
    onSuccess: refresh,
  });
}

export function useCancelSession() {
  const refresh = useRefreshAdmin();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap<{ id: string; bookingsCanceled: number; waitlistCleared: number }>(
        await api.v1.admin.sessions[":id"].cancel.$post({ param: { id } }),
      ),
    onSuccess: refresh,
  });
}
