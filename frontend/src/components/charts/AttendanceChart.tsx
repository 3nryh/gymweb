import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Props = { data: Array<{ day: string; count: number }> };

export function AttendanceChart({ data }: Props) {
  const rows = data.map((d) => ({ day: d.day.slice(5), count: d.count }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="day" tick={{ fontSize: 11 }} interval={1} />
          <YAxis tick={{ fontSize: 11 }} width={32} allowDecimals={false} />
          <Tooltip />
          <Bar dataKey="count" name="Bookings" fill="#0f172a" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
