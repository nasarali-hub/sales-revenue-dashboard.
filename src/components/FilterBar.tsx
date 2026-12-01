import { useEffect, useRef, useState } from 'react';
import { Calendar, Check, ChevronDown, Filter, RotateCcw } from 'lucide-react';
import type { DatePreset, FilterState } from '../types/sales.ts';
import { CATEGORY_PALETTE } from '../utils/analytics.ts';

interface FilterBarProps {
  filters: FilterState;
  availableCategories: string[];
  availableRegions: string[];
  availableChannels: string[];
  minDate: string;
  maxDate: string;
  activeFilterCount: number;
  onSelectDatePreset: (preset: Exclude<DatePreset, 'custom'>) => void;
  onChangeCustomDate: (field: 'startDate' | 'endDate', value: string) => void;
  onToggleCategory: (category: string) => void;
  onToggleRegion: (region: string) => void;
  onToggleChannel: (channel: string) => void;
  onClearRegions: () => void;
  onClearChannels: () => void;
  onResetFilters: () => void;
}

const DATE_PRESETS: { id: Exclude<DatePreset, 'custom'>; label: string }[] = [
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: 'quarter', label: 'This Quarter' },
  { id: 'ytd', label: 'Year to Date' },
  { id: 'all', label: 'All Time' },
];

interface MultiSelectDropdownProps {
  label: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  onClear: () => void;
}

function MultiSelectDropdown({
  label,
  options,
  selected,
  onToggle,
  onClear,
}: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  const summary =
    selected.length === 0
      ? `All ${label}s`
      : selected.length === 1
        ? selected[0]
        : `${selected.length} ${label}s`;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
          selected.length > 0
            ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
        }`}
      >
        <span>{summary}</span>
        {selected.length > 0 && (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
            {selected.length}
          </span>
        )}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-1.5 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-2.5 py-1.5 dark:border-slate-800">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {label}
            </span>
            {selected.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Clear
              </button>
            )}
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {options.map((opt) => {
              const checked = selected.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onToggle(opt)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="truncate">{opt}</span>
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function FilterBar({
  filters,
  availableCategories,
  availableRegions,
  availableChannels,
  minDate,
  maxDate,
  activeFilterCount,
  onSelectDatePreset,
  onChangeCustomDate,
  onToggleCategory,
  onToggleRegion,
  onToggleChannel,
  onClearRegions,
  onClearChannels,
  onResetFilters,
}: FilterBarProps) {
  return (
    <div className="sticky top-0 z-30 border-b border-slate-200/80 bg-slate-50/90 backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-950/90">
      <div className="mx-auto max-w-[1440px] space-y-2.5 px-4 py-3 sm:px-6 lg:px-8">
        {/* Top Row: Date Presets + Custom Dates + Region/Channel Dropdowns + Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Date Presets & Inputs */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Calendar className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Period:</span>
            </div>

            <div className="flex flex-wrap items-center rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
              {DATE_PRESETS.map((preset) => {
                const active = filters.datePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectDatePreset(preset.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="date"
                aria-label="Start date"
                min={minDate}
                max={filters.endDate || maxDate}
                value={filters.startDate}
                onChange={(e) => onChangeCustomDate('startDate', e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 tabular-nums focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                aria-label="End date"
                min={filters.startDate || minDate}
                max={maxDate}
                value={filters.endDate}
                onChange={(e) => onChangeCustomDate('endDate', e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 tabular-nums focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              />
            </div>
          </div>

          {/* Region, Channel, Reset */}
          <div className="flex flex-wrap items-center gap-2">
            <MultiSelectDropdown
              label="Region"
              options={availableRegions}
              selected={filters.regions}
              onToggle={onToggleRegion}
              onClear={onClearRegions}
            />

            {availableChannels.length > 1 && (
              <MultiSelectDropdown
                label="Channel"
                options={availableChannels}
                selected={filters.channels}
                onToggle={onToggleChannel}
                onClear={onClearChannels}
              />
            )}

            <button
              type="button"
              onClick={onResetFilters}
              disabled={activeFilterCount === 0}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                activeFilterCount > 0
                  ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/50'
                  : 'cursor-not-allowed border-slate-200 bg-white/60 text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-600'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
              {activeFilterCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Bottom Row: Category Pill Slicers */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Filter className="h-3 w-3" />
            Categories:
          </span>
          {availableCategories.map((cat, idx) => {
            const active = filters.categories.includes(cat);
            const dotColor = CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length];
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onToggleCategory(cat)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs dark:border-indigo-400'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: active ? '#ffffff' : dotColor }}
                />
                <span>{cat}</span>
              </button>
            );
          })}
          {filters.categories.length === 0 && (
            <span className="ml-1 text-[11px] text-slate-400 dark:text-slate-500">
              All selected (click to filter)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
