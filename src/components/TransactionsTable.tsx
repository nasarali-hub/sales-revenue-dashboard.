import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  Table2,
  X,
} from 'lucide-react';
import type { SalesRecord } from '../types/sales.ts';
import { exportRecordsToCsv } from '../utils/fileParsers.ts';
import { formatCurrency, formatDateShort, formatInteger } from '../utils/formatters.ts';

interface TransactionsTableProps {
  records: SalesRecord[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

type SortKey = 'date' | 'product' | 'category' | 'region' | 'channel' | 'unitsSold' | 'unitPrice' | 'revenue';
type SortDirection = 'asc' | 'desc';

export function TransactionsTable({
  records,
  searchQuery,
  onSearchChange,
}: TransactionsTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const sortedRecords = useMemo(() => {
    const copy = [...records];
    copy.sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      let cmp = 0;
      if (typeof valA === 'number' && typeof valB === 'number') {
        cmp = valA - valB;
      } else {
        cmp = String(valA).localeCompare(String(valB));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [records, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const paginatedRecords = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sortedRecords.slice(start, start + pageSize);
  }, [sortedRecords, safePage, pageSize]);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'product' || key === 'category' || key === 'region' || key === 'channel' ? 'asc' : 'desc');
    }
    setPage(1);
  }

  function renderSortIcon(key: SortKey) {
    if (sortKey !== key) return <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
    );
  }

  const startRow = sortedRecords.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endRow = Math.min(safePage * pageSize, sortedRecords.length);

  return (
    <section
      aria-label="Transactions Explorer"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Header & Controls */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <Table2 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Transactions Explorer
            </h2>
            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
              Showing {formatInteger(startRow)}–{formatInteger(endRow)} of{' '}
              {formatInteger(sortedRecords.length)} filtered records
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setPage(1);
              }}
              placeholder="Search product, ID, region..."
              className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900 sm:w-64"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  setPage(1);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Export CSV Button */}
          <button
            type="button"
            disabled={sortedRecords.length === 0}
            onClick={() => exportRecordsToCsv(sortedRecords)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Export Filtered CSV</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs dark:divide-slate-800">
          <thead className="bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            <tr>
              <th className="px-3.5 py-2.5">ID</th>
              {(
                [
                  { key: 'date', label: 'Date', align: 'left' },
                  { key: 'product', label: 'Product', align: 'left' },
                  { key: 'category', label: 'Category', align: 'left' },
                  { key: 'region', label: 'Region', align: 'left' },
                  { key: 'channel', label: 'Channel', align: 'left' },
                  { key: 'unitsSold', label: 'Units', align: 'right' },
                  { key: 'unitPrice', label: 'Unit Price', align: 'right' },
                  { key: 'revenue', label: 'Revenue', align: 'right' },
                ] as const
              ).map((col) => (
                <th
                  key={col.key}
                  className={`px-3.5 py-2.5 ${col.align === 'right' ? 'text-right' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => handleSort(col.key)}
                    className={`inline-flex items-center gap-1 font-semibold hover:text-slate-900 dark:hover:text-white ${
                      col.align === 'right' ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <span>{col.label}</span>
                    {renderSortIcon(col.key)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800/70 dark:bg-slate-900">
            {paginatedRecords.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-400">
                  No transactions match the current search or filter criteria.
                </td>
              </tr>
            ) : (
              paginatedRecords.map((row) => (
                <tr
                  key={row.id}
                  className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-[11px] text-slate-400">
                    {row.id}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-600 tabular-nums dark:text-slate-300">
                    {formatDateShort(row.date)}
                  </td>
                  <td className="max-w-[210px] truncate px-3.5 py-2.5 font-semibold text-slate-900 dark:text-white">
                    {row.product}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5">
                    <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {row.category}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-600 dark:text-slate-300">
                    {row.region}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-slate-500 dark:text-slate-400">
                    {row.channel}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-medium text-slate-700 tabular-nums dark:text-slate-200">
                    {formatInteger(row.unitsSold)}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-right text-slate-600 tabular-nums dark:text-slate-300">
                    {formatCurrency(row.unitPrice, 2)}
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 text-right font-bold text-slate-900 tabular-nums dark:text-white">
                    {formatCurrency(row.revenue, 2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {[10, 25, 50].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="tabular-nums">
            Page <strong className="text-slate-800 dark:text-slate-200">{safePage}</strong> of{' '}
            {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
