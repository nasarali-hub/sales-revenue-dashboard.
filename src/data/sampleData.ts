import type { SalesRecord } from '../types/sales.ts';

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface CatalogProduct {
  product: string;
  category: string;
  basePrice: number;
  weight: number;
}

const SAMPLE_CATALOG: CatalogProduct[] = [
  // Cloud & AI Software (strong upward growth)
  { product: 'PulseAI Analytics Suite', category: 'Cloud & AI Software', basePrice: 1299, weight: 1.5 },
  { product: 'DataMesh Enterprise License', category: 'Cloud & AI Software', basePrice: 2450, weight: 1.2 },
  { product: 'CloudSync Pro Seat Pack', category: 'Cloud & AI Software', basePrice: 499, weight: 1.8 },
  { product: 'ZeroTrust Vault Add-on', category: 'Cloud & AI Software', basePrice: 780, weight: 1.1 },

  // Enterprise Hardware
  { product: 'EdgeCompute Node X4', category: 'Enterprise Hardware', basePrice: 1890, weight: 1.3 },
  { product: 'HyperRack Switch 48P', category: 'Enterprise Hardware', basePrice: 1420, weight: 1.0 },
  { product: 'NVMe Storage Array 16TB', category: 'Enterprise Hardware', basePrice: 2150, weight: 0.9 },
  { product: 'BioMetric Access Hub', category: 'Enterprise Hardware', basePrice: 640, weight: 1.2 },

  // Smart Devices
  { product: 'VisionTab Pro 14"', category: 'Smart Devices', basePrice: 1150, weight: 1.4 },
  { product: 'AeroBook Ultra 16"', category: 'Smart Devices', basePrice: 1680, weight: 1.1 },
  { product: 'StudioDock Thunderbolt 5', category: 'Smart Devices', basePrice: 329, weight: 1.7 },
  { product: 'NoiseShield ANC Headset', category: 'Smart Devices', basePrice: 279, weight: 1.9 },

  // Peripherals & Accessories
  { product: 'ErgoKey Mechanical Pro', category: 'Peripherals', basePrice: 189, weight: 2.0 },
  { product: 'UltraWide 38" Curved Display', category: 'Peripherals', basePrice: 899, weight: 1.2 },
  { product: 'PrecisionTrack Wireless Mouse', category: 'Peripherals', basePrice: 119, weight: 2.1 },
  { product: '4K Conference Cam AI', category: 'Peripherals', basePrice: 399, weight: 1.4 },

  // Managed Services
  { product: '24/7 SRE Priority Retainer', category: 'Managed Services', basePrice: 3200, weight: 0.7 },
  { product: 'Cloud Migration Sprint', category: 'Managed Services', basePrice: 4500, weight: 0.5 },
  { product: 'Quarterly Security Audit', category: 'Managed Services', basePrice: 1950, weight: 0.8 },
];

const REGIONS = [
  { name: 'North America', weight: 0.38 },
  { name: 'Europe', weight: 0.28 },
  { name: 'Asia Pacific', weight: 0.22 },
  { name: 'Latin America', weight: 0.12 },
];

const CHANNELS = [
  { name: 'Direct Online', weight: 0.38 },
  { name: 'Enterprise Sales', weight: 0.30 },
  { name: 'Retail Partner', weight: 0.18 },
  { name: 'Marketplace', weight: 0.14 },
];

function pickWeighted<T extends { weight: number }>(items: T[], rand: () => number): T {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let target = rand() * total;
  for (const item of items) {
    target -= item.weight;
    if (target <= 0) return item;
  }
  return items[items.length - 1];
}

function toIsoDateUTC(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * Generates a realistic 500-row sales dataset spanning 12 months
 * from 2025-12-01 through 2026-11-30 with seasonality & growth dynamics.
 */
export function generateSampleSalesData(rowCount = 500, seed = 20261130): SalesRecord[] {
  const rand = createSeededRandom(seed);
  const startMs = Date.UTC(2025, 11, 1); // 2025-12-01
  const endMs = Date.UTC(2026, 10, 30); // 2026-11-30
  const totalDays = Math.round((endMs - startMs) / 86_400_000);

  const records: SalesRecord[] = [];

  for (let i = 0; i < rowCount; i++) {
    // Slight recency skew + Q4 peak weighting
    const rawProgress = Math.pow(rand(), 0.92);
    const dayOffset = Math.min(totalDays, Math.floor(rawProgress * (totalDays + 1)));
    const recordMs = startMs + dayOffset * 86_400_000;
    const dateStr = toIsoDateUTC(recordMs);

    const monthProgress = dayOffset / totalDays; // 0 -> 1 over the 12 months
    // Bias Cloud & AI Software higher in later months for realistic growth
    const weightedCatalog = SAMPLE_CATALOG.map((item) => {
      if (item.category === 'Cloud & AI Software') {
        return { ...item, weight: item.weight * (0.65 + monthProgress * 1.35) };
      }
      if (item.category === 'Managed Services') {
        return { ...item, weight: item.weight * (0.85 + monthProgress * 0.65) };
      }
      return item;
    });

    const chosenProduct = pickWeighted(weightedCatalog, rand);
    const chosenRegion = pickWeighted(REGIONS, rand);
    const chosenChannel = pickWeighted(CHANNELS, rand);

    // Seasonal demand multiplier (Nov/Dec/Sep higher)
    const month = new Date(recordMs).getUTCMonth(); // 0-11
    const seasonalBoost = month === 10 || month === 11 ? 1.35 : month === 8 ? 1.2 : 1.0;

    // Units sold depends on price tier
    const maxUnits =
      chosenProduct.basePrice > 2000
        ? 6
        : chosenProduct.basePrice > 1000
          ? 12
          : chosenProduct.basePrice > 400
            ? 20
            : 34;

    const unitsSold = Math.max(
      1,
      Math.round((1 + rand() * maxUnits) * seasonalBoost * (chosenChannel.name === 'Enterprise Sales' ? 1.25 : 0.95)),
    );

    // Slight +/- 7% price variation (volume discounts / regional pricing)
    const discountFactor = 0.93 + rand() * 0.14;
    const unitPrice = Math.round(chosenProduct.basePrice * discountFactor * 100) / 100;
    const revenue = Math.round(unitsSold * unitPrice * 100) / 100;

    records.push({
      id: `TXN-${String(10001 + i)}`,
      date: dateStr,
      product: chosenProduct.product,
      category: chosenProduct.category,
      region: chosenRegion.name,
      channel: chosenChannel.name,
      unitsSold,
      unitPrice,
      revenue,
    });
  }

  // Sort chronological descending for table readability, analytics sorts as needed
  records.sort((a, b) => b.date.localeCompare(a.date));
  return records;
}

/**
 * Generates a richer enterprise dataset for the simulated PostgreSQL / MySQL connection.
 */
export function generateSqlDatabaseDataset(engine: 'postgres' | 'mysql'): SalesRecord[] {
  const seed = engine === 'postgres' ? 88442211 : 77331199;
  const rows = generateSampleSalesData(650, seed);
  const prefix = engine === 'postgres' ? 'PG' : 'MY';
  return rows.map((row, idx) => ({
    ...row,
    id: `${prefix}-${String(50001 + idx)}`,
    // Slightly scale enterprise order sizes
    unitsSold: row.unitsSold + (idx % 3),
    revenue: Math.round((row.unitsSold + (idx % 3)) * row.unitPrice * 100) / 100,
  }));
}
