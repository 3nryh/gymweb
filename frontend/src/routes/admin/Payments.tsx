import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Spinner } from "../../components/ui/Spinner";
import { Table, TBody, Td, Th, THead, Tr } from "../../components/ui/Table";
import { Pager } from "../../features/admin/Pager";
import { StatusBadge } from "../../features/admin/labels";
import { useAdminPayments } from "../../hooks/useAdmin";
import { useDebounce } from "../../hooks/useDebounce";
import { formatDateTime, formatMoney } from "../../lib/format";

export function AdminPayments() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const payments = useAdminPayments({ q, status, page });

  const rows = payments.data?.data ?? [];
  const meta = payments.data?.meta;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Payments</h2>
        <p className="text-slate-600">Every payment attempt. This list is read-only.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input
            label="Search"
            placeholder="Member name, email or payment reference"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Select
          label="Status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All</option>
          <option value="succeeded">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
        </Select>
      </div>

      {payments.isLoading ? (
        <div className="flex justify-center py-12 text-slate-500">
          <Spinner />
        </div>
      ) : payments.isError ? (
        <EmptyState
          icon="⚠️"
          title="Could not load payments"
          action={<Button onClick={() => payments.refetch()}>Try again</Button>}
        />
      ) : rows.length === 0 ? (
        <EmptyState icon="🧾" title="No payments found" />
      ) : (
        <>
          <Table>
            <THead>
              <Tr>
                <Th>Date</Th>
                <Th>Member</Th>
                <Th>Plan</Th>
                <Th>Amount</Th>
                <Th>Status</Th>
                <Th>Provider</Th>
                <Th>Reference</Th>
              </Tr>
            </THead>
            <TBody>
              {rows.map((p) => (
                <Tr key={p.id}>
                  <Td className="whitespace-nowrap">{formatDateTime(p.createdAt)}</Td>
                  <Td>
                    <p className="font-medium text-slate-900">{p.userName}</p>
                    <p className="text-xs text-slate-500">{p.userEmail}</p>
                  </Td>
                  <Td>{p.planName}</Td>
                  <Td className="whitespace-nowrap font-medium">{formatMoney(p.amountMinor, p.currency)}</Td>
                  <Td>
                    <StatusBadge status={p.status} />
                  </Td>
                  <Td className="capitalize">{p.provider}</Td>
                  <Td>
                    <code className="text-xs text-slate-500">{p.reference.slice(0, 16)}</code>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
          {meta && <Pager page={meta.page} totalPages={meta.totalPages} total={meta.total} onChange={setPage} />}
        </>
      )}
    </div>
  );
}
