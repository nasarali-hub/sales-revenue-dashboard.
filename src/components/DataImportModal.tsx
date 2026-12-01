import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Server,
  ShieldCheck,
  Table,
  UploadCloud,
  X,
} from 'lucide-react';
import { generateSqlDatabaseDataset } from '../data/sampleData.ts';
import type {
  CanonicalField,
  ColumnMapping,
  DatasetMeta,
  ParsedTablePreview,
  SalesRecord,
} from '../types/sales.ts';
import {
  type ExcelWorkbookHandle,
  type SqliteHandle,
  getMissingRequiredFields,
  normalizeRows,
  openSqliteFile,
  parseCsvFile,
  parseExcelSheet,
  readExcelWorkbook,
  readSqliteTable,
} from '../utils/fileParsers.ts';

interface DataImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDatasetLoaded: (records: SalesRecord[], meta: DatasetMeta) => void;
  onLoadSample: () => void;
}

type HubTab = 'file' | 'sqlite' | 'sql_connect';

const FIELD_DEFINITIONS: { field: CanonicalField; label: string; required: boolean }[] = [
  { field: 'date', label: 'Date', required: true },
  { field: 'product', label: 'Product', required: true },
  { field: 'category', label: 'Category', required: true },
  { field: 'region', label: 'Region', required: true },
  { field: 'unitsSold', label: 'Units Sold', required: false },
  { field: 'unitPrice', label: 'Unit Price', required: false },
  { field: 'revenue', label: 'Revenue', required: false },
  { field: 'channel', label: 'Sales Channel (Optional)', required: false },
];

