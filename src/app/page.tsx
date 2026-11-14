'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from '@/components/common/navbar';
import { MandiFilterBar } from '@/components/mandi/mandi-filter-bar';
import { MandiPriceCards } from '@/components/mandi/mandi-price-cards';
import { PriceHistoryChart } from '@/components/mandi/price-history-chart';
import { DynamicMandiMap } from '@/components/maps/dynamic-mandi-map';
import { SmartAdvisorCalculator } from '@/components/advisor/smart-advisor-calculator';
import { PriceForecastCard } from '@/components/forecast/price-forecast-card';
import { AdvisorChat } from '@/components/ai/advisor-chat';
import { useLanguage } from '@/components/common/language-context';
import { MandiPriceRecord, HistoricalPricePoint } from '@/types/mandi';
import { SmartRecommendationResult } from '@/types/advisor';
import {
  ShieldCheck,
  TrendingUp,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sparkles,
  KeyRound,
  Calculator,
  Bot,
  Wheat,
} from 'lucide-react';

export default function MandiIntelligencePage() {
  const { language, t } = useLanguage();

  // Active top-level module view
  const [activeModule, setActiveModule] = useState<'explorer' | 'advisor' | 'forecast' | 'assistant'>('advisor');

  // Filter states for Explorer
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

  // Grounding Context from Advisor Calculator to AI Chat
  const [activeRecommendation, setActiveRecommendation] = useState<SmartRecommendationResult | null>(null);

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
                <span>AGMARKNET (data.gov.in) Verified • Part 2 AI Decision Engine</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black font-serif tracking-tight text-white">
                {language === 'hi'
                  ? 'किसानमित्र AI — स्मार्ट मंडियां, बेहतर निर्णय, मजबूत किसान'
                  : 'KisanMitra AI — Smart Markets. Better Decisions. Stronger Farmers.'}
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                {language === 'hi'
                  ? 'सत्यापित सरकारी मंडी भाव, डीजल-भाड़ा काटकर शुद्ध लाभ की गणना, 3 व 7 दिवसीय वैज्ञानिक पूर्वानुमान और AI किसान सलाहकार।'
                  : 'Verified APMC mandi rates, deterministic transport & net profit calculations, walk-forward validated price forecasting, and conversational AI.'}
              </p>
            </div>

            {/* Quick Actions & Live Status */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/20 flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-200">
                  <span className={`w-2.5 h-2.5 rounded-full ${dataFreshness.isLive ? 'bg-emerald-400 animate-pulse' : 'bg-emerald-400'}`} />
                  <span>AGMARKNET Connected</span>
                </div>
                <div className="text-[11px] text-emerald-100 font-mono">
                  Deterministic Math Engine
                </div>
              </div>

              <button
                onClick={() => setShowSetupModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white text-emerald-950 hover:bg-emerald-50 transition-all shadow-sm flex-shrink-0 active:scale-95"
              >
                <KeyRound className="w-3.5 h-3.5 text-emerald-700" />
                <span>API Keys</span>
              </button>
            </div>
          </div>
        </section>

        {/* Feature Navigation Switcher Tabs */}
        <section className="bg-white border border-emerald-900/10 rounded-2xl p-1.5 shadow-sm">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
            
            <button
              onClick={() => setActiveModule('advisor')}
              className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeModule === 'advisor'
                  ? 'bg-emerald-700 text-white shadow-md shadow-emerald-700/20'
                  : 'text-stone-700 hover:bg-stone-50'
              }`}
            >
              <Calculator className="w-4 h-4" />
              <span>{language === 'hi' ? 'शुद्ध मुनाफा सलाहकार' : 'Net Profit Advisor'}</span>
            </button>

            <button
              onClick={() => setActiveModule('forecast')}
              className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeModule === 'forecast'
                  ? 'bg-emerald-700 text-white shadow-md shadow-emerald-700/20'
                  : 'text-stone-700 hover:bg-stone-50'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>{language === 'hi' ? 'मूल्य पूर्वानुमान' : 'Price Forecasting'}</span>
            </button>

            <button
              onClick={() => setActiveModule('assistant')}
              className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeModule === 'assistant'
                  ? 'bg-emerald-700 text-white shadow-md shadow-emerald-700/20'
                  : 'text-stone-700 hover:bg-stone-50'
              }`}
            >
              <Bot className="w-4 h-4" />
              <span>{language === 'hi' ? 'AI किसान सलाहकार' : 'AI Assistant'}</span>
            </button>

            <button
              onClick={() => setActiveModule('explorer')}
              className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeModule === 'explorer'
                  ? 'bg-emerald-700 text-white shadow-md shadow-emerald-700/20'
                  : 'text-stone-700 hover:bg-stone-50'
              }`}
            >
              <Wheat className="w-4 h-4" />
              <span>{language === 'hi' ? 'मंडी भाव व नक्शा' : 'Mandi Explorer & Map'}</span>
            </button>

          </div>
        </section>

        {/* MODULE 1: SMART ADVISOR & NET EARNINGS CALCULATOR */}
        {activeModule === 'advisor' && (
          <section className="space-y-6">
            <SmartAdvisorCalculator
              onRecommendationCalculated={(res) => setActiveRecommendation(res)}
            />

            {/* AI Context Integration Prompt Banner */}
            <div className="bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200 rounded-3xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-600 text-white shadow-sm">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-emerald-950">
                    {language === 'hi' ? 'गणना के बारे में AI सलाहकार से चर्चा करें' : 'Discuss Calculation with AI Assistant'}
                  </h4>
                  <p className="text-xs text-emerald-800/80">
                    {language === 'hi'
                      ? 'AI आपकी गणना से सीधे जुड़ा है। बोलकर या लिखकर पूछें कि क्या आज बेचना सही रहेगा।'
                      : 'Grounded on this exact calculation. Ask voice or text questions about transport trade-offs.'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setActiveModule('assistant')}
                className="px-4 py-2 bg-emerald-800 text-white hover:bg-emerald-900 rounded-xl text-xs font-bold transition-all shadow-sm flex-shrink-0"
              >
                {language === 'hi' ? 'AI से बात करें →' : 'Chat with AI →'}
              </button>
            </div>
          </section>
        )}

        {/* MODULE 2: PRICE FORECASTING & BACKTESTING */}
        {activeModule === 'forecast' && (
          <section className="space-y-6">
            <PriceForecastCard />
          </section>
        )}

        {/* MODULE 3: AI CONVERSATIONAL VOICE ASSISTANT */}
        {activeModule === 'assistant' && (
          <section className="max-w-3xl mx-auto">
            <AdvisorChat currentRecommendation={activeRecommendation} />
          </section>
        )}

        {/* MODULE 4: MANDI EXPLORER (PART 1) */}
        {activeModule === 'explorer' && (
          <section className="space-y-6">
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
                    Configuration & API Keys Guide
                  </h3>
                  <p className="text-xs text-stone-500">
                    AGMARKNET, Supabase & Google Gemini API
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
              <ol className="list-decimal list-inside space-y-2 pl-2">
                <li>
                  <b>data.gov.in API Key:</b> Set <code className="bg-stone-100 p-1 rounded font-mono text-xs">DATA_GOV_IN_API_KEY</code> in <code className="bg-stone-100 p-1 rounded font-mono text-xs">.env.local</code>.
                </li>
                <li>
                  <b>Google Gemini API Key:</b> Set <code className="bg-stone-100 p-1 rounded font-mono text-xs">GEMINI_API_KEY</code> in <code className="bg-stone-100 p-1 rounded font-mono text-xs">.env.local</code> for real-time generative conversational assistance.
                </li>
                <li>
                  <b>Supabase Configuration:</b> Configure <code className="bg-stone-100 p-1 rounded font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and <code className="bg-stone-100 p-1 rounded font-mono text-xs">SUPABASE_SERVICE_ROLE_KEY</code>.
                </li>
              </ol>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowSetupModal(false)}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900 transition-all shadow-sm"
              >
                Done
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
