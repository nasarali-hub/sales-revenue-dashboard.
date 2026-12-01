import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import initSqlJs from 'sql.js';
import type { Database } from 'sql.js';
import type {
  CanonicalField,
  ColumnMapping,
  ParsedTablePreview,
  SalesRecord,
} from '../types/sales.ts';

const FIELD_ALIASES: Record<CanonicalField, string[]> = {
  date: ['date', 'orderdate', 'transactiondate', 'saledate', 'createdat', 'order_date', 'timestamp', 'day'],
  product: ['product', 'productname', 'item', 'sku', 'title', 'product_name', 'itemname', 'name'],
  category: ['category', 'productcategory', 'department', 'segment', 'line', 'type', 'group'],
  region: ['region', 'territory', 'area', 'market', 'country', 'location', 'zone', 'geo'],
  channel: ['channel', 'saleschannel', 'source', 'platform', 'store', 'medium'],
  unitsSold: ['unitssold', 'units', 'quantity', 'qty', 'sold', 'count', 'volume', 'units_sold'],
  unitPrice: ['unitprice', 'price', 'rate', 'unit_price', 'itemprice', 'cost', 'msrp'],
  revenue: ['revenue', 'total', 'sales', 'amount', 'totalrevenue', 'total_sales', 'grosssales', 'net_revenue'],
};

function normalizeHeaderKey(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function suggestColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {
    date: '',
    product: '',
    category: '',
    region: '',
    channel: '',
    unitsSold: '',
    unitPrice: '',
    revenue: '',
  };

  const usedHeaders = new Set<string>();
  const fields: CanonicalField[] = [
    'date',
    'product',
    'category',
    'region',
    'channel',
    'unitsSold',
    'unitPrice',
    'revenue',
  ];

  // Exact normalized match first
  for (const field of fields) {
    const aliases = FIELD_ALIASES[field].map(normalizeHeaderKey);
    const match = headers.find((h) => !usedHeaders.has(h) && aliases.includes(normalizeHeaderKey(h)));
    if (match) {
      mapping[field] = match;
      usedHeaders.add(match);
    }
  }

  // Substring fallback
  for (const field of fields) {
    if (mapping[field]) continue;
    const aliases = FIELD_ALIASES[field].map(normalizeHeaderKey);
    const match = headers.find((h) => {
      if (usedHeaders.has(h)) return false;
      const norm = normalizeHeaderKey(h);
      return aliases.some((a) => norm.includes(a) || a.includes(norm));
    });
    if (match) {
      mapping[field] = match;
      usedHeaders.add(match);
    }
  }

  return mapping;
}

export function getMissingRequiredFields(mapping: ColumnMapping): CanonicalField[] {
  const missing: CanonicalField[] = [];
  if (!mapping.date) missing.push('date');
  if (!mapping.product) missing.push('product');
  if (!mapping.category) missing.push('category');
  if (!mapping.region) missing.push('region');
  const hasFinancials =
    Boolean(mapping.revenue) || (Boolean(mapping.unitsSold) && Boolean(mapping.unitPrice));
  if (!hasFinancials) {
    if (!mapping.unitsSold) missing.push('unitsSold');
    if (!mapping.revenue) missing.push('revenue');
  }
  return missing;
}

function parseNumeric(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : NaN;
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/[$,\s]/g, '').trim();
    if (!cleaned) return NaN;
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : NaN;
  }
  return NaN;
}

function parseIsoDate(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === 'number' && Number.isFinite(value) && value > 20000 && value < 80000) {
    // Excel serial date number
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    // Fast path YYYY-MM-DD
    const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(trimmed);
    if (isoMatch) {
      const y = Number(isoMatch[1]);
      const m = Number(isoMatch[2]);
      const d = Number(isoMatch[3]);
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }
    // MM/DD/YYYY or DD/MM/YYYY fallback
    const slashMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/.exec(trimmed);
    if (slashMatch) {
      const a = Number(slashMatch[1]);
      const b = Number(slashMatch[2]);
      const y = Number(slashMatch[3]);
      // Assume MM/DD/YYYY unless first part > 12
      const month = a > 12 ? b : a;
      const day = a > 12 ? a : b;
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
    }
  }
  return null;
}

