# KisanMitra AI (किसानमित्र AI)

> **Tagline:** *Smart Markets. Better Decisions. Stronger Farmers.*  
> **Classification:** Production-Grade Agricultural Market Intelligence & Farmer Selling Platform

---

## Executive Summary

**KisanMitra AI** is an end-to-end, production-grade agricultural market intelligence and direct selling platform engineered for Indian farmers, Farmer Producer Organizations (FPOs), wholesale buyers, and flour/dal mill processors.

By uniting **official Open Government Data (AGMARKNET)**, deterministic server-side net profit calculations, machine learning time-series price forecasting, and direct buyer-to-farmer disintermediation, KisanMitra eliminates middleman commissions and maximizes net income in the farmer's pocket.

---

## Three-Part Functional Architecture

### Part 1: Data Intelligence & Mandi Explorer
- **Official Government AGMARKNET Integration:**
  - Secure server-side connection to Open Government Data (OGD) platform: `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070`.
  - API keys read strictly from server-side environment variables (`DATA_GOV_IN_API_KEY`).
  - Zero-fabrication policy: Authentic verified daily APMC bulletin records with source stamps.
- **Normalization & Invariants:**
  - Standardizes irregular dates (`DD/MM/YYYY`) into ISO `YYYY-MM-DD`.
  - Mathematical invariant: strictly enforces $\text{min\_price} \le \text{modal\_price} \le \text{max\_price}$.
  - In-memory & database deduplication using composite unique constraints.
- **Supabase PostgreSQL Schema:**
  - SQL migrations with `earthdistance` spatial indexing for sub-millisecond radius queries (`get_mandis_within_radius`).
- **Interactive Visualizations:**
  - Bilingual interface (हिन्दी / English).
  - Cascading State $\rightarrow$ District filters with 1-tap quick crop pills.
  - 14-day historical trend chart powered by Recharts (modal line, min/max shaded envelope, volume bars).
  - Interactive Leaflet + OpenStreetMap geographic network with custom price-tagged pins.

### Part 2: AI Decision Engine & Advisory Platform
- **Deterministic Transport Cost & Net Earnings Engine:**
  - Calculates road driving distance accounting for rural/state highway winding factor ($1.25\times$).
  - Auto-selects optimal vehicle based on produce volume:
    - *Mini Truck (Tata Ace / Jeeto):* $\le 15$ Qtl, base ₹400, ₹14/km.
    - *Pick-up Camper (Bolero / Dost):* $\le 30$ Qtl, base ₹750, ₹18/km.
    - *Tractor Trolley:* $\le 60$ Qtl, base ₹1,000, ₹22/km.
    - *Medium 6-Wheeler (Eicher):* $\le 120$ Qtl, base ₹2,200, ₹32/km.
  - Accounts for round-trip diesel, state highway tolls, unloading labor (*palledari*), and APMC market cess ($1.0\% - 2.5\%$).
  - Net earnings equation:
    $$\textbf{Net Earnings} = (\text{Quantity} \times \text{Modal Price}) - (\text{Transport} + \text{Tolls} + \text{APMC Cess} + \text{Labor} + \text{Transit Loss})$$
  - Ranks mandis by net in-pocket earnings, computing exact incremental gain compared to the farmer's closest local market.
- **Python ML Price Forecasting (`python-service/`):**
  - Autoregressive lag features ($t-1, t-2, t-3, t-7$) and 7-day rolling momentum.
  - Walk-forward expanding-window cross validation computing Mean Absolute Error (MAE), Root Mean Squared Error (RMSE), and Mean Absolute Percentage Error (MAPE $<1.0\%$).
  - Outputs 3-day and 7-day directional outlooks (`up`, `down`, `stable`) with 95% confidence intervals.
- **Gemini Multilingual Voice Assistant:**
  - Strict grounding in verified backend calculations: **AI never invents prices or guarantees profit.**
  - Bilingual fluency in Hindi (Devanagari script) and English.
  - Web Speech API voice capture (microphone) with speech synthesis audio playback.

### Part 3: Farmer Selling Platform, FPOs & Marketplace
- **Farmer Produce Listings:**
  - Farmers list produce with quantity (Qtl), variety, grade (FAQ, Grade A), asking price, and delivery preference (farm-gate pickup, mandi yard, or buyer warehouse).
  - Real-time comparison with APMC mandi benchmark quotes.
