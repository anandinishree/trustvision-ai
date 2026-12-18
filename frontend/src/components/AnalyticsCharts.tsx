import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalysisRecord } from '../types/forensics';

interface AnalyticsChartsProps {
  records: AnalysisRecord[];
}

const RISK_COLORS: Record<string, string> = {
  Low: '#10B981',
  Medium: '#F59E0B',
  High: '#EF4444',
  Inconclusive: '#64748B',
};

const MEDIA_COLORS: Record<string, string> = {
  Images: '#3B82F6',
  Videos: '#06B6D4',
  Audio: '#60A5FA',
  PDF: '#38BDF8',
};

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({ records }) => {
  const riskData = [
    { name: 'Low', count: records.filter((r) => r.riskLevel === 'Low').length },
    { name: 'Medium', count: records.filter((r) => r.riskLevel === 'Medium').length },
    { name: 'High', count: records.filter((r) => r.riskLevel === 'High').length },
    { name: 'Inconclusive', count: records.filter((r) => r.riskLevel === 'Inconclusive').length },
  ];

  const mediaData = [
    { name: 'Images', count: records.filter((r) => r.mediaType === 'image').length },
    { name: 'Videos', count: records.filter((r) => r.mediaType === 'video').length },
    { name: 'Audio', count: records.filter((r) => r.mediaType === 'audio').length },
    { name: 'PDF', count: records.filter((r) => r.mediaType === 'pdf').length },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              Risk Distribution
            </h3>
            <p className="text-xs text-slate-400">
              Saved analysis classifications
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {records.length} total
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={riskData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.1)" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#94A3B8"
                fontSize={12}
                tickLine={false}
                axisLine={{ stroke: 'rgba(148, 163, 184, 0.18)' }}
              />
              <YAxis
                allowDecimals={false}
                stroke="#94A3B8"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(148, 163, 184, 0.06)' }}
                contentStyle={{
                  backgroundColor: '#080C14',
                  border: '1px solid rgba(59, 130, 246, 0.25)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#F8FAFC',
                }}
              />
              <Bar dataKey="count" name="Examinations" radius={[6, 6, 0, 0]} maxBarSize={52}>
                {riskData.map((entry) => (
                  <Cell key={entry.name} fill={RISK_COLORS[entry.name]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              Media Type Distribution
            </h3>
            <p className="text-xs text-slate-400">
              Saved submissions by media type
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            Image · Video · Audio · PDF
          </span>
        </div>

        <div className="h-64 w-full grid grid-cols-1 sm:grid-cols-12 items-center">
          <div className="h-52 sm:col-span-7">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={mediaData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={3}
                  stroke="rgba(5, 7, 11, 0.9)"
                  strokeWidth={2}
                >
                  {mediaData.map((entry) => (
                    <Cell key={entry.name} fill={MEDIA_COLORS[entry.name]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#080C14',
                    border: '1px solid rgba(59, 130, 246, 0.25)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="sm:col-span-5 space-y-3 px-2">
            {mediaData.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: MEDIA_COLORS[item.name] }}
                    aria-hidden="true"
                  />
                  <span className="text-slate-300">{item.name}</span>
                </div>
                <span className="font-mono font-medium text-slate-100 tabular-nums">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
