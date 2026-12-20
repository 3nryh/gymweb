import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMoney } from "../../lib/format";

type Props = { data: Array<{ day: string; amountMinor: number }> };

export function RevenueChart({ data }: Props) {
  // Chart in naira (kobo / 100), label days as MM-DD
  const rows = data.map((d) => ({ day: d.day.slice(5), amount: d.amountMinor / 100 }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="day" tick={{ fontSize: 11 }} interval={4} />
          <YAxis
            tick={{ fontSize: 11 }}
            width={48}
            tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
          />
          <Tooltip formatter={(value) => formatMoney(Number(value) * 100)} />
          <Bar dataKey="amount" name="Revenue" fill="#ea580c" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
