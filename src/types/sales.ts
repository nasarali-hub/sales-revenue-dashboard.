export interface SalesRecord {
  id: string;
  date: string; // YYYY-MM-DD
  product: string;
  category: string;
  region: string;
  channel: string;
  unitsSold: number;
  unitPrice: number;
  revenue: number;
}

export type DatePreset = '7d' | '30d' | 'quarter' | 'ytd' | 'all' | 'custom';

export type TimeGranularity = 'day' | 'week' | 'month';

export type TrendMetric = 'revenue' | 'units' | 'both';

export type ProductSortMetric = 'revenue' | 'units';

export interface FilterState {
  startDate: string;
  endDate: string;
  datePreset: DatePreset;
  categories: string[];
  regions: string[];
  channels: string[];
  searchQuery: string;
}

export interface ColumnMapping {
  date: string;
  product: string;
  category: string;
  region: string;
  channel: string;
  unitsSold: string;
  unitPrice: string;
  revenue: string;
}

export type CanonicalField = keyof ColumnMapping;

export interface DatasetMeta {
  name: string;
  sourceType: 'sample' | 'csv' | 'excel' | 'sqlite' | 'postgres' | 'mysql';
  rowCount: number;
  skippedCount: number;
  loadedAt: string;
}

export interface KpiMetric {
  value: number;
  changePercent: number | null;
  comparisonLabel: string;
}

export interface TopProductKpi {
  productName: string;
  category: string;
  revenue: number;
  sharePercent: number;
  changePercent: number | null;
  comparisonLabel: string;
}

export interface DashboardKPIs {
  totalRevenue: KpiMetric;
  totalUnits: KpiMetric;
  averageOrderValue: KpiMetric;
  topProduct: TopProductKpi | null;
  orderCount: number;
}

export interface TimeSeriesPoint {
  key: string;
  label: string;
  revenue: number;
  unitsSold: number;
  orders: number;
}

export interface ProductPerformancePoint {
  product: string;
  category: string;
  revenue: number;
  unitsSold: number;
  orders: number;
  avgPrice: number;
}

export interface CategorySlice {
  category: string;
  revenue: number;
  unitsSold: number;
  orders: number;
  sharePercent: number;
  color: string;
}

export interface RegionCategoryPoint {
  region: string;
  totalRevenue: number;
  totalUnits: number;
  [category: string]: string | number;
}

export interface BusinessInsight {
  id: string;
  title: string;
  headline: string;
  detail: string;
  tone: 'emerald' | 'indigo' | 'amber' | 'violet';
  badge: string;
}

export interface ParsedTablePreview {
  headers: string[];
  rows: Record<string, unknown>[];
  suggestedMapping: ColumnMapping;
  missingRequiredFields: CanonicalField[];
  sheetNames?: string[];
  selectedSheet?: string;
}
