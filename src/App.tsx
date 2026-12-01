import { useEffect, useMemo, useState } from 'react';
import { BreakdownCharts } from './components/BreakdownCharts.tsx';
import { BusinessInsightsPanel } from './components/BusinessInsightsPanel.tsx';
import { DataImportModal } from './components/DataImportModal.tsx';
import { FilterBar } from './components/FilterBar.tsx';
import { Header } from './components/Header.tsx';
import { KpiCards } from './components/KpiCards.tsx';
import { RevenueTrendChart } from './components/RevenueTrendChart.tsx';
import { TopProductsChart } from './components/TopProductsChart.tsx';
import { TransactionsTable } from './components/TransactionsTable.tsx';
import { generateSampleSalesData } from './data/sampleData.ts';
import type {
  DatasetMeta,
  DatePreset,
  FilterState,
  ProductSortMetric,
  SalesRecord,
  TimeGranularity,
  TrendMetric,
} from './types/sales.ts';
import {
  applyFilters,
  computeBusinessInsights,
  computeCategoryBreakdown,
  computeKPIs,
  computePresetDateRange,
  computeRegionCategoryStack,
  computeTimeSeries,
  computeTopProducts,
  countActiveFilters,
  extractFilterOptions,
  getDatasetDateBounds,
} from './utils/analytics.ts';

function buildInitialFilters(records: SalesRecord[]): FilterState {
  const { minDate, maxDate } = getDatasetDateBounds(records);
  return {
    startDate: minDate,
    endDate: maxDate,
    datePreset: 'all',
    categories: [],
    regions: [],
    channels: [],
    searchQuery: '',
  };
}

