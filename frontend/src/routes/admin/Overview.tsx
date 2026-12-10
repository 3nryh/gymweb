import { useQuery } from "@tanstack/react-query";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { api, toApiError } from "../../lib/api";

// Placeholder. The real admin overview (stats, charts) is built on Day 7.
// For now it calls an admin-only endpoint to prove the role guard works end to end.
export function Overview() {
  const ping = useQuery({
    queryKey: ["admin", "ping"],
    queryFn: async () => {
      const res: Response = await api.v1.admin.ping.$get();
      if (!res.ok) throw await toApiError(res);
      return (await res.json()) as { data: { ok: boolean; admin: string } };
    },
  });

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight text-slate-900">Admin overview</h2>
      <Card title="Admin API check" description="Calls GET /v1/admin/ping, which only admins can reach.">
        {ping.isLoading ? (
          <Spinner />
        ) : ping.isError ? (
          <Badge tone="danger">Failed: {ping.error.message}</Badge>
        ) : (
          <div className="flex items-center gap-2 text-sm text-slate-700">
            <Badge tone="success">OK</Badge>
            Signed in as {ping.data?.data.admin}
          </div>
        )}
      </Card>
    </div>
  );
}
