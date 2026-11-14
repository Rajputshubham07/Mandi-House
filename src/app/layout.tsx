import type { Metadata } from 'next';
import './globals.css';
import { LanguageProvider } from '@/components/common/language-context';

export const metadata: Metadata = {
  title: 'KisanMitra AI — Smart Markets. Better Decisions. Stronger Farmers.',
  description: 'Production-grade agricultural market intelligence platform connecting Indian farmers with real-time APMC mandi prices, price spread analytics, and fair-market selling insights.',
  keywords: ['mandi price', 'agmarknet', 'kisanmitra', 'apmc rates', 'wheat price today', 'onion mandi rate', 'farmer market intelligence'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="hi" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      </head>
      <body className="min-h-screen bg-stone-50/60 font-sans text-stone-900 antialiased selection:bg-emerald-200">
        <LanguageProvider>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}

