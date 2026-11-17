'use client';

import React, { useState, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useLanguage } from '../common/language-context';
import {
  SmartRecommendationResult,
  SelectedFarmerLocation,
  MandiCostBreakdown,
} from '@/types/advisor';
import { REFERENCE_COMMODITIES } from '@/lib/data/reference-data';
import {
  ALLOWED_SEARCH_RADII,
  INDIAN_LOCATION_DIRECTORY,
  getDirectoryStates,
  toSelectedLocation,
} from '@/lib/location';
import { formatINR } from '@/lib/utils';
import type { MandiMarkerMeta } from '../maps/dynamic-mandi-map';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  Calculator,
  TrendingUp,
  MapPin,
  CheckCircle2,
  Sparkles,
  AlertCircle,
  Navigation,
  Loader2,
  Search,
  Compass,
  Award,
  Calendar,
  Info,
  RefreshCw,
} from 'lucide-react';

const POPULAR_CROPS = [
  { code: 'WHEAT', name_en: 'Wheat', name_hi: 'गेहूं', icon: '🌾' },
  { code: 'PADDY', name_en: 'Rice / Paddy', name_hi: 'धान / चावल', icon: '🍚' },
  { code: 'SOYABEAN', name_en: 'Soyabean', name_hi: 'सोयाबीन', icon: '🌱' },
  { code: 'MAIZE', name_en: 'Maize', name_hi: 'मक्का', icon: '🌽' },
  { code: 'POTATO', name_en: 'Potato', name_hi: 'आलू', icon: '🥔' },
  { code: 'ONION', name_en: 'Onion', name_hi: 'प्याज', icon: '🧅' },
  { code: 'TOMATO', name_en: 'Tomato', name_hi: 'टमाटर', icon: '🍅' },
  { code: 'CHANA', name_en: 'Gram (Chana)', name_hi: 'चना', icon: '🥣' },
];

const VEHICLE_OPTIONS: { id: string; label_en: string; label_hi: string; capacity: string }[] = [
  { id: 'auto', label_en: 'Auto-Select by Load', label_hi: 'उपज अनुसार स्वचालित', capacity: 'Optimal' },
  { id: 'mini_truck', label_en: 'Mini Truck (1.5T)', label_hi: 'मिनी ट्रक / छोटा हाथी (1.5 टन)', capacity: 'Up to 15 Qtl' },
  { id: 'pickup', label_en: 'Bolero / Pickup (3T)', label_hi: 'बोलेरो / पिकअप (3 टन)', capacity: '15 – 30 Qtl' },
  { id: 'tractor', label_en: 'Tractor Trolley (6T)', label_hi: 'ट्रैक्टर ट्रॉली (6 टन)', capacity: '30 – 60 Qtl' },
  { id: 'medium_truck', label_en: 'Medium Truck / Eicher (12T)', label_hi: 'बड़ा ट्रक / आयशर (12 टन)', capacity: '60+ Qtl' },
];

const DynamicMandiMap = dynamic(
  () => import('../maps/dynamic-mandi-map').then((mod) => mod.DynamicMandiMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-80 bg-stone-100 rounded-2xl flex flex-col items-center justify-center text-stone-500">
        <Loader2 className="w-6 h-6 animate-spin text-[#087F5B] mb-2" />
        <span className="text-xs font-semibold">Loading Mandi Map...</span>
      </div>
    ),
  }
);

interface AdvisorCalculatorProps {
  onRecommendationCalculated?: (result: SmartRecommendationResult) => void;
  onLocationChange?: (location: SelectedFarmerLocation | null, radiusKm: number) => void;
}

