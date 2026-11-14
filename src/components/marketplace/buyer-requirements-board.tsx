'use client';

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../common/language-context';
import { BuyerRequirement } from '@/types/marketplace';
import { formatINR } from '@/lib/utils';
import {
  Building2,
  MapPin,
  TrendingUp,
  Tag,
  ShieldCheck,
  CheckCircle,
  Phone,
  Search,
} from 'lucide-react';

export const BuyerRequirementsBoard: React.FC = () => {
  const { language } = useLanguage();
  const [buyers, setBuyers] = useState<BuyerRequirement[]>([]);
  const [selectedCrop, setSelectedCrop] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchBuyers = async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (selectedCrop !== 'ALL') params.set('crop', selectedCrop);
        const res = await fetch(`/api/marketplace/buyers?${params.toString()}`);
        const data = await res.json();
        if (data.success && data.buyers) {
          setBuyers(data.buyers);
        }
      } catch (err) {
        console.error('Failed to load buyer demands:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchBuyers();
  }, [selectedCrop]);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white border border-emerald-900/10 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-bold text-stone-900">
              {language === 'hi' ? 'थोक खरीदार एवं मिल मांग बोर्ड' : 'Wholesale Buyer & Institutional Demand Board'}
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
              Direct Procurement
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            {language === 'hi'
              ? 'खाद्य प्रसंस्करण मिलों, निर्यातकों और सॉल्वेंट प्लांटों द्वारा जारी की गई वास्तविक खरीद आवश्यकताएं'
              : 'Direct procurement tenders from verified agro-processors, dal/flour mills, and exporters'}
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {['ALL', 'WHEAT', 'SOYABEAN', 'ONION'].map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCrop(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCrop === c
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'bg-stone-50 border border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
            >
              {c === 'ALL' ? 'All Demands' : c}
            </button>
          ))}
        </div>
      </div>

      {/* Buyer Demand Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-56 bg-white border border-stone-200 rounded-3xl animate-pulse p-6" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {buyers.map((buyer) => (
            <div
              key={buyer.id}
              className="bg-white border border-emerald-900/10 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      {buyer.buyer_type.replace(/_/g, ' ')}
                    </span>
                    <h4 className="text-base font-bold text-stone-900 mt-1 leading-snug">
                      {buyer.business_name}
                    </h4>
                    <span className="text-xs text-stone-500 font-medium flex items-center gap-1 mt-0.5">
                      <Building2 className="w-3.5 h-3.5 text-stone-400" />
                      Rep: {buyer.buyer_name} • {buyer.district}, {buyer.state}
                    </span>
                  </div>

                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800 border border-green-300">
                    Open Demand
                  </span>
                </div>

                {/* Procurement Demand Box */}
                <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-100 space-y-2 mb-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-500">Target Commodity:</span>
                    <strong className="text-stone-900 text-sm">{buyer.commodity_name}</strong>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-500">Volume Required:</span>
                    <strong className="text-emerald-900 text-sm">{buyer.target_volume_quintals} Quintals</strong>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-500">Max Direct Offer Rate:</span>
                    <span className="font-extrabold text-emerald-950 text-base">
                      {formatINR(buyer.max_buying_price_per_qtl)} <span className="text-xs text-stone-500 font-normal">/ Qtl</span>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-stone-600 mb-3">
                  <div className="bg-stone-50 p-2 rounded-xl">
                    <span className="text-stone-400 block text-[10px] uppercase font-bold">SOURCING RADIUS</span>
                    <span className="font-semibold text-stone-800">Within {buyer.max_sourcing_radius_km} km</span>
                  </div>
                  <div className="bg-stone-50 p-2 rounded-xl">
                    <span className="text-stone-400 block text-[10px] uppercase font-bold">DELIVERY TERM</span>
                    <span className="font-semibold text-stone-800 capitalize">{buyer.delivery_required.replace(/_/g, ' ')}</span>
                  </div>
                </div>
              </div>

              {/* Direct Call / Contact Bar */}
              <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
                <span className="text-stone-500 font-mono text-[11px] flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" />
                  {buyer.phone_number}
                </span>

                <span className="text-emerald-800 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg">
                  Instant Payment Ready
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};