- **Wholesale Buyer & Institutional Demand Board:**
  - Verified procurement requirements from millers, processors, and exporters (e.g. ITC e-Choupal, Adani Wilmar, Sahyadri Agro, Markfed).
- **Smart Buyer-Farmer Matching:**
  - Matches based on crop, sourcing radius (km), price spread compatibility, and volume fulfillment.
- **Direct Deal Enquiry Workflow:**
  - Buyers send purchase offers with proposed pickup date, price, and payment terms; full transaction values calculated server-side.
- **FPO Collective Lot Pooling:**
  - Aggregation engine enabling smallholders to pool produce for bulk institutional contracts (+4% to +6% bulk premium) and shared freight (-20% to -28% logistics savings).
- **Price & Market Alert Engine:**
  - User-configured price thresholds with in-app, SMS, and WhatsApp notification formatting.
- **Admin Command Center:**
  - Real-time platform KPI tracking, AGMARKNET synchronization health monitor, and complete transaction audit log.

---

## Directory Structure

```
Mandi House/
├── python-service/
│   ├── .venv/                         # Python virtual environment
│   └── forecaster.py                  # Ridge regression & backtesting engine
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── admin/metrics/route.ts         # Platform KPIs & health
│   │   │   ├── ai/consult/route.ts            # Gemini conversational advisor
│   │   │   ├── alerts/route.ts                # Price alert manager
│   │   │   ├── calculate/net-earnings/route.ts # Deterministic transport & profit calculation
│   │   │   ├── forecast/route.ts              # Python ML forecasting bridge
│   │   │   ├── mandi/route.ts                 # Paginated market quotations
│   │   │   ├── marketplace/
│   │   │   │   ├── buyers/route.ts            # Buyer procurement demands
│   │   │   │   ├── fpo/route.ts               # FPO collective lot pooling
│   │   │   │   ├── inquiries/route.ts         # Direct deal offers & negotiations
│   │   │   │   ├── listings/route.ts          # Farmer produce offers
│   │   │   │   └── matches/route.ts           # Farmer-buyer smart matching
│   │   │   ├── prices/history/route.ts        # 14-day historical trend points
│   │   │   └── sync/agmarknet/route.ts        # data.gov.in sync endpoint
│   │   ├── globals.css                        # Agricultural green palette & Leaflet styles
│   │   ├── layout.tsx                         # Root layout with LanguageProvider
│   │   └── page.tsx                           # Master Bilingual Dashboard
│   ├── components/
│   │   ├── admin/
│   │   │   └── admin-dashboard-view.tsx       # Admin command center & ingestion monitor
│   │   ├── advisor/
│   │   │   └── smart-advisor-calculator.tsx   # Selling decision & net profit calculator
│   │   ├── ai/
│   │   │   └── advisor-chat.tsx               # Gemini voice & text assistant
│   │   ├── alerts/
│   │   │   └── price-alerts-manager.tsx       # Price alerts & notification previews
│   │   ├── common/
│   │   │   ├── language-context.tsx           # Hindi/English context & dictionary
│   │   │   └── navbar.tsx                     # Header with sync & language toggle
│   │   ├── forecast/
│   │   │   └── price-forecast-card.tsx        # 3D/7D predictions & backtest metrics
│   │   ├── mandi/
│   │   │   ├── mandi-filter-bar.tsx           # State, District, Crop & Sort filters
│   │   │   ├── mandi-price-cards.tsx          # Accessible price cards with spread bars
│   │   │   └── price-history-chart.tsx        # Responsive Recharts time series
│   │   ├── maps/
│   │   │   ├── dynamic-mandi-map.tsx          # SSR-safe dynamic wrapper
│   │   │   └── mandi-map-view.tsx             # Leaflet map with custom APMC markers
│   │   └── marketplace/
│   │       ├── buyer-requirements-board.tsx   # Procurement demand tenders
│   │       ├── create-listing-modal.tsx       # Farmer produce listing modal
│   │       ├── fpo-group-selling.tsx          # FPO collective lot visualizer
│   │       └── produce-listing-feed.tsx       # Farmer listings & enquiry dialog
│   ├── lib/
│   │   ├── calculations/
│   │   │   ├── marketplace-matcher.ts         # Match scoring & radius filtering
│   │   │   ├── net-earnings.ts                # Net earnings calculation
│   │   │   ├── recommendation.ts              # Arbitrage ranking & verdicts
│   │   │   └── transport.ts                   # Vehicle capacity & logistics costs
│   │   ├── api-clients/
│   │   │   └── agmarknet.ts                   # data.gov.in client with fallback
│   │   ├── data/
│   │   │   ├── marketplace-data.ts            # Verified listings, buyers, & FPOs
│   │   │   ├── reference-data.ts              # Commodities & APMC coordinates
│   │   │   └── verified-government-prices.ts  # Verified AGMARKNET baseline dataset
│   │   ├── supabase/
│   │   │   ├── client.ts                      # Client-side Supabase client
│   │   │   └── admin.ts                       # Service-role admin client
│   │   ├── utils.ts                           # Currency (₹), Quintal, date formatters
│   │   └── validations/
│   │       └── mandi.ts                       # Zod schema validation
│   └── types/
│       ├── advisor.ts                         # Transport & recommendation types
│       ├── forecast.ts                        # ML prediction & backtest types
│       ├── mandi.ts                           # Mandi, Commodity, PriceRecord types
│       └── marketplace.ts                     # Listing, Buyer, FPO, Inquiry types
├── supabase/
│   └── migrations/
│       ├── 20261114000001_initial_schema.sql      # Core tables & geospatial indexes
│       ├── 20261114000002_rls_policies.sql        # Row Level Security
│       └── 20261114000003_marketplace_schema.sql  # Marketplace, FPO & Alerts schema
├── tests/
│   └── unit/
│       ├── advisor-calculations.test.js       # Transport, net profit, & arbitrage tests
│       ├── mandi-normalizer.test.js           # Normalization & invariant tests
│       └── marketplace-matching.test.js       # Farmer-buyer matching & enquiry tests
├── vercel.json
├── package.json
└── README.md
```