export const SmartAdvisorCalculator: React.FC<AdvisorCalculatorProps> = ({
  onRecommendationCalculated,
  onLocationChange,
}) => {
  const { language, t } = useLanguage();
  const mapSectionRef = useRef<HTMLDivElement>(null);

  // Explicit Location State (NEVER silently assumed without informing the user)
  const [selectedLocation, setSelectedLocation] = useState<SelectedFarmerLocation | null>(null);
  const [showManualPicker, setShowManualPicker] = useState<boolean>(false);
  const [selectedStateFilter, setSelectedStateFilter] = useState<string>('ALL');
  const [locationSearchQuery, setLocationSearchQuery] = useState<string>('');
  const [locationSearchResults, setLocationSearchResults] = useState<SelectedFarmerLocation[]>([]);
  const [isSearchingLocation, setIsSearchingLocation] = useState<boolean>(false);
  const [isDetectingGps, setIsDetectingGps] = useState<boolean>(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);

  // Calculator Input State
  const [cropCode, setCropCode] = useState<string>('WHEAT');
  const [quantity, setQuantity] = useState<number>(30);
  const [vehicleOverride, setVehicleOverride] = useState<string>('auto');
  const [maxRadius, setMaxRadius] = useState<number>(100);

  // Result & UI State
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<SmartRecommendationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedMandiId, setSelectedMandiId] = useState<string | null>(null);
  const [rankingTab, setRankingTab] = useState<'best_earning' | 'nearest'>('best_earning');

  const directoryStates = useMemo(() => getDirectoryStates(), []);

  const filteredDirectoryHubs = useMemo(() => {
    if (selectedStateFilter === 'ALL') return INDIAN_LOCATION_DIRECTORY;
    return INDIAN_LOCATION_DIRECTORY.filter((l) => l.state === selectedStateFilter);
  }, [selectedStateFilter]);

  const applyLocation = (loc: SelectedFarmerLocation) => {
    setSelectedLocation(loc);
    setShowManualPicker(false);
    setLocationSearchResults([]);
    setLocationSearchQuery('');
    setGpsNotice(null);
    setError(null);
    if (onLocationChange) {
      onLocationChange(loc, maxRadius);
    }
  };

  const handleRadiusChange = (radius: number) => {
    setMaxRadius(radius);
    if (onLocationChange) {
      onLocationChange(selectedLocation, radius);
    }
  };

  // Explicit Browser GPS Location Request (ONLY triggered when farmer clicks "Use My Location")
  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsNotice(
        language === 'hi'
          ? 'आपके ब्राउज़र में GPS उपलब्ध नहीं है। कृपया नीचे अपना स्थान स्वयं चुनें।'
          : 'GPS geolocation is not supported in this browser. Please choose your location manually below.'
      );
      setShowManualPicker(true);
      return;
    }

    setIsDetectingGps(true);
    setGpsNotice(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        try {
          // Reverse geocode via our privacy-safe endpoint so we show town/district instead of raw GPS
          const res = await fetch(
            `/api/location/geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
          );
          const data = await res.json();

          if (data.success && data.results?.length > 0) {
            const first = data.results[0];
            applyLocation({
              label_en: first.label_en,
              label_hi: first.label_hi,
              state: first.state,
              district: first.district,
              lat,
              lng,
              source: 'gps',
            });
          } else {
            setGpsNotice(
              data.error ||
                (language === 'hi'
                  ? 'आपका स्थान भारत के सेवा क्षेत्र से बाहर प्रतीत होता है। कृपया नीचे मैन्युअल रूप से चुनें।'
                  : 'Detected coordinates are outside our India service area. Please choose a location manually.')
            );
            setShowManualPicker(true);
          }
        } catch {
          applyLocation({
            label_en: 'Detected GPS Area (India)',
            label_hi: 'मेरा GPS क्षेत्र (भारत)',
            state: 'India',
            district: 'Detected Area',
            lat,
            lng,
            source: 'gps',
          });
        } finally {
          setIsDetectingGps(false);
        }
      },
      () => {
        setIsDetectingGps(false);
        setGpsNotice(
          language === 'hi'
            ? 'GPS अनुमति अस्वीकृत हुई। कोई बात नहीं — आप नीचे अपना राज्य/ज़िला या गांव का नाम चुन सकते हैं।'
            : 'Location permission denied. No problem — please choose your state/district or search your town below.'
        );
        setShowManualPicker(true);
      },
      { timeout: 10000, enableHighAccuracy: false }
    );
  };

  // Manual Village / Town / District Search
  const handleManualSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = locationSearchQuery.trim();
    if (q.length < 2) return;

    setIsSearchingLocation(true);
    setGpsNotice(null);

    try {
      const res = await fetch(`/api/location/geocode?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.results)) {
        const mapped: SelectedFarmerLocation[] = data.results.map((r: any) => ({
          label_en: r.label_en,
          label_hi: r.label_hi || r.label_en,
          state: r.state,
          district: r.district,
          lat: r.lat,
          lng: r.lng,
          source: 'manual_search',
        }));
        setLocationSearchResults(mapped);
        if (mapped.length === 0) {
          setGpsNotice(
            language === 'hi'
              ? `"${q}" के लिए कोई स्थान नहीं मिला। कृपया निकटतम ज़िला चुनें।`
              : `No matching location found for "${q}". Try selecting your nearest district from the list.`
          );
        }
      }
    } catch {
      setGpsNotice(
        language === 'hi'
          ? 'स्थान खोजने में समस्या आई। कृपया नीचे दी गई ज़िला सूची से चुनें।'
          : 'Could not reach location search. Please pick your district from the dropdown list.'
      );
    } finally {
      setIsSearchingLocation(false);
    }
  };

  // Run Discovery & Net Earnings Calculation
  const executeCalculation = async (overrideRadius?: number) => {
    setError(null);

    if (!selectedLocation) {
      setError(
        language === 'hi'
          ? 'कृपया पहले अपना स्थान चुनें — "मेरा स्थान (GPS)" दबाएं या "स्थान स्वयं चुनें" पर क्लिक करें।'
          : 'Please select your location first — tap "Use My Location" or "Choose Location Manually".'
      );
      setShowManualPicker(true);
      return;
    }

    const parsedQty = Number(quantity);
    if (!parsedQty || isNaN(parsedQty) || parsedQty <= 0) {
      setError(
        language === 'hi'
          ? 'कृपया 0 से अधिक वैध फसल मात्रा (क्विंटल) दर्ज करें।'
          : 'Please enter a valid crop quantity greater than 0 quintals.'
      );
      return;
    }

    const radiusToUse = overrideRadius ?? maxRadius;
    if (overrideRadius !== undefined) {
      handleRadiusChange(overrideRadius);
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/calculate/net-earnings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crop_code: cropCode,
          quantity_quintals: parsedQty,
          farmer_lat: selectedLocation.lat,
          farmer_lng: selectedLocation.lng,
          farmer_location_name:
            language === 'hi' ? selectedLocation.label_hi : selectedLocation.label_en,
          selected_vehicle_type: vehicleOverride !== 'auto' ? vehicleOverride : undefined,
          max_travel_radius_km: radiusToUse,
        }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        const recResult: SmartRecommendationResult = data.data;
        setResult(recResult);
        setSelectedMandiId(recResult.verdict?.best_mandi_id || null);
        if (onRecommendationCalculated) {
          onRecommendationCalculated(recResult);
        }
      } else {
        const detailMsg = data.details
          ? Object.values(data.details).flat().join('. ')
          : null;
        setError(
          detailMsg ||
            data.error ||
            (language === 'hi'
              ? 'गणना करने में समस्या आई। कृपया पुनः प्रयास करें।'
              : 'Could not calculate recommendations. Please try again.')
        );
      }
    } catch (err: any) {
      setError(err.message || 'Failed to connect to recommendation engine.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewOnMap = (mandiId: string) => {
    setSelectedMandiId(mandiId);
    mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Active ranking list based on tab: Best Earning Mandis vs Nearest Mandis
  const displayedMandis: MandiCostBreakdown[] = useMemo(() => {
    if (!result) return [];
    if (rankingTab === 'nearest') {
      return result.nearest_options || [...result.options].sort((a, b) => a.distance_km - b.distance_km);
    }
    return result.options;
  }, [result, rankingTab]);

  // Prepare Chart Data for Recharts
  const chartData = useMemo(() => {
    if (!result || !result.options) return [];
    return result.options.slice(0, 5).map((opt, idx) => ({
      name: opt.mandi_name.replace(/\s*APMC.*|\s*Krishi.*|\s*Mandi.*/i, '').trim() || opt.district,
      mandiFullName: opt.mandi_name,
      netEarnings: opt.net_earnings_inr,
      grossRevenue: opt.gross_revenue_inr,
      transportCost: opt.total_transport_cost_inr,
      modalPrice: opt.modal_price_per_qtl,
      distance: opt.distance_km,
      isBest: idx === 0,
    }));
  }, [result]);

  // Metadata map for Leaflet popups
  const mandiMetaById = useMemo(() => {
    const map: Record<string, MandiMarkerMeta> = {};
    if (!result?.options) return map;
    for (const opt of result.options) {
      map[opt.mandi_id] = {
        distance_km: opt.distance_km,
        road_distance_km: opt.road_distance_km,
        net_earnings_inr: opt.net_earnings_inr,
        latitude: opt.latitude,
        longitude: opt.longitude,
      };
    }
    return map;
  }, [result]);

  return (
    <div className="space-y-8">
      {/* 1. Calculator Input Card */}
      <div className="bg-white border border-[#087F5B]/15 rounded-3xl p-6 sm:p-8 shadow-card space-y-6">
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-stone-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E6F4EA] text-[#087F5B] flex items-center justify-center font-bold">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-[#087F5B] tracking-wider uppercase block">
                {t('calc.badge')}
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-[#064E3B] font-sans">
                {t('calc.title')}
              </h2>
            </div>
          </div>
          <p className="text-xs text-[#64748B] max-w-md">{t('calc.subtitle')}</p>
        </div>

        {/* STEP 1: EXPLICIT FARMER LOCATION BAR */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#F8FAF9] border border-[#087F5B]/20 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#087F5B]/10 text-[#087F5B] flex items-center justify-center flex-shrink-0 mt-0.5">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#087F5B] block">
                  {language === 'hi' ? 'चरण 1: किसान का स्थान' : 'Step 1: Farmer Location'}
                </span>
                {selectedLocation ? (
                  <div className="flex flex-wrap items-center gap-2 mt-0.5">
                    <strong className="text-sm sm:text-base font-black text-[#064E3B]">
                      {language === 'hi' ? selectedLocation.label_hi : selectedLocation.label_en}
                    </strong>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6F4EA] text-[#087F5B] border border-[#087F5B]/20">
                      {selectedLocation.source === 'gps'
                        ? language === 'hi'
                          ? 'GPS सत्यापित'
                          : 'GPS Detected'
                        : language === 'hi'
                        ? 'चयनित स्थान'
                        : 'Selected Manually'}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm font-semibold text-[#172B24] mt-0.5">
                    {language === 'hi'
                      ? 'अपने आसपास की मंडियां देखने के लिए अपना स्थान चुनें (हम कभी अनुमान नहीं लगाते)'
                      : 'Select your location to discover nearby mandis (we never assume your location)'}
                  </p>
                )}
              </div>
            </div>

            {/* Explicit Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={isDetectingGps}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-bold bg-[#087F5B] hover:bg-[#064E3B] text-white transition shadow-sm active:scale-95 disabled:opacity-50"
              >
                <Navigation className={`w-3.5 h-3.5 ${isDetectingGps ? 'animate-spin' : ''}`} />
                <span>
                  {isDetectingGps
                    ? language === 'hi'
                      ? 'खोज रहे हैं...'
                      : 'Detecting...'
                    : language === 'hi'
                    ? 'मेरा स्थान उपयोग करें (GPS)'
                    : 'Use My Location'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowManualPicker((prev) => !prev)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-bold bg-white hover:bg-stone-50 text-[#172B24] border border-stone-300 transition shadow-sm"
              >
                <Compass className="w-3.5 h-3.5 text-[#087F5B]" />
                <span>
                  {selectedLocation
                    ? language === 'hi'
                      ? 'स्थान बदलें'
                      : 'Change Location'
                    : language === 'hi'
                    ? 'स्थान स्वयं चुनें'
                    : 'Choose Location Manually'}
                </span>
              </button>
            </div>
          </div>

          {/* GPS / Search Notice */}
          {gpsNotice && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>{gpsNotice}</span>
            </div>
          )}

          {/* Manual Location Picker Drawer (State -> District/Hub + Village/Town Search) */}
          {(showManualPicker || !selectedLocation) && (
            <div className="pt-3 border-t border-stone-200/80 grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Option A: Search Village / Town / District */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#172B24] block">
                  {language === 'hi' ? 'गांव, कस्बा या ज़िला खोजें' : 'Search Village, Town, or District'}
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
                    <input
                      type="text"
                      value={locationSearchQuery}
                      onChange={(e) => setLocationSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleManualSearch(e);
                      }}
                      placeholder={
                        language === 'hi'
                          ? 'जैसे: Siwan, Dewas, Indore, Nashik...'
                          : 'e.g. Siwan, Dewas, Indore, Nashik...'
                      }
                      className="w-full pl-9 pr-3 py-2.5 bg-white border border-stone-300 rounded-xl text-base sm:text-xs font-medium text-[#172B24] focus:border-[#087F5B] focus:ring-1 focus:ring-[#087F5B]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleManualSearch()}
                    disabled={isSearchingLocation || locationSearchQuery.trim().length < 2}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#064E3B] text-white hover:bg-[#087F5B] disabled:opacity-50 transition"
                  >
                    {isSearchingLocation ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : language === 'hi' ? (
                      'खोजें'
                    ) : (
                      'Search'
                    )}
                  </button>
                </div>

                {locationSearchResults.length > 0 && (
                  <div className="bg-white border border-stone-200 rounded-xl divide-y divide-stone-100 shadow-sm max-h-44 overflow-y-auto">
                    {locationSearchResults.map((res, idx) => (
                      <button
                        key={`${res.label_en}-${idx}`}
                        type="button"
                        onClick={() => applyLocation(res)}
                        className="w-full text-left px-3.5 py-2.5 hover:bg-[#E6F4EA]/50 transition flex items-center justify-between text-xs"
                      >
                        <span className="font-bold text-[#172B24]">{res.label_en}</span>
                        <span className="text-[10px] font-semibold text-[#087F5B]">Select →</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Option B: State & District Quick Select */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#172B24] block">
                  {language === 'hi' ? 'या राज्य और ज़िला चुनें' : 'Or Select by State & District'}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    aria-label="Select State"
                    value={selectedStateFilter}
                    onChange={(e) => setSelectedStateFilter(e.target.value)}
                    className="px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-base sm:text-xs font-bold text-[#172B24] focus:border-[#087F5B]"
                  >
                    <option value="ALL">
                      {language === 'hi' ? 'सभी राज्य (All States)' : 'All States'}
                    </option>
                    {directoryStates.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Select District or Hub"
                    value=""
                    onChange={(e) => {
                      const found = INDIAN_LOCATION_DIRECTORY.find((l) => l.id === e.target.value);
                      if (found) applyLocation(toSelectedLocation(found, 'manual_hub'));
                    }}
                    className="px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-base sm:text-xs font-bold text-[#172B24] focus:border-[#087F5B]"
                  >
                    <option value="">
                      {language === 'hi' ? '-- ज़िला चुनें --' : '-- Choose District --'}
                    </option>
                    {filteredDirectoryHubs.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {language === 'hi' ? loc.label_hi : loc.label_en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* STEP 2–5: CROP, QUANTITY, VEHICLE, RADIUS & CTA */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* A. Crop Selector */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-[#172B24] block">
              2. {t('calc.crop')}
            </label>
            <div className="grid grid-cols-4 gap-1.5 mb-2">
              {POPULAR_CROPS.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setCropCode(c.code)}
                  className={`px-2 py-2 rounded-lg text-[11px] font-bold transition flex flex-col items-center gap-0.5 border ${
                    cropCode === c.code
                      ? 'bg-[#087F5B] text-white border-[#087F5B] shadow-sm'
                      : 'bg-[#F8FAF9] text-[#172B24] border-stone-200 hover:bg-white'
                  }`}
                >
                  <span className="text-sm">{c.icon}</span>
                  <span className="truncate max-w-full">
                    {language === 'hi' ? c.name_hi : c.name_en}
                  </span>
                </button>
              ))}
            </div>
            <select
              aria-label="Select Crop"
              value={cropCode}
              onChange={(e) => setCropCode(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-base sm:text-xs font-bold text-[#172B24] focus:border-[#087F5B] shadow-sm"
            >
              {REFERENCE_COMMODITIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {language === 'hi' ? `${c.name_hi} (${c.name_en})` : `${c.name_en} - ${c.name_hi}`}
                </option>
              ))}
            </select>
          </div>

          {/* B. Quantity in Quintals */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-[#172B24] flex items-center justify-between">
              <span>
                3. {t('calc.quantity')} ({t('calc.quintals')})
              </span>
              <span className="text-[11px] font-semibold text-[#087F5B]">
                {(quantity * 0.1).toFixed(1)} Tonnes (टन)
              </span>
            </label>
            <div className="flex items-center gap-1.5 mb-2">
              {[20, 30, 50, 100].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuantity(q)}
                  className={`flex-1 py-2 min-h-[38px] rounded-lg text-xs font-bold transition border ${
                    quantity === q
                      ? 'bg-[#087F5B] text-white border-[#087F5B]'
                      : 'bg-[#F8FAF9] text-[#172B24] border-stone-200 hover:bg-white'
                  }`}
                >
                  {q} Qtl
                </button>
              ))}
            </div>
            <div className="relative">
              <input
                type="number"
                min="1"
                max="2000"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-base sm:text-sm font-black text-[#172B24] focus:border-[#087F5B] shadow-sm"
                placeholder="30"
              />
              <span className="absolute right-3.5 top-3 text-xs text-[#64748B] font-bold pointer-events-none">
                Quintals
              </span>
            </div>
          </div>

          {/* C. Search Radius & Vehicle */}
          <div className="space-y-3">
            {/* Exact Configurable Search Radius Buttons: 25, 50, 100, 200 km */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#172B24] flex items-center justify-between">
                <span>
                  4. {language === 'hi' ? 'खोज दायरा (Search Radius)' : 'Search Radius'}
                </span>
                <span className="text-xs font-black text-[#087F5B]">{maxRadius} km</span>
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {ALLOWED_SEARCH_RADII.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRadiusChange(r)}
                    className={`py-2 min-h-[38px] rounded-lg text-xs font-bold transition border ${
                      maxRadius === r
                        ? 'bg-[#087F5B] text-white border-[#087F5B] shadow-sm'
                        : 'bg-[#F8FAF9] text-[#172B24] border-stone-200 hover:bg-white'
                    }`}
                  >
                    {r} km
                  </button>
                ))}
              </div>
            </div>

            {/* Vehicle Selector */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-[#172B24] block">
                5. {t('calc.vehicle')}
              </label>
              <select
                aria-label="Select Vehicle"
                value={vehicleOverride}
                onChange={(e) => setVehicleOverride(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-stone-300 rounded-xl text-base sm:text-xs font-bold text-[#172B24] focus:border-[#087F5B] shadow-sm"
              >
                {VEHICLE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {language === 'hi'
                      ? `${v.label_hi} (${v.capacity})`
                      : `${v.label_en} (${v.capacity})`}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Primary CTA */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-stone-100">
          <div className="text-[11px] text-[#64748B] flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#087F5B] flex-shrink-0" />
            <span>
              {language === 'hi'
                ? 'सीधी दूरी Haversine से और परिवहन खर्च 1.25× अनुमानित सड़क दूरी के आधार पर निकाला जाता है।'
                : 'Distances use Haversine straight-line km; freight uses an estimated 1.25× road distance factor.'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => executeCalculation()}
            disabled={isLoading}
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-8 rounded-xl text-sm font-black bg-[#087F5B] hover:bg-[#064E3B] text-white transition-all shadow-md shadow-[#087F5B]/25 active:scale-95 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('calc.calculating')}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#E9B44C]" />
                <span>{language === 'hi' ? 'सबसे अच्छी मंडी खोजें' : 'Find Best Mandi'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Validation / Network Error Banner */}
      {error && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs sm:text-sm text-amber-900 flex items-start gap-3 shadow-sm">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">{language === 'hi' ? 'सूचना' : 'Recommendation Notice'}</p>
            <p className="text-amber-800">{error}</p>
          </div>
        </div>
      )}

      {/* EMPTY STATE: No Mandis Found Within Selected Radius (NEVER silently expands!) */}
      {result && result.options.length === 0 && (
        <div className="bg-white border border-amber-200 rounded-3xl p-6 sm:p-8 shadow-card space-y-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
              <MapPin className="w-6 h-6" />
            </div>
            <div className="space-y-2 flex-1">
              <h3 className="text-lg font-black text-[#172B24]">
                {language === 'hi'
                  ? `${result.input.max_travel_radius_km} किमी दायरे में कोई सत्यापित मंडी भाव नहीं मिला`
                  : `No Verified Mandis Found Within ${result.input.max_travel_radius_km} km`}
              </h3>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                {language === 'hi'
                  ? `${selectedLocation?.label_hi || 'चुने गए स्थान'} के ${result.input.max_travel_radius_km} किमी दायरे में ${result.input.crop_code} के लिए सत्यापित कोऑर्डिनेट्स वाली कोई मंडी उपलब्ध नहीं है। हम कभी भी काल्पनिक मंडी या भाव नहीं बनाते।`
                  : `No mandis with verified coordinates and current ${result.input.crop_code} price records were found within ${result.input.max_travel_radius_km} km of ${selectedLocation?.label_en || 'your selected location'}. Mandi House never fabricates mandi names, coordinates, or prices.`}
              </p>

              {result.diagnostics?.nearest_available_mandi_name &&
                result.diagnostics?.nearest_available_distance_km !== undefined && (
                  <p className="text-xs font-semibold text-[#064E3B] bg-[#E6F4EA] px-3.5 py-2 rounded-xl inline-block">
                    📍{' '}
                    {language === 'hi'
                      ? `सबसे नजदीकी उपलब्ध मंडी: ${result.diagnostics.nearest_available_mandi_name} (${result.diagnostics.nearest_available_distance_km} किमी सीधी दूरी)`
                      : `Nearest covered mandi with ${result.input.crop_code} price: ${result.diagnostics.nearest_available_mandi_name} (${result.diagnostics.nearest_available_distance_km} km straight-line away)`}
                  </p>
                )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {result.diagnostics?.suggested_radius_km && (
                  <button
                    type="button"
                    onClick={() => executeCalculation(result.diagnostics!.suggested_radius_km)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-xs font-bold bg-[#087F5B] hover:bg-[#064E3B] text-white transition shadow-sm"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>
                      {language === 'hi'
                        ? `दायरा बढ़ाकर ${result.diagnostics.suggested_radius_km} किमी करें`
                        : `Expand Search Radius to ${result.diagnostics.suggested_radius_km} km`}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowManualPicker(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-bold bg-stone-100 hover:bg-stone-200 text-[#172B24] transition"
                >
                  <Compass className="w-3.5 h-3.5 text-[#087F5B]" />
                  <span>{language === 'hi' ? 'अन्य स्थान चुनें' : 'Choose Another Location'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. Recommendation Results Display */}
      {result && result.verdict && result.options.length > 0 && (
        <div className="space-y-8 animate-fadeIn">
          {/* Card A: Top Recommended Mandi Winner Card */}
          <div className="bg-gradient-to-br from-[#064E3B] via-[#087F5B] to-[#064E3B] rounded-3xl p-6 sm:p-8 text-white shadow-elevated relative overflow-hidden">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
              <div className="space-y-3 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/15 text-emerald-100 border border-white/20">
                    <CheckCircle2 className="w-4 h-4 text-[#E9B44C]" />
                    <span>{t('rec.top_choice')}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/10 text-emerald-100">
                    <Calendar className="w-3 h-3 text-[#E9B44C]" />
                    <span>
                      {language === 'hi' ? 'भाव दिनांक:' : 'Price Date:'}{' '}
                      {result.options[0].reporting_date}
                    </span>
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black font-sans text-white tracking-tight">
                  {language === 'hi' ? result.verdict.verdict_hi : result.verdict.verdict_en}
                </h3>

                <div className="space-y-1.5 text-xs sm:text-sm text-emerald-100/90 pt-1">
                  {(language === 'hi'
                    ? result.verdict.key_reasons_hi
                    : result.verdict.key_reasons_en
                  ).map((reason, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E9B44C] flex-shrink-0 mt-1.5" />
                      <span>{reason}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 text-center flex-shrink-0 w-full lg:w-auto">
                <span className="text-xs font-bold text-emerald-200 uppercase tracking-wider block">
                  {t('rec.extra_profit')}
                </span>
                <span className="text-3xl sm:text-4xl font-black text-white block my-1">
                  +{formatINR(result.verdict.additional_gain_inr)}
                </span>
                <span className="inline-block text-xs font-semibold text-emerald-100 bg-[#064E3B]/60 px-3 py-1 rounded-full border border-emerald-400/30">
                  +{result.verdict.percent_gain}% {t('rec.over_closest')}
                </span>
              </div>
            </div>

            {/* Bottom KPI Bar on Winner Card */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-6 mt-6 border-t border-white/15">
              <div>
                <span className="text-[10px] text-emerald-200 block font-semibold uppercase">
                  VERIFIED MODAL PRICE
                </span>
                <span className="text-base sm:text-lg font-black text-white">
                  {formatINR(result.options[0].modal_price_per_qtl)} / Qtl
                </span>
              </div>
              <div>
                <span className="text-[10px] text-emerald-200 block font-semibold uppercase">
                  EST. GROSS VALUE
                </span>
                <span className="text-base sm:text-lg font-black text-white">
                  {formatINR(result.options[0].gross_revenue_inr)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-emerald-200 block font-semibold uppercase">
                  EST. TRANSPORT
                </span>
                <span className="text-base sm:text-lg font-black text-white">
                  -{formatINR(result.options[0].total_transport_cost_inr)}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-emerald-200 block font-semibold uppercase">
                  CESS & UNLOADING
                </span>
                <span className="text-base sm:text-lg font-black text-white">
                  -
                  {formatINR(
                    result.options[0].apmc_cess_amount_inr +
                      result.options[0].unloading_labor_cost_inr +
                      result.options[0].perishability_loss_inr
                  )}
                </span>
              </div>
              <div className="bg-white/15 p-2.5 rounded-xl border border-white/20 col-span-2 sm:col-span-1">
                <span className="text-[10px] text-[#E9B44C] block font-bold uppercase">
                  EST. NET SALE EARNINGS
                </span>
                <span className="text-lg font-black text-white">
                  {formatINR(result.options[0].net_earnings_inr)}
                </span>
              </div>
            </div>

            {result.diagnostics && (
              <div className="mt-4 pt-3 border-t border-white/10 text-[11px] text-emerald-100/80 flex flex-wrap items-center justify-between gap-2">
                <span>Source: {result.diagnostics.data_source_label}</span>
                <span>{result.diagnostics.road_distance_assumption}</span>
              </div>
            )}
          </div>

          {/* Card B: Dual-Ranking Mandi Comparison Table (Best Earning vs Nearest Mandis) */}
          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-7 shadow-card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
              <div>
                <h4 className="text-base sm:text-lg font-bold text-[#172B24]">
                  {t('rec.comparison_title')}
                </h4>
                <p className="text-xs text-[#64748B]">
                  {language === 'hi'
                    ? 'सबसे ज़्यादा अनुमानित शुद्ध बिक्री कमाई और सबसे नजदीकी मंडियों की सीधी तुलना।'
                    : 'Compare Best Earning Mandis vs Nearest Mandis within your search radius.'}
                </p>
              </div>

              {/* Dual Ranking Toggle */}
              <div className="inline-flex rounded-xl bg-stone-100 p-1 border border-stone-200 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setRankingTab('best_earning')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
                    rankingTab === 'best_earning'
                      ? 'bg-[#087F5B] text-white shadow-sm'
                      : 'text-[#64748B] hover:text-[#172B24]'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>{language === 'hi' ? 'सबसे ज़्यादा कमाई' : 'Best Earning Mandis'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRankingTab('nearest')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
                    rankingTab === 'nearest'
                      ? 'bg-[#087F5B] text-white shadow-sm'
                      : 'text-[#64748B] hover:text-[#172B24]'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{language === 'hi' ? 'सबसे नजदीकी मंडियां' : 'Nearest Mandis'}</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#F8FAF9] text-[#64748B] uppercase text-[11px] tracking-wider border-b border-stone-200">
                  <tr>
                    <th className="py-3 px-3 font-bold">#</th>
                    <th className="py-3 px-3 font-bold">Mandi & Price Date</th>
                    <th className="py-3 px-3 font-bold">Modal Price</th>
                    <th className="py-3 px-3 font-bold">Distance (Est. Road)</th>
                    <th className="py-3 px-3 font-bold">Selling Costs</th>
                    <th className="py-3 px-3 font-bold">Est. Net Sale Earnings</th>
                    <th className="py-3 px-3 font-bold">Map</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-[#172B24]">
                  {displayedMandis.map((mandi, idx) => {
                    const isBestNet = mandi.mandi_id === result.verdict?.best_mandi_id;
                    const isNearest = mandi.mandi_id === result.verdict?.baseline_mandi_id;
                    const otherExpenses =
                      mandi.apmc_cess_amount_inr +
                      mandi.unloading_labor_cost_inr +
                      mandi.perishability_loss_inr;

                    return (
                      <tr
                        key={mandi.mandi_id}
                        className={`transition hover:bg-stone-50/80 ${
                          isBestNet ? 'bg-[#E6F4EA]/35' : ''
                        }`}
                      >
                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-black ${
                              idx === 0
                                ? 'bg-[#087F5B] text-white'
                                : 'bg-stone-100 text-[#64748B]'
                            }`}
                          >
                            {idx + 1}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-[#172B24] flex flex-wrap items-center gap-1.5">
                            <span>{mandi.mandi_name}</span>
                            {isBestNet && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#087F5B] text-white">
                                ★ Best Earning
                              </span>
                            )}
                            {isNearest && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                                Nearest
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#64748B]">
                            {mandi.district}, {mandi.state} • {mandi.reporting_date} (
                            {mandi.data_source.toUpperCase()})
                          </div>
                        </td>
                        <td className="py-3.5 px-3 font-bold">
                          {formatINR(mandi.modal_price_per_qtl)}
                          <span className="text-[10px] text-[#64748B] block font-normal">
                            Gross: {formatINR(mandi.gross_revenue_inr)}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-medium">
                          <div className="font-bold">{mandi.distance_km} km</div>
                          <div className="text-[10px] text-[#64748B]">
                            ~{mandi.road_distance_km} km est. road
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-red-700 font-semibold">
                          <div>-{formatINR(mandi.total_transport_cost_inr + otherExpenses)}</div>
                          <div className="text-[10px] text-[#64748B] font-normal">
                            Freight {formatINR(mandi.total_transport_cost_inr)} + Fees{' '}
                            {formatINR(otherExpenses)}
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span
                            className={`text-base font-black ${
                              isBestNet ? 'text-[#087F5B]' : 'text-[#172B24]'
                            }`}
                          >
                            {formatINR(mandi.net_earnings_inr)}
                          </span>
                          <span className="text-[11px] text-[#64748B] block font-medium">
                            ₹{mandi.net_realized_price_per_qtl}/Qtl net
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <button
                            type="button"
                            onClick={() => handleViewOnMap(mandi.mandi_id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold bg-[#E6F4EA] hover:bg-[#087F5B] text-[#087F5B] hover:text-white transition"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{language === 'hi' ? 'मैप' : 'View on Map'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card C: Visual Analytics Grid (Profit Comparison Chart & Interactive Map with Farmer Marker) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" ref={mapSectionRef}>
            {/* Chart */}
            <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-[#172B24]">{t('rec.chart_title')}</h4>
                  <p className="text-xs text-[#64748B]">
                    Estimated net sale earnings (₹) after transport and APMC selling expenses
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-[#E6F4EA] text-[#087F5B]">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>

              <div className="h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#64748B', fontSize: 11, fontWeight: 600 }}
                      interval={0}
                    />
                    <YAxis
                      tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                      tick={{ fill: '#64748B', fontSize: 11 }}
                      width={55}
                    />
                    <Tooltip
                      formatter={(val: number) => [
                        `₹${val.toLocaleString('en-IN')}`,
                        'Est. Net Earnings',
                      ]}
                      labelFormatter={(label) => `APMC: ${label}`}
                      contentStyle={{
                        borderRadius: '0.75rem',
                        border: '1px solid #CBD5E1',
                        boxShadow: '0 4px 15px rgba(0,0,0,0.06)',
                      }}
                    />
                    <Bar dataKey="netEarnings" radius={[8, 8, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.isBest ? '#087F5B' : '#94A3B8'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Interactive Map */}
            <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-[#172B24]">{t('rec.map_title')}</h4>
                  <p className="text-xs text-[#64748B]">
                    Blue pin = Your location • Green pins = Verified nearby mandis
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-[#E6F4EA] text-[#087F5B]">
                  <MapPin className="w-4 h-4" />
                </div>
              </div>

              <div className="h-72 w-full rounded-2xl overflow-hidden border border-stone-200">
                <DynamicMandiMap
                  farmerLocation={
                    selectedLocation
                      ? {
                          lat: selectedLocation.lat,
                          lng: selectedLocation.lng,
                          label:
                            language === 'hi'
                              ? selectedLocation.label_hi
                              : selectedLocation.label_en,
                        }
                      : null
                  }
                  mandiMetaById={mandiMetaById}
                  records={result.options.map((opt) => ({
                    id: opt.mandi_id,
                    mandi_id: opt.mandi_id,
                    mandi_name: opt.mandi_name,
                    state: opt.state,
                    district: opt.district,
                    commodity_id: cropCode,
                    commodity_name: cropCode,
                    variety: 'Standard',
                    grade: 'FAQ',
                    arrival_date: opt.reporting_date,
                    min_price_inr: opt.modal_price_per_qtl,
                    max_price_inr: opt.modal_price_per_qtl,
                    modal_price_inr: opt.modal_price_per_qtl,
                    arrival_tonnes: 100,
                    price_unit: 'Rs/Quintal',
                    source: 'agmarknet',
                    fetched_at: opt.reporting_date,
                  }))}
                  selectedMandiId={selectedMandiId}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
