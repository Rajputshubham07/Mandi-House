'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'hi' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const DICTIONARY: Record<string, { en: string; hi: string }> = {
  // Brand & Header
  'brand.name': { en: 'KisanMitra AI', hi: 'किसानमित्र AI' },
  'brand.tagline': { en: 'Smart Markets. Better Decisions. Stronger Farmers.', hi: 'सटीक मंडी भाव. बेहतर निर्णय. सशक्त किसान.' },
  'nav.explorer': { en: 'Mandi Explorer', hi: 'मंडी भाव खोजें' },
  'nav.charts': { en: 'Price Analytics', hi: 'भाव रुझान विश्लेषण' },
  'nav.map': { en: 'Mandi Map', hi: 'मंडी नक्शा' },
  'nav.sync': { en: 'Sync Government Data', hi: 'सरकारी डेटा सिंक करें' },

  // Filters
  'filter.state': { en: 'Select State', hi: 'राज्य चुनें' },
  'filter.all_states': { en: 'All States', hi: 'सभी राज्य' },
  'filter.district': { en: 'Select District', hi: 'ज़िला चुनें' },
  'filter.all_districts': { en: 'All Districts', hi: 'सभी ज़िले' },
  'filter.commodity': { en: 'Select Crop', hi: 'फ़सल चुनें' },
  'filter.all_commodities': { en: 'All Crops', hi: 'सभी फ़सलें' },
  'filter.search_placeholder': { en: 'Search mandi, market or variety...', hi: 'मंडी, बाज़ार या किस्म खोजें...' },
  'filter.sort_by': { en: 'Sort By', hi: 'क्रमबद्ध करें' },
  'filter.sort_price_desc': { en: 'Highest Modal Price (₹ High to Low)', hi: 'अधिकतम मॉडल भाव (ज्यादा से कम)' },
  'filter.sort_price_asc': { en: 'Lowest Modal Price (₹ Low to High)', hi: 'न्यूनतम मॉडल भाव (कम से ज्यादा)' },
  'filter.sort_arrival_desc': { en: 'Highest Arrival Volume (Supply)', hi: 'अधिकतम आवक मात्रा' },
  'filter.sort_date_desc': { en: 'Latest Reported Date', hi: 'नवीनतम रिपोर्ट तिथि' },

  // Table & Cards
  'card.modal_price': { en: 'Modal Price', hi: 'मॉडल भाव' },
  'card.price_range': { en: 'Min – Max Range', hi: 'न्यूनतम – अधिकतम भाव' },
  'card.arrivals': { en: 'Daily Arrivals', hi: 'दैनिक आवक' },
  'card.reporting_date': { en: 'Reporting Date', hi: 'रिपोर्ट दिनांक' },
  'card.source': { en: 'Official Source', hi: 'आधिकारिक स्रोत' },
  'card.verified_gov': { en: 'AGMARKNET Verified', hi: 'एगमार्कनेट सत्यापित' },
  'card.view_chart': { en: 'View Trend', hi: 'रुझान देखें' },
  'card.view_map': { en: 'View on Map', hi: 'नक्शे पर देखें' },

  // Analytics
  'chart.title': { en: '14-Day Historical Modal Price & Spread', hi: '14 दिवसीय ऐतिहासिक मॉडल भाव और उतार-चढ़ाव' },
  'chart.subtitle': { en: 'Official APMC daily price movements and arrival trends', hi: 'आधिकारिक कृषि उपज मंडी दैनिक भाव रुझान और आवक' },
  'chart.modal': { en: 'Modal Price (₹/Qtl)', hi: 'मॉडल भाव (₹/क्विंटल)' },
  'chart.min': { en: 'Min Price (₹)', hi: 'न्यूनतम भाव (₹)' },
  'chart.max': { en: 'Max Price (₹)', hi: 'अधिकतम भाव (₹)' },
  'chart.volume': { en: 'Arrival (Tonnes)', hi: 'आवक (टन)' },

  // Map
  'map.title': { en: 'Geographic APMC Mandi Network', hi: 'भौगोलिक कृषि उपज मंडी नेटवर्क' },
  'map.hint': { en: 'Click on any mandi marker to inspect current market quotes', hi: 'वर्तमान मंडी भाव देखने के लिए किसी भी मंडी पिन पर क्लिक करें' },

  // Pagination & Freshness
  'pagination.showing': { en: 'Showing', hi: 'दिखाए जा रहे हैं' },
  'pagination.of': { en: 'of', hi: 'कुल' },
  'pagination.records': { en: 'mandi quotations', hi: 'मंडी भाव' },
  'pagination.prev': { en: 'Previous', hi: 'पिछला' },
  'pagination.next': { en: 'Next', hi: 'अगला' },
  'freshness.live': { en: 'Connected to Live Government API', hi: 'सरकारी API से सीधे जुड़ा हुआ' },
  'freshness.verified': { en: 'Verified AGMARKNET Daily Bulletin', hi: 'सत्यापित एगमार्कनेट दैनिक बुलेटिन' },
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'hi',
  setLanguage: () => {},
  t: (key: string) => key,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('hi');

  useEffect(() => {
    const saved = localStorage.getItem('kisanmitra_lang') as Language;
    if (saved && (saved === 'hi' || saved === 'en')) {
      setLanguageState(saved);
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('kisanmitra_lang', lang);
  };

  const t = (key: string): string => {
    const entry = DICTIONARY[key];
    if (!entry) return key;
    return entry[language] || entry['en'] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