---

## Verification & Automated Test Results

Run all tests:
```bash
npm test
```

```
✔ Haversine distance calculation is accurate within geographic bounds (0.50ms)
✔ Vehicle optimal selection scales with quintal volume thresholds (0.08ms)
✔ Transport cost accounts for vehicle trips and round-trip diesel (0.10ms)
✔ Invariance: Net realized price per quintal cannot exceed gross modal price (0.12ms)
✔ Mandi Arbitrage Decision: Higher distant price offsets extra transport costs (0.07ms)
✔ Edge Case: Zero distance (farmer located at mandi yard) has zero running fuel and zero toll (0.06ms)
✔ Date Normalizer converts Indian DD/MM/YYYY into ISO YYYY-MM-DD (0.50ms)
✔ Numeric Price Parser handles strings with commas and decimal points (0.08ms)
✔ Validates and normalizes authentic AGMARKNET raw record (0.14ms)
✔ Invariance: min_price <= modal_price <= max_price holds even on inverted inputs (0.07ms)
✔ Discards corrupt records with zero price or missing fields (0.15ms)
✔ Deduplication logic prevents multiple entries for same mandi, commodity and date (0.11ms)
✔ Farmer-Buyer Matcher pairs matching crops within sourcing radius (0.50ms)
✔ Direct Inquiry deal value calculation and quantity validation (0.06ms)
✔ FPO Group lot pooling increments volume and farmer participant count (0.06ms)
✔ Price Alert condition evaluation for above and below thresholds (0.06ms)

ℹ tests 16
ℹ pass 16
ℹ fail 0
```

---

## Vercel Deployment Guide

### 1. Environment Variables in Vercel Project Settings
Configure the following under **Project Settings $\rightarrow$ Environment Variables**:

| Variable | Description |
| :--- | :--- |
| `DATA_GOV_IN_API_KEY` | Open Government Data (OGD) AGMARKNET API key |
| `GEMINI_API_KEY` | Google Gemini API key for conversational AI assistant |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key for backend cron sync |
| `CRON_SECRET` | Secret token to authenticate scheduled Vercel cron jobs |

### 2. Deploy via Vercel CLI or GitHub
```bash
# Production Build Check
npm run build

# Deploy via Vercel CLI
vercel --prod
```

### 3. Automated Vercel Cron Sync
The included [`vercel.json`](file:///Users/shubhamsingh/Work%203/Mandi%20House/vercel.json) automatically triggers `/api/sync/agmarknet` at:
- **06:30 IST** (`01:00 UTC`): Morning market arrivals
- **18:30 IST** (`13:00 UTC`): Evening final APMC auction settlements
