import React, { useMemo } from 'react';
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
import {
  PROBLEM_CATEGORY_LABELS,
  ProblemCategory,
  PublicProblemPin,
} from '../types/app';

interface ProblemsChartPanelProps {
  pins: PublicProblemPin[];
  isDark: boolean;
}

export const ProblemsChartPanel: React.FC<ProblemsChartPanelProps> = ({ pins, isDark }) => {
  const { statusData, cityData, categoryData, remainingCount, resolvedCount, emergencyCount } =
    useMemo(() => {
      const open = pins.filter((p) => p.status === 'open').length;
      const inProgress = pins.filter((p) => p.status === 'in_progress').length;
      const resolved = pins.filter((p) => p.status === 'resolved').length;
      const closed = pins.filter((p) => p.status === 'closed').length;
      const emergency = pins.filter(
        (p) => p.priority === 'emergency' && (p.status === 'open' || p.status === 'in_progress'),
      ).length;

      const byCity: Record<string, { city: string; remaining: number; resolved: number }> = {};
      for (const p of pins) {
        const key = p.city || 'Other';
        if (!byCity[key]) byCity[key] = { city: key, remaining: 0, resolved: 0 };
        if (p.status === 'open' || p.status === 'in_progress') {
          byCity[key].remaining += 1;
        } else {
          byCity[key].resolved += 1;
        }
      }

      const byCat: Record<string, number> = {};
      for (const p of pins) {
        byCat[p.category] = (byCat[p.category] || 0) + 1;
      }

      return {
        remainingCount: open + inProgress,
        resolvedCount: resolved + closed,
        emergencyCount: emergency,
        statusData: [
          { name: 'Open (Remaining)', value: open, color: '#F59E0B' },
          { name: 'In Progress', value: inProgress, color: '#0891B2' },
          { name: 'Resolved', value: resolved, color: '#10B981' },
          { name: 'Closed', value: closed, color: isDark ? '#475569' : '#94A3B8' },
        ].filter((d) => d.value > 0),
        cityData: Object.values(byCity)
          .sort((a, b) => b.remaining + b.resolved - (a.remaining + a.resolved))
          .slice(0, 8),
        categoryData: Object.entries(byCat)
          .map(([cat, count]) => ({
            name: PROBLEM_CATEGORY_LABELS[cat as ProblemCategory] || cat,
            count,
          }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 6),
      };
    }, [pins, isDark]);

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0B1628' : '#FFFFFF',
    border: `1px solid ${isDark ? '#1E293B' : '#E2E8F0'}`,
    borderRadius: 12,
    color: isDark ? '#F1F5F9' : '#0F172A',
    fontSize: 12,
  };

  if (pins.length === 0) {
    return (
      <div className="bg-white dark:bg-[#0A1628] rounded-2xl border border-slate-200 dark:border-slate-800 p-6 text-center">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          No problem analytics yet
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Submit a problem report or load sample Pakistan cities data to inspect remaining vs resolved charts.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Remaining vs Resolved Donut */}
      <div className="bg-white dark:bg-[#0A1628] rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Remaining vs Resolved Problems
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              {remainingCount} remaining · {resolvedCount} resolved/closed · {emergencyCount} emergency
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-400 tabular-nums">
            {pins.length} total
          </span>
        </div>

        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusData}
                dataKey="value"
                nameKey="name"
                innerRadius={56}
                outerRadius={86}
                paddingAngle={3}
                stroke="none"
              >
                {statusData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
          {statusData.map((entry) => (
            <div key={entry.name} className="flex items-center justify-between gap-2 text-slate-700 dark:text-slate-300">
              <span className="flex items-center gap-2 truncate">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="truncate">{entry.name}</span>
              </span>
              <span className="font-semibold tabular-nums">{entry.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* City Breakdown Stacked Bar */}
      <div className="bg-white dark:bg-[#0A1628] rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Problems by Pakistan City
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Amber shows remaining active issues; green shows resolved.
          </p>
        </div>

        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={cityData} margin={{ top: 8, right: 8, left: -20, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="city"
                tick={{ fill: axisColor, fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: gridColor }}
                interval={0}
                angle={-20}
                textAnchor="end"
                height={48}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: axisColor, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="remaining" name="Remaining" stackId="a" fill="#F59E0B" radius={[0, 0, 4, 4]} />
              <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#10B981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Distribution Bar */}
      <div className="lg:col-span-2 bg-white dark:bg-[#0A1628] rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Issues by Category
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">All reported cities</span>
        </div>
        <div className="space-y-2.5">
          {categoryData.map((item) => {
            const pct = pins.length > 0 ? Math.round((item.count / pins.length) * 100) : 0;
            return (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{item.name}</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {item.count} ({pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0891B2] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
