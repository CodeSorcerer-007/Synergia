import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/primitives';

export default function OrgApplicationFunnelChart({ funnelData }) {
  const summaryText = funnelData.map((d) => `${d.status}: ${d.count}`).join(', ');
  return (
    <Card>
      <CardHeader>
        <CardTitle>Application Funnel Overview</CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className="h-60 w-full"
          role="img"
          aria-label={`Application funnel chart showing ${summaryText}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={funnelData}>
              <CartesianGrid
                stroke="var(--border-hairline)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis dataKey="status" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <ChartTooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <table className="sr-only">
          <caption>Application funnel counts by stage</caption>
          <thead>
            <tr>
              <th>Stage</th>
              <th>Count</th>
            </tr>
          </thead>
          <tbody>
            {funnelData.map((row) => (
              <tr key={row.status}>
                <td>{row.status}</td>
                <td>{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
