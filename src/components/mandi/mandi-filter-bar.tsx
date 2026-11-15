'use client';

import React from 'react';
import { useLanguage } from '../common/language-context';
import { Search, Filter, ArrowUpDown, X, MapPin, Wheat } from 'lucide-react';

interface FilterBarProps {
  states: string[];
  districtMap: Record<string, string[]>;
  commodities: { code: string; name_en: string; name_hi: string; category: string }[];
  selectedState: string;
  selectedDistrict: string;
  selectedCommodity: string;
  searchQuery: string;
  sortBy: string;
  onStateChange: (state: string) => void;
  onDistrictChange: (district: string) => void;
  onCommodityChange: (commodity: string) => void;
  onSearchChange: (query: string) => void;
  onSortChange: (sort: string) => void;
  onReset: () => void;
}

export const MandiFilterBar: React.FC<FilterBarProps> = ({
  states = [],
  districtMap = {},
  commodities = [],
  selectedState,
  selectedDistrict,
  selectedCommodity,
  searchQuery,
  sortBy,
  onStateChange,
  onDistrictChange,
  onCommodityChange,
  onSearchChange,
  onSortChange,
  onReset,
}) => {
  const { language, t } = useLanguage();

  const availableDistricts = selectedState && selectedState !== 'ALL'
    ? districtMap[selectedState] || []
    : [];

  const isFiltered =
    (selectedState && selectedState !== 'ALL') ||
    (selectedDistrict && selectedDistrict !== 'ALL') ||
    (selectedCommodity && selectedCommodity !== 'ALL') ||
    searchQuery.trim().length > 0;

  // Popular quick crops for 1-tap filtering
  const popularCrops = [
    { code: 'ALL', en: 'All Crops', hi: 'सभी फ़सलें' },
    { code: 'WHEAT', en: 'Wheat', hi: 'गेहूं' },
    { code: 'SOYABEAN', en: 'Soyabean', hi: 'सोयाबीन' },
    { code: 'ONION', en: 'Onion', hi: 'प्याज' },
    { code: 'PADDY', en: 'Paddy', hi: 'धान' },
    { code: 'CHANA', en: 'Chana', hi: 'चना' },
    { code: 'GARLIC', en: 'Garlic', hi: 'लहसुन' },
    { code: 'COTTON', en: 'Cotton', hi: 'कपास' },
  ];

  return (
    <div className="bg-white border border-emerald-900/10 rounded-2xl p-5 shadow-sm space-y-4">
      
      {/* Top Row: Quick Crop Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <span className="text-xs font-bold text-stone-500 uppercase tracking-wider flex-shrink-0 flex items-center gap-1 mr-1">
          <Wheat className="w-3.5 h-3.5 text-emerald-600" />
          {t('filter.commodity')}:
        </span>
        {popularCrops.map((crop) => {
          const isSelected = selectedCommodity === crop.code;
          return (
            <button
              key={crop.code}
              onClick={() => onCommodityChange(crop.code)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                isSelected
                  ? 'bg-emerald-700 text-white shadow-sm ring-2 ring-emerald-600/30'
                  : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-200/60'
              }`}
            >
              {language === 'hi' ? crop.hi : crop.en}
            </button>
          );
        })}
      </div>

      {/* Main Filter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-2 border-t border-stone-100">
        
        {/* Search Input */}
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('filter.search_placeholder')}
            className="w-full pl-9 pr-8 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* State Selector */}
        <div className="lg:col-span-3">
          <div className="relative">
            <select
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value)}
              className="w-full py-2.5 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white appearance-none cursor-pointer"
            >
              <option value="ALL">{t('filter.all_states')}</option>
              {states.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <MapPin className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* District Selector (Cascades on state) */}
        <div className="lg:col-span-3">
          <select
            value={selectedDistrict}
            onChange={(e) => onDistrictChange(e.target.value)}
            disabled={!selectedState || selectedState === 'ALL'}
            className="w-full py-2.5 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <option value="ALL">{t('filter.all_districts')}</option>
            {availableDistricts.map((dst) => (
              <option key={dst} value={dst}>
                {dst}
              </option>
            ))}
          </select>
        </div>

        {/* Sort Selector */}
        <div className="lg:col-span-2">
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              className="w-full py-2.5 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white appearance-none cursor-pointer"
            >
              <option value="modal_price_desc">{t('filter.sort_price_desc')}</option>
              <option value="modal_price_asc">{t('filter.sort_price_asc')}</option>
              <option value="arrival_desc">{t('filter.sort_arrival_desc')}</option>
              <option value="date_desc">{t('filter.sort_date_desc')}</option>
            </select>
            <ArrowUpDown className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

      </div>

      {/* Reset Active Filters Pill */}
      {isFiltered && (
        <div className="flex items-center justify-between pt-1 text-xs text-stone-500">
          <div className="flex items-center gap-1.5 font-medium text-emerald-800">
            <Filter className="w-3.5 h-3.5 text-emerald-600" />
            <span>Active filters applied</span>
          </div>
          <button
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-bold text-red-600 hover:text-red-700 underline"
          >
            Reset all filters
          </button>
        </div>
      )}

    </div>
  );
};

