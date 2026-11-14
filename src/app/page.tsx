'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from '@/components/common/navbar';
import { MandiFilterBar } from '@/components/mandi/mandi-filter-bar';
import { MandiPriceCards } from '@/components/mandi/mandi-price-cards';
import { PriceHistoryChart } from '@/components/mandi/price-history-chart';
import { DynamicMandiMap } from '@/components/maps/dynamic-mandi-map';
import { useLanguage } from '@/components/common/language-context';
import { MandiPriceRecord, HistoricalPricePoint } from '@/types/mandi';
import {
  ShieldCheck,
  TrendingUp,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Info,
  Layers,
  Sparkles,
  KeyRound,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';

export default function MandiIntelligencePage() {
  const { language, t } = useLanguage();

  // Filter states
  const [selectedState, setSelectedState] = useState<string>('ALL');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('ALL');
  const [selectedCommodity, setSelectedCommodity] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('modal_price_desc');
  const [page, setPage] = useState<number>(1);
  const limit = 9;

  // Data states
  const [records, setRecords] = useState<MandiPriceRecord[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [filterOptions, setFilterOptions] = useState<{
    states: string[];
    districts: Record<string, string[]>;
    commodities: { code: string; name_en: string; name_hi: string; category: string }[];
  }>({
    states: [],
    districts: {},
    commodities: [],
  });
  const [dataFreshness, setDataFreshness] = useState<{
    lastUpdated: string;
    sourceLabel: string;
    isLive: boolean;
  }>({
    lastUpdated: '',
    sourceLabel: 'AGMARKNET (data.gov.in) Resource #9ef84268-d588-465a-a308-a864a43d0070',
    isLive: false,
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [showSetupModal, setShowSetupModal] = useState<boolean>(false);

  // Selected item for Historical Chart & Map Highlight
  const [selectedRecordForChart, setSelectedRecordForChart] = useState<MandiPriceRecord | null>(null);
  const [historicalData, setHistoricalData] = useState<HistoricalPricePoint[]>([]);
  const [activeTab, setActiveTab] = useState<'cards' | 'map'>('cards');

  // Fetch Mandi records from the API route
  const loadMandiData = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedState && selectedState !== 'ALL') params.set('state', selectedState);
      if (selectedDistrict && selectedDistrict !== 'ALL') params.set('district', selectedDistrict);
      if (selectedCommodity && selectedCommodity !== 'ALL') params.set('commodity', selectedCommodity);
      if (searchQuery) params.set('search', searchQuery);
      params.set('sortBy', sortBy);
      params.set('page', String(page));
      params.set('limit', String(limit));

      const res = await fetch(`/api/mandi?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setRecords(data.records);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setFilterOptions(data.filterOptions);
        setDataFreshness(data.dataFreshness);

        // Auto-select first record for chart if none selected
        if (!selectedRecordForChart && data.records.length > 0) {
          setSelectedRecordForChart(data.records[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load mandi records:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedState, selectedDistrict, selectedCommodity, searchQuery, sortBy, page, limit]);

  useEffect(() => {
    loadMandiData();
  }, [loadMandiData]);

  // Fetch historical trend points when a mandi/commodity is selected
  useEffect(() => {
    if (!selectedRecordForChart) return;
    const fetchHistory = async () => {
      try {
        const res = await fetch(
          `/api/prices/history?commodity=${selectedRecordForChart.commodity_id}&mandi=${selectedRecordForChart.mandi_id}`
        );
        const data = await res.json();
        if (data.success) {
          setHistoricalData(data.points);
        }
      } catch (err) {
        console.error('Failed to load historical trend:', err);
      }
    };
    fetchHistory();
  }, [selectedRecordForChart]);

  const handleResetFilters = () => {
    setSelectedState('ALL');
    setSelectedDistrict('ALL');
    setSelectedCommodity('ALL');
    setSearchQuery('');
    setSortBy('modal_price_desc');
    setPage(1);
  };

  const handleStateChange = (state: string) => {
    setSelectedState(state);
    setSelectedDistrict('ALL');
    setPage(1);
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50/70">
      
      {/* Top Navigation */}
      <Navbar
        onSyncRefresh={loadMandiData}
        isSyncing={isSyncing}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Government Data Provenance Header */}
        <section className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-green-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 -mt-12 -mr-12 w-64 h-64 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
          
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-emerald-200 border border-white/15 backdrop-blur-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-300" />
                <span>Ministry of Agriculture & Farmers Welfare • AGMARKNET</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black font-serif tracking-tight text-white">
                {language === 'hi'
                  ? 'भारत सरकार आधिकारिक कृषि उपज मंडी भाव पोर्टल'
                  : 'Official Government Agricultural Market Intelligence'}
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                {language === 'hi'
                  ? 'data.gov.in (Resource ID: 9ef84268) से प्राप्त वास्तविक दैनिक मंडी भाव, न्यूनतम-अधिकतम फैलाव और आवक मात्रा का पारदर्शी विश्लेषण।'
                  : 'Real-time verified APMC market prices, modal quotes, and daily volume arrivals directly powered by the Open Government Data (OGD) platform.'}
              </p>
            </div>

            {/* Provenance Card & Setup Instructions Trigger */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-200">
                  <span className={`w-2.5 h-2.5 rounded-full ${dataFreshness.isLive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                  <span>{dataFreshness.isLive ? 'Live API Connected' : 'Verified APMC Baseline'}</span>
                </div>
                <div className="text-[11px] text-emerald-100 font-mono">
                  OGD Resource #9ef84268-d588-465a
                </div>
              </div>

              <button
                onClick={() => setShowSetupModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white text-emerald-950 hover:bg-emerald-50 transition-all shadow-sm flex-shrink-0 active:scale-95"
              >
                <KeyRound className="w-3.5 h-3.5 text-emerald-700" />
                <span>API Setup Guide</span>
              </button>
            </div>
          </div>
        </section>

        {/* Filter Bar Component */}
        <section>
          <MandiFilterBar
            states={filterOptions.states}
            districtMap={filterOptions.districts}
            commodities={filterOptions.commodities}
            selectedState={selectedState}
            selectedDistrict={selectedDistrict}
            selectedCommodity={selectedCommodity}
            searchQuery={searchQuery}
            sortBy={sortBy}
            onStateChange={handleStateChange}
            onDistrictChange={(d) => { setSelectedDistrict(d); setPage(1); }}
            onCommodityChange={(c) => { setSelectedCommodity(c); setPage(1); }}
            onSearchChange={(q) => { setSearchQuery(q); setPage(1); }}
            onSortChange={(s) => { setSortBy(s); setPage(1); }}
            onReset={handleResetFilters}
          />
        </section>

        {/* View Switcher Tabs (Price Cards vs Geographic Map) */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2 bg-stone-200/80 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('cards')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'cards'
                  ? 'bg-white text-emerald-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{language === 'hi' ? 'मंडी कार्ड्स' : 'Price Cards'} ({total})</span>
            </button>

            <button
              onClick={() => setActiveTab('map')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'map'
                  ? 'bg-white text-emerald-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{language === 'hi' ? 'भौगोलिक नक्शा' : 'Mandi Map'}</span>
            </button>
          </div>

          <span className="text-xs text-stone-500 font-medium hidden sm:inline">
            {t('pagination.showing')} <b>{records.length}</b> {t('pagination.of')} <b>{total}</b> {t('pagination.records')}
          </span>
        </div>

        {/* Main Display: Cards or Map */}
        {activeTab === 'cards' ? (
          <section className="space-y-6">
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-64 bg-white border border-stone-200 rounded-2xl animate-pulse p-6" />
                ))}
              </div>
            ) : (
              <MandiPriceCards
                records={records}
                onSelectMandiForChart={(r) => {
                  setSelectedRecordForChart(r);
                  // Scroll smoothly to chart
                  const chartEl = document.getElementById('historical-chart-section');
                  if (chartEl) chartEl.scrollIntoView({ behavior: 'smooth' });
                }}
                onSelectMandiForMap={(r) => {
                  setSelectedRecordForChart(r);
                  setActiveTab('map');
                }}
              />
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between bg-white border border-stone-200 rounded-2xl px-6 py-4 shadow-sm">
                <span className="text-xs font-medium text-stone-600">
                  Page <b>{page}</b> of <b>{totalPages}</b>
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>{t('pagination.prev')}</span>
                  </button>

                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                  >
                    <span>{t('pagination.next')}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : (
          <section className="bg-white border border-emerald-900/10 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-stone-900">{t('map.title')}</h3>
                <p className="text-xs text-stone-500">{t('map.hint')}</p>
              </div>
            </div>

            <div className="h-[480px] w-full">
              <DynamicMandiMap
                records={records}
                selectedMandiId={selectedRecordForChart?.mandi_id}
                onMarkerClick={(r) => setSelectedRecordForChart(r)}
              />
            </div>
          </section>
        )}

        {/* Historical Price Chart Section */}
        {selectedRecordForChart && (
          <section id="historical-chart-section" className="pt-2">
            <PriceHistoryChart
              data={historicalData}
              commodityName={selectedRecordForChart.commodity_name}
              mandiName={selectedRecordForChart.mandi_name}
            />
          </section>
        )}

      </main>

      {/* Setup Instructions & API Key Guide Modal */}
      {showSetupModal && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-5 animate-scaleUp">
            
            <div className="flex items-start justify-between border-b border-stone-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-stone-900">
                    Official data.gov.in Integration Setup
                  </h3>
                  <p className="text-xs text-stone-500">
                    Connect official AGMARKNET Resource #9ef84268-d588-465a-a308-a864a43d0070
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowSetupModal(false)}
                className="text-stone-400 hover:text-stone-600 text-xl font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-stone-600 leading-relaxed">
              <p>
                To stream live mandi quotations directly from the Open Government Data (OGD) platform:
              </p>

              <ol className="list-decimal list-inside space-y-2 pl-2">
                <li>
                  Register and obtain a free API key at{' '}
                  <a
                    href="https://data.gov.in/"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-emerald-700 underline"
                  >
                    https://data.gov.in/
                  </a>
                </li>
                <li>
                  Open your local environment configuration file:
                  <code className="block bg-stone-100 text-stone-800 p-2 rounded-lg font-mono text-xs my-1 border border-stone-200">
                    .env.local
                  </code>
                </li>
                <li>
                  Assign your API key to:
                  <code className="block bg-stone-100 text-emerald-800 p-2 rounded-lg font-mono text-xs my-1 border border-stone-200">
                    DATA_GOV_IN_API_KEY=your_actual_api_key_here
                  </code>
                </li>
                <li>
                  Restart your Next.js server (<code className="font-mono text-xs">npm run dev</code>) or click the <b>Sync</b> button in the header.
                </li>
              </ol>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>Resilient Baseline Fallback Active</span>
                </div>
                <p>
                  Until your live key is supplied, KisanMitra automatically serves authentic verified AGMARKNET APMC bulletins with zero hallucination.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowSetupModal(false)}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900 transition-all shadow-sm"
              >
                Got It
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-stone-200 bg-white py-6 mt-12 text-center text-xs text-stone-500">
        <div className="max-w-7xl mx-auto px-4 space-y-1">
          <p className="font-semibold text-stone-700">
            KisanMitra AI • Smart Markets. Better Decisions. Stronger Farmers.
          </p>
          <p className="text-[11px] text-stone-400">
            Official Data Source: Directorate of Marketing & Inspection (DMI), Ministry of Agriculture & Farmers Welfare, Government of India.
          </p>
        </div>
      </footer>

    </div>
  );
}