export function App() {
  const [records, setRecords] = useState<SalesRecord[]>(() => generateSampleSalesData(500));
  const [datasetMeta, setDatasetMeta] = useState<DatasetMeta>(() => ({
    name: 'Global Tech Sales (Sample)',
    sourceType: 'sample',
    rowCount: 500,
    skippedCount: 0,
    loadedAt: new Date().toLocaleTimeString(),
  }));

  const [filters, setFilters] = useState<FilterState>(() => buildInitialFilters(records));
  const [granularity, setGranularity] = useState<TimeGranularity>('month');
  const [trendMetric, setTrendMetric] = useState<TrendMetric>('revenue');
  const [productSort, setProductSort] = useState<ProductSortMetric>('revenue');
  const [importModalOpen, setImportModalOpen] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = window.localStorage.getItem('pulsebi-theme');
    if (saved) return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      window.localStorage.setItem('pulsebi-theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('pulsebi-theme', 'light');
    }
  }, [isDark]);

  // Derived bounds & options
  const dateBounds = useMemo(() => getDatasetDateBounds(records), [records]);
  const filterOptions = useMemo(() => extractFilterOptions(records), [records]);

  // Reactive filtering engine
  const filteredRecords = useMemo(() => applyFilters(records, filters), [records, filters]);
  const activeFilterCount = useMemo(
    () => countActiveFilters(filters, records),
    [filters, records],
  );

  // Computed analytics
  const kpis = useMemo(
    () => computeKPIs(filteredRecords, records, filters),
    [filteredRecords, records, filters],
  );
  const timeSeries = useMemo(
    () => computeTimeSeries(filteredRecords, granularity),
    [filteredRecords, granularity],
  );
  const topProducts = useMemo(
    () => computeTopProducts(filteredRecords, productSort, 10),
    [filteredRecords, productSort],
  );
  const categorySlices = useMemo(
    () => computeCategoryBreakdown(filteredRecords, filterOptions.categories),
    [filteredRecords, filterOptions.categories],
  );
  const regionStack = useMemo(
    () => computeRegionCategoryStack(filteredRecords),
    [filteredRecords],
  );
  const businessInsights = useMemo(
    () => computeBusinessInsights(filteredRecords),
    [filteredRecords],
  );

  // Handlers
  function handleLoadSampleData() {
    const sample = generateSampleSalesData(500);
    setRecords(sample);
    setDatasetMeta({
      name: 'Global Tech Sales (Sample)',
      sourceType: 'sample',
      rowCount: sample.length,
      skippedCount: 0,
      loadedAt: new Date().toLocaleTimeString(),
    });
    setFilters(buildInitialFilters(sample));
  }

  function handleDatasetLoaded(newRecords: SalesRecord[], meta: DatasetMeta) {
    setRecords(newRecords);
    setDatasetMeta(meta);
    setFilters(buildInitialFilters(newRecords));
  }

  function handleSelectDatePreset(preset: Exclude<DatePreset, 'custom'>) {
    const { startDate, endDate } = computePresetDateRange(preset, records);
    setFilters((prev) => ({
      ...prev,
      datePreset: preset,
      startDate,
      endDate,
    }));
    // Auto-adjust granularity for short presets for nicer UX
    if (preset === '7d' || preset === '30d') {
      setGranularity('day');
    } else if (preset === 'quarter') {
      setGranularity('week');
    } else if (preset === 'all') {
      setGranularity('month');
    }
  }

  function handleChangeCustomDate(field: 'startDate' | 'endDate', value: string) {
    setFilters((prev) => ({
      ...prev,
      datePreset: 'custom',
      [field]: value,
    }));
  }

  function toggleArrayValue(list: string[], value: string): string[] {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  }

  function handleToggleCategory(category: string) {
    setFilters((prev) => ({
      ...prev,
      categories: toggleArrayValue(prev.categories, category),
    }));
  }

  function handleToggleRegion(region: string) {
    setFilters((prev) => ({
      ...prev,
      regions: toggleArrayValue(prev.regions, region),
    }));
  }

  function handleToggleChannel(channel: string) {
    setFilters((prev) => ({
      ...prev,
      channels: toggleArrayValue(prev.channels, channel),
    }));
  }

  function handleResetFilters() {
    setFilters(buildInitialFilters(records));
    setGranularity('month');
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Header
        datasetMeta={datasetMeta}
        filteredCount={filteredRecords.length}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onOpenImport={() => setImportModalOpen(true)}
        onLoadSampleData={handleLoadSampleData}
      />

      <FilterBar
        filters={filters}
        availableCategories={filterOptions.categories}
        availableRegions={filterOptions.regions}
        availableChannels={filterOptions.channels}
        minDate={dateBounds.minDate}
        maxDate={dateBounds.maxDate}
        activeFilterCount={activeFilterCount}
        onSelectDatePreset={handleSelectDatePreset}
        onChangeCustomDate={handleChangeCustomDate}
        onToggleCategory={handleToggleCategory}
        onToggleRegion={handleToggleRegion}
        onToggleChannel={handleToggleChannel}
        onClearRegions={() => setFilters((prev) => ({ ...prev, regions: [] }))}
        onClearChannels={() => setFilters((prev) => ({ ...prev, channels: [] }))}
        onResetFilters={handleResetFilters}
      />

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <KpiCards kpis={kpis} />

        {/* Primary Charts Row */}
        <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <RevenueTrendChart
              data={timeSeries}
              granularity={granularity}
              metric={trendMetric}
              onChangeGranularity={setGranularity}
              onChangeMetric={setTrendMetric}
            />
          </div>
          <div className="xl:col-span-5">
            <TopProductsChart
              data={topProducts}
              sortBy={productSort}
              onChangeSortBy={setProductSort}
            />
          </div>
        </section>

        {/* Breakdown Charts Row */}
        <BreakdownCharts
          categorySlices={categorySlices}
          regionStackData={regionStack.data}
          stackCategories={regionStack.categories}
          allCategories={filterOptions.categories}
          selectedCategories={filters.categories}
          selectedRegions={filters.regions}
          onToggleCategory={handleToggleCategory}
          onToggleRegion={handleToggleRegion}
        />

        {/* Automated Business Insights */}
        <BusinessInsightsPanel insights={businessInsights} />

        {/* Transactions Data Explorer */}
        <TransactionsTable
          records={filteredRecords}
          searchQuery={filters.searchQuery}
          onSearchChange={(q) => setFilters((prev) => ({ ...prev, searchQuery: q }))}
        />
      </main>

      <DataImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onDatasetLoaded={handleDatasetLoaded}
        onLoadSample={handleLoadSampleData}
      />
    </div>
  );
}

export default App;
