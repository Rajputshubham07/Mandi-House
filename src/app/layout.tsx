import type { Metadata, Viewport } from 'next';
import './globals.css';
import { LanguageProvider } from '@/components/common/language-context';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#087F5B',
};

export const metadata: Metadata = {
  title: 'Mandi House — Better Prices. Smarter Selling. Stronger Farmers. (मंडी हाउस)',
  description: 'Farmer-first agricultural market intelligence and selling platform. Compare real mandi prices, calculate net earnings after transport expenses, and sell smarter.',
  keywords: [
    'Mandi House',
    'मंडी हाउस',
    'mandi price',
    'agmarknet',
    'apmc rates',
    'wheat price today',
    'soyabean mandi rate',
    'farmer selling platform',
    'net mandi profit calculator',
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="hi" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Noto+Sans+Devanagari:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      </head>
      <body className="min-h-screen bg-[#F8FAF9] text-[#172B24] font-sans antialiased selection:bg-emerald-100 selection:text-emerald-900">
        <LanguageProvider>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