export function normalizeRows(
  rawRows: Record<string, unknown>[],
  mapping: ColumnMapping,
): { records: SalesRecord[]; skippedCount: number } {
  const records: SalesRecord[] = [];
  let skippedCount = 0;

  rawRows.forEach((row, index) => {
    const dateIso = mapping.date ? parseIsoDate(row[mapping.date]) : null;
    const product = mapping.product ? String(row[mapping.product] ?? '').trim() : '';
    const category = mapping.category ? String(row[mapping.category] ?? '').trim() : 'Uncategorized';
    const region = mapping.region ? String(row[mapping.region] ?? '').trim() : 'Global';
    const channel = mapping.channel ? String(row[mapping.channel] ?? '').trim() || 'Direct' : 'Direct';

    if (!dateIso || !product) {
      skippedCount += 1;
      return;
    }

    let unitsSold = mapping.unitsSold ? parseNumeric(row[mapping.unitsSold]) : NaN;
    let unitPrice = mapping.unitPrice ? parseNumeric(row[mapping.unitPrice]) : NaN;
    let revenue = mapping.revenue ? parseNumeric(row[mapping.revenue]) : NaN;

    if (Number.isNaN(revenue) && !Number.isNaN(unitsSold) && !Number.isNaN(unitPrice)) {
      revenue = unitsSold * unitPrice;
    }
    if (Number.isNaN(unitsSold) && !Number.isNaN(revenue) && !Number.isNaN(unitPrice) && unitPrice > 0) {
      unitsSold = Math.round(revenue / unitPrice);
    }
    if (Number.isNaN(unitPrice) && !Number.isNaN(revenue) && !Number.isNaN(unitsSold) && unitsSold > 0) {
      unitPrice = revenue / unitsSold;
    }
    if (Number.isNaN(unitsSold) && !Number.isNaN(revenue)) {
      unitsSold = 1;
      unitPrice = revenue;
    }

    if (
      Number.isNaN(revenue) ||
      Number.isNaN(unitsSold) ||
      Number.isNaN(unitPrice) ||
      unitsSold < 0 ||
      revenue < 0
    ) {
      skippedCount += 1;
      return;
    }

    records.push({
      id: `IMP-${String(10001 + index)}`,
      date: dateIso,
      product,
      category: category || 'Uncategorized',
      region: region || 'Global',
      channel,
      unitsSold: Math.round(unitsSold),
      unitPrice: Math.round(unitPrice * 100) / 100,
      revenue: Math.round(revenue * 100) / 100,
    });
  });

  records.sort((a, b) => b.date.localeCompare(a.date));
  return { records, skippedCount };
}

export async function parseCsvFile(file: File): Promise<ParsedTablePreview> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: true,
      complete: (results) => {
        if (results.errors.length > 0 && results.data.length === 0) {
          reject(new Error(results.errors[0].message));
          return;
        }
        const headers = results.meta.fields ?? Object.keys(results.data[0] ?? {});
        const suggestedMapping = suggestColumnMapping(headers);
        resolve({
          headers,
          rows: results.data,
          suggestedMapping,
          missingRequiredFields: getMissingRequiredFields(suggestedMapping),
        });
      },
      error: (err) => reject(err),
    });
  });
}

export interface ExcelWorkbookHandle {
  workbook: XLSX.WorkBook;
  sheetNames: string[];
}

export async function readExcelWorkbook(file: File): Promise<ExcelWorkbookHandle> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  return { workbook, sheetNames: workbook.SheetNames };
}

export function parseExcelSheet(
  handle: ExcelWorkbookHandle,
  sheetName: string,
): ParsedTablePreview {
  const sheet = handle.workbook.Sheets[sheetName];
  if (!sheet) {
    throw new Error(`Sheet "${sheetName}" not found`);
  }
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: true,
  });
  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  const suggestedMapping = suggestColumnMapping(headers);
  return {
    headers,
    rows,
    suggestedMapping,
    missingRequiredFields: getMissingRequiredFields(suggestedMapping),
    sheetNames: handle.sheetNames,
    selectedSheet: sheetName,
  };
}

export interface SqliteHandle {
  db: Database;
  tables: { name: string; rowCount: number }[];
}

export async function openSqliteFile(file: File): Promise<SqliteHandle> {
  const SQL = await initSqlJs({
    locateFile: () => '/sql-wasm.wasm',
  });
  const buffer = await file.arrayBuffer();
  const db = new SQL.Database(new Uint8Array(buffer));

  const tableRes = db.exec(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  );
  const tableNames =
    tableRes.length > 0 ? tableRes[0].values.map((row) => String(row[0])) : [];

  const tables = tableNames.map((name) => {
    const escaped = name.replace(/"/g, '""');
    const countRes = db.exec(`SELECT COUNT(*) FROM "${escaped}"`);
    const rowCount =
      countRes.length > 0 && countRes[0].values[0] ? Number(countRes[0].values[0][0]) : 0;
    return { name, rowCount };
  });

  return { db, tables };
}

export function readSqliteTable(db: Database, tableName: string): ParsedTablePreview {
  const escaped = tableName.replace(/"/g, '""');
  const res = db.exec(`SELECT * FROM "${escaped}"`);
  if (res.length === 0) {
    return {
      headers: [],
      rows: [],
      suggestedMapping: suggestColumnMapping([]),
      missingRequiredFields: ['date', 'product', 'category', 'region', 'unitsSold', 'revenue'],
    };
  }
  const headers = res[0].columns;
  const rows = res[0].values.map((vals) => {
    const obj: Record<string, unknown> = {};
    headers.forEach((h, i) => {
      obj[h] = vals[i];
    });
    return obj;
  });
  const suggestedMapping = suggestColumnMapping(headers);
  return {
    headers,
    rows,
    suggestedMapping,
    missingRequiredFields: getMissingRequiredFields(suggestedMapping),
  };
}

export function exportRecordsToCsv(records: SalesRecord[], filename = 'filtered_sales_export.csv'): void {
  const rows = records.map((r) => ({
    ID: r.id,
    Date: r.date,
    Product: r.product,
    Category: r.category,
    Region: r.region,
    Channel: r.channel,
    'Units Sold': r.unitsSold,
    'Unit Price': r.unitPrice,
    Revenue: r.revenue,
  }));
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
