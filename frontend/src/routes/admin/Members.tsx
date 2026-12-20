import { useState } from "react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Spinner } from "../../components/ui/Spinner";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { ConfirmDialog } from "../../features/admin/ConfirmDialog";
import { Pager } from "../../features/admin/Pager";
import { StatusBadge } from "../../features/admin/labels";
import { useAdminMembers, useUpdateMember, type AdminMember } from "../../hooks/useAdmin";
import { useDebounce } from "../../hooks/useDebounce";
import { useMe } from "../../hooks/useMe";
import { errorMessage } from "../../lib/api";
import { formatDate } from "../../lib/format";
import { toast } from "../../store/ui";

type Change =
  | { member: AdminMember; kind: "status"; status: "active" | "suspended" }
  | { member: AdminMember; kind: "role"; role: "member" | "trainer" | "admin" };

export function Members() {
  const { data: me } = useMe();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState<Change | null>(null);

  const q = useDebounce(search);
  const members = useAdminMembers({ q, status, role, page });
  const update = useUpdateMember();

  async function onConfirm() {
    if (!pending) return;
    try {
      await update.mutateAsync({
        id: pending.member.id,
        ...(pending.kind === "status" ? { status: pending.status } : { role: pending.role }),
      });
      toast.success("Member updated.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setPending(null);
    }
  }

  const rows = members.data?.data ?? [];
  const meta = members.data?.meta;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Members</h2>
        <p className="text-slate-600">Everyone with an account. Suspended members are signed out and cannot book.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Input
          label="Search"
          placeholder="Name or email"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <Select
          label="Status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </Select>
        <Select
          label="Role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All</option>
          <option value="member">Member</option>
          <option value="trainer">Trainer</option>
          <option value="admin">Admin</option>
        </Select>
      </div>

      {members.isLoading ? (
        <div className="flex justify-center py-12 text-slate-500">
          <Spinner />
        </div>
      ) : members.isError ? (
        <EmptyState
          icon="⚠️"
          title="Could not load members"
          action={<Button onClick={() => members.refetch()}>Try again</Button>}
        />
      ) : rows.length === 0 ? (
        <EmptyState icon="🔍" title="No members match" description="Try a different search or filter." />
      ) : (
        <>
          <Table>
            <THead>
              <Tr>
                <Th>Member</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th>Plan</Th>
                <Th>Joined</Th>
                <Th />
              </Tr>
            </THead>
            <TBody>
              {rows.map((m) => {
                const isMe = m.id === me?.id;
                return (
                  <Tr key={m.id}>
                    <Td>
                      <p className="font-medium text-slate-900">{m.name}</p>
                      <p className="text-xs text-slate-500">{m.email}</p>
                    </Td>
                    <Td>
                      <select
                        aria-label={`Role for ${m.name}`}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm disabled:opacity-50"
                        value={m.role}
                        disabled={isMe}
                        onChange={(e) =>
                          setPending({
                            member: m,
                            kind: "role",
                            role: e.target.value as "member" | "trainer" | "admin",
                          })
                        }
                      >
                        <option value="member">Member</option>
                        <option value="trainer">Trainer</option>
                        <option value="admin">Admin</option>
                      </select>
                    </Td>
                    <Td>
                      <StatusBadge status={m.status} />
                    </Td>
                    <Td>
                      {m.plan ? (
                        <div>
                          <p>{m.plan.name}</p>
                          {m.plan.periodEnd && (
                            <p className="text-xs text-slate-500">until {formatDate(m.plan.periodEnd)}</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">None</span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap">{formatDate(m.createdAt)}</Td>
                    <Td className="text-right">
                      {isMe ? (
                        <Badge>You</Badge>
                      ) : m.status === "active" ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setPending({ member: m, kind: "status", status: "suspended" })}
                        >
                          Suspend
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setPending({ member: m, kind: "status", status: "active" })}
                        >
                          Reactivate
                        </Button>
                      )}
                    </Td>
                  </Tr>
                );
              })}
            </TBody>
          </Table>
          {meta && <Pager page={meta.page} totalPages={meta.totalPages} total={meta.total} onChange={setPage} />}
        </>
      )}

      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        onConfirm={onConfirm}
        loading={update.isPending}
        danger={pending?.kind === "status" && pending.status === "suspended"}
        title={
          pending?.kind === "status"
            ? pending.status === "suspended"
              ? "Suspend this member?"
              : "Reactivate this member?"
            : "Change this member's role?"
        }
        confirmLabel={
          pending?.kind === "status"
            ? pending.status === "suspended"
              ? "Suspend"
              : "Reactivate"
            : "Change role"
        }
      >
        {pending?.kind === "status" && pending.status === "suspended" && (
          <p>
            {pending.member.name} will be signed out everywhere and will not be able to sign in or
            book classes until you reactivate them. Their existing bookings are kept.
          </p>
        )}
        {pending?.kind === "status" && pending.status === "active" && (
          <p>{pending.member.name} will be able to sign in and book classes again.</p>
        )}
        {pending?.kind === "role" && (
          <p>
            {pending.member.name} will become a <strong>{pending.role}</strong>.
            {pending.role === "admin" && " Admins can see and change everything in this area."}
          </p>
        )}
      </ConfirmDialog>
    </div>
  );
}
