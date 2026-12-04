"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface Bucket {
  start: string;
  created: number;
  resolved: number;
  reopened: number;
}

export function TrendChart({ buckets }: { buckets: Bucket[] }) {
  return (
    <div className="h-64 w-full" role="img" aria-label="Complaints created, resolved and reopened over time">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={buckets} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="start" tick={{ fontSize: 11 }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="created" name="Created" stroke="#2563eb" dot={false} />
          <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#16a34a" dot={false} />
          <Line type="monotone" dataKey="reopened" name="Reopened" stroke="#dc2626" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
