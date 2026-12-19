import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api, unwrap } from "../lib/api";

export type MyBookings = InferResponseType<typeof api.v1.bookings.$get, 200>["data"];
export type BookResult = InferResponseType<typeof api.v1.bookings.$post, 200>["data"];

export const bookingsKey = ["bookings"] as const;

export function useMyBookings() {
  return useQuery({
    queryKey: bookingsKey,
    queryFn: async () => unwrap<MyBookings>(await api.v1.bookings.$get()),
  });
}

/** Anything that changes spots must refresh the schedule, class pages and the member's bookings. */
function useRefreshAfterChange() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["sessions"] }),
      queryClient.invalidateQueries({ queryKey: ["class"] }),
      queryClient.invalidateQueries({ queryKey: ["classes"] }),
      queryClient.invalidateQueries({ queryKey: bookingsKey }),
    ]);
}

/** Books a spot, or joins the waitlist when the class is full (see result.outcome). */
export function useBookSession() {
  const refresh = useRefreshAfterChange();
  return useMutation({
    mutationFn: async (sessionId: string) =>
      unwrap<BookResult>(await api.v1.bookings.$post({ json: { sessionId } })),
    onSuccess: refresh,
  });
}

export function useCancelBooking() {
  const refresh = useRefreshAfterChange();
  return useMutation({
    mutationFn: async (bookingId: string) =>
      unwrap<{ canceled: true; promotedSomeone: boolean }>(
        await api.v1.bookings[":id"].$delete({ param: { id: bookingId } }),
      ),
    onSuccess: refresh,
  });
}

export function useLeaveWaitlist() {
  const refresh = useRefreshAfterChange();
  return useMutation({
    mutationFn: async (sessionId: string) =>
      unwrap<{ left: true }>(
        await api.v1.bookings.waitlist[":sessionId"].$delete({ param: { sessionId } }),
      ),
    onSuccess: refresh,
  });
}