export function DataImportModal({
  isOpen,
  onClose,
  onDatasetLoaded,
  onLoadSample,
}: DataImportModalProps) {
  const [activeTab, setActiveTab] = useState<HubTab>('file');
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Parsed table state (shared by CSV/Excel and SQLite)
  const [sourceFileName, setSourceFileName] = useState<string>('');
  const [sourceType, setSourceType] = useState<'csv' | 'excel' | 'sqlite'>('csv');
  const [excelHandle, setExcelHandle] = useState<ExcelWorkbookHandle | null>(null);
  const [sqliteHandle, setSqliteHandle] = useState<SqliteHandle | null>(null);
  const [selectedSqliteTable, setSelectedSqliteTable] = useState<string>('');
  const [preview, setPreview] = useState<ParsedTablePreview | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({
    date: '',
    product: '',
    category: '',
    region: '',
    channel: '',
    unitsSold: '',
    unitPrice: '',
    revenue: '',
  });

  // Simulated SQL Database Connection state
  const [sqlEngine, setSqlEngine] = useState<'postgres' | 'mysql'>('postgres');
  const [sqlHost, setSqlHost] = useState('analytics-prod.db.internal');
  const [sqlPort, setSqlPort] = useState('5432');
  const [sqlDatabase, setSqlDatabase] = useState('revenue_warehouse');
  const [sqlTable, setSqlTable] = useState('analytics.orders_fact');
  const [sqlUser, setSqlUser] = useState('bi_readonly');
  const [sqlPassword, setSqlPassword] = useState('••••••••••••');
  const [sqlSsl, setSqlSsl] = useState(true);
  const [testingConn, setTestingConn] = useState(false);
  const [connStatus, setConnStatus] = useState<'idle' | 'ok'>('idle');
  const [loadingSqlData, setLoadingSqlData] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const sqliteInputRef = useRef<HTMLInputElement>(null);

  const missingFields = useMemo(() => getMissingRequiredFields(mapping), [mapping]);

  const normalizationCheck = useMemo(() => {
    if (!preview || missingFields.length > 0) return null;
    return normalizeRows(preview.rows, mapping);
  }, [preview, mapping, missingFields]);

  if (!isOpen) return null;

  function resetParsedState() {
    setErrorMsg(null);
    setPreview(null);
    setExcelHandle(null);
    setSqliteHandle(null);
    setSelectedSqliteTable('');
  }

  async function handleFileSelection(file: File) {
    resetParsedState();
    setLoading(true);
    setSourceFileName(file.name);
    const lower = file.name.toLowerCase();

    try {
      if (lower.endsWith('.csv')) {
        setSourceType('csv');
        const parsed = await parseCsvFile(file);
        setPreview(parsed);
        setMapping(parsed.suggestedMapping);
      } else if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        setSourceType('excel');
        const handle = await readExcelWorkbook(file);
        setExcelHandle(handle);
        const firstSheet = handle.sheetNames[0];
        const parsed = parseExcelSheet(handle, firstSheet);
        setPreview(parsed);
        setMapping(parsed.suggestedMapping);
      } else {
        setErrorMsg('Unsupported file type. Please upload a .csv, .xlsx, or .xls file.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to parse file.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSqliteSelection(file: File) {
    resetParsedState();
    setLoading(true);
    setSourceFileName(file.name);
    setSourceType('sqlite');

    try {
      const handle = await openSqliteFile(file);
      if (handle.tables.length === 0) {
        setErrorMsg('No user tables found in this SQLite database.');
        return;
      }
      setSqliteHandle(handle);
      const bestTable =
        handle.tables.find((t) => /sale|order|revenue|txn|transaction/i.test(t.name)) ??
        handle.tables[0];
      setSelectedSqliteTable(bestTable.name);
      const parsed = readSqliteTable(handle.db, bestTable.name);
      setPreview(parsed);
      setMapping(parsed.suggestedMapping);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to read SQLite database.');
    } finally {
      setLoading(false);
    }
  }

  function handleSelectSheet(sheetName: string) {
    if (!excelHandle) return;
    const parsed = parseExcelSheet(excelHandle, sheetName);
    setPreview(parsed);
    setMapping(parsed.suggestedMapping);
  }

  function handleSelectSqliteTable(tableName: string) {
    if (!sqliteHandle) return;
    setSelectedSqliteTable(tableName);
    const parsed = readSqliteTable(sqliteHandle.db, tableName);
    setPreview(parsed);
    setMapping(parsed.suggestedMapping);
  }

  function handleConfirmImport() {
    if (!normalizationCheck || normalizationCheck.records.length === 0) {
      setErrorMsg('No valid rows could be parsed with the current column mapping.');
      return;
    }
    const label =
      sourceType === 'sqlite' && selectedSqliteTable
        ? `${sourceFileName} (${selectedSqliteTable})`
        : sourceFileName;

    onDatasetLoaded(normalizationCheck.records, {
      name: label,
      sourceType,
      rowCount: normalizationCheck.records.length,
      skippedCount: normalizationCheck.skippedCount,
      loadedAt: new Date().toLocaleTimeString(),
    });
    onClose();
  }

  function handleTestConnection() {
    setTestingConn(true);
    setConnStatus('idle');
    setTimeout(() => {
      setTestingConn(false);
      setConnStatus('ok');
    }, 550);
  }

  function handleLoadSqlDatabase() {
    setLoadingSqlData(true);
    setTimeout(() => {
      const rows = generateSqlDatabaseDataset(sqlEngine);
      onDatasetLoaded(rows, {
        name: `${sqlEngine === 'postgres' ? 'PostgreSQL' : 'MySQL'}: ${sqlDatabase}.${sqlTable}`,
        sourceType: sqlEngine,
        rowCount: rows.length,
        skippedCount: 0,
        loadedAt: new Date().toLocaleTimeString(),
      });
      setLoadingSqlData(false);
      onClose();
    }, 500);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Data Source Hub"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Data Source Hub
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Import CSV/Excel spreadsheets, query local SQLite databases, or connect via SQL
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1 border-b border-slate-200 bg-slate-50/70 px-6 pt-3 dark:border-slate-800 dark:bg-slate-950/40">
          {(
            [
              { id: 'file', label: 'CSV / Excel Upload', icon: FileSpreadsheet },
              { id: 'sqlite', label: 'SQLite (.db) File', icon: Database },
              { id: 'sql_connect', label: 'PostgreSQL / MySQL', icon: Server },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center gap-2 rounded-t-xl border-b-2 px-4 py-2.5 text-xs font-semibold transition ${
                  active
                    ? 'border-indigo-600 bg-white text-indigo-600 dark:border-indigo-400 dark:bg-slate-900 dark:text-indigo-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* TAB 1: CSV / EXCEL */}
          {activeTab === 'file' && (
            <div className="space-y-5">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) void handleFileSelection(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                    : 'border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-slate-100/70 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-indigo-500'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleFileSelection(file);
                    e.target.value = '';
                  }}
                />
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
                  {loading ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <UploadCloud className="h-6 w-6" />
                  )}
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                  Drop your CSV or Excel file here, or <span className="text-indigo-600 dark:text-indigo-400">browse</span>
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Supports <code className="font-mono">.csv</code>, <code className="font-mono">.xlsx</code>, and{' '}
                  <code className="font-mono">.xls</code> with automatic &amp; manual column mapping
                </p>
              </div>

              {/* Excel Sheet Picker */}
              {sourceType === 'excel' && preview?.sheetNames && preview.sheetNames.length > 1 && (
                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/60">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Excel Worksheet
                  </span>
                  <select
                    value={preview.selectedSheet}
                    onChange={(e) => handleSelectSheet(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {preview.sheetNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SQLITE .DB */}
          {activeTab === 'sqlite' && (
            <div className="space-y-5">
              <div
                onClick={() => sqliteInputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-7 text-center transition hover:border-indigo-400 hover:bg-slate-100/70 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-indigo-500"
              >
                <input
                  ref={sqliteInputRef}
                  type="file"
                  accept=".db,.sqlite,.sqlite3"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleSqliteSelection(file);
                    e.target.value = '';
                  }}
                />
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
                  {loading ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <Database className="h-6 w-6" />
                  )}
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                  Upload local SQLite database (<code className="font-mono">.db</code> / <code className="font-mono">.sqlite</code>)
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Powered by WebAssembly <code className="font-mono">sql.js</code> — tables are discovered automatically in your browser
                </p>
              </div>

              {sqliteHandle && sqliteHandle.tables.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Discovered Tables ({sqliteHandle.tables.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {sqliteHandle.tables.map((tbl) => {
                      const active = selectedSqliteTable === tbl.name;
                      return (
                        <button
                          key={tbl.name}
                          type="button"
                          onClick={() => handleSelectSqliteTable(tbl.name)}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                            active
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <Table className="h-3.5 w-3.5" />
                          <span>{tbl.name}</span>
                          <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-slate-700 dark:text-slate-300">
                            {tbl.rowCount} rows
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* COLUMN MAPPER & PREVIEW (for Tab 1 or Tab 2 when a file/table is loaded) */}
          {(activeTab === 'file' || activeTab === 'sqlite') && preview && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    Column Mapping — {sourceFileName}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Auto-matched {preview.headers.length} columns across {preview.rows.length} raw rows. Adjust any field manually if needed.
                  </p>
                </div>
                {missingFields.length === 0 && normalizationCheck ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {normalizationCheck.records.length} valid rows ready
                    {normalizationCheck.skippedCount > 0 &&
                      ` (${normalizationCheck.skippedCount} skipped)`}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Map required fields: {missingFields.join(', ')}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {FIELD_DEFINITIONS.map(({ field, label, required }) => {
                  const isMissing = missingFields.includes(field);
                  return (
                    <div key={field} className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {label}
                        {required && <span className="ml-0.5 text-rose-500">*</span>}
                      </label>
                      <select
                        value={mapping[field]}
                        onChange={(e) =>
                          setMapping((prev) => ({ ...prev, [field]: e.target.value }))
                        }
                        className={`w-full rounded-lg border bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none dark:bg-slate-900 dark:text-slate-100 ${
                          isMissing
                            ? 'border-amber-400 focus:border-amber-500'
                            : 'border-slate-200 focus:border-indigo-500 dark:border-slate-700'
                        }`}
                      >
                        <option value="">— Not Mapped —</option>
                        {preview.headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>

              {/* Sample Row Preview */}
              {preview.rows.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-[11px] dark:divide-slate-800">
                    <thead className="bg-slate-50 font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <tr>
                        {preview.headers.slice(0, 7).map((h) => (
                          <th key={h} className="whitespace-nowrap px-3 py-1.5">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {preview.rows.slice(0, 3).map((row, idx) => (
                        <tr key={idx}>
                          {preview.headers.slice(0, 7).map((h) => (
                            <td
                              key={h}
                              className="max-w-[140px] truncate whitespace-nowrap px-3 py-1.5 text-slate-700 dark:text-slate-300"
                            >
                              {String(row[h] ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!normalizationCheck || normalizationCheck.records.length === 0}
                  onClick={handleConfirmImport}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    Import {normalizationCheck ? normalizationCheck.records.length : 0} Rows into Dashboard
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: SIMULATED POSTGRESQL / MYSQL CONNECTION */}
          {activeTab === 'sql_connect' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSqlEngine('postgres');
                      setSqlPort('5432');
                      setConnStatus('idle');
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      sqlEngine === 'postgres'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    PostgreSQL
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSqlEngine('mysql');
                      setSqlPort('3306');
                      setConnStatus('idle');
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      sqlEngine === 'mysql'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    MySQL 8.0
                  </button>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={sqlSsl}
                    onChange={(e) => setSqlSsl(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Require TLS / SSL</span>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Host / Endpoint
                  </label>
                  <input
                    type="text"
                    value={sqlHost}
                    onChange={(e) => setSqlHost(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Port
                  </label>
                  <input
                    type="text"
                    value={sqlPort}
                    onChange={(e) => setSqlPort(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Database
                  </label>
                  <input
                    type="text"
                    value={sqlDatabase}
                    onChange={(e) => setSqlDatabase(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Fact Table / View
                  </label>
                  <input
                    type="text"
                    value={sqlTable}
                    onChange={(e) => setSqlTable(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Username
                  </label>
                  <input
                    type="text"
                    value={sqlUser}
                    onChange={(e) => setSqlUser(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Password / Access Token
                  </label>
                  <input
                    type="password"
                    value={sqlPassword}
                    onChange={(e) => setSqlPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-900 p-3.5 font-mono text-[11px] leading-relaxed text-slate-200 dark:border-slate-800">
                <span className="text-indigo-400">SELECT</span> order_date, product_name, category, region, sales_channel, units_sold, unit_price, revenue
                <br />
                <span className="text-indigo-400">FROM</span> {sqlTable || 'analytics.orders_fact'}
                <br />
                <span className="text-indigo-400">ORDER BY</span> order_date <span className="text-indigo-400">DESC</span> <span className="text-indigo-400">LIMIT</span> 650;
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={testingConn}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {testingConn && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Test Connection</span>
                  </button>
                  {connStatus === 'ok' && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Connected in 32ms ({sqlSsl ? 'TLS 1.3' : 'TCP'})
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={loadingSqlData}
                  onClick={handleLoadSqlDatabase}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-60"
                >
                  {loadingSqlData ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Database className="h-4 w-4" />
                  )}
                  <span>Connect &amp; Load 650-Row SQL Dataset</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-950/40">
          <button
            type="button"
            onClick={() => {
              onLoadSample();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset to Built-in 500-Row Sample Dataset</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
