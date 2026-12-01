import { Compass, Flame, Layers, Sparkles, TrendingUp } from 'lucide-react';
import type { BusinessInsight } from '../types/sales.ts';

interface BusinessInsightsPanelProps {
  insights: BusinessInsight[];
}

const TONE_STYLES: Record<
  BusinessInsight['tone'],
  {
    border: string;
    iconBg: string;
    badge: string;
  }
> = {
  indigo: {
    border: 'border-indigo-200/70 dark:border-indigo-900/50',
    iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
    badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  emerald: {
    border: 'border-emerald-200/70 dark:border-emerald-900/50',
    iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  violet: {
    border: 'border-violet-200/70 dark:border-violet-900/50',
    iconBg: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
    badge: 'bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  },
  amber: {
    border: 'border-amber-200/70 dark:border-amber-900/50',
    iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  },
};

function InsightIcon({ id }: { id: string }) {
  if (id === 'peak-month') return <Flame className="h-4 w-4" />;
  if (id === 'fastest-category') return <TrendingUp className="h-4 w-4" />;
  if (id === 'top-region') return <Compass className="h-4 w-4" />;
  return <Layers className="h-4 w-4" />;
}

export function BusinessInsightsPanel({ insights }: BusinessInsightsPanelProps) {
  return (
    <section
      aria-label="Automated Business Insights"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500/15 to-violet-500/15 text-indigo-600 dark:text-indigo-400">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Automated Business Insights
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dynamically computed from your active slicer selection
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-4">
        {insights.map((insight) => {
          const style = TONE_STYLES[insight.tone];
          return (
            <div
              key={insight.id}
              className={`flex flex-col justify-between rounded-xl border bg-slate-50/60 p-4 transition hover:bg-white dark:bg-slate-800/40 dark:hover:bg-slate-800/70 ${style.border}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${style.iconBg}`}>
                    <InsightIcon id={insight.id} />
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${style.badge}`}>
                    {insight.badge}
                  </span>
                </div>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {insight.title}
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {insight.headline}
                </p>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {insight.detail}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
