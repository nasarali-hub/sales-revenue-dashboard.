import {
  BarChart3,
  Database,
  FileSpreadsheet,
  Moon,
  RotateCcw,
  Sun,
  UploadCloud,
} from 'lucide-react';
import type { DatasetMeta } from '../types/sales.ts';
import { formatInteger } from '../utils/formatters.ts';

interface HeaderProps {
  datasetMeta: DatasetMeta;
  filteredCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenImport: () => void;
  onLoadSampleData: () => void;
}

export function Header({
  datasetMeta,
  filteredCount,
  isDark,
  onToggleTheme,
  onOpenImport,
  onLoadSampleData,
}: HeaderProps) {
  const SourceIcon =
    datasetMeta.sourceType === 'sqlite' ||
    datasetMeta.sourceType === 'postgres' ||
    datasetMeta.sourceType === 'mysql'
      ? Database
      : datasetMeta.sourceType === 'csv' || datasetMeta.sourceType === 'excel'
        ? FileSpreadsheet
        : BarChart3;

  return (
    <header className="border-b border-slate-200/80 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-sm shadow-indigo-500/25">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                PulseBI
              </h1>
              <span className="hidden rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 sm:inline-block">
                Executive Analytics
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sales &amp; Revenue Performance Dashboard
            </p>
          </div>
        </div>

        {/* Active Dataset Pill + Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700/80 dark:bg-slate-800/70 md:flex">
            <SourceIcon className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span className="max-w-[180px] truncate font-medium text-slate-700 dark:text-slate-200">
              {datasetMeta.name}
            </span>
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <span className="tabular-nums text-slate-500 dark:text-slate-400">
              {formatInteger(filteredCount)} / {formatInteger(datasetMeta.rowCount)} rows
            </span>
          </div>

          {datasetMeta.sourceType !== 'sample' && (
            <button
              type="button"
              onClick={onLoadSampleData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700/80"
              title="Restore built-in 500-row sample dataset"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Load Sample Data</span>
            </button>
          )}

          {datasetMeta.sourceType === 'sample' && (
            <button
              type="button"
              onClick={onLoadSampleData}
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700/80 lg:inline-flex"
              title="Reload 500-row sample dataset and reset filters"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Load Sample Data</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900"
          >
            <UploadCloud className="h-4 w-4" />
            <span>Import / Connect Data</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
