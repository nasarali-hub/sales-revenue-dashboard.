import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import type { TimeGranularity, TimeSeriesPoint, TrendMetric } from '../types/sales.ts';
import {
  formatCompactCurrency,
  formatCompactNumber,
  formatCurrency,
  formatInteger,
} from '../utils/formatters.ts';

interface RevenueTrendChartProps {
  data: TimeSeriesPoint[];
  granularity: TimeGranularity;
  metric: TrendMetric;
  onChangeGranularity: (g: TimeGranularity) => void;
  onChangeMetric: (m: TrendMetric) => void;
}

interface TrendTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: TimeSeriesPoint }>;
}

function CustomTrendTooltip({ active, payload }: TrendTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
      <p className="text-xs font-semibold text-slate-900 dark:text-white">{point.label}</p>
      <div className="mt-2 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <span className="h-2 w-2 rounded-full bg-indigo-600" />
            Revenue
          </span>
          <span className="font-semibold text-slate-900 tabular-nums dark:text-white">
            {formatCurrency(point.revenue, 0)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <span className="h-2 w-2 rounded-full bg-sky-500" />
            Units Sold
          </span>
          <span className="font-semibold text-slate-900 tabular-nums dark:text-white">
            {formatInteger(point.unitsSold)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-1 dark:border-slate-800">
          <span className="text-slate-400">Orders</span>
          <span className="font-medium text-slate-600 tabular-nums dark:text-slate-300">
            {formatInteger(point.orders)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function RevenueTrendChart({
  data,
  granularity,
  metric,
  onChangeGranularity,
  onChangeMetric,
}: RevenueTrendChartProps) {
  const showRevenue = metric === 'revenue' || metric === 'both';
  const showUnits = metric === 'units' || metric === 'both';

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      {/* Header & Controls */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Revenue &amp; Sales Trend
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Time-series performance across {data.length} {granularity}s
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Metric Toggle */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/70">
            {(
              [
                { id: 'revenue', label: 'Revenue' },
                { id: 'units', label: 'Units' },
                { id: 'both', label: 'Compare Both' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeMetric(opt.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  metric === opt.id
                    ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Granularity Toggle */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/70">
            {(['day', 'week', 'month'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onChangeGranularity(g)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition ${
                  granularity === g
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart Area */}
      <div className="h-[310px] w-full">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            No time-series data for active filters
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="unitsGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.26} />
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              {showRevenue && (
                <YAxis
                  yAxisId="revenue"
                  tickFormatter={formatCompactCurrency}
                  tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={58}
                />
              )}
              {showUnits && (
                <YAxis
                  yAxisId="units"
                  orientation={showRevenue ? 'right' : 'left'}
                  tickFormatter={formatCompactNumber}
                  tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
              )}
              <Tooltip content={<CustomTrendTooltip />} />
              {showRevenue && (
                <Area
                  yAxisId="revenue"
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  fill="url(#revGradient)"
                  animationDuration={450}
                  dot={data.length <= 16 ? { r: 3, fill: '#4f46e5' } : false}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                />
              )}
              {showUnits && metric === 'units' && (
                <Area
                  yAxisId="units"
                  type="monotone"
                  dataKey="unitsSold"
                  name="Units Sold"
                  stroke="#0ea5e9"
                  strokeWidth={2.5}
                  fill="url(#unitsGradient)"
                  animationDuration={450}
                  dot={data.length <= 16 ? { r: 3, fill: '#0ea5e9' } : false}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                />
              )}
              {showUnits && metric === 'both' && (
                <Line
                  yAxisId="units"
                  type="monotone"
                  dataKey="unitsSold"
                  name="Units Sold"
                  stroke="#0ea5e9"
                  strokeWidth={2.25}
                  strokeDasharray="4 3"
                  dot={false}
                  activeDot={{ r: 5, fill: '#0ea5e9', stroke: '#fff', strokeWidth: 2 }}
                  animationDuration={450}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
