'use client';

import React, { useState } from 'react';
import { useLanguage } from '../common/language-context';
import { SmartRecommendationResult, MandiCostBreakdown, VehicleType } from '@/types/advisor';
import { formatINR } from '@/lib/utils';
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
} from 'lucide-react';

// Preset representative farmer locations across primary agricultural hubs
const FARMER_LOCATION_PRESETS = [
  { name: 'Dewas Rural (MP)', lat: 22.9676, lng: 76.0534, state: 'Madhya Pradesh' },
  { name: 'Indore Rural / Sanwer (MP)', lat: 22.75, lng: 75.83, state: 'Madhya Pradesh' },
  { name: 'Ujjain Rural / Tarana (MP)', lat: 23.2, lng: 75.8, state: 'Madhya Pradesh' },
  { name: 'Nashik / Niphad (MH)', lat: 20.08, lng: 74.11, state: 'Maharashtra' },
  { name: 'Latur Rural (MH)', lat: 18.4, lng: 76.58, state: 'Maharashtra' },
  { name: 'Ludhiana Rural (PB)', lat: 30.9, lng: 75.85, state: 'Punjab' },
  { name: 'Karnal Rural (HR)', lat: 29.68, lng: 76.98, state: 'Haryana' },
  { name: 'Kota Rural (RJ)', lat: 25.18, lng: 75.83, state: 'Rajasthan' },
];

interface AdvisorCalculatorProps {
  onRecommendationCalculated?: (result: SmartRecommendationResult) => void;
}

