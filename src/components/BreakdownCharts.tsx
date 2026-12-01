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
import { Globe2, PieChart as PieChartIcon } from 'lucide-react';
import type { CategorySlice, RegionCategoryPoint } from '../types/sales.ts';
import { CATEGORY_PALETTE } from '../utils/analytics.ts';
import {
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
  formatPercent,
} from '../utils/formatters.ts';

interface BreakdownChartsProps {
  categorySlices: CategorySlice[];
  regionStackData: RegionCategoryPoint[];
  stackCategories: string[];
  allCategories: string[];
  selectedCategories: string[];
  selectedRegions: string[];
  onToggleCategory: (category: string) => void;
  onToggleRegion: (region: string) => void;
}

interface CategoryTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: CategorySlice }>;
}

function CustomCategoryTooltip({ active, payload }: CategoryTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const slice = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: slice.color }} />
        <p className="text-xs font-bold text-slate-900 dark:text-white">{slice.category}</p>
      </div>
      <div className="mt-2 space-y-1 text-xs">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Revenue</span>
          <span className="font-semibold text-slate-900 tabular-nums dark:text-white">
            {formatCurrency(slice.revenue, 0)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Share</span>
          <span className="font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
            {formatPercent(slice.sharePercent)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">Units</span>
          <span className="font-medium text-slate-600 tabular-nums dark:text-slate-300">
            {formatInteger(slice.unitsSold)}
          </span>
        </div>
      </div>
    </div>
  );
}

interface RegionTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{ name?: string; value?: number; color?: string }>;
}

function CustomRegionTooltip({ active, label, payload }: RegionTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const total = payload.reduce((sum, entry) => sum + (Number(entry.value) || 0), 0);
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
      <p className="text-xs font-bold text-slate-900 dark:text-white">{label}</p>
      <div className="mt-2 space-y-1 text-xs">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-medium text-slate-900 tabular-nums dark:text-white">
              {formatCurrency(Number(entry.value) || 0, 0)}
            </span>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-slate-100 pt-1 dark:border-slate-800">
          <span className="font-semibold text-slate-600 dark:text-slate-300">Total</span>
          <span className="font-bold text-slate-900 tabular-nums dark:text-white">
            {formatCurrency(total, 0)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function BreakdownCharts({
  categorySlices,
  regionStackData,
  stackCategories,
  allCategories,
  selectedCategories,
  selectedRegions,
  onToggleCategory,
  onToggleRegion,
}: BreakdownChartsProps) {
  const totalRevenue = categorySlices.reduce((s, c) => s + c.revenue, 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Donut Chart: Sales by Category */}
      <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400">
              <PieChartIcon className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Revenue by Category
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any slice or category to cross-filter
              </p>
            </div>
          </div>
          {selectedCategories.length > 0 && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              {selectedCategories.length} active
            </span>
          )}
        </div>

        {categorySlices.length === 0 ? (
          <div className="flex h-[280px] items-center justify-center text-sm text-slate-400">
            No category breakdown available
          </div>
        ) : (
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
            <div className="relative h-[250px] sm:col-span-6">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categorySlices}
                    dataKey="revenue"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={94}
                    paddingAngle={2.5}
                    animationDuration={450}
                    onClick={(_data, index) => {
                      const slice = categorySlices[index];
                      if (slice) onToggleCategory(slice.category);
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {categorySlices.map((slice) => {
                      const dimmed =
                        selectedCategories.length > 0 &&
                        !selectedCategories.includes(slice.category);
                      return (
                        <Cell
                          key={slice.category}
                          fill={slice.color}
                          fillOpacity={dimmed ? 0.3 : 1}
                          stroke="transparent"
                        />
                      );
                    })}
                  </Pie>
                  <Tooltip content={<CustomCategoryTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              {/* Center label */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Total
                </span>
                <span className="text-base font-bold text-slate-900 tabular-nums dark:text-white">
                  {formatCompactCurrency(totalRevenue)}
                </span>
              </div>
            </div>

            {/* Interactive Legend */}
            <div className="space-y-2 sm:col-span-6">
              {categorySlices.map((slice) => {
                const isSelected = selectedCategories.includes(slice.category);
                return (
                  <button
                    key={slice.category}
                    type="button"
                    onClick={() => onToggleCategory(slice.category)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/40'
                        : 'border-slate-100 bg-slate-50/60 hover:border-slate-200 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                        {slice.category}
                      </span>
                    </div>
                    <div className="ml-2 flex shrink-0 items-center gap-2 tabular-nums">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {formatCompactCurrency(slice.revenue)}
                      </span>
                      <span className="w-11 text-right text-[11px] text-slate-500 dark:text-slate-400">
                        {formatPercent(slice.sharePercent, 1)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Stacked Bar Chart: Region x Category */}
      <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <Globe2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Sales by Region &amp; Category
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any regional bar to cross-filter
              </p>
            </div>
          </div>
          {selectedRegions.length > 0 && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {selectedRegions.join(', ')}
            </span>
          )}
        </div>

        <div className="h-[260px] w-full">
          {regionStackData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              No regional breakdown available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={regionStackData}
                margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis
                  dataKey="region"
                  tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatCompactCurrency}
                  tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={58}
                />
                <Tooltip
                  content={<CustomRegionTooltip />}
                  cursor={{ fill: 'rgba(148, 163, 184, 0.1)' }}
                />
                {stackCategories.map((cat) => {
                  const colorIdx = Math.max(0, allCategories.indexOf(cat));
                  const fill = CATEGORY_PALETTE[colorIdx % CATEGORY_PALETTE.length];
                  return (
                    <Bar
                      key={cat}
                      dataKey={cat}
                      stackId="region"
                      fill={fill}
                      barSize={38}
                      animationDuration={450}
                      className="cursor-pointer"
                      onClick={(_barData, index) => {
                        const row = regionStackData[index];
                        if (row) onToggleRegion(row.region);
                      }}
                    />
                  );
                })}
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
