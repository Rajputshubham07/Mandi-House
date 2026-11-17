'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/common/navbar';
import { SmartAdvisorCalculator } from '@/components/advisor/smart-advisor-calculator';
import { MandiFilterBar } from '@/components/mandi/mandi-filter-bar';
import { MandiPriceCards } from '@/components/mandi/mandi-price-cards';
import { PriceHistoryChart } from '@/components/mandi/price-history-chart';
import { DynamicMandiMap } from '@/components/maps/dynamic-mandi-map';
import { ProduceListingFeed } from '@/components/marketplace/produce-listing-feed';
import { BuyerRequirementsBoard } from '@/components/marketplace/buyer-requirements-board';
import { AdvisorChat } from '@/components/ai/advisor-chat';
import { AdminDashboardView } from '@/components/admin/admin-dashboard-view';
import { useLanguage } from '@/components/common/language-context';
import { MandiPriceRecord, HistoricalPricePoint } from '@/types/mandi';
import { SmartRecommendationResult, SelectedFarmerLocation } from '@/types/advisor';
import {
  TrendingUp,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Calculator,
  Bot,
  Wheat,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Truck,
  Fuel,
  Coins,
  Store,
  Database,
  ExternalLink,
  Layers,
  Sparkles,
} from 'lucide-react';

