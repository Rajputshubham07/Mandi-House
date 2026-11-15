'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useLanguage } from './language-context';
import {
  Store,
  Menu,
  X,
  Calculator,
  TrendingUp,
  ShoppingBag,
  Bot,
  User,
  Shield,
} from 'lucide-react';

interface NavbarProps {
  activeSection?: string;
  onNavigateSection?: (sectionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeSection = 'home', onNavigateSection }) => {
  const { language, setLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const navItems = [
    { id: 'home', labelKey: 'nav.home', icon: Store, href: '#' },
    { id: 'calculator', labelKey: 'nav.calculator', icon: Calculator, href: '#calculator' },
    { id: 'market-prices', labelKey: 'nav.prices', icon: TrendingUp, href: '#market-prices' },
    { id: 'marketplace', labelKey: 'nav.marketplace', icon: ShoppingBag, href: '#marketplace' },
    { id: 'ai-assistant', labelKey: 'nav.assistant', icon: Bot, href: '#ai-assistant' },
  ];

  const handleNavClick = (id: string, href: string) => {
    setMobileMenuOpen(false);
    if (onNavigateSection) {
      onNavigateSection(id);
    }
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#087F5B]/10 bg-white/95 backdrop-blur-md shadow-soft">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 py-3">
          
          {/* Brand Identity */}
          <Link href="/" className="flex items-center gap-3 group focus:outline-none">
            <div className="w-11 h-11 rounded-xl bg-[#087F5B] flex items-center justify-center text-white shadow-md shadow-[#087F5B]/20 transition-transform group-hover:scale-105">
              <Store className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl sm:text-2xl font-black tracking-tight text-[#064E3B] font-sans">
                  {language === 'hi' ? 'मंडी हाउस' : 'Mandi House'}
                </span>
                <span className="hidden md:inline-block w-1.5 h-1.5 rounded-full bg-[#E9B44C]" />
                <span className="hidden md:inline-block text-[11px] font-semibold text-[#087F5B] bg-[#E6F4EA] px-2 py-0.5 rounded-full">
                  {language === 'hi' ? 'स्मार्ट कृषि बाज़ार' : 'Agri Intelligence'}
                </span>
              </div>
              <p className="text-[11px] text-[#64748B] font-medium hidden sm:block">
                {language === 'hi' ? 'सही मंडी। बेहतर कमाई।' : 'Better Prices. Smarter Selling. Stronger Farmers.'}
              </p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 bg-[#F8FAF9] p-1.5 rounded-xl border border-[#087F5B]/10">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id, item.href)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-[#087F5B] text-white shadow-sm'
                      : 'text-[#172B24] hover:text-[#087F5B] hover:bg-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t(item.labelKey)}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            
            {/* Language Switcher Pill */}
            <div className="flex items-center rounded-lg bg-[#F8FAF9] p-1 border border-[#087F5B]/15 shadow-inner">
              <button
                onClick={() => setLanguage('hi')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                  language === 'hi'
                    ? 'bg-[#087F5B] text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#172B24]'
                }`}
                title="Switch to Hindi"
              >
                हिन्दी
              </button>
              <button
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
                  language === 'en'
                    ? 'bg-[#087F5B] text-white shadow-sm'
                    : 'text-[#64748B] hover:text-[#172B24]'
                }`}
                title="Switch to English"
              >
                EN
              </button>
            </div>

            {/* Farmer Profile / Role Indicator */}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-stone-200">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E6F4EA] border border-[#087F5B]/20 text-xs font-bold text-[#064E3B]">
                <User className="w-3.5 h-3.5 text-[#087F5B]" />
                <span>{language === 'hi' ? 'किसान' : 'Farmer'}</span>
              </div>
            </div>

            {/* Mobile Menu Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-[#172B24] hover:bg-stone-100 transition focus:outline-none"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#087F5B]/10 py-3 px-2 space-y-1 bg-white animate-fadeIn">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id, item.href)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#087F5B] text-white'
                      : 'text-[#172B24] hover:bg-stone-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t(item.labelKey)}</span>
                </button>
              );
            })}
          </div>
        )}

      </div>
    </header>
  );
};
