'use client';

import React, { useState } from 'react';
import { useLanguage } from '../common/language-context';
import { FarmerProduceListing, QualityGrade, DeliveryMode } from '@/types/marketplace';
import { formatINR } from '@/lib/utils';
import { X, Sprout, CheckCircle2, AlertCircle } from 'lucide-react';

interface CreateListingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onListingCreated: (listing: FarmerProduceListing) => void;
}

export const CreateListingModal: React.FC<CreateListingModalProps> = ({
  isOpen,
  onClose,
  onListingCreated,
}) => {
  const { language } = useLanguage();

  const [farmerName, setFarmerName] = useState('Ramesh Patel');
  const [farmerPhone, setFarmerPhone] = useState('+91-98260-12345');
  const [farmerState, setFarmerState] = useState('Madhya Pradesh');
  const [farmerDistrict, setFarmerDistrict] = useState('Dewas');
  const [cropCode, setCropCode] = useState('WHEAT');
  const [cropName, setCropName] = useState('Wheat (Gehun)');
  const [variety, setVariety] = useState('Lokwan Premium');
  const [quantity, setQuantity] = useState(40);
  const [qualityGrade, setQualityGrade] = useState<QualityGrade>('Grade_A');
  const [askingPrice, setAskingPrice] = useState(2850);
  const [minPrice, setMinPrice] = useState(2700);
  const [deliveryPref, setDeliveryPref] = useState<DeliveryMode>('farm_gate_pickup');
  const [isFpoPooled, setIsFpoPooled] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCropChange = (code: string) => {
    setCropCode(code);
    const names: Record<string, string> = {
      WHEAT: 'Wheat (Gehun)',
      SOYABEAN: 'Soyabean',
      ONION: 'Onion (Pyaaz)',
      CHANA: 'Gram / Chickpea',
      GARLIC: 'Garlic (Lahsun)',
      COTTON: 'Cotton (Kapas)',
    };
    setCropName(names[code] || code);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/marketplace/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmer_name: farmerName,
          farmer_phone: farmerPhone,
          farmer_state: farmerState,
          farmer_district: farmerDistrict,
          commodity_code: cropCode,
          commodity_name: cropName,
          variety,
          quantity_quintals: Number(quantity),
          quality_grade: qualityGrade,
          asking_price_per_qtl: Number(askingPrice),
          min_acceptable_price_per_qtl: Number(minPrice),
          mandi_benchmark_modal: 2680,
          delivery_preference: deliveryPref,
          is_fpo_pooled: isFpoPooled,
        }),
      });

      const data = await res.json();
      if (data.success && data.listing) {
        onListingCreated(data.listing);
        onClose();
      } else {
        setError(data.error || 'Failed to submit listing');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-stone-200 rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8 animate-scaleUp">
        
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-stone-900">
                {language === 'hi' ? 'अपनी उपज बिक्री के लिए सूचीबद्ध करें' : 'List Produce for Direct Sale'}
              </h3>
              <p className="text-xs text-stone-500">
                {language === 'hi'
                  ? 'सीधे सत्यापित थोक खरीदारों, मिल मालिकों और FPO से उचित मूल्य पाएं'
                  : 'Connect directly with verified millers, processors, and bulk buyers'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 font-bold p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Farmer Name</label>
              <input
                type="text"
                required
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Contact Phone</label>
              <input
                type="text"
                required
                value={farmerPhone}
                onChange={(e) => setFarmerPhone(e.target.value)}
                className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">State</label>
              <select
                value={farmerState}
                onChange={(e) => setFarmerState(e.target.value)}
                className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900"
              >
                <option value="Madhya Pradesh">Madhya Pradesh</option>
                <option value="Maharashtra">Maharashtra</option>
                <option value="Punjab">Punjab</option>
                <option value="Haryana">Haryana</option>
                <option value="Rajasthan">Rajasthan</option>
                <option value="Uttar Pradesh">Uttar Pradesh</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">District</label>
              <input
                type="text"
                required
                value={farmerDistrict}
                onChange={(e) => setFarmerDistrict(e.target.value)}
                className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Commodity</label>
              <select
                value={cropCode}
                onChange={(e) => handleCropChange(e.target.value)}
                className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900"
              >
                <option value="WHEAT">Wheat (गेहूं)</option>
                <option value="SOYABEAN">Soyabean (सोयाबीन)</option>
                <option value="ONION">Onion (प्याज)</option>
                <option value="CHANA">Gram / Chana (चना)</option>
                <option value="GARLIC">Garlic (लहसुन)</option>
                <option value="COTTON">Cotton (कपास)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Variety</label>
              <input
                type="text"
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Quantity (Quintals)</label>
              <input
                type="number"
                min="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-bold text-stone-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Asking Price (₹/Quintal)</label>
              <input
                type="number"
                min="100"
                required
                value={askingPrice}
                onChange={(e) => setAskingPrice(Number(e.target.value))}
                className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-bold text-emerald-900"
              />
              <span className="text-[11px] text-stone-500 mt-0.5 block">
                Local APMC Modal Benchmark: <b>₹2,680/Qtl</b>
              </span>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Min Acceptable Price (₹/Qtl)</label>
              <input
                type="number"
                min="100"
                required
                value={minPrice}
                onChange={(e) => setMinPrice(Number(e.target.value))}
                className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Delivery Preference</label>
              <select
                value={deliveryPref}
                onChange={(e) => setDeliveryPref(e.target.value as DeliveryMode)}
                className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900"
              >
                <option value="farm_gate_pickup">Farm-Gate Pickup (Buyer transports)</option>
                <option value="mandi_delivery">Delivery at Local APMC Yard</option>
                <option value="buyer_warehouse">Direct to Buyer Warehouse</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Quality Grade</label>
              <select
                value={qualityGrade}
                onChange={(e) => setQualityGrade(e.target.value as QualityGrade)}
                className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm font-semibold text-stone-900"
              >
                <option value="Grade_A">Grade A (Premium / Cleaned)</option>
                <option value="FAQ">FAQ (Fair Average Quality)</option>
                <option value="Grade_B">Grade B (Standard)</option>
              </select>
            </div>
          </div>

          {/* FPO Group Pool Checkbox */}
          <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl flex items-center gap-3">
            <input
              type="checkbox"
              id="fpo-pool-check"
              checked={isFpoPooled}
              onChange={(e) => setIsFpoPooled(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
            />
            <label htmlFor="fpo-pool-check" className="text-xs text-emerald-950 font-medium cursor-pointer">
              <b>Enable FPO Collective Pooling:</b> Combine my lot with nearby farmers for bulk freight discounts and institutional mill negotiations.
            </label>
          </div>

          {/* Submit Action */}
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 disabled:opacity-50"
            >
              {isSubmitting ? 'Publishing...' : 'Publish Listing'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};

