import { z } from 'zod';

/**
 * Raw record format as delivered by data.gov.in
 * Resource ID: 9ef84268-d588-465a-a308-a864a43d0070
 */
export const DataGovInRawRecordSchema = z.object({
  state: z.string().trim().min(1),
  district: z.string().trim().min(1),
  market: z.string().trim().min(1),
  commodity: z.string().trim().min(1),
  variety: z.string().trim().default('Standard'),
  arrival_date: z.string().trim().min(1),
  min_price: z.union([z.string(), z.number()]),
  max_price: z.union([z.string(), z.number()]),
  modal_price: z.union([z.string(), z.number()]),
  arrival_quantity: z.union([z.string(), z.number()]).optional().nullable(),
});

export const DataGovInApiResponseSchema = z.object({
  status: z.string().optional(),
  message: z.string().optional(),
  total: z.number().optional(),
  count: z.number().optional(),
  limit: z.union([z.string(), z.number()]).optional(),
  offset: z.union([z.string(), z.number()]).optional(),
  records: z.array(z.record(z.any())).default([]),
});

/**
 * Normalized internal Mandi Price format
 */
export const NormalizedMandiPriceSchema = z.object({
  state: z.string().min(1),
  district: z.string().min(1),
  market: z.string().min(1),
  commodity: z.string().min(1),
  variety: z.string().default('Standard'),
  grade: z.string().default('FAQ'),
  arrival_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid ISO date'),
  min_price_inr: z.number().nonnegative(),
  max_price_inr: z.number().nonnegative(),
  modal_price_inr: z.number().nonnegative(),
  arrival_tonnes: z.number().nonnegative().default(0),
  price_unit: z.literal('Rs/Quintal').default('Rs/Quintal'),
  source: z.enum(['agmarknet', 'ceda', 'enam', 'tridge', 'demo']).default('agmarknet'),
});

export type NormalizedMandiPrice = z.infer<typeof NormalizedMandiPriceSchema>;

/**
 * Helper to safely parse dates from DD/MM/YYYY or YYYY-MM-DD to ISO YYYY-MM-DD
 */
export function normalizeDate(dateStr: string): string | null {
  if (!dateStr) return null;
  const cleanStr = dateStr.trim();

  // If already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleanStr)) {
    return cleanStr;
  }

  // If DD/MM/YYYY or DD-MM-YYYY
  const parts = cleanStr.split(/[\/\-]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      // YYYY/MM/DD
      const year = parts[0];
      const month = parts[1].padStart(2, '0');
      const day = parts[2].padStart(2, '0');
      return `${year}-${month}-${day}`;
    } else {
      // DD/MM/YYYY
      const day = parts[0].padStart(2, '0');
      const month = parts[1].padStart(2, '0');
      const year = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
      return `${year}-${month}-${day}`;
    }
  }

  // Fallback to Date parser
  const parsed = new Date(cleanStr);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split('T')[0];
  }

  return null;
}

/**
 * Parse numeric values safely from strings like "2,450.00" or numbers
 */
export function parseNumericPrice(val: unknown): number {
  if (typeof val === 'number') return isNaN(val) ? 0 : Math.max(0, val);
  if (typeof val === 'string') {
    const cleaned = val.replace(/,/g, '').trim();
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : Math.max(0, num);
  }
  return 0;
}

/**
 * Validates and normalizes a single raw record from data.gov.in
 */
export function normalizeGovRecord(raw: unknown): NormalizedMandiPrice | null {
  const result = DataGovInRawRecordSchema.safeParse(raw);
  if (!result.success) {
    return null;
  }

  const data = result.data;
  const isoDate = normalizeDate(data.arrival_date);
  if (!isoDate) return null;

  const minPrice = parseNumericPrice(data.min_price);
  const maxPrice = parseNumericPrice(data.max_price);
  let modalPrice = parseNumericPrice(data.modal_price);

  // If modal price is 0 but min/max exist, calculate average
  if (modalPrice === 0 && minPrice > 0 && maxPrice > 0) {
    modalPrice = Math.round((minPrice + maxPrice) / 2);
  }

  // Ensure modal price is bounded between min and max
  const boundedMin = Math.min(minPrice, maxPrice, modalPrice);
  const boundedMax = Math.max(minPrice, maxPrice, modalPrice);
  const boundedModal = Math.max(boundedMin, Math.min(modalPrice, boundedMax));

  // Discard anomalous zero-price entries
  if (boundedModal <= 0) return null;

  const arrivalQty = parseNumericPrice(data.arrival_quantity);

  return {
    state: data.state,
    district: data.district,
    market: data.market,
    commodity: data.commodity,
    variety: data.variety || 'Standard',
    grade: 'FAQ',
    arrival_date: isoDate,
    min_price_inr: boundedMin,
    max_price_inr: boundedMax,
    modal_price_inr: boundedModal,
    arrival_tonnes: arrivalQty,
    price_unit: 'Rs/Quintal',
    source: 'agmarknet',
  };
}

