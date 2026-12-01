import type {
  BusinessInsight,
  CategorySlice,
  DashboardKPIs,
  DatePreset,
  FilterState,
  ProductPerformancePoint,
  ProductSortMetric,
  RegionCategoryPoint,
  SalesRecord,
  TimeGranularity,
  TimeSeriesPoint,
} from '../types/sales.ts';
import { formatCompactCurrency, formatPercent } from './formatters.ts';

export const CATEGORY_PALETTE = [
  '#4f46e5', // indigo-600
  '#0ea5e9', // sky-500
  '#10b981', // emerald-500
  '#f59e0b', // amber-500
  '#8b5cf6', // violet-500
  '#ec4899', // pink-500
  '#14b8a6', // teal-500
  '#f97316', // orange-500
];

function parseIsoUtc(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

function addDaysIso(iso: string, deltaDays: number): string {
  const ms = parseIsoUtc(iso) + deltaDays * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function getDatasetDateBounds(records: SalesRecord[]): { minDate: string; maxDate: string } {
  if (records.length === 0) {
    const today = new Date().toISOString().slice(0, 10);
    return { minDate: today, maxDate: today };
  }
  let minDate = records[0].date;
  let maxDate = records[0].date;
  for (const r of records) {
    if (r.date < minDate) minDate = r.date;
    if (r.date > maxDate) maxDate = r.date;
  }
  return { minDate, maxDate };
}

export function computePresetDateRange(
  preset: Exclude<DatePreset, 'custom'>,
  records: SalesRecord[],
): { startDate: string; endDate: string } {
  const { minDate, maxDate } = getDatasetDateBounds(records);
  if (preset === 'all') {
    return { startDate: minDate, endDate: maxDate };
  }
  if (preset === '7d') {
    const start = addDaysIso(maxDate, -6);
    return { startDate: start < minDate ? minDate : start, endDate: maxDate };
  }
  if (preset === '30d') {
    const start = addDaysIso(maxDate, -29);
    return { startDate: start < minDate ? minDate : start, endDate: maxDate };
  }
  if (preset === 'quarter') {
    const [yearStr, monthStr] = maxDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr); // 1-12
    const qStartMonth = Math.floor((month - 1) / 3) * 3 + 1;
    const start = `${year}-${String(qStartMonth).padStart(2, '0')}-01`;
    return { startDate: start < minDate ? minDate : start, endDate: maxDate };
  }
  // ytd
  const yearStr = maxDate.slice(0, 4);
  const start = `${yearStr}-01-01`;
  return { startDate: start < minDate ? minDate : start, endDate: maxDate };
}

export function extractFilterOptions(records: SalesRecord[]): {
  categories: string[];
  regions: string[];
  channels: string[];
} {
  const catSet = new Set<string>();
  const regSet = new Set<string>();
  const chanSet = new Set<string>();
  for (const r of records) {
    if (r.category) catSet.add(r.category);
    if (r.region) regSet.add(r.region);
    if (r.channel) chanSet.add(r.channel);
  }
  return {
    categories: Array.from(catSet).sort(),
    regions: Array.from(regSet).sort(),
    channels: Array.from(chanSet).sort(),
  };
}

export function applyFilters(
  records: SalesRecord[],
  filters: FilterState,
  ignoreDate = false,
): SalesRecord[] {
  const catSet = filters.categories.length > 0 ? new Set(filters.categories) : null;
  const regSet = filters.regions.length > 0 ? new Set(filters.regions) : null;
  const chanSet = filters.channels.length > 0 ? new Set(filters.channels) : null;
  const q = filters.searchQuery.trim().toLowerCase();

  return records.filter((r) => {
    if (!ignoreDate) {
      if (filters.startDate && r.date < filters.startDate) return false;
      if (filters.endDate && r.date > filters.endDate) return false;
    }
    if (catSet && !catSet.has(r.category)) return false;
    if (regSet && !regSet.has(r.region)) return false;
    if (chanSet && !chanSet.has(r.channel)) return false;
    if (q) {
      const match =
        r.id.toLowerCase().includes(q) ||
        r.product.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.region.toLowerCase().includes(q) ||
        r.channel.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });
}

export function countActiveFilters(filters: FilterState, records: SalesRecord[]): number {
  let count = 0;
  const { minDate, maxDate } = getDatasetDateBounds(records);
  if (filters.datePreset !== 'all' || filters.startDate !== minDate || filters.endDate !== maxDate) {
    count += 1;
  }
  count += filters.categories.length;
  count += filters.regions.length;
  count += filters.channels.length;
  if (filters.searchQuery.trim().length > 0) count += 1;
  return count;
}

function pctChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

export function computeKPIs(
  filteredRecords: SalesRecord[],
  allRecords: SalesRecord[],
  filters: FilterState,
): DashboardKPIs {
  const totalRevenue = filteredRecords.reduce((sum, r) => sum + r.revenue, 0);
  const totalUnits = filteredRecords.reduce((sum, r) => sum + r.unitsSold, 0);
  const orderCount = filteredRecords.length;
  const aov = orderCount > 0 ? totalRevenue / orderCount : 0;

  // Determine comparison baseline (previous equal-length period, or prior half if All Time)
  const dimensionFiltered = applyFilters(allRecords, filters, true);
  const { minDate, maxDate } = getDatasetDateBounds(allRecords);
  const effectiveStart = filters.startDate || minDate;
  const effectiveEnd = filters.endDate || maxDate;

  let currentSlice = filteredRecords;
  let prevSlice: SalesRecord[] = [];
  let comparisonLabel = 'vs prev period';

  const isFullRange =
    filters.datePreset === 'all' || (effectiveStart <= minDate && effectiveEnd >= maxDate);

  if (isFullRange && dimensionFiltered.length > 1) {
    const startMs = parseIsoUtc(effectiveStart);
    const endMs = parseIsoUtc(effectiveEnd);
    const midIso = new Date(startMs + Math.floor((endMs - startMs) / 2)).toISOString().slice(0, 10);
    currentSlice = filteredRecords.filter((r) => r.date > midIso);
    prevSlice = filteredRecords.filter((r) => r.date <= midIso);
    comparisonLabel = '2nd vs 1st half';
  } else if (effectiveStart && effectiveEnd) {
    const spanDays = Math.max(
      1,
      Math.round((parseIsoUtc(effectiveEnd) - parseIsoUtc(effectiveStart)) / 86_400_000) + 1,
    );
    const prevEnd = addDaysIso(effectiveStart, -1);
    const prevStart = addDaysIso(prevEnd, -(spanDays - 1));
    prevSlice = dimensionFiltered.filter((r) => r.date >= prevStart && r.date <= prevEnd);
    comparisonLabel = `vs prev ${spanDays}d`;
  }

  const currRev = currentSlice.reduce((s, r) => s + r.revenue, 0);
  const prevRev = prevSlice.reduce((s, r) => s + r.revenue, 0);
  const currUnits = currentSlice.reduce((s, r) => s + r.unitsSold, 0);
  const prevUnits = prevSlice.reduce((s, r) => s + r.unitsSold, 0);
  const currAov = currentSlice.length > 0 ? currRev / currentSlice.length : 0;
  const prevAov = prevSlice.length > 0 ? prevRev / prevSlice.length : 0;

  // Top-performing product
  const productMap = new Map<string, { revenue: number; category: string }>();
  for (const r of filteredRecords) {
    const existing = productMap.get(r.product);
    if (existing) {
      existing.revenue += r.revenue;
    } else {
      productMap.set(r.product, { revenue: r.revenue, category: r.category });
    }
  }

  let topProduct: DashboardKPIs['topProduct'] = null;
  if (productMap.size > 0) {
    let bestName = '';
    let bestRev = -1;
    let bestCat = '';
    for (const [name, info] of productMap.entries()) {
      if (info.revenue > bestRev) {
        bestRev = info.revenue;
        bestName = name;
        bestCat = info.category;
      }
    }
    const currProdRev = currentSlice
      .filter((r) => r.product === bestName)
      .reduce((s, r) => s + r.revenue, 0);
    const prevProdRev = prevSlice
      .filter((r) => r.product === bestName)
      .reduce((s, r) => s + r.revenue, 0);

    topProduct = {
      productName: bestName,
      category: bestCat,
      revenue: bestRev,
      sharePercent: totalRevenue > 0 ? (bestRev / totalRevenue) * 100 : 0,
      changePercent: pctChange(currProdRev, prevProdRev),
      comparisonLabel,
    };
  }

  return {
    totalRevenue: {
      value: totalRevenue,
      changePercent: pctChange(currRev, prevRev),
      comparisonLabel,
    },
    totalUnits: {
      value: totalUnits,
      changePercent: pctChange(currUnits, prevUnits),
      comparisonLabel,
    },
    averageOrderValue: {
      value: aov,
      changePercent: pctChange(currAov, prevAov),
      comparisonLabel,
    },
    topProduct,
    orderCount,
  };
}

function getBucketInfo(
  isoDate: string,
  granularity: TimeGranularity,
): { key: string; label: string } {
  if (granularity === 'day') {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dateObj = new Date(Date.UTC(y, m - 1, d));
    return {
      key: isoDate,
      label: dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
    };
  }
  if (granularity === 'week') {
    const ms = parseIsoUtc(isoDate);
    const d = new Date(ms);
    const dayOfWeek = d.getUTCDay(); // 0=Sun..6=Sat
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const mondayMs = ms + mondayOffset * 86_400_000;
    const mondayDate = new Date(mondayMs);
    const key = mondayDate.toISOString().slice(0, 10);
    return {
      key,
      label: `Wk ${mondayDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`,
    };
  }
  // month
  const [y, m] = isoDate.split('-').map(Number);
  const dateObj = new Date(Date.UTC(y, m - 1, 1));
  return {
    key: isoDate.slice(0, 7),
    label: dateObj.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' }),
  };
}

export function computeTimeSeries(
  records: SalesRecord[],
  granularity: TimeGranularity,
): TimeSeriesPoint[] {
  const buckets = new Map<string, TimeSeriesPoint>();
  for (const r of records) {
    const { key, label } = getBucketInfo(r.date, granularity);
    const existing = buckets.get(key);
    if (existing) {
      existing.revenue += r.revenue;
      existing.unitsSold += r.unitsSold;
      existing.orders += 1;
    } else {
      buckets.set(key, {
        key,
        label,
        revenue: r.revenue,
        unitsSold: r.unitsSold,
        orders: 1,
      });
    }
  }
  return Array.from(buckets.values()).sort((a, b) => a.key.localeCompare(b.key));
}

export function computeTopProducts(
  records: SalesRecord[],
  sortBy: ProductSortMetric,
  limit = 10,
): ProductPerformancePoint[] {
  const map = new Map<string, ProductPerformancePoint>();
  for (const r of records) {
    const existing = map.get(r.product);
    if (existing) {
      existing.revenue += r.revenue;
      existing.unitsSold += r.unitsSold;
      existing.orders += 1;
    } else {
      map.set(r.product, {
        product: r.product,
        category: r.category,
        revenue: r.revenue,
        unitsSold: r.unitsSold,
        orders: 1,
        avgPrice: r.unitPrice,
      });
    }
  }

  const list = Array.from(map.values()).map((item) => ({
    ...item,
    avgPrice: item.unitsSold > 0 ? item.revenue / item.unitsSold : 0,
  }));

  list.sort((a, b) =>
    sortBy === 'revenue' ? b.revenue - a.revenue : b.unitsSold - a.unitsSold,
  );

  return list.slice(0, limit);
}

export function computeCategoryBreakdown(
  records: SalesRecord[],
  allCategories?: string[],
): CategorySlice[] {
  const totalRevenue = records.reduce((s, r) => s + r.revenue, 0);
  const map = new Map<string, { revenue: number; unitsSold: number; orders: number }>();

  for (const r of records) {
    const existing = map.get(r.category);
    if (existing) {
      existing.revenue += r.revenue;
      existing.unitsSold += r.unitsSold;
      existing.orders += 1;
    } else {
      map.set(r.category, { revenue: r.revenue, unitsSold: r.unitsSold, orders: 1 });
    }
  }

  const sortedCategories = Array.from(map.entries()).sort((a, b) => b[1].revenue - a[1].revenue);
  const colorOrder = allCategories && allCategories.length > 0 ? allCategories : sortedCategories.map(([c]) => c);

  return sortedCategories.map(([category, stats]) => {
    const paletteIdx = Math.max(0, colorOrder.indexOf(category));
    return {
      category,
      revenue: stats.revenue,
      unitsSold: stats.unitsSold,
      orders: stats.orders,
      sharePercent: totalRevenue > 0 ? (stats.revenue / totalRevenue) * 100 : 0,
      color: CATEGORY_PALETTE[paletteIdx % CATEGORY_PALETTE.length],
    };
  });
}

export function computeRegionCategoryStack(records: SalesRecord[]): {
  data: RegionCategoryPoint[];
  categories: string[];
} {
  const regionMap = new Map<string, RegionCategoryPoint>();
  const categoryTotals = new Map<string, number>();

  for (const r of records) {
    categoryTotals.set(r.category, (categoryTotals.get(r.category) ?? 0) + r.revenue);
    let point = regionMap.get(r.region);
    if (!point) {
      point = { region: r.region, totalRevenue: 0, totalUnits: 0 };
      regionMap.set(r.region, point);
    }
    point.totalRevenue += r.revenue;
    point.totalUnits += r.unitsSold;
    point[r.category] = ((point[r.category] as number | undefined) ?? 0) + r.revenue;
  }

  const categories = Array.from(categoryTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([c]) => c);

  const data = Array.from(regionMap.values()).sort((a, b) => b.totalRevenue - a.totalRevenue);
  return { data, categories };
}

export function computeBusinessInsights(records: SalesRecord[]): BusinessInsight[] {
  if (records.length === 0) {
    return [
      {
        id: 'empty',
        title: 'No Matching Records',
        headline: 'Adjust active slicers',
        detail: 'No sales transactions match the current combination of filters.',
        tone: 'amber',
        badge: 'Filter Notice',
      },
    ];
  }

  const totalRevenue = records.reduce((s, r) => s + r.revenue, 0);
  const insights: BusinessInsight[] = [];

  // 1. Peak Revenue Month
  const monthly = computeTimeSeries(records, 'month');
  if (monthly.length > 0) {
    const avgMonthly = totalRevenue / monthly.length;
    const peak = monthly.reduce((best, curr) => (curr.revenue > best.revenue ? curr : best), monthly[0]);
    const liftPct = avgMonthly > 0 ? ((peak.revenue - avgMonthly) / avgMonthly) * 100 : 0;
    insights.push({
      id: 'peak-month',
      title: 'Peak Revenue Period',
      headline: `${peak.label} (${formatCompactCurrency(peak.revenue)})`,
      detail:
        monthly.length > 1
          ? `${formatPercent(liftPct)} above the ${monthly.length}-month period average across ${peak.orders} orders.`
          : `Generated ${peak.unitsSold.toLocaleString()} units across ${peak.orders} transactions.`,
      tone: 'indigo',
      badge: 'Seasonality',
    });
  }

  // 2. Fastest-Growing Category (2nd half vs 1st half of current span)
  const { minDate, maxDate } = getDatasetDateBounds(records);
  const minMs = parseIsoUtc(minDate);
  const maxMs = parseIsoUtc(maxDate);
  if (maxMs > minMs) {
    const midIso = new Date(minMs + Math.floor((maxMs - minMs) / 2)).toISOString().slice(0, 10);
    const catHalf = new Map<string, { first: number; second: number }>();
    for (const r of records) {
      const entry = catHalf.get(r.category) ?? { first: 0, second: 0 };
      if (r.date <= midIso) entry.first += r.revenue;
      else entry.second += r.revenue;
      catHalf.set(r.category, entry);
    }
    let fastestCat = '';
    let fastestGrowth = -Infinity;
    let fastestSecondRev = 0;
    for (const [cat, halves] of catHalf.entries()) {
      if (halves.first > 0) {
        const growth = ((halves.second - halves.first) / halves.first) * 100;
        if (growth > fastestGrowth) {
          fastestGrowth = growth;
          fastestCat = cat;
          fastestSecondRev = halves.second;
        }
      }
    }
    if (fastestCat) {
      const sign = fastestGrowth >= 0 ? '+' : '';
      insights.push({
        id: 'fastest-category',
        title: 'Fastest-Growing Category',
        headline: `${fastestCat} (${sign}${formatPercent(fastestGrowth)})`,
        detail: `2nd-half revenue reached ${formatCompactCurrency(fastestSecondRev)} compared to the 1st half of the selected window.`,
        tone: 'emerald',
        badge: 'Momentum',
      });
    }
  }

  // 3. Top Region Share
  const regionTotals = new Map<string, { revenue: number; orders: number }>();
  for (const r of records) {
    const existing = regionTotals.get(r.region) ?? { revenue: 0, orders: 0 };
    existing.revenue += r.revenue;
    existing.orders += 1;
    regionTotals.set(r.region, existing);
  }
  const sortedRegions = Array.from(regionTotals.entries()).sort((a, b) => b[1].revenue - a[1].revenue);
  if (sortedRegions.length > 0) {
    const [topRegName, topRegStats] = sortedRegions[0];
    const share = totalRevenue > 0 ? (topRegStats.revenue / totalRevenue) * 100 : 0;
    const regAov = topRegStats.orders > 0 ? topRegStats.revenue / topRegStats.orders : 0;
    insights.push({
      id: 'top-region',
      title: 'Leading Regional Market',
      headline: `${topRegName} (${formatPercent(share)} share)`,
      detail: `Contributed ${formatCompactCurrency(topRegStats.revenue)} across ${topRegStats.orders} orders with ${formatCompactCurrency(regAov)} AOV.`,
      tone: 'violet',
      badge: 'Geography',
    });
  }

  // 4. Pareto Concentration (Top 20% of SKUs)
  const productRevs = new Map<string, number>();
  for (const r of records) {
    productRevs.set(r.product, (productRevs.get(r.product) ?? 0) + r.revenue);
  }
  const sortedProds = Array.from(productRevs.entries()).sort((a, b) => b[1] - a[1]);
  if (sortedProds.length > 1) {
    const top20Count = Math.max(1, Math.ceil(sortedProds.length * 0.2));
    const top20Rev = sortedProds.slice(0, top20Count).reduce((s, [, rev]) => s + rev, 0);
    const concentration = totalRevenue > 0 ? (top20Rev / totalRevenue) * 100 : 0;

    // Also compute how many SKUs reach 80%
    let cumulative = 0;
    let countFor80 = 0;
    for (const [, rev] of sortedProds) {
      cumulative += rev;
      countFor80 += 1;
      if (totalRevenue > 0 && cumulative / totalRevenue >= 0.8) break;
    }

    insights.push({
      id: 'pareto',
      title: 'Pareto Revenue Concentration',
      headline: `Top ${top20Count} SKUs drive ${formatPercent(concentration)}`,
      detail: `${countFor80} of ${sortedProds.length} active products account for 80% of filtered revenue (${formatCompactCurrency(top20Rev)} in top quintile).`,
      tone: 'amber',
      badge: '80/20 Rule',
    });
  }

  return insights;
}