export const SmartAdvisorCalculator: React.FC<AdvisorCalculatorProps> = ({
  onRecommendationCalculated,
}) => {
  const { language } = useLanguage();

  const [cropCode, setCropCode] = useState<string>('WHEAT');
  const [quantity, setQuantity] = useState<number>(30);
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<number>(0);
  const [maxRadius, setMaxRadius] = useState<number>(200);
  const [vehicleOverride, setVehicleOverride] = useState<string>('auto');

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<SmartRecommendationResult | null>(null);
  const [expandedMandiId, setExpandedMandiId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCalculate = async () => {
    setIsLoading(true);
    setError(null);

    const preset = FARMER_LOCATION_PRESETS[selectedPresetIndex];

    try {
      const res = await fetch('/api/calculate/net-earnings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crop_code: cropCode,
          quantity_quintals: Number(quantity),
          farmer_lat: preset.lat,
          farmer_lng: preset.lng,
          farmer_location_name: preset.name,
          selected_vehicle_type: vehicleOverride !== 'auto' ? vehicleOverride : undefined,
          max_travel_radius_km: Number(maxRadius),
        }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        setResult(data.data);
        if (onRecommendationCalculated) {
          onRecommendationCalculated(data.data);
        }
      } else {
        setError(data.error || 'No viable mandis found within radius.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to connect to recommendation engine.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Input Card */}
      <div className="bg-white border border-emerald-900/10 rounded-3xl p-6 shadow-sm">
        <div className="flex items-center gap-2.5 pb-4 border-b border-stone-100 mb-5">
          <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-800">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-stone-900">
              {language === 'hi' ? 'स्मार्ट मंडी एवं शुद्ध मुनाफा कैलकुलेटर' : 'Smart Selling & Net Profit Calculator'}
            </h2>
            <p className="text-xs text-stone-500">
              {language === 'hi'
                ? 'डीजल, भाड़ा और मंडी टैक्स काटकर सबसे ज्यादा शुद्ध लाभ देने वाली मंडी जानें'
                : 'Deterministic net in-pocket earnings after fuel, transport, and APMC fees'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Crop Selector */}
          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
              {language === 'hi' ? 'फ़सल का चयन करें' : 'Select Commodity'}
            </label>
            <select
              value={cropCode}
              onChange={(e) => setCropCode(e.target.value)}
              className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              <option value="WHEAT">{language === 'hi' ? 'गेहूं (Wheat)' : 'Wheat (Gehun)'}</option>
              <option value="SOYABEAN">{language === 'hi' ? 'सोयाबीन (Soyabean)' : 'Soyabean'}</option>
              <option value="ONION">{language === 'hi' ? 'प्याज (Onion)' : 'Onion (Pyaaz)'}</option>
              <option value="CHANA">{language === 'hi' ? 'चना (Gram / Chickpea)' : 'Gram / Chana'}</option>
              <option value="GARLIC">{language === 'hi' ? 'लहसुन (Garlic)' : 'Garlic (Lahsun)'}</option>
              <option value="COTTON">{language === 'hi' ? 'कपास (Cotton)' : 'Cotton (Kapas)'}</option>
              <option value="PADDY">{language === 'hi' ? 'धान (Paddy / Rice)' : 'Paddy / Basmati'}</option>
            </select>
          </div>

          {/* Produce Quantity */}
          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
              {language === 'hi' ? 'उपज मात्रा (क्विंटल में)' : 'Produce Quantity (Quintals)'}
            </label>
            <div className="relative">
              <input
                type="number"
                min="1"
                max="500"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="w-full p-2.5 pr-12 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-bold text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-stone-400">
                Qtl
              </span>
            </div>
          </div>

          {/* Farmer Location Preset */}
          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
              {language === 'hi' ? 'किसान का स्थान / फार्म' : 'Farmer Farm Location'}
            </label>
            <select
              value={selectedPresetIndex}
              onChange={(e) => setSelectedPresetIndex(Number(e.target.value))}
              className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              {FARMER_LOCATION_PRESETS.map((preset, idx) => (
                <option key={preset.name} value={idx}>
                  {preset.name}
                </option>
              ))}
            </select>
          </div>

          {/* Vehicle Type */}
          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
              {language === 'hi' ? 'वाहन प्रकार' : 'Vehicle Selection'}
            </label>
            <select
              value={vehicleOverride}
              onChange={(e) => setVehicleOverride(e.target.value)}
              className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            >
              <option value="auto">{language === 'hi' ? '⚡ स्वतः उपयुक्त वाहन चुनें' : '⚡ Auto-Select Optimal Vehicle'}</option>
              <option value="mini_truck">Tata Ace (≤15 Qtl)</option>
              <option value="pickup">Bolero Camper (≤30 Qtl)</option>
              <option value="tractor">Tractor Trolley (≤60 Qtl)</option>
              <option value="medium_truck">Eicher 6-Wheeler (≤120 Qtl)</option>
            </select>
          </div>

        </div>

        {/* Action Button */}
        <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between">
          <span className="text-xs text-stone-500 font-medium hidden sm:inline">
            <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-emerald-600" />
            Deterministic server calculation • Real Government AGMARKNET rates
          </span>

          <button
            onClick={handleCalculate}
            disabled={isLoading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-emerald-700 hover:bg-emerald-800 text-white transition-all shadow-md shadow-emerald-700/20 active:scale-95 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isLoading ? (language === 'hi' ? 'गणना जारी है...' : 'Calculating...') : (language === 'hi' ? 'सर्वोत्तम मंडी व मुनाफा निकालें' : 'Calculate Optimal Mandi')}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Display */}
      {result && (
        <div className="space-y-6 animate-fadeIn">
          
          {/* Recommendation Banner */}
          <div className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-green-900 rounded-3xl p-6 sm:p-7 text-white shadow-xl relative overflow-hidden">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative z-10">
              <div className="space-y-2 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                  {language === 'hi' ? 'सर्वोत्तम लाभ सिफारिश' : 'Top Recommendation'}
                </span>
                <h3 className="text-xl sm:text-2xl font-black font-serif text-white">
                  {language === 'hi' ? result.verdict.verdict_hi : result.verdict.verdict_en}
                </h3>
                <div className="space-y-1 text-xs text-emerald-100/90 pt-1">
                  {(language === 'hi' ? result.verdict.key_reasons_hi : result.verdict.key_reasons_en).map((reason, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      <span>{reason}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Net Extra In-Hand Profit Metric */}
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/20 text-center flex-shrink-0 w-full md:w-auto">
                <span className="text-[11px] font-bold text-emerald-200 uppercase tracking-wider block">
                  {language === 'hi' ? 'अतिरिक्त शुद्ध बचत' : 'Extra In-Pocket Profit'}
                </span>
                <span className="text-3xl font-extrabold text-white block my-1">
                  +{formatINR(result.verdict.additional_gain_inr)}
                </span>
                <span className="text-xs text-emerald-300 font-semibold bg-emerald-950/40 px-2.5 py-0.5 rounded-full">
                  +{result.verdict.percent_gain}% higher than closest APMC
                </span>
              </div>
            </div>
          </div>

          {/* Mandi Options Comparison Cards */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-stone-800 uppercase tracking-wider">
              {language === 'hi' ? 'सभी मंडियों का शुद्ध मुनाफा तुलना तालिका' : 'Nearby Mandi Net Return Comparison'}
            </h4>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {result.options.map((mandi, idx) => {
                const isBest = idx === 0;
                const isExpanded = expandedMandiId === mandi.mandi_id;

                return (
                  <div
                    key={mandi.mandi_id}
                    className={`bg-white border rounded-3xl p-5 shadow-sm transition-all duration-200 flex flex-col justify-between ${
                      isBest
                        ? 'border-emerald-600 ring-2 ring-emerald-600/20 shadow-md'
                        : 'border-stone-200'
                    }`}
                  >
                    <div>
                      {/* Mandi Header */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-0.5">
                            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{mandi.district}, {mandi.state}</span>
                          </div>
                          <h4 className="text-base font-bold text-stone-900 leading-snug">
                            {mandi.mandi_name}
                          </h4>
                        </div>
                        {isBest ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-700 text-white shadow-sm">
                            ★ Top Choice
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-100 text-stone-600">
                            Rank #{idx + 1}
                          </span>
                        )}
                      </div>

                      {/* Distance & Modal Price Badges */}
                      <div className="grid grid-cols-2 gap-2 text-xs py-2 border-y border-stone-100 mb-4">
                        <div>
                          <span className="text-[10px] text-stone-400 block font-semibold">ROAD DISTANCE</span>
                          <span className="font-bold text-stone-800">{mandi.road_distance_km} km</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-stone-400 block font-semibold">QUOTED PRICE</span>
                          <span className="font-bold text-stone-800">{formatINR(mandi.modal_price_per_qtl)}/Qtl</span>
                        </div>
                      </div>

                      {/* NET IN-POCKET EARNINGS */}
                      <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-100 text-center mb-4">
                        <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">
                          {language === 'hi' ? 'किसान की शुद्ध बचत (जेब में)' : 'Net In-Pocket Earnings'}
                        </span>
                        <span className="text-2xl font-black text-emerald-950 font-sans block my-0.5">
                          {formatINR(mandi.net_earnings_inr)}
                        </span>
                        <span className="text-xs font-semibold text-emerald-700">
                          Effective: {formatINR(mandi.net_realized_price_per_qtl)} / Quintal
                        </span>
                      </div>

                      {/* Cost Deductions Summary */}
                      <div className="space-y-1.5 text-xs text-stone-600">
                        <div className="flex justify-between">
                          <span className="flex items-center gap-1 text-stone-500">
                            <Fuel className="w-3.5 h-3.5 text-stone-400" />
                            Transport & Toll:
                          </span>
                          <strong className="text-red-700">-{formatINR(mandi.total_transport_cost_inr)}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="flex items-center gap-1 text-stone-500">
                            <Receipt className="w-3.5 h-3.5 text-stone-400" />
                            APMC Cess & Labor:
                          </span>
                          <strong className="text-stone-700">
                            -{formatINR(mandi.apmc_cess_amount_inr + mandi.unloading_labor_cost_inr)}
                          </strong>
                        </div>
                        <div className="flex justify-between pt-1 border-t border-stone-100 font-bold text-stone-800">
                          <span>Gross Revenue:</span>
                          <span>{formatINR(mandi.gross_revenue_inr)}</span>
                        </div>
                      </div>

                      {/* Itemized Cost Details Drawer */}
                      {isExpanded && (
                        <div className="mt-4 pt-3 border-t border-dashed border-stone-200 text-[11px] space-y-1.5 bg-stone-50 p-3 rounded-xl animate-fadeIn">
                          <div className="font-bold text-stone-700 mb-1">Itemized Deduction Details:</div>
                          <div className="flex justify-between">
                            <span>Vehicle Used:</span>
                            <span className="font-medium">{mandi.vehicle_used.name_en} ({mandi.vehicle_count} trip)</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Base Hire Fee:</span>
                            <span>{formatINR(mandi.base_transport_cost_inr)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Running Fuel (Round Trip):</span>
                            <span>{formatINR(mandi.distance_fuel_cost_inr)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Estimated Tolls:</span>
                            <span>{formatINR(mandi.estimated_toll_inr)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Mandi Cess ({mandi.apmc_cess_percent}%):</span>
                            <span>{formatINR(mandi.apmc_cess_amount_inr)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Labor / Palledari:</span>
                            <span>{formatINR(mandi.unloading_labor_cost_inr)}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => setExpandedMandiId(isExpanded ? null : mandi.mandi_id)}
                      className="mt-4 pt-2 border-t border-stone-100 w-full inline-flex items-center justify-center gap-1 text-xs font-semibold text-stone-500 hover:text-stone-800 transition-colors"
                    >
                      <span>{isExpanded ? 'Hide Itemized Breakdown' : 'View Itemized Breakdown'}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      )}

    </div>
  );
};

