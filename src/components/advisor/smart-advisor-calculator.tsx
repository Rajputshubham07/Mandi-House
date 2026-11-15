'use client';

import React, { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useLanguage } from '../common/language-context';
import { SmartRecommendationResult, MandiCostBreakdown, VehicleType } from '@/types/advisor';
import { REFERENCE_COMMODITIES } from '@/lib/data/reference-data';
import { formatINR } from '@/lib/utils';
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
  Truck,
  TrendingUp,
  MapPin,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Fuel,
  Receipt,
  Scale,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Navigation,
  Loader2,
  Search,
  Check,
} from 'lucide-react';

// Regional agricultural hub presets covering major Indian farming belts
const REGIONAL_LOCATIONS = [
  { name_en: 'Dewas Rural (MP)', name_hi: 'देवास ग्रामीण (म.प्र.)', state: 'Madhya Pradesh', district: 'Dewas', lat: 22.9676, lng: 76.0534 },
  { name_en: 'Indore / Sanwer (MP)', name_hi: 'इंदौर / सांवेर (म.प्र.)', state: 'Madhya Pradesh', district: 'Indore', lat: 22.75, lng: 75.83 },
  { name_en: 'Ujjain / Tarana (MP)', name_hi: 'उज्जैन / तराना (म.प्र.)', state: 'Madhya Pradesh', district: 'Ujjain', lat: 23.2, lng: 75.8 },
  { name_en: 'Nashik / Niphad (MH)', name_hi: 'नासिक / निफाड़ (महा.)', state: 'Maharashtra', district: 'Nashik', lat: 20.08, lng: 74.11 },
  { name_en: 'Latur Rural (MH)', name_hi: 'लातूर ग्रामीण (महा.)', state: 'Maharashtra', district: 'Latur', lat: 18.4, lng: 76.58 },
  { name_en: 'Ludhiana / Khanna (PB)', name_hi: 'लुधियाना / खन्ना (पंजाब)', state: 'Punjab', district: 'Ludhiana', lat: 30.9, lng: 75.85 },
  { name_en: 'Karnal / Taraori (HR)', name_hi: 'करनाल / तरावड़ी (हरियाणा)', state: 'Haryana', district: 'Karnal', lat: 29.68, lng: 76.98 },
  { name_en: 'Kota / Baran (RJ)', name_hi: 'कोटा / बारां (राजस्थान)', state: 'Rajasthan', district: 'Kota', lat: 25.18, lng: 75.83 },
  { name_en: 'Siwan / Maharajganj (BR)', name_hi: 'सीवान / महाराजगंज (बिहार)', state: 'Bihar', district: 'Siwan', lat: 26.22, lng: 84.36 },
  { name_en: 'Agra / Shamshabad (UP)', name_hi: 'आगरा / शमशाबाद (उ.प्र.)', state: 'Uttar Pradesh', district: 'Agra', lat: 27.18, lng: 78.01 },
];

const POPULAR_CROPS = [
  { code: 'WHEAT', name_en: 'Wheat', name_hi: 'गेहूं', icon: '🌾' },
  { code: 'SOYABEAN', name_en: 'Soyabean', name_hi: 'सोयाबीन', icon: '🌱' },
  { code: 'CHANA', name_en: 'Gram (Chana)', name_hi: 'चना', icon: '🥣' },
  { code: 'ONION', name_en: 'Onion', name_hi: 'प्याज', icon: '🧅' },
  { code: 'TOMATO', name_en: 'Tomato', name_hi: 'टमाटर', icon: '🍅' },
  { code: 'MUSTARD', name_en: 'Mustard', name_hi: 'सरसों', icon: '🌼' },
  { code: 'COTTON', name_en: 'Cotton', name_hi: 'कपास', icon: '☁️' },
  { code: 'MAIZE', name_en: 'Maize', name_hi: 'मक्का', icon: '🌽' },
];

