'use client';

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../common/language-context';
import { FPOGroupPool } from '@/types/marketplace';
import { formatINR } from '@/lib/utils';
import {
  Users,
  TrendingUp,
  Truck,
  CheckCircle2,
  Calendar,
  Layers,
  ArrowRight,
  ShieldCheck,
  Plus,
} from 'lucide-react';

export const FPOGroupSelling: React.FC = () => {
  const { language } = useLanguage();
  const [pools, setPools] = useState<FPOGroupPool[]>([]);
  const [contributePoolId, setContributePoolId] = useState<string | null>(null);
  const [contributeQty, setContributeQty] = useState<number>(20);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchPools = async () => {
    try {
      const res = await fetch('/api/marketplace/fpo');
      const data = await res.json();
      if (data.success && data.pools) {
        setPools(data.pools);
      }
    } catch (err) {
      console.error('Failed to load FPO pools:', err);
    }
  };

  useEffect(() => {
    fetchPools();
  }, []);

  const handleContribute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contributePoolId || contributeQty <= 0) return;
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/marketplace/fpo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pool_id: contributePoolId,
          quantity_quintals: Number(contributeQty),
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Successfully pooled ${contributeQty} Qtl into collective lot!`);
        fetchPools();
        setTimeout(() => {
          setContributePoolId(null);
          setSuccessMessage(null);
        }, 3000);
      }
    } catch (err) {
      console.error('Failed to pool produce:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-green-900 to-emerald-950 rounded-3xl p-6 sm:p-7 text-white shadow-lg">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-emerald-200 border border-white/20">
            <Users className="w-3.5 h-3.5 text-emerald-300" />
            <span>Collective Bargaining & Logistics Pooling</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black font-serif text-white">
            {language === 'hi'
              ? 'FPO समूह-बिक्री एवं थोक भाड़ा बचत'
              : 'FPO Collective Selling & Freight Pooling'}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
            {language === 'hi'
              ? 'छोटे किसान अपनी उपज को एक साथ मिलाकर थोक लॉट तैयार करें। बड़े मिल मालिकों से 5-8% अधिक भाव पाएं और परिवहन भाड़े में 20-30% की सीधी बचत करें।'
              : 'Smallholder farmers pool produce to negotiate institutional bulk contracts with flour/dal mills while sharing heavy commercial vehicle transport.'}
          </p>
        </div>
      </div>

      {/* Pools Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {pools.map((pool) => {
          const progressPercent = Math.min(
            100,
            Math.round((pool.current_pooled_volume_quintals / pool.target_pool_volume_quintals) * 100)
          );

          return (
            <div
              key={pool.id}
              className="bg-white border border-emerald-900/10 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                {/* Pool Header */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      {pool.district}, {pool.state}
                    </span>
                    <h3 className="text-base font-bold text-stone-900 mt-1 leading-snug">
                      {pool.fpo_name}
                    </h3>
                  </div>

                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-800 border border-green-300">
                    Open Pool
                  </span>
                </div>

                {/* Target Crop & Buyer Information */}
                <div className="p-3 bg-stone-50 rounded-2xl border border-stone-100 mb-4 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-stone-500">Commodity:</span>
                    <strong className="text-stone-900">{pool.commodity_name} ({pool.variety})</strong>
                  </div>
                  {pool.negotiated_buyer_name && (
                    <div className="flex justify-between pt-1 border-t border-stone-200/60">
                      <span className="text-stone-500">Institutional Buyer:</span>
                      <strong className="text-emerald-900">{pool.negotiated_buyer_name}</strong>
                    </div>
                  )}
                </div>

                {/* Benefits Badges */}
                <div className="grid grid-cols-2 gap-2 text-xs mb-4">
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-950 text-center">
                    <span className="text-[10px] uppercase font-bold text-emerald-700 block">BULK PREMIUM</span>
                    <span className="font-extrabold text-sm block">+{pool.bulk_premium_percentage}%</span>
                    <span className="text-[10px] text-emerald-600">above spot</span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-950 text-center">
                    <span className="text-[10px] uppercase font-bold text-emerald-700 block">FREIGHT SAVING</span>
                    <span className="font-extrabold text-sm block">-{pool.freight_savings_percent}%</span>
                    <span className="text-[10px] text-emerald-600">shared transit</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5 mb-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-stone-600">Lot Progress:</span>
                    <span className="text-emerald-900 font-bold">
                      {pool.current_pooled_volume_quintals} / {pool.target_pool_volume_quintals} Qtl ({progressPercent}%)
                    </span>
                  </div>
                  <div className="w-full bg-stone-100 rounded-full h-2 overflow-hidden border border-stone-200">
                    <div
                      className="bg-emerald-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-stone-400">
                    <span>{pool.participating_farmers_count} farmers joined</span>
                    <span>Closes: {pool.closing_date}</span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-5 pt-3 border-t border-stone-100">
                <button
                  onClick={() => setContributePoolId(pool.id)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 transition-all shadow-sm active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  <span>Pool Your Produce</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Contribution Dialog */}
      {contributePoolId && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-scaleUp">
            
            <h3 className="text-base font-bold text-stone-900">
              Contribute Produce to FPO Collective Lot
            </h3>

            {successMessage ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <span>{successMessage}</span>
              </div>
            ) : (
              <form onSubmit={handleContribute} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Your Produce Volume to Pool (Quintals)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="200"
                    required
                    value={contributeQty}
                    onChange={(e) => setContributeQty(Number(e.target.value))}
                    className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-sm font-bold text-stone-900"
                  />
                  <span className="text-[11px] text-stone-400 mt-1 block">
                    Minimum lot size for this pool: 10 Quintals
                  </span>
                </div>

                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-xs text-emerald-900 space-y-1">
                  <div className="font-bold flex items-center gap-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>FPO Quality & Weighment Guarantee</span>
                  </div>
                  <p>
                    Produce is assayed, weighed at common aggregation center, and sold directly under single institutional invoice.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setContributePoolId(null)}
                    className="px-4 py-2 text-xs font-bold text-stone-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-md"
                  >
                    {isSubmitting ? 'Joining...' : 'Confirm Pooling'}
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

    </div>
  );
};

