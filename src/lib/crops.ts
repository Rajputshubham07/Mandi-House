import { MandiPriceRecord } from '@/types/mandi';
import { REFERENCE_COMMODITIES } from '@/lib/data/reference-data';

export interface CropAliasEntry {
  code: string;
  name_en: string;
  name_hi: string;
  aliases: string[];
}

export const CROP_NORMALIZATION_TABLE: CropAliasEntry[] = [
  {
    code: 'WHEAT',
    name_en: 'Wheat',
    name_hi: 'गेहूं',
    aliases: ['wheat', 'gehun', 'gehu', 'kanak', 'गेहूं', 'गेहूँ', 'गेंहू', 'cmd-wheat-001'],
  },
  {
    code: 'PADDY',
    name_en: 'Paddy / Rice',
    name_hi: 'धान (चावल)',
    aliases: ['paddy', 'rice', 'dhan', 'chawal', 'basmati', 'धान', 'चावल', 'बासमती', 'cmd-paddy-002'],
  },
  {
    code: 'SOYABEAN',
    name_en: 'Soyabean',
    name_hi: 'सोयाबीन',
    aliases: ['soyabean', 'soybean', 'soya', 'सोयाबीन', 'सोया', 'cmd-soyabean-003'],
  },
  {
    code: 'COTTON',
    name_en: 'Cotton',
    name_hi: 'कपास',
    aliases: ['cotton', 'kapas', 'narma', 'कपास', 'नरमा', 'cmd-cotton-004'],
  },
  {
    code: 'CHANA',
    name_en: 'Gram (Chana)',
    name_hi: 'चना',
    aliases: ['chana', 'gram', 'chickpea', 'bengal gram', 'चना', 'cmd-chana-005'],
  },
  {
    code: 'MUSTARD',
    name_en: 'Mustard',
    name_hi: 'सरसों',
    aliases: ['mustard', 'sarson', 'rapeseed', 'रायड़ा', 'सरसों', 'सरसो', 'cmd-mustard-006'],
  },
  {
    code: 'MAIZE',
    name_en: 'Maize',
    name_hi: 'मक्का',
    aliases: ['maize', 'corn', 'makka', 'bhutta', 'मक्का', 'मक्काई', 'cmd-maize-007'],
  },
  {
    code: 'ONION',
    name_en: 'Onion',
    name_hi: 'प्याज',
    aliases: ['onion', 'pyaaz', 'pyaz', 'kanda', 'प्याज', 'प्याज़', 'कांदा', 'cmd-onion-008'],
  },
  {
    code: 'TOMATO',
    name_en: 'Tomato',
    name_hi: 'टमाटर',
    aliases: ['tomato', 'tamatar', 'टमाटर', 'cmd-tomato-009'],
  },
  {
    code: 'POTATO',
    name_en: 'Potato',
    name_hi: 'आलू',
    aliases: ['potato', 'aloo', 'alu', 'आलू', 'cmd-potato-010'],
  },
  {
    code: 'GARLIC',
    name_en: 'Garlic',
    name_hi: 'लहसुन',
    aliases: ['garlic', 'lahsun', 'lasun', 'लहसुन', 'cmd-garlic-011'],
  },
  {
    code: 'TURMERIC',
    name_en: 'Turmeric',
    name_hi: 'हल्दी',
    aliases: ['turmeric', 'haldi', 'हल्दी', 'cmd-turmeric-012'],
  },
];

/**
 * Normalizes any Hindi, English, Hinglish, or AGMARKNET commodity string into a canonical crop code.
 * Returns null if the input cannot be matched to a known commodity.
 */
export function normalizeCropCode(rawInput: string | undefined | null): string | null {
  if (!rawInput || typeof rawInput !== 'string') return null;
  const cleaned = rawInput.trim().toLowerCase();
  if (!cleaned) return null;

  // Exact match on code or alias first
  for (const entry of CROP_NORMALIZATION_TABLE) {
    if (entry.code.toLowerCase() === cleaned) return entry.code;
    if (entry.aliases.some((alias) => alias === cleaned)) return entry.code;
  }

  // Substring match for longer phrases (e.g. "Paddy(Dhan)(Common)", "Wheat (Gehun)", "मेरे आसपास गेहूं का भाव")
  for (const entry of CROP_NORMALIZATION_TABLE) {
    if (entry.aliases.some((alias) => cleaned.includes(alias))) {
      return entry.code;
    }
  }

  // Fallback check against REFERENCE_COMMODITIES
  const ref = REFERENCE_COMMODITIES.find(
    (c) =>
      c.code.toLowerCase() === cleaned ||
      c.id.toLowerCase() === cleaned ||
      c.name_en.toLowerCase().includes(cleaned)
  );
  if (ref) return ref.code;

  return null;
}

/**
 * Checks whether a MandiPriceRecord matches a requested crop code or alias accurately.
 */
export function recordMatchesCrop(record: MandiPriceRecord, requestedCrop: string): boolean {
  const normalizedTarget = normalizeCropCode(requestedCrop);
  const normalizedRecord =
    normalizeCropCode(record.commodity_id) || normalizeCropCode(record.commodity_name);

  if (normalizedTarget && normalizedRecord) {
    return normalizedTarget === normalizedRecord;
  }

  // Fallback strict lowercase check for unmapped commodities
  const q = requestedCrop.trim().toLowerCase();
  return (
    record.commodity_id.toLowerCase() === q ||
    record.commodity_name.toLowerCase().includes(q)
  );
}

/**
 * Returns localized display name for a crop code.
 */
export function getCropDisplayName(cropCode: string, language: 'hi' | 'en' = 'en'): string {
  const normalized = normalizeCropCode(cropCode) || cropCode;
  const entry = CROP_NORMALIZATION_TABLE.find((e) => e.code === normalized);
  if (!entry) return cropCode;
  return language === 'hi' ? entry.name_hi : entry.name_en;
}
