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
  'brand.name': { en: 'Mandi House', hi: 'मंडी हाउस' },
  'brand.tagline': { en: 'Better Prices. Smarter Selling. Stronger Farmers.', hi: 'सही मंडी। बेहतर कमाई।' },
  'nav.home': { en: 'Home', hi: 'होम' },
  'nav.calculator': { en: 'Find Mandi', hi: 'मंडी खोजें' },
  'nav.prices': { en: 'Market Prices', hi: 'मंडी भाव' },
  'nav.marketplace': { en: 'Marketplace', hi: 'किसान बाज़ार' },
  'nav.assistant': { en: 'AI Assistant', hi: 'AI सलाहकार' },

  // Hero Section
  'hero.title': {
    en: 'Find the most profitable mandi for your harvest.',
    hi: 'अपनी फसल के लिए सबसे फायदेमंद मंडी खोजें।',
  },
  'hero.subtitle': {
    en: 'Compare mandi prices, road distance, and transport costs to make smarter selling decisions.',
    hi: 'मंडी भाव, दूरी और खर्च की तुलना करके बेहतर बिक्री का फैसला लें।',
  },
  'hero.cta_calculator': { en: 'Find Best Mandi', hi: 'सबसे अच्छी मंडी खोजें' },
  'hero.cta_prices': { en: "View Today's Mandi Prices", hi: 'आज के मंडी भाव देखें' },

  // Calculator
  'calc.badge': { en: 'Net Earnings Calculator', hi: 'शुद्ध मुनाफा कैलकुलेटर' },
  'calc.title': { en: 'Calculate Real In-Pocket Returns', hi: 'खर्चे काटकर असली कमाई निकालें' },
  'calc.desc': {
    en: 'A mandi with a higher price might actually earn you less if diesel and freight eat into your profits. Enter your details below.',
    hi: 'अधिक भाव दिखने वाली दूर की मंडी में डीजल और भाड़ा लगने के बाद आपकी जेब में कम पैसा बच सकता है। अपनी फसल और मात्रा दर्ज करें।',
  },
  'calc.crop': { en: 'Select Crop', hi: 'फसल चुनें' },
  'calc.quantity': { en: 'Produce Quantity', hi: 'उपज मात्रा' },
  'calc.quintals': { en: 'Quintals (क्विंटल)', hi: 'क्विंटल' },
  'calc.location': { en: 'Your Farm / Tehsil Location', hi: 'आपका खेत / तहसील स्थान' },
  'calc.vehicle': { en: 'Transport Vehicle', hi: 'परिवहन वाहन' },
  'calc.btn': { en: 'Find Most Profitable Mandi', hi: 'सबसे फायदेमंद मंडी खोजें' },
  'calc.calculating': { en: 'Calculating best net returns...', hi: 'मुनाफे की गणना जारी है...' },

  // Recommendation Results
  'rec.top_choice': { en: 'Top Recommended Mandi', hi: 'सर्वोत्तम मंडी सिफारिश' },
  'rec.net_in_pocket': { en: 'Net In-Pocket Farmer Earnings', hi: 'जेब में शुद्ध बचत (सभी खर्च काटकर)' },
  'rec.effective_rate': { en: 'Effective Realized Price', hi: 'वास्तविक शुद्ध दर' },
  'rec.extra_profit': { en: 'Extra Net In-Hand Profit', hi: 'अतिरिक्त शुद्ध लाभ' },
  'rec.over_closest': { en: 'more than closest APMC', hi: 'नजदीकी मंडी से अधिक' },
  'rec.comparison_title': { en: 'Mandi Comparison Table', hi: 'मंडी तुलना तालिका' },
  'rec.chart_title': { en: 'Net Return Comparison Chart', hi: 'शुद्ध मुनाफा तुलना चार्ट' },
  'rec.map_title': { en: 'Nearby Mandi Distance Map', hi: 'नजदीकी मंडी नक्शा व दूरी' },

  // Filters & Explorer
  'filter.state': { en: 'State', hi: 'राज्य' },
  'filter.all_states': { en: 'All States', hi: 'सभी राज्य' },
  'filter.district': { en: 'District', hi: 'ज़िला' },
  'filter.all_districts': { en: 'All Districts', hi: 'सभी ज़िले' },
  'filter.commodity': { en: 'Crop / Commodity', hi: 'फसल' },
  'filter.all_commodities': { en: 'All Crops', hi: 'सभी फसलें' },
  'filter.search_placeholder': { en: 'Search mandi or market...', hi: 'मंडी या बाज़ार खोजें...' },
  'filter.sort_by': { en: 'Sort By', hi: 'क्रमबद्ध करें' },
  'filter.sort_price_desc': { en: 'Highest Modal Price', hi: 'अधिकतम मॉडल भाव' },
  'filter.sort_price_asc': { en: 'Lowest Modal Price', hi: 'न्यूनतम मॉडल भाव' },
  'filter.sort_arrival_desc': { en: 'Highest Arrival Volume', hi: 'अधिकतम आवक' },
  'filter.sort_date_desc': { en: 'Latest Date', hi: 'नवीनतम तारीख' },

  // Cards & Analytics
  'card.modal_price': { en: 'Modal Price', hi: 'मॉडल भाव' },
  'card.price_range': { en: 'Min – Max Range', hi: 'न्यूनतम – अधिकतम भाव' },
  'card.arrivals': { en: 'Daily Arrivals', hi: 'दैनिक आवक' },
  'card.reporting_date': { en: 'Reporting Date', hi: 'रिपोर्ट दिनांक' },
  'card.source': { en: 'Data Source', hi: 'डेटा स्रोत' },
  'card.view_trend': { en: 'View Price History', hi: 'भाव इतिहास देखें' },

  // AI Assistant
  'ai.title': { en: 'Mandi House AI Advisor', hi: 'मंडी हाउस AI सलाहकार' },
  'ai.subtitle': {
    en: 'Ask questions about mandi prices, transport deductions, and when to sell. Grounded in verified data.',
    hi: 'मंडी भाव, भाड़ा खर्च और कब बेचना चाहिए, इसके बारे में सवाल पूछें। सत्यापित डेटा पर आधारित।',
  },
  'ai.placeholder': { en: 'Type your question or tap mic...', hi: 'अपना सवाल लिखें या बोलें...' },
  'ai.send': { en: 'Send', hi: 'भेजें' },

  // Marketplace
  'market.title': { en: 'Farmer Marketplace & Direct Buyers', hi: 'किसान बाज़ार एवं सीधे खरीदार' },
  'market.subtitle': {
    en: 'Connect directly with mills, food processors, and wholesalers without middlemen.',
    hi: 'बिना बिचौलियों के दाल मिलों, आटा मिलों और थोक खरीदारों से सीधे संपर्क करें।',
  },
  'market.tab_listings': { en: 'Farmer Produce Listings', hi: 'फसल बिक्री सूची' },
  'market.tab_demands': { en: 'Wholesale Buyer Demands', hi: 'थोक खरीदार मांग' },
  'market.btn_list': { en: '+ List Produce for Sale', hi: '+ फसल बेचने के लिए जोड़ें' },
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'hi',
  setLanguage: () => {},
  t: (key: string) => key,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('hi');

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem('mandi_house_lang') as Language;
      if (savedLang === 'hi' || savedLang === 'en') {
        setLanguageState(savedLang);
      }
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('mandi_house_lang', lang);
      document.documentElement.lang = lang;
    } catch {
      // Ignore
    }
  };

  const t = (key: string): string => {
    const entry = DICTIONARY[key];
    if (!entry) return key;
    return entry[language] || entry.en || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
