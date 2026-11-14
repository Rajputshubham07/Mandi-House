'use client';

import React, { useState, useEffect } from 'react';
import { useLanguage } from '../common/language-context';
import { FarmerProduceListing, MarketplaceInquiry } from '@/types/marketplace';
import { CreateListingModal } from './create-listing-modal';
import { formatINR } from '@/lib/utils';
import {
  Sprout,
  Plus,
  MapPin,
  Tag,
  Calendar,
  Truck,
  Users,
  CheckCircle2,
  Send,
  X,
  Phone,
  ArrowRight,
  ShieldCheck,
  Building2,
} from 'lucide-react';

export const ProduceListingFeed: React.FC = () => {
  const { language } = useLanguage();

  const [listings, setListings] = useState<FarmerProduceListing[]>([]);
  const [selectedCrop, setSelectedCrop] = useState<string>('ALL');
  const [fpoOnly, setFpoOnly] = useState<boolean>(false);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Inquiry Dialog State
  const [selectedListingForInquiry, setSelectedListingForInquiry] = useState<FarmerProduceListing | null>(null);
  const [buyerName, setBuyerName] = useState('Anand Kulkarni');
  const [businessName, setBusinessName] = useState('ITC e-Choupal Procurement');
  const [buyerPhone, setBuyerPhone] = useState('+91-731-4099881');
  const [offeredPrice, setOfferedPrice] = useState<number>(2800);
  const [requestedQty, setRequestedQty] = useState<number>(30);
  const [pickupDate, setPickupDate] = useState('2026-11-18');
  const [notes, setNotes] = useState('Immediate payment upon quality check.');
  const [isSendingInquiry, setIsSendingInquiry] = useState<boolean>(false);
  const [inquirySuccessMessage, setInquirySuccessMessage] = useState<string | null>(null);

  const fetchListings = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCrop !== 'ALL') params.set('crop', selectedCrop);
      if (fpoOnly) params.set('fpoOnly', 'true');

      const res = await fetch(`/api/marketplace/listings?${params.toString()}`);
      const data = await res.json();
      if (data.success && data.listings) {
        setListings(data.listings);
      }
    } catch (err) {
      console.error('Failed to load listings:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, [selectedCrop, fpoOnly]);

  const handleOpenInquiry = (listing: FarmerProduceListing) => {
    setSelectedListingForInquiry(listing);
    setOfferedPrice(listing.asking_price_per_qtl);
    setRequestedQty(Math.min(30, listing.quantity_quintals));
  };

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListingForInquiry) return;
    setIsSendingInquiry(true);

    try {
      const res = await fetch('/api/marketplace/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listing_id: selectedListingForInquiry.id,
          buyer_name: buyerName,
          business_name: businessName,
          buyer_phone: buyerPhone,
          offered_price_per_qtl: Number(offeredPrice),
          requested_quantity_quintals: Number(requestedQty),
          proposed_pickup_date: pickupDate,
          delivery_mode: selectedListingForInquiry.delivery_preference,
          notes,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setInquirySuccessMessage(`Enquiry successfully sent to ${selectedListingForInquiry.farmer_name}! Deal value: ${formatINR(offeredPrice * requestedQty)}`);
        setTimeout(() => {
          setSelectedListingForInquiry(null);
          setInquirySuccessMessage(null);
        }, 3000);
      }
    } catch (err) {
      console.error('Failed to send inquiry:', err);
    } finally {
      setIsSendingInquiry(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-emerald-900/10 rounded-3xl p-6 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-stone-900">
            {language === 'hi' ? 'किसान उत्पाद बाज़ार (फ़सल लिस्टिंग)' : 'Farmer Produce Marketplace'}
          </h2>
          <p className="text-xs text-stone-500">
            {language === 'hi'
              ? 'बिचौलियों के बिना सीधे मिल मालिकों, प्रोसेसरों व थोक खरीदारों को बेचें'
              : 'Direct farm-gate procurement from verified farmers with transparent mandi benchmarks'}
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs sm:text-sm font-bold shadow-md shadow-emerald-700/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>{language === 'hi' ? '+ अपनी फ़सल लिस्ट करें' : '+ List Your Produce'}</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 scrollbar-none">
        <div className="flex items-center gap-1.5">
          {['ALL', 'WHEAT', 'SOYABEAN', 'ONION', 'GARLIC'].map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCrop(c)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCrop === c
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-50'
              }`}
            >
              {c === 'ALL' ? 'All Produce' : c}
            </button>
          ))}
        </div>

        <button
          onClick={() => setFpoOnly(!fpoOnly)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
            fpoOnly
              ? 'bg-emerald-700 text-white shadow-sm'
              : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>FPO Pooled Lots Only</span>
        </button>
      </div>

      {/* Listing Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 bg-white border border-stone-200 rounded-3xl animate-pulse p-6" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-3xl p-12 text-center text-stone-500">
          No produce listings match the selected filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {listings.map((item) => {
            const priceDiff = item.asking_price_per_qtl - (item.mandi_benchmark_modal || 0);

            return (
              <div
                key={item.id}
                className="bg-white border border-stone-200/90 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Farmer & Location Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-0.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{item.farmer_district}, {item.farmer_state}</span>
                      </div>
                      <h4 className="text-base font-bold text-stone-900 leading-snug">
                        {item.farmer_name}
                      </h4>
                    </div>

                    {item.is_fpo_pooled ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                        <Users className="w-3 h-3 text-amber-700" />
                        FPO Lot
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                        Verified Farm
                      </span>
                    )}
                  </div>

                  {/* Commodity & Volume Badge */}
                  <div className="mt-3.5 p-3 rounded-2xl bg-stone-50 border border-stone-100 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-900">{item.commodity_name}</span>
                      <span className="font-semibold text-emerald-800">{item.variety}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-stone-500">
                      <span>Available Lot:</span>
                      <strong className="text-stone-800">{item.quantity_quintals} Quintals</strong>
                    </div>
                  </div>

                  {/* Pricing Comparison */}
                  <div className="mt-4 pt-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">ASKING RATE</span>
                      <span className="text-xs font-semibold text-stone-500">
                        APMC Spot: {formatINR(item.mandi_benchmark_modal)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-2xl font-black text-emerald-950 font-sans">
                        {formatINR(item.asking_price_per_qtl)}
                      </span>
                      <span className="text-xs font-semibold text-stone-500">/ Quintal</span>
                      {priceDiff > 0 && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full ml-auto">
                          +{formatINR(priceDiff)} above spot
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Logistics & Grade Details */}
                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-stone-600">
                    <div className="bg-stone-50 p-2 rounded-xl">
                      <span className="text-stone-400 block text-[10px] uppercase font-bold">DELIVERY</span>
                      <span className="font-semibold text-stone-800 capitalize">
                        {item.delivery_preference.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="bg-stone-50 p-2 rounded-xl">
                      <span className="text-stone-400 block text-[10px] uppercase font-bold">QUALITY</span>
                      <span className="font-semibold text-stone-800">{item.quality_grade}</span>
                    </div>
                  </div>
                </div>

                {/* Direct Enquiry Action */}
                <div className="mt-5 pt-3 border-t border-stone-100">
                  <button
                    onClick={() => handleOpenInquiry(item)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 transition-all shadow-sm active:scale-95"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Purchase Offer</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Farmer Create Listing Modal */}
      <CreateListingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onListingCreated={(newListing) => {
          setListings((prev) => [newListing, ...prev]);
        }}
      />

      {/* Buyer Purchase Offer Modal */}
      {selectedListingForInquiry && (
        <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-stone-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-scaleUp">
            
            <div className="flex items-start justify-between border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  Send Direct Buying Enquiry to {selectedListingForInquiry.farmer_name}
                </h3>
                <p className="text-xs text-stone-500">
                  {selectedListingForInquiry.commodity_name} • {selectedListingForInquiry.farmer_district}, {selectedListingForInquiry.farmer_state}
                </p>
              </div>
              <button
                onClick={() => setSelectedListingForInquiry(null)}
                className="text-stone-400 hover:text-stone-600 font-bold p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {inquirySuccessMessage ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <span>{inquirySuccessMessage}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmitInquiry} className="space-y-3.5">
                
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">Buyer / Mill Representative</label>
                    <input
                      type="text"
                      required
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      className="w-full p-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">Company / Mill Name</label>
                    <input
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="w-full p-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">Offered Price (₹/Qtl)</label>
                    <input
                      type="number"
                      required
                      value={offeredPrice}
                      onChange={(e) => setOfferedPrice(Number(e.target.value))}
                      className="w-full p-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold text-emerald-950"
                    />
                    <span className="text-[10px] text-stone-400">
                      Farmer asking: {formatINR(selectedListingForInquiry.asking_price_per_qtl)}
                    </span>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">Required Quantity (Qtl)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      max={selectedListingForInquiry.quantity_quintals}
                      value={requestedQty}
                      onChange={(e) => setRequestedQty(Number(e.target.value))}
                      className="w-full p-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-bold text-stone-900"
                    />
                  </div>
                </div>

                {/* Total Deal Value Badge */}
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-800">Total Proposed Transaction Value:</span>
                  <span className="font-black text-emerald-950 text-base">
                    {formatINR(offeredPrice * requestedQty)}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Proposed Farm-Gate Pickup Date</label>
                  <input
                    type="date"
                    required
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full p-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Assaying & Payment Terms</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full p-2 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-900"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedListingForInquiry(null)}
                    className="px-4 py-2 text-xs font-bold text-stone-600 hover:text-stone-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingInquiry}
                    className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-md transition-all disabled:opacity-50"
                  >
                    {isSendingInquiry ? 'Sending...' : 'Confirm & Dispatch Enquiry'}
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

