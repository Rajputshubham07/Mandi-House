'use client';

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../common/language-context';
import { PriceAlert } from '@/types/marketplace';
import { formatINR } from '@/lib/utils';
import {
  Bell,
  Plus,
  Trash2,
  CheckCircle2,
  MessageSquare,
  Smartphone,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

export const PriceAlertsManager: React.FC = () => {
  const { language } = useLanguage();
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [commodityCode, setCommodityCode] = useState('WHEAT');
  const [commodityName, setCommodityName] = useState('Wheat (Gehun)');
  const [mandiName, setMandiName] = useState('Indore APMC');
  const [targetPrice, setTargetPrice] = useState(2850);
  const [condition, setCondition] = useState<'above' | 'below'>('above');
  const [channel, setChannel] = useState<'in_app' | 'sms' | 'whatsapp'>('whatsapp');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const fetchAlerts = async () => {
    try {
      const res = await fetch('/api/alerts');
      const data = await res.json();
      if (data.success && data.alerts) {
        setAlerts(data.alerts);
      }
    } catch (err) {
      console.error('Failed to load alerts:', err);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const handleCommodityChange = (code: string) => {
    setCommodityCode(code);
    const names: Record<string, string> = {
      WHEAT: 'Wheat (Gehun)',
      SOYABEAN: 'Soyabean',
      ONION: 'Onion (Pyaaz)',
      CHANA: 'Gram (Chana)',
      GARLIC: 'Garlic (Lahsun)',
    };
    setCommodityName(names[code] || code);
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commodity_code: commodityCode,
          commodity_name: commodityName,
          mandi_name: mandiName,
          target_price_inr: Number(targetPrice),
          condition,
          notify_channel: channel,
        }),
      });

      const data = await res.json();
      if (data.success && data.alert) {
        setAlerts((prev) => [data.alert, ...prev]);
        setStatusMsg(`Alert set: Notify when ${commodityName} goes ${condition} ${formatINR(targetPrice)}!`);
        setTimeout(() => setStatusMsg(null), 4000);
      }
    } catch (err) {
      console.error('Failed to create alert:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Alert Creator Card */}
      <div className="bg-white border border-emerald-900/10 rounded-3xl p-6 shadow-sm">
        <div className="flex items-center gap-2.5 pb-4 border-b border-stone-100 mb-5">
          <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-800">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-stone-900">
              {language === 'hi' ? 'दैनिक मंडी भाव अलर्ट प्रबंधक' : 'Mandi Price & Supply Alert Manager'}
            </h3>
            <p className="text-xs text-stone-500">
              {language === 'hi'
                ? 'जब भी आपकी फ़सल का भाव आपके लक्ष्य से ऊपर जाए, सीधे WhatsApp या SMS पर सूचना पाएं'
                : 'Receive automated notifications when official APMC rates cross your selling target'}
            </p>
          </div>
        </div>

        {statusMsg && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        <form onSubmit={handleCreateAlert} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Crop</label>
            <select
              value={commodityCode}
              onChange={(e) => handleCommodityChange(e.target.value)}
              className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-900"
            >
              <option value="WHEAT">Wheat (गेहूं)</option>
              <option value="SOYABEAN">Soyabean (सोयाबीन)</option>
              <option value="ONION">Onion (प्याज)</option>
              <option value="CHANA">Gram (चना)</option>
              <option value="GARLIC">Garlic (लहसुन)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Mandi / APMC</label>
            <input
              type="text"
              value={mandiName}
              onChange={(e) => setMandiName(e.target.value)}
              className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Condition</label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as 'above' | 'below')}
              className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-900"
            >
              <option value="above">Price Rises Above (≥)</option>
              <option value="below">Price Drops Below (≤)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Target Rate (₹/Qtl)</label>
            <input
              type="number"
              min="100"
              required
              value={targetPrice}
              onChange={(e) => setTargetPrice(Number(e.target.value))}
              className="w-full p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold text-emerald-950"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full p-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 disabled:opacity-50"
            >
              Set Price Alert
            </button>
          </div>
        </form>
      </div>

      {/* Active Alerts List */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-stone-800 uppercase tracking-wider">
          Your Configured Price Alerts ({alerts.length})
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {alerts.map((alt) => (
            <div
              key={alt.id}
              className="bg-white border border-stone-200 rounded-2xl p-4 shadow-sm flex items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-stone-900 text-sm">{alt.commodity_name}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Active
                  </span>
                </div>
                <div className="text-xs text-stone-600">
                  Target: <b>{alt.condition.toUpperCase()} {formatINR(alt.target_price_inr)}</b> / Qtl
                </div>
                <div className="text-[11px] text-stone-400">
                  APMC: {alt.mandi_name || 'All Nearby'} • Via {alt.notify_channel.toUpperCase()}
                </div>
              </div>

              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <Smartphone className="w-4 h-4" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Hindi & English Notification Preview Simulator */}
      <div className="bg-stone-900 text-white rounded-3xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
          <MessageSquare className="w-4 h-4" />
          <span>Real-time Notification Preview (WhatsApp / SMS Engine)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="bg-stone-800/90 rounded-2xl p-4 text-xs font-mono border border-stone-700/60 leading-relaxed text-emerald-100">
            <span className="text-[10px] font-bold text-stone-400 block mb-1 uppercase">HINDI SMS FORMAT:</span>
            "🌾 [किसानमित्र अलर्ट] किसान भाई, आज इंदौर कृषि मंडी में गेहूं का मॉडल भाव ₹2,780/क्विंटल पहुंच गया है, जो आपके लक्ष्य ₹2,750 से अधिक है। आज माल मंडी ले जाने पर शुद्ध लाभ ₹1,02,400 अनुमानित है।"
          </div>

          <div className="bg-stone-800/90 rounded-2xl p-4 text-xs font-mono border border-stone-700/60 leading-relaxed text-emerald-100">
            <span className="text-[10px] font-bold text-stone-400 block mb-1 uppercase">ENGLISH WHATSAPP FORMAT:</span>
            "🌾 [KisanMitra Alert] Hello Farmer, Wheat modal price at Indore APMC has touched ₹2,780/Qtl, crossing your trigger ₹2,750. 3-day forecast is bullish. Estimated in-pocket profit after diesel: ₹1,02,400."
          </div>
        </div>
      </div>

    </div>
  );
};