const VEHICLE_OPTIONS: { id: string; label_en: string; label_hi: string; capacity: string }[] = [
  { id: 'auto', label_en: 'Auto-Select by Load', label_hi: 'उपज अनुसार स्वचालित', capacity: 'Optimal' },
  { id: 'pickup', label_en: 'Bolero / Pickup (2.5T)', label_hi: 'बोलेरो / पिकअप (2.5 टन)', capacity: 'Up to 25 Qtl' },
  { id: 'tractor', label_en: 'Tractor Trolley (5T)', label_hi: 'ट्रैक्टर ट्रॉली (5 टन)', capacity: '25 – 50 Qtl' },
  { id: 'mini_truck', label_en: 'Tata 709 / Eicher (9T)', label_hi: 'मिनी ट्रक / आयशर (9 टन)', capacity: '50 – 90 Qtl' },
  { id: 'medium_truck', label_en: 'Full Truck / 14-Wheeler', label_hi: 'बड़ा ट्रक (16 टन+)', capacity: '90+ Qtl' },
];

// Lazy-load Leaflet map for optimal performance and no SSR issues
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
}

export const SmartAdvisorCalculator: React.FC<AdvisorCalculatorProps> = ({
  onRecommendationCalculated,
}) => {
  const { language, t } = useLanguage();

  // Form State
  const [cropCode, setCropCode] = useState<string>('SOYABEAN');
  const [cropSearch, setCropSearch] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(50);
  const [locationIndex, setLocationIndex] = useState<number>(0);
  const [customLocationName, setCustomLocationName] = useState<string>('');
  const [customLat, setCustomLat] = useState<number | null>(null);
  const [customLng, setCustomLng] = useState<number | null>(null);
  const [isDetectingGps, setIsDetectingGps] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [vehicleOverride, setVehicleOverride] = useState<string>('auto');
  const [maxRadius, setMaxRadius] = useState<number>(220);

  // Result & UI State
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<SmartRecommendationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedMandiId, setSelectedMandiId] = useState<string | null>(null);

  // Filter crops based on search query
  const filteredCrops = useMemo(() => {
    if (!cropSearch.trim()) return REFERENCE_COMMODITIES;
    const q = cropSearch.toLowerCase();
    return REFERENCE_COMMODITIES.filter(
      (c) =>
        c.name_en.toLowerCase().includes(q) ||
        c.name_hi.includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [cropSearch]);

  // Handle GPS location detection with explicit user permission
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setGpsError(language === 'hi' ? 'आपके ब्राउज़र में GPS उपलब्ध नहीं है।' : 'Geolocation not supported by browser.');
      return;
    }

    setIsDetectingGps(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsDetectingGps(false);
        setCustomLat(position.coords.latitude);
        setCustomLng(position.coords.longitude);
        setCustomLocationName(
          language === 'hi'
            ? `मेरा वर्तमान स्थान (${position.coords.latitude.toFixed(2)}, ${position.coords.longitude.toFixed(2)})`
            : `My GPS Location (${position.coords.latitude.toFixed(2)}, ${position.coords.longitude.toFixed(2)})`
        );
        setLocationIndex(-1); // Switch to custom GPS mode
      },
      (err) => {
        setIsDetectingGps(false);
        setGpsError(
          language === 'hi'
            ? 'स्थान अनुमति अस्वीकृत हुई। कृपया सूची से अपना क्षेत्र चुनें।'
            : 'Location permission denied. Please choose a hub from the list.'
        );
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleCalculate = async () => {
    setError(null);

    const parsedQty = Number(quantity);
    if (!parsedQty || isNaN(parsedQty) || parsedQty <= 0) {
      setError(
        language === 'hi'
          ? 'कृपया 0 से अधिक वैध फसल मात्रा (क्विंटल) दर्ज करें।'
          : 'Please enter a valid crop quantity greater than 0 quintals.'
      );
      return;
    }

    let lat: number;
    let lng: number;
    let locationName: string;

    if (locationIndex === -1 && customLat !== null && customLng !== null) {
      lat = customLat;
      lng = customLng;
      locationName = customLocationName || 'GPS Location';
    } else if (locationIndex >= 0 && locationIndex < REGIONAL_LOCATIONS.length) {
      const selectedHub = REGIONAL_LOCATIONS[locationIndex];
      lat = selectedHub.lat;
      lng = selectedHub.lng;
      locationName = language === 'hi' ? selectedHub.name_hi : selectedHub.name_en;
    } else {
      setError(
        language === 'hi'
          ? 'कृपया अपना निकटतम क्षेत्र चुनें या GPS चालू करें।'
          : 'Please select your nearest farming hub or enable GPS.'
      );
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch('/api/calculate/net-earnings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crop_code: cropCode,
          quantity_quintals: parsedQty,
          farmer_lat: lat,
          farmer_lng: lng,
          farmer_location_name: locationName,
          selected_vehicle_type: vehicleOverride !== 'auto' ? vehicleOverride : undefined,
          max_travel_radius_km: Number(maxRadius) || 220,
        }),
      });

      const data = await res.json();
      if (data.success && data.data && data.data.options?.length > 0) {
        setResult(data.data);
        setSelectedMandiId(data.data.verdict.best_mandi_id);
        if (onRecommendationCalculated) {
          onRecommendationCalculated(data.data);
        }
      } else {
        const detailMsg = data.details
          ? Object.values(data.details).flat().join('. ')
          : null;
        setError(
          detailMsg ||
            data.error ||
            (language === 'hi'
              ? 'इस दायरे में कोई सक्रिय मंडी नहीं मिली। कृपया दायरा बढ़ाएं या फसल बदलें।'
              : 'No active mandis with trading quotes found within this radius.')
        );
      }
    } catch (err: any) {
      setError(err.message || 'Failed to connect to recommendation engine.');
    } finally {
      setIsLoading(false);
    }
  };

  // Prepare Chart Data for Recharts
  const chartData = useMemo(() => {
    if (!result || !result.options) return [];
    return result.options.slice(0, 4).map((opt, idx) => ({
      name: opt.mandi_name.replace(' APMC', ''),
      mandiFullName: opt.mandi_name,
      netEarnings: opt.net_earnings_inr,
      grossRevenue: opt.gross_revenue_inr,
      transportCost: opt.total_transport_cost_inr,
      modalPrice: opt.modal_price_per_qtl,
      distance: opt.road_distance_km,
      isBest: idx === 0,
    }));
  }, [result]);

  return (
    <div className="space-y-8" id="calculator">
      
      {/* 1. Calculator Input Card */}
      <div className="bg-white border border-[#087F5B]/15 rounded-3xl p-6 sm:p-8 shadow-card">
        
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-stone-100 mb-6">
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
          <div className="text-xs text-[#64748B] flex items-center gap-1.5 bg-[#F8FAF9] px-3 py-1.5 rounded-lg border border-stone-200">
            <ShieldCheck className="w-4 h-4 text-[#087F5B]" />
            <span>AGMARKNET Official Price Data</span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#64748B] mb-6 max-w-3xl leading-relaxed">
          {t('calc.desc')}
        </p>

        {/* Input Fields Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* A. Crop Selection with Popular Chips */}
          <div className="space-y-2.5 lg:col-span-1">
            <label className="text-xs font-bold text-[#172B24] flex items-center justify-between">
              <span>1. {t('calc.crop')}</span>
              <span className="text-[11px] font-normal text-[#64748B]">
                {REFERENCE_COMMODITIES.find((c) => c.code === cropCode)?.name_hi || ''}
              </span>
            </label>

            {/* Quick popular crop chips */}
            <div className="grid grid-cols-4 gap-1.5 mb-2">
              {POPULAR_CROPS.slice(0, 4).map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setCropCode(c.code)}
                  className={`px-2 py-1.5 rounded-lg text-xs font-bold transition flex flex-col items-center gap-0.5 border ${
                    cropCode === c.code
                      ? 'bg-[#087F5B] text-white border-[#087F5B] shadow-sm'
                      : 'bg-[#F8FAF9] text-[#172B24] border-stone-200 hover:bg-white'
                  }`}
                >
                  <span className="text-sm">{c.icon}</span>
                  <span className="truncate max-w-full">{language === 'hi' ? c.name_hi : c.name_en}</span>
                </button>
              ))}
            </div>

            {/* Full searchable dropdown */}
            <div className="relative">
              <select
                value={cropCode}
                onChange={(e) => setCropCode(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs font-bold text-[#172B24] focus:border-[#087F5B] focus:ring-1 focus:ring-[#087F5B] shadow-sm"
              >
                {REFERENCE_COMMODITIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {language === 'hi' ? `${c.name_hi} (${c.name_en})` : `${c.name_en} - ${c.name_hi}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* B. Quantity in Quintals with load indicator */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-[#172B24] flex items-center justify-between">
              <span>2. {t('calc.quantity')} ({t('calc.quintals')})</span>
              <span className="text-[11px] font-semibold text-[#087F5B]">
                {(quantity * 0.1).toFixed(1)} Tonnes (टन)
              </span>
            </label>

            {/* Quick volume chips */}
            <div className="flex items-center gap-1.5 mb-2">
              {[20, 50, 80, 150].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuantity(q)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition border ${
                    quantity === q
                      ? 'bg-[#087F5B] text-white border-[#087F5B]'
                      : 'bg-[#F8FAF9] text-[#172B24] border-stone-200 hover:bg-white'
                  }`}
                >
                  {q} Qtl
                </button>
              ))}
            </div>

            {/* Number input */}
            <div className="relative">
              <input
                type="number"
                min="1"
                max="2000"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-sm font-black text-[#172B24] focus:border-[#087F5B] focus:ring-1 focus:ring-[#087F5B] shadow-sm"
                placeholder="50"
              />
              <span className="absolute right-3.5 top-2.5 text-xs text-[#64748B] font-bold pointer-events-none">
                Quintals
              </span>
            </div>
          </div>

          {/* C. Farmer Location Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#172B24]">
                3. {t('calc.location')}
              </label>
              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={isDetectingGps}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#087F5B] hover:underline disabled:opacity-50"
                title="Detect GPS location with browser permission"
              >
                <Navigation className={`w-3 h-3 ${isDetectingGps ? 'animate-spin' : ''}`} />
                <span>{isDetectingGps ? 'Detecting...' : (language === 'hi' ? 'GPS स्थान' : 'Use GPS')}</span>
              </button>
            </div>

            {/* Hub Selector Dropdown */}
            <select
              value={locationIndex}
              onChange={(e) => {
                setLocationIndex(Number(e.target.value));
                setCustomLat(null);
                setCustomLng(null);
                setGpsError(null);
              }}
              className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs font-bold text-[#172B24] focus:border-[#087F5B] focus:ring-1 focus:ring-[#087F5B] shadow-sm"
            >
              {REGIONAL_LOCATIONS.map((loc, idx) => (
                <option key={idx} value={idx}>
                  {language === 'hi' ? loc.name_hi : loc.name_en}
                </option>
              ))}
              {locationIndex === -1 && (
                <option value={-1}>
                  {customLocationName || 'Custom Location'}
                </option>
              )}
            </select>

            {gpsError && (
              <p className="text-[11px] text-amber-700 font-medium">
                {gpsError}
              </p>
            )}
          </div>

          {/* D. Vehicle / Freight Mode */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-[#172B24] flex items-center justify-between">
              <span>4. {t('calc.vehicle')}</span>
              <span className="text-[11px] text-[#087F5B] font-semibold">
                {quantity <= 25 ? 'Pickup optimal' : quantity <= 50 ? 'Tractor optimal' : 'Mini Truck optimal'}
              </span>
            </label>
            <select
              value={vehicleOverride}
              onChange={(e) => setVehicleOverride(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs font-bold text-[#172B24] focus:border-[#087F5B] focus:ring-1 focus:ring-[#087F5B] shadow-sm"
            >
              {VEHICLE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {language === 'hi' ? `${v.label_hi} (${v.capacity})` : `${v.label_en} (${v.capacity})`}
                </option>
              ))}
            </select>
          </div>

          {/* E. Max Sourcing Search Radius */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#172B24]">
                5. Search Radius (सड़क दायरा)
              </label>
              <span className="text-xs font-bold text-[#087F5B]">{maxRadius} km</span>
            </div>
            <input
              type="range"
              min="50"
              max="400"
              step="25"
              value={maxRadius}
              onChange={(e) => setMaxRadius(Number(e.target.value))}
              className="w-full accent-[#087F5B] cursor-pointer mt-2"
            />
            <div className="flex justify-between text-[10px] text-[#64748B]">
              <span>50 km (Local)</span>
              <span>220 km (Regional)</span>
              <span>400 km (Inter-State)</span>
            </div>
          </div>

          {/* F. Action CTA Button */}
          <div className="flex items-end">
            <button
              onClick={handleCalculate}
              disabled={isLoading}
              className="w-full h-11 inline-flex items-center justify-center gap-2.5 px-6 rounded-xl text-sm font-black bg-[#087F5B] hover:bg-[#064E3B] text-white transition-all shadow-md shadow-[#087F5B]/25 active:scale-95 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t('calc.calculating')}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#E9B44C]" />
                  <span>{t('calc.btn')}</span>
                </>
              )}
            </button>
          </div>

        </div>

      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs sm:text-sm text-amber-900 flex items-start gap-3 shadow-sm animate-fadeIn">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Recommendation Notice</p>
            <p className="text-amber-800">{error}</p>
          </div>
        </div>
      )}

      {/* 2. Recommendation Results Display */}
      {result && result.options?.length > 0 && (
        <div className="space-y-8 animate-fadeIn">
          
          {/* Card A: Top Recommended Mandi Winner Card */}
          <div className="bg-gradient-to-br from-[#064E3B] via-[#087F5B] to-[#064E3B] rounded-3xl p-6 sm:p-8 text-white shadow-elevated relative overflow-hidden">
            <div className="absolute right-0 top-0 -mt-10 -mr-10 w-72 h-72 bg-[#10B981]/15 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
              
              {/* Left Details */}
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-white/15 text-emerald-100 border border-white/20 backdrop-blur-sm">
                  <CheckCircle2 className="w-4 h-4 text-[#E9B44C]" />
                  <span>{t('rec.top_choice')}</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black font-sans text-white tracking-tight">
                  {language === 'hi' ? result.verdict.verdict_hi : result.verdict.verdict_en}
                </h3>

                <div className="space-y-1.5 text-xs sm:text-sm text-emerald-100/90 pt-1">
                  {(language === 'hi' ? result.verdict.key_reasons_hi : result.verdict.key_reasons_en).map((reason, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#E9B44C] flex-shrink-0" />
                      <span>{reason}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Big Extra Profit Highlight */}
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
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 mt-6 border-t border-white/15">
              <div>
                <span className="text-[11px] text-emerald-200 block font-semibold">QUOTED MODAL PRICE</span>
                <span className="text-lg font-black text-white">
                  {formatINR(result.options[0]?.modal_price_per_qtl || 0)} / Qtl
                </span>
              </div>
              <div>
                <span className="text-[11px] text-emerald-200 block font-semibold">TOTAL TRANSPORT COST</span>
                <span className="text-lg font-black text-white">
                  -{formatINR(result.options[0]?.total_transport_cost_inr || 0)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-emerald-200 block font-semibold">APMC CESS & UNLOADING</span>
                <span className="text-lg font-black text-white">
                  -{formatINR((result.options[0]?.apmc_cess_amount_inr || 0) + (result.options[0]?.unloading_labor_cost_inr || 0))}
                </span>
              </div>
              <div className="bg-white/15 p-2 rounded-xl border border-white/20">
                <span className="text-[11px] text-[#E9B44C] block font-bold">NET IN-HAND PROFIT</span>
                <span className="text-lg font-black text-white">
                  {formatINR(result.options[0]?.net_earnings_inr || 0)}
                </span>
              </div>
            </div>

          </div>

          {/* Card B: Mandi Comparison Table (Compares at least 3 Mandis) */}
          <div className="bg-white border border-stone-200 rounded-3xl p-6 sm:p-7 shadow-card space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div>
                <h4 className="text-base sm:text-lg font-bold text-[#172B24]">
                  {t('rec.comparison_title')}
                </h4>
                <p className="text-xs text-[#64748B]">
                  Side-by-side breakdown showing how diesel, freight, and market deductions affect your actual in-pocket profit.
                </p>
              </div>
              <span className="text-xs font-bold text-[#087F5B] bg-[#E6F4EA] px-2.5 py-1 rounded-full hidden sm:inline-block">
                {result.options.length} Mandis Evaluated
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#F8FAF9] text-[#64748B] uppercase text-[11px] tracking-wider border-b border-stone-200">
                  <tr>
                    <th className="py-3 px-3.5 font-bold">Rank</th>
                    <th className="py-3 px-3.5 font-bold">Mandi & District</th>
                    <th className="py-3 px-3.5 font-bold">Modal Price</th>
                    <th className="py-3 px-3.5 font-bold">Road Dist.</th>
                    <th className="py-3 px-3.5 font-bold">Transport & Fees</th>
                    <th className="py-3 px-3.5 font-bold">Net In-Pocket Return</th>
                    <th className="py-3 px-3.5 font-bold">Verdict</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-[#172B24]">
                  {result.options.map((mandi, idx) => {
                    const isBest = idx === 0;
                    return (
                      <tr
                        key={mandi.mandi_id}
                        className={`transition hover:bg-stone-50/80 cursor-pointer ${
                          isBest ? 'bg-[#E6F4EA]/40 font-semibold' : ''
                        }`}
                        onClick={() => setSelectedMandiId(mandi.mandi_id)}
                      >
                        <td className="py-3.5 px-3.5">
                          {isBest ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#087F5B] text-white text-xs font-black">
                              1
                            </span>
                          ) : (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-stone-100 text-[#64748B] text-xs font-bold">
                              {idx + 1}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3.5">
                          <div className="font-bold text-[#172B24]">{mandi.mandi_name}</div>
                          <div className="text-[11px] text-[#64748B]">{mandi.district}, {mandi.state}</div>
                        </td>
                        <td className="py-3.5 px-3.5 font-bold">
                          {formatINR(mandi.modal_price_per_qtl)}
                          <span className="text-[10px] text-[#64748B] block font-normal">per Qtl</span>
                        </td>
                        <td className="py-3.5 px-3.5 font-medium">
                          {mandi.road_distance_km} km
                        </td>
                        <td className="py-3.5 px-3.5 text-red-700 font-semibold">
                          -{formatINR(mandi.total_transport_cost_inr + mandi.apmc_cess_amount_inr + mandi.unloading_labor_cost_inr)}
                        </td>
                        <td className="py-3.5 px-3.5">
                          <span className={`text-base font-black ${isBest ? 'text-[#087F5B]' : 'text-[#172B24]'}`}>
                            {formatINR(mandi.net_earnings_inr)}
                          </span>
                          <span className="text-[11px] text-[#64748B] block font-medium">
                            ₹{mandi.net_realized_price_per_qtl}/Qtl net
                          </span>
                        </td>
                        <td className="py-3.5 px-3.5">
                          {isBest ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#087F5B] text-white">
                              ★ Top Return
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B]">
                              Alternative
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card C: Visual Analytics Grid (Interactive Bar Chart & Mandi Map) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Chart: Net Earnings Comparison */}
            <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-[#172B24]">
                    {t('rec.chart_title')}
                  </h4>
                  <p className="text-xs text-[#64748B]">
                    Clear visual comparison of farmer in-hand net earnings (₹)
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
                      formatter={(val: number) => [`₹${val.toLocaleString('en-IN')}`, 'Net Return']}
                      labelFormatter={(label) => `APMC: ${label}`}
                      contentStyle={{
                        borderRadius: '0.75rem',
                        border: '1px solid #CBD5E1',
                        boxShadow: '0 4px 15px rgba(0,0,0,0.06)',
                      }}
                    />
                    <Bar dataKey="netEarnings" radius={[8, 8, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.isBest ? '#087F5B' : '#94A3B8'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-center justify-center gap-6 pt-2 border-t border-stone-100 text-xs font-semibold">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-md bg-[#087F5B]" />
                  <span>Recommended Winner</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-md bg-[#94A3B8]" />
                  <span>Other Nearby APMCs</span>
                </div>
              </div>
            </div>

            {/* Map: Geographic Network */}
            <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-[#172B24]">
                    {t('rec.map_title')}
                  </h4>
                  <p className="text-xs text-[#64748B]">
                    Geographic position of evaluated mandis relative to your farm
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-[#E6F4EA] text-[#087F5B]">
                  <MapPin className="w-4 h-4" />
                </div>
              </div>

              <div className="h-72 w-full rounded-2xl overflow-hidden border border-stone-200">
                <DynamicMandiMap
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

              <div className="text-[11px] text-[#64748B] flex items-center justify-between pt-1">
                <span>📍 Blue/Green Pins = APMC Mandis</span>
                <span>Click markers to inspect quotes</span>
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
};
