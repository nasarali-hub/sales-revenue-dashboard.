import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  DollarSign,
  Minus,
  Package,
  ShoppingCart,
} from 'lucide-react';
import type { DashboardKPIs } from '../types/sales.ts';
import {
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
  formatPercent,
} from '../utils/formatters.ts';

interface KpiCardsProps {
  kpis: DashboardKPIs;
}

function DeltaBadge({
  changePercent,
  label,
}: {
  changePercent: number | null;
  label: string;
}) {
  if (changePercent === null || !Number.isFinite(changePercent)) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Minus className="h-3 w-3" />
        No prior baseline
      </span>
    );
  }

  const isPositive = changePercent > 0.05;
  const isNegative = changePercent < -0.05;

  return (
    <div className="flex items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
          isPositive
            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
            : isNegative
              ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
        }`}
      >
        {isPositive ? (
          <ArrowUpRight className="h-3 w-3" />
        ) : isNegative ? (
          <ArrowDownRight className="h-3 w-3" />
        ) : (
          <Minus className="h-3 w-3" />
        )}
        {isPositive ? '+' : ''}
        {changePercent.toFixed(1)}%
      </span>
      <span className="text-[11px] text-slate-400 dark:text-slate-500">{label}</span>
    </div>
  );
}

export function KpiCards({ kpis }: KpiCardsProps) {
  return (
    <section aria-label="Executive KPIs" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* 1. Total Revenue */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-900/60">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Revenue
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white sm:text-3xl">
              {formatCurrency(kpis.totalRevenue.value, 0)}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <DollarSign className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <DeltaBadge
            changePercent={kpis.totalRevenue.changePercent}
            label={kpis.totalRevenue.comparisonLabel}
          />
          <span className="text-[11px] font-medium text-slate-400 tabular-nums dark:text-slate-500">
            {formatInteger(kpis.orderCount)} orders
          </span>
        </div>
      </div>

      {/* 2. Total Units Sold */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-sky-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-900/60">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Units Sold
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white sm:text-3xl">
              {formatInteger(kpis.totalUnits.value)}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
            <Package className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <DeltaBadge
            changePercent={kpis.totalUnits.changePercent}
            label={kpis.totalUnits.comparisonLabel}
          />
          <span className="text-[11px] font-medium text-slate-400 tabular-nums dark:text-slate-500">
            {kpis.orderCount > 0
              ? `${(kpis.totalUnits.value / kpis.orderCount).toFixed(1)} / order`
              : '0 / order'}
          </span>
        </div>
      </div>

      {/* 3. Average Order Value (AOV) */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-emerald-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-900/60">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Average Order Value
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white sm:text-3xl">
              {formatCurrency(kpis.averageOrderValue.value, 2)}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <ShoppingCart className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <DeltaBadge
            changePercent={kpis.averageOrderValue.changePercent}
            label={kpis.averageOrderValue.comparisonLabel}
          />
          <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">AOV</span>
        </div>
      </div>

      {/* 4. Top-Performing Product */}
      <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-amber-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-900/60">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Top-Performing Product
            </p>
            {kpis.topProduct ? (
              <>
                <p
                  className="mt-2 truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl"
                  title={kpis.topProduct.productName}
                >
                  {kpis.topProduct.productName}
                </p>
                <p className="mt-0.5 text-xs font-medium text-amber-600 tabular-nums dark:text-amber-400">
                  {formatPercent(kpis.topProduct.sharePercent)} of revenue (
                  {formatCompactCurrency(kpis.topProduct.revenue)})
                </p>
              </>
            ) : (
              <p className="mt-2 text-lg font-semibold text-slate-400">No data</p>
            )}
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
            <Award className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          {kpis.topProduct ? (
            <>
              <DeltaBadge
                changePercent={kpis.topProduct.changePercent}
                label={kpis.topProduct.comparisonLabel}
              />
            </>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          )}
        </div>
      </div>
    </section>
  );
}
