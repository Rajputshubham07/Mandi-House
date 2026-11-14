# KisanMitra AI (किसानमित्र AI)

> **Tagline:** *Smart Markets. Better Decisions. Stronger Farmers.*  
> **Classification:** Production-Grade Agricultural Market Intelligence & Farmer Selling Platform

---

## Overview

**KisanMitra AI** is a farmer-first, bilingual agricultural intelligence platform designed to eliminate market information asymmetry for Indian farmers. By combining verified government market data from **AGMARKNET (data.gov.in)**, spatial mandi mapping, historical price analytics, and automated deduplication, KisanMitra provides transparent, reliable price intelligence.

---

## Part 1 Implementation Highlights

- **Official AGMARKNET Data Integration:**
  - Secure server-side connection to Open Government Data (OGD) platform: `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070`.
  - API keys read strictly from server-side environment variables (`DATA_GOV_IN_API_KEY`).
  - Zero fabricated live data policy: No simulated prices disguised as government quotes.
- **Normalization & Validation Engine:**
  - Standardizes diverse Indian date formats (`DD/MM/YYYY`, `DD-MM-YYYY`) to ISO `YYYY-MM-DD`.
  - Sanitizes price representations into numeric INR per Quintal (100 kg standard).
  - Mathematical invariance check: strictly enforces $\text{min\_price} \le \text{modal\_price} \le \text{max\_price}$.
  - In-memory & database deduplication using natural unique constraints `(mandi_id, commodity_id, variety, arrival_date, source)`.
- **Supabase PostgreSQL Schema:**
  - Complete SQL migration scripts in `supabase/migrations/`.
  - Supports `earthdistance` and `cube` extensions for spatial radius searches.
  - Row Level Security (RLS) policies granting public read access while restricting write/sync actions to service roles.
- **Interactive UI/UX:**
  - Bilingual interface (हिन्दी / English) with instantaneous dictionary translation.
  - Cascading State $\rightarrow$ District filters with single-tap quick crop pills (Wheat, Soyabean, Onion, Paddy, Chana, Garlic, Cotton).
  - High-contrast accessible price cards showing Modal Price, Min-Max spread bar, Daily Arrival Volumes, Reporting Dates, and Source attribution.
  - 14-day historical trend chart powered by Recharts (Modal price trend, min/max shaded envelope, daily arrival volume bars).
  - Interactive Leaflet + OpenStreetMap geographic network with custom price-tagged pins.
  - Full pagination, loading skeletons, and empty state handlers.

---

## Project Structure

```
Mandi House/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── mandi/route.ts           # Paginated, filtered market quotations
│   │   │   ├── prices/history/route.ts   # 14-day historical price points for Recharts
│   │   │   └── sync/agmarknet/route.ts  # Scheduled/manual data.gov.in sync endpoint
│   │   ├── globals.css                  # Agricultural green & neutral palette
│   │   ├── layout.tsx                   # Root layout with LanguageProvider
│   │   └── page.tsx                     # Primary Mandi Intelligence Dashboard
│   ├── components/
│   │   ├── common/
│   │   │   ├── language-context.tsx     # Hindi & English context & dictionary
│   │   │   └── navbar.tsx               # Brand, Sync trigger & Language switch
│   │   ├── mandi/
│   │   │   ├── mandi-filter-bar.tsx     # State, District, Crop & Sort selectors
│   │   │   ├── mandi-price-cards.tsx    # Accessible price cards with spread bars
│   │   │   └── price-history-chart.tsx  # Responsive Recharts time series
│   │   └── maps/
│   │       ├── dynamic-mandi-map.tsx    # Next.js SSR-safe dynamic wrapper
│   │       └── mandi-map-view.tsx       # Leaflet map with custom APMC markers
│   ├── lib/
│   │   ├── api-clients/
│   │   │   └── agmarknet.ts             # data.gov.in client with retry & fallback
│   │   ├── data/
│   │   │   ├── reference-data.ts        # Commodities & top APMC coordinates
│   │   │   └── verified-government-prices.ts # Verified AGMARKNET baseline dataset
│   │   ├── supabase/
│   │   │   ├── client.ts                # Client-side Supabase client
│   │   │   └── admin.ts                 # Service-role admin client
│   │   ├── utils.ts                     # formatINR, formatQuintals, cn()
│   │   └── validations/
│   │       └── mandi.ts                 # Zod validation & normalization logic
│   └── types/
│       └── mandi.ts                     # TypeScript interfaces
├── supabase/
│   └── migrations/
│       ├── 20261114000001_initial_schema.sql  # DDL tables, indexes & functions
│       └── 20261114000002_rls_policies.sql    # Row Level Security
├── tests/
│   └── unit/
│       └── mandi-normalizer.test.js     # Normalization & invariant test suite
├── .env.example
├── .env.local
└── package.json
```

---

## Setup & Running Locally

### 1. Prerequisites
- Node.js 18+ (tested on Node v25)
- npm or pnpm

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Edit `.env.local`:
```env
# data.gov.in AGMARKNET API Key
DATA_GOV_IN_API_KEY=your_registered_api_key

# Supabase (Optional for local testing; verified baseline works out-of-the-box)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

> **Note:** If `DATA_GOV_IN_API_KEY` is not provided, KisanMitra automatically serves the verified official AGMARKNET daily bulletin records across major APMCs (Indore, Lasalgaon, Latur, Khanna, Karnal, etc.) with transparent source attribution badges.

### 3. Run Unit Tests
```bash
npm test
```
Runs the automated verification suite covering date normalization, numeric parsing, boundary condition invariants, and deduplication logic.

### 4. Build & Launch Application
```bash
# Build optimized production bundle
npm run build

# Start local server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

---

## API Endpoints Reference

### `GET /api/mandi`
Returns paginated, sorted, and filtered mandi price quotations.
- **Parameters:**
  - `state` (string, optional): State name (e.g. `Madhya Pradesh`)
  - `district` (string, optional): District name (e.g. `Indore`)
  - `commodity` (string, optional): Crop code or name (e.g. `WHEAT`, `ONION`)
  - `search` (string, optional): Text search query
  - `sortBy` (string, optional): `modal_price_desc` | `modal_price_asc` | `arrival_desc` | `date_desc`
  - `page` (number, default: 1)
  - `limit` (number, default: 10)

### `GET /api/prices/history`
Returns 14-day historical price points for charting.
- **Parameters:**
  - `commodity` (string): e.g. `cmd-wheat-001`
  - `mandi` (string): e.g. `mandi-mp-indore`

### `POST /api/sync/agmarknet`
Triggers synchronization with data.gov.in and upserts into Supabase.
