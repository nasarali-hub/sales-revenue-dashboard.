import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Trophy } from 'lucide-react';
import type { ProductPerformancePoint, ProductSortMetric } from '../types/sales.ts';
import {
  formatCompactCurrency,
  formatCompactNumber,
  formatCurrency,
  formatInteger,
} from '../utils/formatters.ts';

interface TopProductsChartProps {
  data: ProductPerformancePoint[];
  sortBy: ProductSortMetric;
  onChangeSortBy: (metric: ProductSortMetric) => void;
}

interface ProductTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ProductPerformancePoint }>;
}

function CustomProductTooltip({ active, payload }: ProductTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
      <p className="text-xs font-bold text-slate-900 dark:text-white">{item.product}</p>
      <p className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">{item.category}</p>
      <div className="mt-2 space-y-1 text-xs">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Revenue</span>
          <span className="font-semibold text-slate-900 tabular-nums dark:text-white">
            {formatCurrency(item.revenue, 0)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Units Sold</span>
          <span className="font-semibold text-slate-900 tabular-nums dark:text-white">
            {formatInteger(item.unitsSold)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Avg Price</span>
          <span className="font-medium text-slate-600 tabular-nums dark:text-slate-300">
            {formatCurrency(item.avgPrice, 2)}
          </span>
        </div>
      </div>
    </div>
  );
}

const BAR_COLORS = [
  '#4f46e5',
  '#4f46e5',
  '#6366f1',
  '#6366f1',
  '#818cf8',
  '#818cf8',
  '#0ea5e9',
  '#0ea5e9',
  '#38bdf8',
  '#38bdf8',
];

export function TopProductsChart({ data, sortBy, onChangeSortBy }: TopProductsChartProps) {
  const dataKey = sortBy === 'revenue' ? 'revenue' : 'unitsSold';

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
            <Trophy className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Top 10 Performing Products
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ranked by {sortBy === 'revenue' ? 'gross revenue ($)' : 'total units sold'}
            </p>
          </div>
        </div>

        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/70">
          <button
            type="button"
            onClick={() => onChangeSortBy('revenue')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              sortBy === 'revenue'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Revenue ($)
          </button>
          <button
            type="button"
            onClick={() => onChangeSortBy('units')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              sortBy === 'units'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Units Sold
          </button>
        </div>
      </div>

      <div className="h-[310px] w-full">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            No product data for active filters
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={sortBy === 'revenue' ? formatCompactCurrency : formatCompactNumber}
                tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="product"
                width={150}
                tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val: string) =>
                  val.length > 22 ? `${val.slice(0, 20)}…` : val
                }
              />
              <Tooltip content={<CustomProductTooltip />} cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }} />
              <Bar
                dataKey={dataKey}
                radius={[0, 6, 6, 0]}
                barSize={18}
                animationDuration={450}
              >
                {data.map((entry, idx) => (
                  <Cell key={entry.product} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
