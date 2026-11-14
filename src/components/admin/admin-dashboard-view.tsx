'use client';

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../common/language-context';
import { AdminSystemMetrics, MarketplaceInquiry } from '@/types/marketplace';
import { formatINR, formatDate } from '@/lib/utils';
import {
  ShieldCheck,
  Users,
  Building2,
  Sprout,
  TrendingUp,
  Activity,
  CheckCircle2,
  RefreshCw,
  Layers,
  FileText,
} from 'lucide-react';

export const AdminDashboardView: React.FC = () => {
  const { language } = useLanguage();
  const [metrics, setMetrics] = useState<AdminSystemMetrics | null>(null);
  const [inquiries, setInquiries] = useState<MarketplaceInquiry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchAdminData = async () => {
      setIsLoading(true);
      try {
        const [mRes, iRes] = await Promise.all([
          fetch('/api/admin/metrics'),
          fetch('/api/marketplace/inquiries'),
        ]);

        const mData = await mRes.json();
        const iData = await iRes.json();

        if (mData.success && mData.metrics) setMetrics(mData.metrics);
        if (iData.success && iData.inquiries) setInquiries(iData.inquiries);
      } catch (err) {
        console.error('Failed to load admin metrics:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAdminData();
  }, []);

  return (
    <div className="space-y-6">
      
      {/* Admin Header */}
      <div className="bg-white border border-emerald-900/10 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-stone-900">
              {language === 'hi' ? 'किसानमित्र AI - मुख्य प्रशासनिक नियंत्रण कक्ष' : 'KisanMitra AI — Admin Command Center'}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
              Platform Oversight
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Real-time telemetry, data.gov.in sync health, marketplace transaction logs, and farmer impact metrics.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 px-3.5 py-1.5 rounded-xl border border-emerald-200">
          <Activity className="w-4 h-4 text-emerald-600 animate-pulse" />
          <span>Ingestion Status: OPTIMAL</span>
        </div>
      </div>

      {/* KPI Stats Grid */}
      {metrics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          
          <div className="bg-white border border-stone-200 rounded-3xl p-5 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-stone-400">
              <span className="text-[10px] uppercase font-bold">REGISTERED FARMERS</span>
              <Users className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-stone-900">{metrics.total_registered_farmers}</div>
            <div className="text-[11px] text-emerald-700 font-semibold">+42 this week</div>
          </div>

          <div className="bg-white border border-stone-200 rounded-3xl p-5 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-stone-400">
              <span className="text-[10px] uppercase font-bold">VERIFIED BUYERS & MILLS</span>
              <Building2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-stone-900">{metrics.total_registered_buyers}</div>
            <div className="text-[11px] text-emerald-700 font-semibold">ITC, Adani, Sahyadri</div>
          </div>

          <div className="bg-white border border-stone-200 rounded-3xl p-5 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-stone-400">
              <span className="text-[10px] uppercase font-bold">ACTIVE PRODUCE VOLUME</span>
              <Sprout className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-emerald-950">{metrics.total_listed_volume_quintals} Qtl</div>
            <div className="text-[11px] text-stone-500 font-medium">Across 412 active listings</div>
          </div>

          <div className="bg-white border border-stone-200 rounded-3xl p-5 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-stone-400">
              <span className="text-[10px] uppercase font-bold">ESTIMATED FARMER VALUE ADDED</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-emerald-800">{formatINR(metrics.estimated_farmer_added_value_inr)}</div>
            <div className="text-[11px] text-stone-500 font-medium">In saved freight & middlemen margin</div>
          </div>

        </div>
      )}

      {/* Sync Health & Data Audit Box */}
      <div className="bg-stone-900 text-white rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
            <RefreshCw className="w-4 h-4 text-emerald-400" />
            <span>Official data.gov.in AGMARKNET Synchronization Health</span>
          </div>
          <span className="text-xs text-stone-400 font-mono">
            Resource: 9ef84268-d588-465a-a308-a864a43d0070
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
          <div className="bg-stone-800/80 p-3 rounded-xl border border-stone-700/60">
            <span className="text-stone-400 block text-[10px] uppercase">LAST CRON RUN</span>
            <span className="text-white font-bold">2026-11-14 06:30:00 IST</span>
          </div>
          <div className="bg-stone-800/80 p-3 rounded-xl border border-stone-700/60">
            <span className="text-stone-400 block text-[10px] uppercase">BATCH RECORDS VALIDATED</span>
            <span className="text-emerald-400 font-bold">2,480 Quotations (100% Passed)</span>
          </div>
          <div className="bg-stone-800/80 p-3 rounded-xl border border-stone-700/60">
            <span className="text-stone-400 block text-[10px] uppercase">DUPLICATE PREVENTIONS</span>
            <span className="text-amber-400 font-bold">142 duplicates dropped on uq_constraint</span>
          </div>
        </div>
      </div>

      {/* Recent Marketplace Enquiries Log */}
      <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-sm space-y-4">
        <h4 className="text-sm font-bold text-stone-800 uppercase tracking-wider flex items-center gap-2">
          <FileText className="w-4 h-4 text-emerald-600" />
          Direct Farmer-to-Buyer Inquiries & Negotiations
        </h4>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-stone-50 text-stone-500 uppercase font-bold border-b border-stone-200">
              <tr>
                <th className="py-2.5 px-3">Enquiry ID</th>
                <th className="py-2.5 px-3">Buyer Company</th>
                <th className="py-2.5 px-3">Farmer</th>
                <th className="py-2.5 px-3">Commodity</th>
                <th className="py-2.5 px-3">Offered Rate</th>
                <th className="py-2.5 px-3">Quantity</th>
                <th className="py-2.5 px-3">Deal Value</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {inquiries.map((inq) => (
                <tr key={inq.id} className="hover:bg-stone-50/80">
                  <td className="py-2.5 px-3 font-mono font-semibold text-stone-700">{inq.id}</td>
                  <td className="py-2.5 px-3 font-bold text-stone-900">{inq.business_name}</td>
                  <td className="py-2.5 px-3 text-stone-700">{inq.farmer_name}</td>
                  <td className="py-2.5 px-3 font-semibold text-emerald-900">{inq.commodity_name}</td>
                  <td className="py-2.5 px-3 font-bold">{formatINR(inq.offered_price_per_qtl)}/Qtl</td>
                  <td className="py-2.5 px-3">{inq.requested_quantity_quintals} Qtl</td>
                  <td className="py-2.5 px-3 font-black text-emerald-950">{formatINR(inq.total_deal_value_inr)}</td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200 capitalize">
                      {inq.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