export default function MandiHouseHomePage() {
  const { language, t } = useLanguage();

  // Active section for navbar highlighting
  const [activeSection, setActiveSection] = useState<string>('home');

  // Grounding Context & Location passed from Calculator to AI Assistant
  const [activeRecommendation, setActiveRecommendation] = useState<SmartRecommendationResult | null>(null);
  const [selectedFarmerLocation, setSelectedFarmerLocation] = useState<SelectedFarmerLocation | null>(null);
  const [searchRadiusKm, setSearchRadiusKm] = useState<number>(100);

  // Marketplace sub-tab
  const [marketplaceTab, setMarketplaceTab] = useState<'listings' | 'demands'>('listings');

  // Mandi Price Intelligence (Part 1) Filter states
  const [selectedState, setSelectedState] = useState<string>('ALL');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('ALL');
  const [selectedCommodity, setSelectedCommodity] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('modal_price_desc');
  const [page, setPage] = useState<number>(1);
  const limit = 6;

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
    sourceLabel: 'AGMARKNET (data.gov.in) Resource #9ef84268',
    isLive: false,
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedRecordForChart, setSelectedRecordForChart] = useState<MandiPriceRecord | null>(null);
  const [historicalData, setHistoricalData] = useState<HistoricalPricePoint[]>([]);
  const [explorerViewMode, setExplorerViewMode] = useState<'cards' | 'map'>('cards');

  // Admin view toggle (kept in secondary footer, not cluttering farmer homepage)
  const [showAdminPanel, setShowAdminPanel] = useState<boolean>(false);

  // Load Mandi Price Records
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

  // Load historical trend points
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

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF9] text-[#172B24]">
      
      {/* 1. Header Navigation */}
      <Navbar
        activeSection={activeSection}
        onNavigateSection={(sec) => setActiveSection(sec)}
      />

      {/* 2. Hero Section */}
      <section className="bg-gradient-to-b from-white via-[#F8FAF9] to-[#F8FAF9] border-b border-[#087F5B]/10 pt-10 pb-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Hero Content */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Trust Badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold bg-[#E6F4EA] text-[#064E3B] border border-[#087F5B]/20">
                <ShieldCheck className="w-4 h-4 text-[#087F5B]" />
                <span>
                  {language === 'hi'
                    ? 'सत्यापित सरकारी मंडी भाव (data.gov.in) • पारदर्शी गणना'
                    : 'AGMARKNET Government Price Data • Transparent Net Profit'}
                </span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#064E3B] tracking-tight leading-[1.15]">
                {t('hero.title')}
              </h1>

              {/* Subheading */}
              <p className="text-base sm:text-lg text-[#64748B] leading-relaxed max-w-2xl">
                {t('hero.subtitle')}
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                <button
                  onClick={() => scrollToSection('calculator')}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-black bg-[#087F5B] hover:bg-[#064E3B] text-white transition-all shadow-md shadow-[#087F5B]/25 active:scale-95"
                >
                  <Calculator className="w-4 h-4 text-[#E9B44C]" />
                  <span>{t('hero.cta_calculator')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => scrollToSection('market-prices')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold bg-white hover:bg-stone-50 text-[#172B24] border border-stone-300 transition-all shadow-sm active:scale-95"
                >
                  <TrendingUp className="w-4 h-4 text-[#087F5B]" />
                  <span>{t('hero.cta_prices')}</span>
                </button>
              </div>

              {/* 3 Core Value Props */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 border-t border-stone-200 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#E6F4EA] text-[#087F5B] flex items-center justify-center font-bold">
                    ✓
                  </div>
                  <span className="font-semibold text-[#172B24]">
                    {language === 'hi' ? 'शुद्ध कमाई की गणना' : 'Net In-Hand Returns'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#E6F4EA] text-[#087F5B] flex items-center justify-center font-bold">
                    ✓
                  </div>
                  <span className="font-semibold text-[#172B24]">
                    {language === 'hi' ? 'डीजल व भाड़ा खर्च का हिसाब' : 'Real Freight Deductions'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#E6F4EA] text-[#087F5B] flex items-center justify-center font-bold">
                    ✓
                  </div>
                  <span className="font-semibold text-[#172B24]">
                    {language === 'hi' ? 'थोक खरीदारों से संपर्क' : 'Direct Buyer Network'}
                  </span>
                </div>
              </div>

            </div>

            {/* Right Abstract Visual Card: Net Arbitrage Preview */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-[#087F5B]/15 rounded-3xl p-6 sm:p-7 shadow-elevated relative overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-stone-100">
                  <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
                    {language === 'hi' ? 'मंडी तुलना उदाहरण' : 'Real Decision Example'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E6F4EA] text-[#087F5B]">
                    50 Qtl Soyabean
                  </span>
                </div>

                <div className="space-y-4 my-5">
                  {/* Local Mandi */}
                  <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-[#64748B] block font-medium">Local APMC (12 km)</span>
                      <strong className="text-sm text-[#172B24]">Indore APMC</strong>
                      <span className="text-xs text-[#64748B] block">₹4,750 / Qtl</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] text-[#64748B] block">Net In-Pocket</span>
                      <strong className="text-base text-stone-700">₹2,35,000</strong>
                    </div>
                  </div>

                  {/* Better Mandi */}
                  <div className="p-3.5 rounded-2xl bg-[#E6F4EA] border border-[#087F5B]/30 flex items-center justify-between ring-1 ring-[#087F5B]/20">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <strong className="text-sm text-[#064E3B]">Dewas APMC (42 km)</strong>
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-[#087F5B] text-white rounded-full">
                          ★ Recommended
                        </span>
                      </div>
                      <span className="text-xs text-[#087F5B] block font-semibold">₹4,950 / Qtl (₹3,200 diesel)</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] text-[#087F5B] font-bold block">Net In-Pocket</span>
                      <strong className="text-lg text-[#064E3B]">₹2,42,450</strong>
                    </div>
                  </div>
                </div>

                {/* Bottom Value Highlight */}
                <div className="p-3.5 rounded-xl bg-[#064E3B] text-white flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-100">
                    {language === 'hi' ? 'अतिरिक्त शुद्ध बचत (भाड़ा काटकर):' : 'Extra In-Hand Return:'}
                  </span>
                  <strong className="text-base font-black text-[#E9B44C]">+₹7,450 (+3.17%)</strong>
                </div>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* Main Content Sections */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
        
        {/* SECTION 1: SMART MANDI CALCULATOR */}
        <section id="calculator" className="scroll-mt-24">
          <SmartAdvisorCalculator
            onRecommendationCalculated={(res) => setActiveRecommendation(res)}
            onLocationChange={(loc, rad) => {
              setSelectedFarmerLocation(loc);
              setSearchRadiusKm(rad);
            }}
          />
        </section>

        {/* SECTION 2: MARKET PRICE INTELLIGENCE */}
        <section id="market-prices" className="space-y-6 pt-4 border-t border-stone-200 scroll-mt-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#E6F4EA] text-[#087F5B] mb-2">
                <Wheat className="w-3.5 h-3.5" />
                <span>{language === 'hi' ? 'दैनिक बाज़ार भाव' : 'Daily Market Rates'}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#064E3B] font-sans">
                {language === 'hi' ? 'कृषि उपज मंडी भाव एवं आवक' : 'APMC Mandi Prices & Arrivals'}
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                {language === 'hi'
                  ? 'सरकारी एगमार्कनेट (AGMARKNET) द्वारा रिपोर्ट किए गए दैनिक मॉडल, न्यूनतम व अधिकतम भाव।'
                  : 'Official modal, minimum, and maximum trading quotes synchronized from AGMARKNET.'}
              </p>
            </div>

            {/* Toggle View: Cards vs Map */}
            <div className="flex items-center rounded-xl bg-stone-100 p-1 border border-stone-200">
              <button
                onClick={() => setExplorerViewMode('cards')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  explorerViewMode === 'cards'
                    ? 'bg-white text-[#087F5B] shadow-sm'
                    : 'text-[#64748B] hover:text-[#172B24]'
                }`}
              >
                Cards View
              </button>
              <button
                onClick={() => setExplorerViewMode('map')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  explorerViewMode === 'map'
                    ? 'bg-white text-[#087F5B] shadow-sm'
                    : 'text-[#64748B] hover:text-[#172B24]'
                }`}
              >
                Map View
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <MandiFilterBar
            states={filterOptions.states || []}
            districtMap={filterOptions.districts || {}}
            commodities={filterOptions.commodities || []}
            selectedState={selectedState}
            selectedDistrict={selectedDistrict}
            selectedCommodity={selectedCommodity}
            searchQuery={searchQuery}
            sortBy={sortBy}
            onStateChange={(st) => {
              setSelectedState(st);
              setSelectedDistrict('ALL');
              setPage(1);
            }}
            onDistrictChange={(dt) => {
              setSelectedDistrict(dt);
              setPage(1);
            }}
            onCommodityChange={(cmd) => {
              setSelectedCommodity(cmd);
              setPage(1);
            }}
            onSearchChange={(q) => {
              setSearchQuery(q);
              setPage(1);
            }}
            onSortChange={(sb) => setSortBy(sb)}
            onReset={() => {
              setSelectedState('ALL');
              setSelectedDistrict('ALL');
              setSelectedCommodity('ALL');
              setSearchQuery('');
              setSortBy('modal_price_desc');
              setPage(1);
            }}
          />

          {/* Content: Cards or Map */}
          {explorerViewMode === 'cards' ? (
            <div className="space-y-6">
              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div
                      key={i}
                      className="bg-white rounded-2xl p-6 border border-stone-200 animate-pulse space-y-4"
                    >
                      <div className="h-6 bg-stone-200 rounded w-2/3"></div>
                      <div className="h-4 bg-stone-100 rounded w-1/2"></div>
                      <div className="h-10 bg-emerald-50 rounded-xl"></div>
                      <div className="flex gap-2">
                        <div className="h-4 bg-stone-100 rounded w-1/3"></div>
                        <div className="h-4 bg-stone-100 rounded w-1/3"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <MandiPriceCards
                  records={records}
                  onSelectMandiForChart={(rec: MandiPriceRecord) => setSelectedRecordForChart(rec)}
                />
              )}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-stone-200 text-xs font-semibold text-[#64748B]">
                  <span>
                    Showing Page {page} of {totalPages} ({total} Mandi quotes)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1 || isLoading}
                      className="px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-[#172B24] hover:bg-stone-50 disabled:opacity-50 transition"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages || isLoading}
                      className="px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-[#172B24] hover:bg-stone-50 disabled:opacity-50 transition"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="h-96 w-full rounded-2xl overflow-hidden border border-stone-200 bg-white p-2">
              <DynamicMandiMap
                records={records}
                selectedMandiId={selectedRecordForChart?.mandi_id}
                onMarkerClick={(rec) => setSelectedRecordForChart(rec)}
              />
            </div>
          )}

          {/* Historical Price Trend Chart Drawer */}
          {selectedRecordForChart && historicalData.length > 0 && (
            <div className="pt-2">
              <PriceHistoryChart
                data={historicalData}
                commodityName={selectedRecordForChart.commodity_name}
                mandiName={selectedRecordForChart.mandi_name}
              />
            </div>
          )}
        </section>

        {/* SECTION 3: FARMER MARKETPLACE & DIRECT BUYERS */}
        <section id="marketplace" className="space-y-6 pt-4 border-t border-stone-200 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#E6F4EA] text-[#087F5B] mb-2">
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{language === 'hi' ? 'सीधा बाज़ार' : 'Direct Wholesale Trade'}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#064E3B] font-sans">
                {t('market.title')}
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1 max-w-2xl">
                {t('market.subtitle')}
              </p>
            </div>

            {/* Sub-tab pills */}
            <div className="flex items-center rounded-xl bg-stone-100 p-1 border border-stone-200">
              <button
                onClick={() => setMarketplaceTab('listings')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                  marketplaceTab === 'listings'
                    ? 'bg-[#087F5B] text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#172B24]'
                }`}
              >
                {t('market.tab_listings')}
              </button>
              <button
                onClick={() => setMarketplaceTab('demands')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                  marketplaceTab === 'demands'
                    ? 'bg-[#087F5B] text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#172B24]'
                }`}
              >
                {t('market.tab_demands')}
              </button>
            </div>
          </div>

          {/* Active Marketplace View */}
          {marketplaceTab === 'listings' ? (
            <ProduceListingFeed />
          ) : (
            <BuyerRequirementsBoard />
          )}
        </section>

        {/* SECTION 4: GROUNDED AI MARKET ADVISOR */}
        <section id="ai-assistant" className="space-y-6 pt-4 border-t border-stone-200 scroll-mt-24">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#E6F4EA] text-[#087F5B]">
              <Bot className="w-3.5 h-3.5" />
              <span>{language === 'hi' ? 'स्थान-आधारित AI सलाहकार' : 'Location-Aware Grounded AI'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#064E3B] font-sans">
              {t('ai.title')}
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] max-w-2xl">
              {t('ai.subtitle')}
            </p>
          </div>

          <AdvisorChat
            currentRecommendation={activeRecommendation}
            selectedLocation={selectedFarmerLocation}
            searchRadiusKm={searchRadiusKm}
          />
        </section>

        {/* SECTION 5: OPTIONAL ADMIN PANEL DRAWER */}
        {showAdminPanel && (
          <section className="pt-4 border-t border-stone-200 animate-fadeIn">
            <div className="flex items-center justify-between pb-4">
              <h3 className="text-xl font-bold text-[#172B24]">Admin Metrics & System Health</h3>
              <button
                onClick={() => setShowAdminPanel(false)}
                className="text-xs text-[#64748B] hover:underline"
              >
                Close Admin View
              </button>
            </div>
            <AdminDashboardView />
          </section>
        )}

      </main>

      {/* 3. Footer */}
      <footer className="bg-white border-t border-[#087F5B]/15 mt-20 pt-12 pb-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            
            {/* Brand column */}
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#087F5B] flex items-center justify-center text-white font-bold">
                  <Store className="w-5 h-5" />
                </div>
                <span className="text-xl font-black text-[#064E3B]">
                  {language === 'hi' ? 'मंडी हाउस' : 'Mandi House'}
                </span>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed max-w-sm">
                {language === 'hi'
                  ? 'मंडी हाउस भारतीय किसानों को वास्तविक शुद्ध मुनाफा, परिवहन खर्च और पारदर्शी कृषि बाज़ार भाव उपलब्ध कराता है।'
                  : 'Mandi House empowers Indian farmers with net in-pocket returns, transparent freight calculations, and direct buyer connections.'}
              </p>
              <p className="text-[11px] text-[#087F5B] font-bold">
                {language === 'hi' ? 'सही मंडी। बेहतर कमाई।' : 'Better Prices. Smarter Selling. Stronger Farmers.'}
              </p>
            </div>

            {/* Quick Links */}
            <div className="space-y-2 text-xs">
              <span className="font-bold text-[#172B24] uppercase tracking-wider block mb-2">
                Features
              </span>
              <ul className="space-y-1.5 text-[#64748B]">
                <li><button onClick={() => scrollToSection('calculator')} className="hover:text-[#087F5B]">Net Profit Calculator</button></li>
                <li><button onClick={() => scrollToSection('market-prices')} className="hover:text-[#087F5B]">Mandi Price Intelligence</button></li>
                <li><button onClick={() => scrollToSection('marketplace')} className="hover:text-[#087F5B]">Farmer Marketplace</button></li>
                <li><button onClick={() => scrollToSection('ai-assistant')} className="hover:text-[#087F5B]">AI Market Advisor</button></li>
              </ul>
            </div>

            {/* Technical Verification Links */}
            <div className="space-y-2 text-xs">
              <span className="font-bold text-[#172B24] uppercase tracking-wider block mb-2">
                System Status
              </span>
              <ul className="space-y-1.5 text-[#64748B]">
                <li>
                  <Link href="/supabase-test" className="inline-flex items-center gap-1 hover:text-[#087F5B]">
                    <Database className="w-3 h-3" />
                    <span>Supabase Connection Test</span>
                  </Link>
                </li>
                <li>
                  <Link href="/api/ai/diagnostic" target="_blank" className="inline-flex items-center gap-1 hover:text-[#087F5B]">
                    <Sparkles className="w-3 h-3" />
                    <span>Gemini AI Diagnostic API</span>
                  </Link>
                </li>
                <li>
                  <button
                    onClick={() => setShowAdminPanel(!showAdminPanel)}
                    className="inline-flex items-center gap-1 hover:text-[#087F5B] text-left"
                  >
                    <Layers className="w-3 h-3" />
                    <span>{showAdminPanel ? 'Hide Admin Panel' : 'Admin Metrics Panel'}</span>
                  </button>
                </li>
              </ul>
            </div>

          </div>

          {/* Bottom Copyright & Attribution */}
          <div className="pt-6 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
            <p>© {new Date().getFullYear()} Mandi House (मंडी हाउस). All rights reserved.</p>
            <p>Data synced from official Open Government Data (data.gov.in) AGMARKNET portal.</p>
          </div>

        </div>
      </footer>

    </div>
  );
}
